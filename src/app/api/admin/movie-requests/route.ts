import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { ensureMovieRequestSchema } from "@/lib/movie-requests";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const session = await getSession();
  if (!session) return null;
  const rows = await prisma.$queryRawUnsafe<{ role: string }[]>(
    `SELECT role FROM "User" WHERE id = $1 LIMIT 1`, session.userId
  ).catch(() => []);
  return (rows[0]?.role || session.role || "").toLowerCase() === "admin" ? session : null;
}

export async function GET() {
  try {
    if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    await ensureMovieRequestSchema();
    const requests = await prisma.$queryRawUnsafe(
      `SELECT id, device_id AS "deviceId", movie_title AS "movieTitle", details, status,
              admin_reply AS "adminReply", created_at AS "createdAt", replied_at AS "repliedAt"
       FROM "MovieRequest" ORDER BY created_at DESC LIMIT 300`
    );
    return NextResponse.json({ requests });
  } catch (error) {
    console.error("admin movie requests GET", error);
    return NextResponse.json({ error: "Imeshindikana kupakia maombi." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await req.json();
    const id = typeof body?.id === "string" ? body.id : "";
    const reply = typeof body?.reply === "string" ? body.reply.trim() : "";
    const status = typeof body?.status === "string" ? body.status : "answered";
    if (!id || reply.length > 1200 || !["pending", "answered", "rejected"].includes(status)) {
      return NextResponse.json({ error: "Taarifa si sahihi." }, { status: 400 });
    }
    await ensureMovieRequestSchema();
    const rows = await prisma.$queryRawUnsafe<{ id: string }[]>(
      `SELECT id FROM "MovieRequest" WHERE id = $1 LIMIT 1`, id
    );
    if (!rows.length) return NextResponse.json({ error: "Ombi halijapatikana." }, { status: 404 });
    await prisma.$executeRawUnsafe(
      `UPDATE "MovieRequest" SET admin_reply = $1, status = $2,
       replied_at = CASE WHEN $1::text IS NULL OR $1::text = '' THEN NULL ELSE NOW() END,
       read_at = NULL, updated_at = NOW() WHERE id = $3`,
      reply || null, status, id
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("admin movie requests PATCH", error);
    return NextResponse.json({ error: "Imeshindikana kuhifadhi jibu." }, { status: 500 });
  }
}
