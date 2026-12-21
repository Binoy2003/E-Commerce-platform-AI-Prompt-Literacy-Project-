import { NextResponse } from "next/server";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { auth } from "@/lib/auth";
import { authorizeSellerOrAdmin } from "@/lib/seller-product-schema";
import { consumeRateLimit, extractClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB
const UPLOAD_DIR =
  process.env.HAAT_UPLOAD_DIR || path.join(process.cwd(), "uploads");

function detectImageExtension(buf: Buffer): "png" | "jpg" | "webp" | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "png";
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "jpg";
  }
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

export async function POST(request: Request) {
  const session = await auth();
  const authz = authorizeSellerOrAdmin(session);
  if (!authz.ok) {
    return NextResponse.json(
      { title: authz.title, status: authz.status },
      { status: authz.status }
    );
  }

  const ip = extractClientIp(request);
  const rl = await consumeRateLimit(`seller:upload:${authz.userId}:${ip}`, 20, 60);
  if (!rl.allowed) {
    return NextResponse.json({ title: "Too many uploads" }, { status: 429 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ title: "Invalid multipart form data" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ title: "Missing image file" }, { status: 400 });
  }

  if (file.size === 0 || file.size > MAX_BYTES) {
    return NextResponse.json(
      { title: "Image must be between 1 byte and 4 MB" },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = detectImageExtension(buffer);
  if (!ext) {
    return NextResponse.json(
      { title: "Only valid PNG, JPEG, or WebP images are allowed" },
      { status: 400 }
    );
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const filename = `${crypto.randomUUID()}.${ext}`;
  const fullPath = path.join(UPLOAD_DIR, filename);
  await fs.writeFile(fullPath, buffer);

  return NextResponse.json({ url: `/api/uploads/${filename}` }, { status: 201 });
}
