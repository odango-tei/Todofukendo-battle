"use client";

import { useEffect, useMemo, useState } from "react";
import { PlaceCard, RANK_STYLE } from "./PlaceCard";
import { RANKS, nextRank, rankIndex, type Rank } from "@/lib/rank";
import { KIND_LABEL, type CardDto, type Kind, type Totals } from "@/lib/types";

type KindFilter = "all" | Kind;
type Sort = "rank" | "pop" | "dup";

const PAGE = 60;

export function Collection() {
  const [cards, setCards] = useState<CardDto[] | null>(null);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [kind, setKind] = useState<KindFilter>("all");
  const [rank, setRank] = useState<Rank | "all">("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("rank");
  const [limit, setLimit] = useState(PAGE);
  const [selected, setSelected] = useState<string | null>(null);
  const [terrainOpen, setTerrainOpen] = useState(false);
  const [fusing, setFusing] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/collection")
      .then((r) => r.json())
      .then((d: { cards: CardDto[]; totals: Totals }) => {
        if (!alive) return;
        setCards(d.cards);
        setTotals(d.totals);
      });
    return () => {
      alive = false;
    };
  }, []);

  const owned = useMemo(() => {
    const c = { pref: 0, muni: 0, town: 0 };
    for (const x of cards ?? []) c[x.kind]++;
    return c;
  }, [cards]);

  const rankCounts = useMemo(() => {
    const m = new Map<Rank, number>();
    for (const x of cards ?? []) m.set(x.rank, (m.get(x.rank) ?? 0) + 1);
    return m;
  }, [cards]);

  const filtered = useMemo(() => {
    const list = (cards ?? []).filter(
      (c) =>
        (kind === "all" || c.kind === kind) &&
        (rank === "all" || c.rank === rank) &&
        (!q || c.name.includes(q) || (c.sub ?? "").includes(q)),
    );
    list.sort((a, b) => {
      if (sort === "pop") return b.pop - a.pop;
      if (sort === "dup") return b.count - a.count || b.pop - a.pop;
      return rankIndex(b.rank) - rankIndex(a.rank) || b.pop - a.pop;
    });
    return list;
  }, [cards, kind, rank, q, sort]);

  const current = cards?.find((c) => c.key === selected) ?? null;

  async function fuse(key: string) {
    setFusing(true);
    setMsg(null);
    try {
      const res = await fetch("/api/fuse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "融合に失敗しました");
      setCards((list) => (list ?? []).map((c) => (c.key === key ? (d.card as CardDto) : c)));
      setMsg(`${(d.card as CardDto).rank} に上がりました`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "融合に失敗しました");
    } finally {
      setFusing(false);
    }
  }

  if (!cards || !totals) return <p className="py-16 text-center text-slate-500">読み込み中</p>;

  const chip = (active: boolean) =>
    `rounded-md border px-3 py-1.5 text-sm ${
      active ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
    }`;

  return (
    <div>
      <div className="mb-4 grid grid-cols-3 gap-2 text-center">
        {(["pref", "muni", "town"] as Kind[]).map((k) => (
          <div key={k} className="rounded-lg border border-slate-200 bg-white px-2 py-3">
            <div className="text-xs text-slate-500">{KIND_LABEL[k]}</div>
            <div className="text-lg font-semibold tabular-nums text-slate-900">
              {owned[k].toLocaleString()}
              <span className="text-xs font-normal text-slate-500"> / {totals[k].toLocaleString()}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {(["all", "pref", "muni", "town"] as KindFilter[]).map((k) => (
          <button
            key={k}
            type="button"
            className={chip(kind === k)}
            onClick={() => {
              setKind(k);
              setLimit(PAGE);
            }}
          >
            {k === "all" ? "すべて" : KIND_LABEL[k]}
          </button>
        ))}
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5">
        <button type="button" className={chip(rank === "all")} onClick={() => setRank("all")}>
          全ランク
        </button>
        {[...RANKS].reverse().map((r) => (
          <button
            key={r}
            type="button"
            className={chip(rank === r)}
            onClick={() => {
              setRank(r);
              setLimit(PAGE);
            }}
          >
            {r} <span className="text-xs opacity-70">{rankCounts.get(r) ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setLimit(PAGE);
          }}
          placeholder="地名で検索"
          className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
        />
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as Sort)}
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="rank">ランク順</option>
          <option value="pop">人口順</option>
          <option value="dup">枚数順</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <p className="py-16 text-center text-slate-500">
          {cards.length === 0 ? "まだカードがありません。ガチャを回してみましょう。" : "該当するカードがありません"}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {filtered.slice(0, limit).map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => {
                  setSelected(c.key);
                  setMsg(null);
                }}
                className="aspect-[5/7] w-full text-left transition-transform hover:-translate-y-1"
              >
                <PlaceCard card={c} showCount />
              </button>
            ))}
          </div>
          {filtered.length > limit && (
            <div className="mt-6 text-center">
              <button type="button" className={chip(false)} onClick={() => setLimit(limit + PAGE)}>
                さらに表示 ({filtered.length - limit})
              </button>
            </div>
          )}
        </>
      )}

      {current && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="max-h-full w-full max-w-sm overflow-y-auto rounded-xl bg-white p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto aspect-[5/7] w-56">
              <PlaceCard card={current} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-y-1 text-sm">
              <dt className="text-slate-500">所持枚数</dt>
              <dd className="text-right tabular-nums">{current.count}枚</dd>
              <dt className="text-slate-500">元のランク</dt>
              <dd className="text-right">
                <span className={`rounded px-2 py-0.5 text-xs font-bold ${RANK_STYLE[current.baseRank].badge}`}>
                  {current.baseRank}
                </span>
              </dd>
            </dl>

            <section className="mt-4 rounded-lg border border-sky-200 bg-sky-50 p-3">
              <div className="text-sm font-semibold text-slate-900">このカードの地形</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                付属の都道府県図鑑に収録された3D地形モデルを、加工せずそのまま表示します。図鑑内で地域を選択してご覧ください。
              </p>
              <button
                type="button"
                onClick={() => setTerrainOpen(true)}
                className="mt-3 w-full rounded-md bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800"
              >
                3D地形を開く
              </button>
            </section>

            {(() => {
              const next = nextRank(current.rank);
              const canFuse = !!next && current.count >= 2;
              return (
                <div className="mt-4">
                  <button
                    type="button"
                    disabled={!canFuse || fusing}
                    onClick={() => fuse(current.key)}
                    className="w-full rounded-md bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:bg-slate-200 disabled:text-slate-400"
                  >
                    {next ? `融合して ${current.rank} → ${next} にする` : "最高ランクです"}
                  </button>
                  <p className="mt-2 text-center text-xs text-slate-500">
                    {next
                      ? current.count >= 2
                        ? "同じカード1枚を消費します"
                        : "同じカードが2枚以上あると融合できます"
                      : ""}
                  </p>
                  {msg && <p className="mt-2 text-center text-sm font-medium text-slate-800">{msg}</p>}
                </div>
              );
            })()}

            <button
              type="button"
              onClick={() => setSelected(null)}
              className="mt-3 w-full rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              閉じる
            </button>
          </div>
        </div>
      )}

      {terrainOpen && current && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-slate-950" role="dialog" aria-modal="true" aria-label={`${current.name}の3D地形図鑑`}>
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/15 px-4 py-3 text-white">
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{current.name} — 3D地形図鑑</div>
              <div className="text-xs text-white/65">図鑑で対象地域を選択してください</div>
            </div>
            <button
              type="button"
              onClick={() => setTerrainOpen(false)}
              className="shrink-0 rounded-md border border-white/30 px-4 py-2 text-sm hover:bg-white/10"
            >
              図鑑を閉じる
            </button>
          </header>
          <iframe
            title="都道府県図鑑の3D地形モデル"
            src="/todofuken-zukan/index.html"
            className="min-h-0 w-full flex-1 border-0 bg-white"
            allow="fullscreen"
          />
        </div>
      )}
    </div>
  );
}
