"use client";

import { useRef, useState } from "react";

export function Pack({
  tearing,
  disabled,
  stacked,
  onTear,
}: {
  tearing: boolean;
  disabled?: boolean;
  stacked?: boolean;
  onTear: () => void;
}) {
  const [drag, setDrag] = useState(0);
  const [active, setActive] = useState(false);
  const startX = useRef<number | null>(null);
  const p = tearing ? 1 : drag;

  function down(e: React.PointerEvent<HTMLDivElement>) {
    if (disabled || tearing) return;
    startX.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
    setActive(true);
  }
  function move(e: React.PointerEvent<HTMLDivElement>) {
    if (startX.current === null) return;
    setDrag(Math.min(1, Math.abs(e.clientX - startX.current) / 150));
  }
  function up() {
    if (startX.current === null) return;
    startX.current = null;
    setActive(false);
    if (drag >= 0.85) {
      setDrag(1);
      onTear();
    } else setDrag(0);
  }

  const smooth = active ? "" : "transition-transform duration-500 ease-out";

  return (
    <div className="relative mx-auto h-80 w-56 select-none">
      {stacked && (
        <>
          <div className="absolute inset-0 translate-x-3 translate-y-3 rounded-md bg-slate-300" />
          <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-md bg-slate-400" />
        </>
      )}
      <div className={`absolute inset-0 ${tearing || active ? "" : "pack-float"}`}>
        {/* 本体 */}
        <div
          className="absolute inset-x-0 bottom-0 top-9 overflow-hidden bg-gradient-to-b from-slate-700 to-slate-900 shadow-xl"
          style={{
            clipPath:
              "polygon(0 6px, 4% 0, 8% 6px, 12% 0, 16% 6px, 20% 0, 24% 6px, 28% 0, 32% 6px, 36% 0, 40% 6px, 44% 0, 48% 6px, 52% 0, 56% 6px, 60% 0, 64% 6px, 68% 0, 72% 6px, 76% 0, 80% 6px, 84% 0, 88% 6px, 92% 0, 96% 6px, 100% 0, 100% 100%, 0 100%)",
          }}
        >
          <div className="shine relative h-full w-full">
            <div className="flex h-full flex-col items-center justify-center gap-2 text-white">
              <div className="text-4xl font-bold tracking-widest">地名</div>
              <div className="text-4xl font-bold tracking-widest">トレカ</div>
              <div className="mt-3 h-px w-24 bg-white/40" />
              <div className="text-xs tracking-wider text-white/70">令和7年国勢調査</div>
              {stacked && <div className="mt-2 rounded bg-white/15 px-3 py-1 text-sm">10連</div>}
            </div>
          </div>
        </div>
        {/* 切り取られる上部 */}
        <div
          className={`absolute inset-x-0 top-0 h-12 origin-bottom-right overflow-hidden bg-gradient-to-b from-slate-500 to-slate-700 ${smooth} ${
            disabled ? "" : "cursor-grab touch-none"
          }`}
          style={{
            transform: `translate(${p * 90}px, ${-p * 40}px) rotate(${p * 22}deg)`,
            clipPath:
              "polygon(0 0, 100% 0, 100% calc(100% - 6px), 96% 100%, 92% calc(100% - 6px), 88% 100%, 84% calc(100% - 6px), 80% 100%, 76% calc(100% - 6px), 72% 100%, 68% calc(100% - 6px), 64% 100%, 60% calc(100% - 6px), 56% 100%, 52% calc(100% - 6px), 48% 100%, 44% calc(100% - 6px), 40% 100%, 36% calc(100% - 6px), 32% 100%, 28% calc(100% - 6px), 24% 100%, 20% calc(100% - 6px), 16% 100%, 12% calc(100% - 6px), 8% 100%, 4% calc(100% - 6px), 0 100%)",
          }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          <div className="flex h-full items-center justify-center text-xs tracking-widest text-white/80">
            {disabled ? "" : "横になぞって開封"}
          </div>
        </div>
      </div>
    </div>
  );
}
