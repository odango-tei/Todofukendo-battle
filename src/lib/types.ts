import type { Rank } from "./rank";

export type Kind = "pref" | "muni" | "town";

export const KIND_LABEL: Record<Kind, string> = {
  pref: "都道府県",
  muni: "市区町村",
  town: "町丁",
};

export interface CardDto {
  key: string;
  kind: Kind;
  name: string;
  sub: string | null;
  pop: number;
  baseRank: Rank;
  rank: Rank;
  count: number;
  boost: number;
}

export interface DrawnCard extends CardDto {
  isNew: boolean;
}

export interface Totals {
  pref: number;
  muni: number;
  town: number;
}
