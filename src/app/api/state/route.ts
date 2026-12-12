import { eq } from "drizzle-orm";
import { db } from "@/db";
import { players } from "@/db/schema";
import { getPlayerId } from "@/lib/player";

export const dynamic = "force-dynamic";

export async function GET() {
  const id = await getPlayerId();
  const [p] = await db.select().from(players).where(eq(players.id, id));
  return Response.json({ points: p?.points ?? 0, pulls: p?.pulls ?? 0 });
}
