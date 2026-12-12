"use client";

import { useEffect, useState } from "react";
import { Pack } from "./Pack";
import { CardBack, PlaceCard } from "./PlaceCard";
import { RANKS, TEN_COST, POINTS_NEW_CARD, POINTS_PER_PACK, rankIndex } from "@/lib/rank";
import type { DrawnCard } from "@/lib/types";

interface DrawResult {
  cards: DrawnCard[];
  gained: number;
  newCount: number;
  cost: number;
  points: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function glow(rank: DrawnCard["rank"]): string {
  const i = rankIndex(rank);
  if (i >= RANKS.indexOf("SSR")) return "drop-shadow-[0_0_18px_rgba(245,158,11,0.9)]";
  if (i >= RANKS.indexOf("SR")) return "drop-shadow-[0_0_14px_rgba(244,63,94,0.7)]";
  if (i >= RANKS.indexOf("RRR")) return "drop-shadow-[0_0_10px_rgba(124,58,237,0.6)]";
  return "";
}

export function Gacha({ points, onPoints }: { points: number; onPoints: (p: number) => void }) {
  const [phase, setPhase] = useState<"idle" | "tearing" | "reveal">("idle");
  const [count, setCount] = useState<1 | 10>(1);
  const [result, setResult] = useState<DrawResult | null>(null);
  const [flipped, setFlipped] = useState<boolean[]>([]);
  const [error, setError] = useState<string | null>(null);

  const allFlipped = flipped.length > 0 && flipped.every(Boolean);

  useEffect(() => {
    if (allFlipped && result) onPoints(result.points);
  }, [allFlipped, result, onPoints]);

  async function open(n: 1 | 10) {
    if (phase !== "idle") return;
    setError(null);
    setCount(n);
    setPhase("tearing");
    try {
      const [res] = await Promise.all([
        fetch("/api/draw", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ count: n }),
        }),
        sleep(750),
      ]);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "エラーが発生しました");
      setResult(data as DrawResult);
      setFlipped(Array((data as DrawResult).cards.length).fill(false));
      setPhase("reveal");
    } catch (e) {
      setError(e instanceof Error ? e.message : "エラーが発生しました");
      setPhase("idle");
    }
  }

  function close() {
    if (result) onPoints(result.points);
    setResult(null);
    setFlipped([]);
    setPhase("idle");
  }

  function flip(i: number) {
    setFlipped((f) => f.map((v, j) => (j === i ? true : v)));
  }

  if (phase === "reveal" && result) {
    const single = result.cards.length === 1;
    return (
      <div className="mx-auto max-w-3xl">
        <div
          className={
            single
              ? "mx-auto w-64 sm:w-72"
              : "mx-auto grid max-w-2xl grid-cols-3 gap-3 sm:grid-cols-5"
          }
        >
          {result.cards.map((c, i) => (
            <button
              key={i}
              type="button"
              onClick={() => flip(i)}
              className="card-scene pop-in block aspect-[5/7] w-full text-left"
              style={{ animationDelay: `${i * 60}ms` }}
              aria-label={flipped[i] ? c.name : "カードをめくる"}
            >
              <div className={`card-flip ${flipped[i] ? "is-flipped" : ""}`}>
                <div className="face">
                  <CardBack />
                </div>
                <div className={`face face-front ${flipped[i] ? glow(c.rank) : ""}`}>
                  <PlaceCard card={c} isNew={c.isNew} />
                </div>
              </div>
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-col items-center gap-3">
          {!allFlipped ? (
            <>
              <p className="text-sm text-slate-500">{single ? "カードをタップしてめくる" : "カードをタップ、または一括でめくる"}</p>
              {!single && (
                <button
                  type="button"
                  onClick={() => setFlipped(flipped.map(() => true))}
                  className="rounded-md bg-slate-800 px-5 py-2 text-sm font-medium text-white hover:bg-slate-700"
                >
                  すべてめくる
                </button>
              )}
            </>
          ) : (
            <div className="pop-in w-full max-w-sm rounded-lg border border-slate-200 bg-white p-4 text-center">
              <div className="text-sm text-slate-500">
                {result.cards.length}枚開封 / 新規 {result.newCount}枚
              </div>
              <div className="mt-1 text-2xl font-bold text-slate-900">+{result.gained}p</div>
              <button
                type="button"
                onClick={close}
                className="mt-3 w-full rounded-md bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-700"
              >
                閉じる
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const canTen = points >= TEN_COST;
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center">
      <div className="py-6">
        <Pack
          tearing={phase === "tearing"}
          stacked={phase === "tearing" && count === 10}
          disabled={phase !== "idle"}
          onTear={() => open(1)}
        />
      </div>

      <div className="mt-4 flex w-full max-w-sm flex-col gap-3">
        <button
          type="button"
          disabled={phase !== "idle"}
          onClick={() => open(1)}
          className="rounded-md bg-slate-900 px-5 py-3 text-base font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
        >
          パックを開ける
        </button>
        <button
          type="button"
          disabled={phase !== "idle" || !canTen}
          onClick={() => open(10)}
          className="rounded-md border border-slate-900 bg-white px-5 py-3 text-base font-semibold text-slate-900 hover:bg-slate-50 disabled:border-slate-300 disabled:text-slate-400"
        >
          10連 ({TEN_COST}p)
          {!canTen && <span className="ml-2 text-xs font-normal">あと{TEN_COST - points}p</span>}
        </button>
        {error && <p className="text-center text-sm text-rose-600">{error}</p>}
      </div>

      <ul className="mt-8 space-y-1 text-center text-sm text-slate-500">
        <li>1パック開封で +{POINTS_PER_PACK}p</li>
        <li>新しいカードは さらに +{POINTS_NEW_CARD}p</li>
        <li>{TEN_COST}p で 10連</li>
      </ul>
    </div>
  );
}
