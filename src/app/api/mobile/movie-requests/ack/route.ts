import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureMovieRequestSchema } from "@/lib/movie-requests";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const deviceId = body?.deviceId;
    const ids = Array.isArray(body?.requestIds) ? body.requestIds.filter((id: unknown) => typeof id === "string").slice(0, 20) : [];
    if (typeof deviceId !== "string" || !/^[a-f0-9-]{32,36}$/i.test(deviceId) || !ids.length) {
      return NextResponse.json({ error: "Taarifa si sahihi." }, { status: 400 });
    }
    await ensureMovieRequestSchema();
    for (const id of ids) {
      await prisma.$executeRawUnsafe(
        `UPDATE "MovieRequest" SET read_at = NOW(), updated_at = NOW() WHERE device_id = $1 AND id = $2`,
        deviceId, id
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("movie request ack", error);
    return NextResponse.json({ error: "Imeshindikana kuthibitisha notification." }, { status: 500 });
  }
}
