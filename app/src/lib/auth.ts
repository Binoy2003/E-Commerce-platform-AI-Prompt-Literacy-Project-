import "server-only";
import NextAuth, { CredentialsSignin, type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { env } from "@/env";
import { rawDb } from "@/db/raw";
import { profiles, users } from "@/db/schema";
import { assertSafeRuntimeMode, getValidatedAuthSecret } from "@/lib/demo-guard";
import { consumeRateLimit, extractClientIp } from "@/lib/rate-limit";
import { DEMO_PERSONA_EMAILS, isHaatRole } from "@/lib/rbac";
import {
  PORTAL_KEYS,
  isRoleAllowedForPortal,
} from "@/lib/portals";
import type { HaatRole } from "@/db";

class WrongRoleCredentialsError extends CredentialsSignin {
  constructor(actualRole: string) {
    super();
    this.code = `wrong_role:${actualRole}`;
  }
}

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Exclude<HaatRole, "anon">;
    } & DefaultSession["user"];
  }
  interface User {
    role?: Exclude<HaatRole, "anon">;
  }
}

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  expectedRole: z.enum(PORTAL_KEYS).optional(),
});

const DEMO_PERSONA_EMAIL_SET = new Set<string>(DEMO_PERSONA_EMAILS);

// Constant-time dummy bcrypt hash used when email is not found (prevents timing enumeration)
const DUMMY_BCRYPT_HASH =
  "$2b$10$CwTycUXWue0Thq9StjUM0uJ8uW7rC0G9gN3v8nK2R5c1V6qH9Z7xS";

const ROLE_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

const providers = [
  Credentials({
    id: "credentials",
    name: "Email & Password",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
      expectedRole: { label: "Expected Role", type: "text" },
    },
    async authorize(rawCreds, request) {
      const isIsolatedDemo = assertSafeRuntimeMode();
      const ip = extractClientIp(request);
      const ipRl = await consumeRateLimit(`auth:login:ip:${ip}`, 25, 300);
      if (!ipRl.allowed) return null;

      const parsed = credentialsSchema.safeParse(rawCreds);
      if (!parsed.success) return null;

      const email = parsed.data.email.trim().toLowerCase();
      const rl = await consumeRateLimit(`auth:login:${email}`, 10, 300);
      if (!rl.allowed) return null;

      const [row] = await rawDb
        .select({
          id: users.id,
          email: users.email,
          passwordHash: users.passwordHash,
          emailVerifiedAt: users.emailVerifiedAt,
          fullName: profiles.fullName,
          role: profiles.role,
        })
        .from(users)
        .innerJoin(profiles, eq(profiles.id, users.id))
        .where(eq(users.email, email))
        .limit(1);

      if (!row?.passwordHash) {
        await bcrypt.compare(parsed.data.password, DUMMY_BCRYPT_HASH);
        return null;
      }

      const valid = await bcrypt.compare(parsed.data.password, row.passwordHash);
      if (!valid) return null;

      // Enforce verified email in standard/production mode (P1-4 / FR-AUTH-01)
      if (!isIsolatedDemo && !row.emailVerifiedAt) {
        return null;
      }

      // Enforce portal-specific role separation AFTER password & email check
      if (
        parsed.data.expectedRole &&
        !isRoleAllowedForPortal(row.role, parsed.data.expectedRole)
      ) {
        throw new WrongRoleCredentialsError(row.role);
      }

      return {
        id: row.id,
        email: row.email,
        name: row.fullName,
        role: row.role,
      };
    },
  }),
  Credentials({
    id: "demo-persona",
    name: "Isolated Demo Persona",
    credentials: {
      email: { label: "Demo Persona Email", type: "email" },
    },
    async authorize(rawCreds) {
      const isIsolatedDemo = assertSafeRuntimeMode();
      if (!isIsolatedDemo) return null;

      const email = String(rawCreds?.email ?? "").trim().toLowerCase();
      if (!DEMO_PERSONA_EMAIL_SET.has(email)) return null;

      const [row] = await rawDb
        .select({
          id: users.id,
          email: users.email,
          fullName: profiles.fullName,
          role: profiles.role,
        })
        .from(users)
        .innerJoin(profiles, eq(profiles.id, users.id))
        .where(eq(users.email, email))
        .limit(1);

      if (!row) return null;
      return {
        id: row.id,
        email: row.email,
        name: row.fullName,
        role: row.role,
      };
    },
  }),
  ...(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET
    ? [
        Google({
          clientId: env.AUTH_GOOGLE_ID,
          clientSecret: env.AUTH_GOOGLE_SECRET,
        }),
      ]
    : []),
];

async function upsertGoogleUser(email: string, name?: string | null) {
  const normalized = email.trim().toLowerCase();
  return rawDb.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        id: users.id,
        role: profiles.role,
        fullName: profiles.fullName,
      })
      .from(users)
      .innerJoin(profiles, eq(profiles.id, users.id))
      .where(eq(users.email, normalized))
      .limit(1);

    if (existing) return existing;

    const [created] = await tx
      .insert(users)
      .values({
        email: normalized,
        passwordHash: null,
        emailVerifiedAt: new Date(),
      })
      .returning({ id: users.id });

    if (!created) throw new Error("Failed to provision OAuth user");

    const fullName = (name ?? normalized.split("@")[0] ?? "Haat Member").slice(0, 120);
    await tx.insert(profiles).values({
      id: created.id,
      fullName,
      role: "customer",
      locale: "en",
      currency: "BDT",
    });

    return { id: created.id, role: "customer" as const, fullName };
  });
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: getValidatedAuthSecret(),
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7,
  },
  providers,
  callbacks: {
    async signIn({ account, profile, user }) {
      if (account?.provider === "google") {
        const emailVerified = Boolean(
          (profile as { email_verified?: boolean } | undefined)?.email_verified
        );
        if (!emailVerified || !user.email) return false;
        const dbUser = await upsertGoogleUser(user.email, user.name);
        user.id = dbUser.id;
        user.role = dbUser.role;
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user?.id) {
        token.uid = user.id;
        token.role = user.role ?? "customer";
        token.roleCheckedAt = Date.now();
        return token;
      }

      // Periodically refresh role from DB so demotions/suspensions take effect promptly (P1-6)
      const lastChecked = typeof token.roleCheckedAt === "number" ? token.roleCheckedAt : 0;
      if (
        typeof token.uid === "string" &&
        Date.now() - lastChecked > ROLE_REFRESH_INTERVAL_MS
      ) {
        try {
          const [fresh] = await rawDb
            .select({ role: profiles.role })
            .from(profiles)
            .where(eq(profiles.id, token.uid))
            .limit(1);
          if (fresh) {
            token.role = fresh.role;
          }
          token.roleCheckedAt = Date.now();
        } catch {
          // Keep existing token claim if DB temporarily unreachable
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user && typeof token.uid === "string") {
        session.user.id = token.uid;
        session.user.role = isHaatRole(token.role) ? token.role : "customer";
      }
      return session;
    },
  },
});
