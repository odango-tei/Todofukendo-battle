import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { cards, players } from "@/db/schema";
import { getPlayerId } from "@/lib/player";
import { drawPlace, toCard } from "@/lib/places";
import { POINTS_NEW_CARD, POINTS_PER_PACK, TEN_COST } from "@/lib/rank";
import type { DrawnCard } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const id = await getPlayerId();
  const body = (await req.json().catch(() => ({}))) as { count?: number };
  const count = body.count;
  if (count !== 1 && count !== 10) {
    return Response.json({ error: "不正なリクエストです" }, { status: 400 });
  }

  const result = await db.transaction(async (tx) => {
    const [player] = await tx.select().from(players).where(eq(players.id, id)).for("update");
    if (!player) return { error: "プレイヤーが見つかりません" as const };
    const cost = count === 10 ? TEN_COST : 0;
    if (player.points < cost) return { error: "ポイントが足りません" as const };

    const drawn = Array.from({ length: count }, () => drawPlace());
    const keys = [...new Set(drawn.map((d) => d.key))];
    const existing = await tx
      .select()
      .from(cards)
      .where(and(eq(cards.playerId, id), inArray(cards.placeKey, keys)));
    const owned = new Map(existing.map((c) => [c.placeKey, { count: c.count, boost: c.boost }]));

    const added = new Map<string, number>();
    const results: DrawnCard[] = [];
    let gained = 0;
    let newCount = 0;
    for (const place of drawn) {
      const cur = owned.get(place.key);
      const isNew = !cur;
      const nextCount = (cur?.count ?? 0) + 1;
      owned.set(place.key, { count: nextCount, boost: cur?.boost ?? 0 });
      added.set(place.key, (added.get(place.key) ?? 0) + 1);
      gained += POINTS_PER_PACK + (isNew ? POINTS_NEW_CARD : 0);
      if (isNew) newCount++;
      results.push({ ...toCard(place, nextCount, cur?.boost ?? 0), isNew });
    }

    for (const [placeKey, n] of added) {
      await tx
        .insert(cards)
        .values({ playerId: id, placeKey, count: n })
        .onConflictDoUpdate({
          target: [cards.playerId, cards.placeKey],
          set: { count: sql`${cards.count} + ${n}` },
        });
    }

    const points = player.points - cost + gained;
    await tx
      .update(players)
      .set({ points, pulls: player.pulls + count })
      .where(eq(players.id, id));

    return { cards: results, gained, newCount, cost, points };
  });

  if ("error" in result) return Response.json({ error: result.error }, { status: 400 });
  return Response.json(result);
}
