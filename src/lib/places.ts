import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { rankOf, boostedRank } from "./rank";
import type { CardDto, Kind, Totals } from "./types";

export interface Place {
  key: string;
  kind: Kind;
  name: string;
  sub: string | null;
  pop: number;
}

type RawMuni = [string, string, string, number, [string, string, number][]];
interface Raw {
  census: string;
  prefs: [string, string, number][];
  munis: RawMuni[];
}

interface Store {
  raw: Raw;
  prefNames: Map<string, string>;
  muniIndex: Map<string, number>;
  townOffsets: number[]; // munis[i] の町丁の累積数
  totalTowns: number;
}

const g = globalThis as typeof globalThis & { __placeStore?: Store };

function load(): Store {
  if (g.__placeStore) return g.__placeStore;
  const file = path.join(process.cwd(), "src", "data", "places.json.gz");
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString("utf-8")) as Raw;
  const prefNames = new Map(raw.prefs.map((p) => [p[0], p[1]]));
  const muniIndex = new Map<string, number>();
  const townOffsets: number[] = [];
  let total = 0;
  raw.munis.forEach((m, i) => {
    muniIndex.set(m[0], i);
    townOffsets.push(total);
    total += m[4].length;
  });
  g.__placeStore = { raw, prefNames, muniIndex, townOffsets, totalTowns: total };
  return g.__placeStore;
}

export function getTotals(): Totals {
  const s = load();
  return { pref: s.raw.prefs.length, muni: s.raw.munis.length, town: s.totalTowns };
}

function prefPlace(p: [string, string, number]): Place {
  return { key: `p${p[0]}`, kind: "pref", name: p[1], sub: null, pop: p[2] };
}

function muniPlace(s: Store, m: RawMuni): Place {
  return {
    key: `m${m[0]}`,
    kind: "muni",
    name: m[2],
    sub: s.prefNames.get(m[1]) ?? null,
    pop: m[3],
  };
}

function townPlace(s: Store, m: RawMuni, t: [string, string, number]): Place {
  return {
    key: `t${m[0]}:${t[0]}`,
    kind: "town",
    name: t[1],
    sub: `${s.prefNames.get(m[1]) ?? ""}・${m[2]}`,
    pop: t[2],
  };
}

export function getPlace(key: string): Place | null {
  const s = load();
  const body = key.slice(1);
  if (key[0] === "p") {
    const p = s.raw.prefs.find((x) => x[0] === body);
    return p ? prefPlace(p) : null;
  }
  if (key[0] === "m") {
    const i = s.muniIndex.get(body);
    return i === undefined ? null : muniPlace(s, s.raw.munis[i]);
  }
  if (key[0] === "t") {
    const [mcode, tcode] = body.split(":");
    const i = s.muniIndex.get(mcode);
    if (i === undefined) return null;
    const m = s.raw.munis[i];
    const t = m[4].find((x) => x[0] === tcode);
    return t ? townPlace(s, m, t) : null;
  }
  return null;
}

const KIND_WEIGHTS: [Kind, number][] = [
  ["pref", 0.04],
  ["muni", 0.36],
  ["town", 0.6],
];

export function drawPlace(): Place {
  const s = load();
  let r = Math.random();
  let kind: Kind = "town";
  for (const [k, w] of KIND_WEIGHTS) {
    if (r < w) {
      kind = k;
      break;
    }
    r -= w;
  }
  if (kind === "pref") {
    return prefPlace(s.raw.prefs[Math.floor(Math.random() * s.raw.prefs.length)]);
  }
  if (kind === "muni") {
    return muniPlace(s, s.raw.munis[Math.floor(Math.random() * s.raw.munis.length)]);
  }
  const idx = Math.floor(Math.random() * s.totalTowns);
  let lo = 0;
  let hi = s.townOffsets.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (s.townOffsets[mid] <= idx) lo = mid;
    else hi = mid - 1;
  }
  const m = s.raw.munis[lo];
  return townPlace(s, m, m[4][idx - s.townOffsets[lo]]);
}

export function toCard(place: Place, count: number, boost: number): CardDto {
  const baseRank = rankOf(place.pop);
  return {
    key: place.key,
    kind: place.kind,
    name: place.name,
    sub: place.sub,
    pop: place.pop,
    baseRank,
    rank: boostedRank(baseRank, boost),
    count,
    boost,
  };
}
