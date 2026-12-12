import type { CSSProperties } from "react";
import type { Rank } from "@/lib/rank";
import { KIND_LABEL, type CardDto } from "@/lib/types";

interface RankStyle {
  frame: string;
  badge: string;
  band: string;
}

export const RANK_STYLE: Record<Rank, RankStyle> = {
  C: { frame: "bg-slate-300", badge: "bg-slate-200 text-slate-700", band: "bg-slate-100" },
  N: { frame: "bg-stone-400", badge: "bg-stone-300 text-stone-800", band: "bg-stone-100" },
  NR: { frame: "bg-emerald-500", badge: "bg-emerald-100 text-emerald-800", band: "bg-emerald-50" },
  R: { frame: "bg-sky-500", badge: "bg-sky-100 text-sky-800", band: "bg-sky-50" },
  RR: { frame: "bg-indigo-500", badge: "bg-indigo-100 text-indigo-800", band: "bg-indigo-50" },
  RRR: { frame: "bg-violet-600", badge: "bg-violet-100 text-violet-800", band: "bg-violet-50" },
  SR: { frame: "bg-rose-500", badge: "bg-rose-100 text-rose-800", band: "bg-rose-50" },
  SSR: { frame: "bg-amber-500", badge: "bg-amber-100 text-amber-900", band: "bg-amber-50" },
  UR: { frame: "ur-frame", badge: "bg-slate-900 text-white", band: "bg-white" },
};

function nameSize(name: string): number {
  const n = name.length;
  if (n <= 3) return 21;
  if (n <= 4) return 18;
  if (n <= 6) return 14;
  if (n <= 8) return 11;
  if (n <= 11) return 9;
  return 7.5;
}

export function PlaceCard({
  card,
  isNew,
  showCount,
}: {
  card: CardDto;
  isNew?: boolean;
  showCount?: boolean;
}) {
  const st = RANK_STYLE[card.rank];
  const style: CSSProperties = { containerType: "inline-size" };
  return (
    <div className="h-full w-full" style={style}>
    <div className={`relative h-full w-full rounded-[7cqw] p-[2.6cqw] shadow-md ${st.frame}`}>
      <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[5cqw] bg-white">
        <div className={`flex items-center justify-between px-[6cqw] py-[4cqw] ${st.band}`}>
          <span className="text-[6cqw] font-medium tracking-wide text-slate-600">{KIND_LABEL[card.kind]}</span>
          <span className={`rounded-[2cqw] px-[3.5cqw] py-[0.8cqw] text-[8cqw] font-bold leading-tight ${st.badge}`}>
            {card.rank}
          </span>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center gap-[3cqw] px-[5cqw] text-center">
          <div
            className="break-all font-bold leading-tight text-slate-900"
            style={{ fontSize: `${nameSize(card.name)}cqw` }}
          >
            {card.name}
          </div>
          {card.sub && <div className="text-[5.6cqw] leading-snug text-slate-500">{card.sub}</div>}
        </div>

        <div className={`flex items-baseline justify-between px-[6cqw] py-[4cqw] ${st.band}`}>
          <span className="text-[5.4cqw] text-slate-500">人口</span>
          <span className="text-[8cqw] font-semibold tabular-nums text-slate-800">
            {card.pop.toLocaleString("ja-JP")}
            <span className="ml-[1cqw] text-[5cqw] font-normal text-slate-500">人</span>
          </span>
        </div>

        {isNew && (
          <span className="absolute left-[5cqw] top-[16cqw] rounded-[2cqw] bg-rose-600 px-[3cqw] py-[0.8cqw] text-[6cqw] font-bold text-white">
            NEW
          </span>
        )}
        {card.boost > 0 && (
          <span className="absolute right-[5cqw] top-[18cqw] rounded-[2cqw] bg-slate-800 px-[3cqw] py-[0.8cqw] text-[5.5cqw] font-medium text-white">
            融合 {card.baseRank}→{card.rank}
          </span>
        )}
        {showCount && card.count > 1 && (
          <span className="absolute bottom-[17cqw] right-[5cqw] rounded-full bg-slate-800 px-[3.5cqw] py-[0.8cqw] text-[6.5cqw] font-semibold text-white">
            ×{card.count}
          </span>
        )}
      </div>
    </div>
    </div>
  );
}

export function CardBack() {
  return (
    <div className="h-full w-full" style={{ containerType: "inline-size" }}>
    <div className="flex h-full w-full items-center justify-center rounded-[7cqw] bg-slate-800 p-[2.6cqw] shadow-md">
      <div className="flex h-full w-full flex-col items-center justify-center rounded-[5cqw] border border-slate-500 bg-slate-900">
        <div className="text-[14cqw] font-bold tracking-widest text-white">地名</div>
        <div className="text-[14cqw] font-bold tracking-widest text-white">トレカ</div>
      </div>
    </div>
    </div>
  );
}
