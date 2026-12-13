import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureMovieRequestSchema } from "@/lib/movie-requests";

export const dynamic = "force-dynamic";

const validDeviceId = (value: unknown): value is string =>
  typeof value === "string" && /^[a-f0-9-]{32,36}$/i.test(value);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const deviceId = body?.deviceId;
    const movieTitle = typeof body?.movieTitle === "string" ? body.movieTitle.trim() : "";
    const details = typeof body?.details === "string" ? body.details.trim() : "";
    if (!validDeviceId(deviceId) || movieTitle.length < 2 || movieTitle.length > 160 || details.length > 800) {
      return NextResponse.json({ error: "Taarifa za ombi si sahihi." }, { status: 400 });
    }
    await ensureMovieRequestSchema();
    const recent = await prisma.$queryRawUnsafe<{ count: bigint }[]>(
      `SELECT COUNT(*)::bigint AS count FROM "MovieRequest" WHERE device_id = $1 AND created_at > NOW() - INTERVAL '1 hour'`,
      deviceId
    );
    if (Number(recent[0]?.count || 0) >= 5) {
      return NextResponse.json({ error: "Umetuma maombi mengi. Jaribu tena baadae." }, { status: 429 });
    }
    const id = randomUUID();
    await prisma.$executeRawUnsafe(
      `INSERT INTO "MovieRequest" (id, device_id, movie_title, details) VALUES ($1, $2, $3, $4)`,
      id, deviceId, movieTitle, details || null
    );
    return NextResponse.json({ ok: true, requestId: id, message: "Ombi lako limepokelewa." });
  } catch (error) {
    console.error("mobile movie request POST", error);
    return NextResponse.json({ error: "Imeshindikana kutuma ombi kwa sasa." }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const deviceId = url.searchParams.get("deviceId");
    if (!validDeviceId(deviceId)) return NextResponse.json({ error: "Device haijatambulika." }, { status: 400 });
    await ensureMovieRequestSchema();
    const replies = await prisma.$queryRawUnsafe(
      `SELECT id, movie_title AS "movieTitle", admin_reply AS "adminReply", replied_at AS "repliedAt"
       FROM "MovieRequest" WHERE device_id = $1 AND admin_reply IS NOT NULL AND read_at IS NULL
       ORDER BY replied_at ASC LIMIT 20`,
      deviceId
    );
    return NextResponse.json({ replies });
  } catch (error) {
    console.error("mobile movie request GET", error);
    return NextResponse.json({ error: "Imeshindikana kupata majibu." }, { status: 500 });
  }
}
