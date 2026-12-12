import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { cards } from "@/db/schema";
import { getPlayerId } from "@/lib/player";
import { getPlace, toCard } from "@/lib/places";
import { RANKS, rankIndex, rankOf } from "@/lib/rank";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const id = await getPlayerId();
  const body = (await req.json().catch(() => ({}))) as { key?: string };
  const key = body.key;
  if (!key) return Response.json({ error: "不正なリクエストです" }, { status: 400 });
  const place = getPlace(key);
  if (!place) return Response.json({ error: "カードが見つかりません" }, { status: 404 });

  const result = await db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(cards)
      .where(and(eq(cards.playerId, id), eq(cards.placeKey, key)))
      .for("update");
    if (!row) return { error: "カードを持っていません" };
    if (row.count < 2) return { error: "融合には同じカードが2枚必要です" };
    if (rankIndex(rankOf(place.pop)) + row.boost >= RANKS.length - 1) {
      return { error: "これ以上ランクを上げられません" };
    }
    const [updated] = await tx
      .update(cards)
      .set({ count: row.count - 1, boost: row.boost + 1 })
      .where(and(eq(cards.playerId, id), eq(cards.placeKey, key)))
      .returning();
    return { card: toCard(place, updated.count, updated.boost) };
  });

  if ("error" in result) return Response.json({ error: result.error }, { status: 400 });
  return Response.json(result);
}
