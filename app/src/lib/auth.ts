import "server-only";
import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { rawDb } from "@/db/raw";
import { profiles, users } from "@/db/schema";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";
import type { HaatRole } from "@/db";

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
});

const DEMO_PERSONA_EMAILS = new Set([
  "ayesha@haat.demo",
  "karim@haat.demo",
  "admin@haat.demo",
]);

const providers = [
  Credentials({
    id: "credentials",
    name: "Email & Password",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(rawCreds) {
      const parsed = credentialsSchema.safeParse(rawCreds);
      if (!parsed.success) return null;

      const email = parsed.data.email.trim().toLowerCase();
      const [row] = await rawDb
        .select({
          id: users.id,
          email: users.email,
          passwordHash: users.passwordHash,
          fullName: profiles.fullName,
          role: profiles.role,
        })
        .from(users)
        .innerJoin(profiles, eq(profiles.id, users.id))
        .where(eq(users.email, email))
        .limit(1);

      if (!row?.passwordHash) return null;
      const valid = await bcrypt.compare(parsed.data.password, row.passwordHash);
      if (!valid) return null;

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
      if (!DEMO_PERSONA_EMAILS.has(email)) return null;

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
  ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
    ? [
        Google({
          clientId: process.env.AUTH_GOOGLE_ID,
          clientSecret: process.env.AUTH_GOOGLE_SECRET,
        }),
      ]
    : []),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET ?? "haat-local-dev-secret-change-in-production-32b",
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7,
  },
  providers,
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        token.uid = user.id;
        token.role = user.role ?? "customer";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && typeof token.uid === "string") {
        session.user.id = token.uid;
        session.user.role =
          token.role === "seller" || token.role === "admin"
            ? token.role
            : "customer";
      }
      return session;
    },
  },
});
