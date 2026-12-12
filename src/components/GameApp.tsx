"use client";

import { useCallback, useEffect, useState } from "react";
import { Collection } from "./Collection";
import { Gacha } from "./Gacha";
import { TEN_COST } from "@/lib/rank";

export function GameApp() {
  const [tab, setTab] = useState<"gacha" | "collection">("gacha");
  const [points, setPoints] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/state")
      .then((r) => r.json())
      .then((d: { points: number }) => setPoints(d.points));
  }, []);

  const onPoints = useCallback((p: number) => setPoints(p), []);
  const pts = points ?? 0;
  const pct = Math.min(100, (pts / TEN_COST) * 100);

  const tabCls = (active: boolean) =>
    `flex-1 border-b-2 px-4 py-3 text-sm font-semibold ${
      active ? "border-slate-900 text-slate-900" : "border-transparent text-slate-400 hover:text-slate-600"
    }`;

  return (
    <div className="mx-auto min-h-screen max-w-4xl px-4 pb-16">
      <header className="pt-6">
        <div className="flex items-end justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-wide text-slate-900">地名トレカ</h1>
          <div className="text-right">
            <div className="text-xs text-slate-500">ポイント</div>
            <div className="text-2xl font-bold tabular-nums text-slate-900">
              {points === null ? "-" : pts.toLocaleString()}
              <span className="text-sm font-normal text-slate-500"> p</span>
            </div>
          </div>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full bg-slate-800 transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-1 text-right text-xs text-slate-500">
          {pts >= TEN_COST ? "10連できます" : `10連まであと ${TEN_COST - pts}p`}
        </div>
      </header>

      <nav className="mt-4 flex border-b border-slate-200">
        <button type="button" className={tabCls(tab === "gacha")} onClick={() => setTab("gacha")}>
          ガチャ
        </button>
        <button type="button" className={tabCls(tab === "collection")} onClick={() => setTab("collection")}>
          コレクション
        </button>
      </nav>

      <main className="pt-6">
        {tab === "gacha" ? <Gacha points={pts} onPoints={onPoints} /> : <Collection />}
      </main>

      <footer className="mt-12 text-center text-xs text-slate-400">
        人口は令和7年国勢調査（2025年10月1日現在）。町丁は小地域集計の町丁・字等別人口。
      </footer>
    </div>
  );
}
