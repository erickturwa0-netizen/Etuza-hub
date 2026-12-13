import { prisma } from "@/lib/prisma";

export async function ensureMovieRequestSchema() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "MovieRequest" (
      id TEXT PRIMARY KEY,
      device_id TEXT NOT NULL,
      movie_title TEXT NOT NULL,
      details TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      admin_reply TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      replied_at TIMESTAMPTZ,
      read_at TIMESTAMPTZ
    )
  `);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "MovieRequest_device_read_idx" ON "MovieRequest"(device_id, read_at)`);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "MovieRequest_status_created_idx" ON "MovieRequest"(status, created_at DESC)`);
}
