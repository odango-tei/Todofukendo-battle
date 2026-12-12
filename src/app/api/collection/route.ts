import { eq } from "drizzle-orm";
import { db } from "@/db";
import { cards, players } from "@/db/schema";
import { getPlayerId } from "@/lib/player";
import { getPlace, getTotals, toCard } from "@/lib/places";
import type { CardDto } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const id = await getPlayerId();
  const [p] = await db.select().from(players).where(eq(players.id, id));
  const rows = await db.select().from(cards).where(eq(cards.playerId, id));
  const list: CardDto[] = [];
  for (const r of rows) {
    const place = getPlace(r.placeKey);
    if (place) list.push(toCard(place, r.count, r.boost));
  }
  return Response.json({ points: p?.points ?? 0, cards: list, totals: getTotals() });
}
