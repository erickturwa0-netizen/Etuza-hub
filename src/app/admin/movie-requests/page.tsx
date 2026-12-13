import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { ensureMovieRequestSchema } from "@/lib/movie-requests";
import { redirect } from "next/navigation";
import AdminMovieRequests, { type MovieRequestRow } from "@/components/AdminMovieRequests";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function MovieRequestsPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin/movie-requests");
  const roles = await prisma.$queryRawUnsafe<{ role: string }[]>(
    `SELECT role FROM "User" WHERE id = $1 LIMIT 1`, session.userId
  ).catch(() => []);
  if ((roles[0]?.role || session.role || "").toLowerCase() !== "admin") redirect("/");
  let rows: MovieRequestRow[] = [];
  try {
    await ensureMovieRequestSchema();
    const data = await prisma.$queryRawUnsafe<any[]>(
      `SELECT id, device_id AS "deviceId", movie_title AS "movieTitle", details, status,
              admin_reply AS "adminReply", created_at AS "createdAt", replied_at AS "repliedAt"
       FROM "MovieRequest" ORDER BY created_at DESC LIMIT 300`
    );
    rows = data.map((row) => ({ ...row, createdAt: new Date(row.createdAt).toISOString(), repliedAt: row.repliedAt ? new Date(row.repliedAt).toISOString() : null }));
  } catch (error) {
    console.error("movie requests page", error);
  }
  return <AdminMovieRequests initialRequests={rows} />;
}
