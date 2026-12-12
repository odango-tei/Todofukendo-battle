// 令和7年国勢調査 小地域集計 第1-2表（町丁・字等）のCSVから src/data/places.json.gz を生成する
// 使い方: node scripts/build-places.mjs <CSVが入ったディレクトリ(01.csv〜47.csv)>
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const dir = process.argv[2] ?? "/tmp/census";
const dec = new TextDecoder("shift_jis");

function parseCsv(text) {
  const rows = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line) continue;
    const cells = [];
    let cur = "";
    let q = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) {
        if (c === '"') {
          if (line[i + 1] === '"') {
            cur += '"';
            i++;
          } else q = false;
        } else cur += c;
      } else if (c === '"') q = true;
      else if (c === ",") {
        cells.push(cur);
        cur = "";
      } else cur += c;
    }
    cells.push(cur);
    rows.push(cells);
  }
  return rows;
}

const num = (s) => (/^\d+$/.test(s) ? Number(s) : 0);

const prefs = [];
const munis = [];

for (let n = 1; n <= 47; n++) {
  const file = path.join(dir, String(n).padStart(2, "0") + ".csv");
  const rows = parseCsv(dec.decode(fs.readFileSync(file))).slice(4);
  const prefName = rows[0][4];
  let prefPop = 0;
  const muniMap = new Map();
  const cityAgg = new Map();

  rows.forEach((r, i) => {
    const [, mcode, tcode, level, , gun, mname, o1, o2, total] = r;
    if (level === "1") {
      const pop = num(total);
      if (pop > 0) {
        prefPop += pop;
        muniMap.set(mcode, { code: mcode, name: mname, pop, towns: [] });
        if (gun.endsWith("市") && gun !== mname) {
          const a = cityAgg.get(gun) ?? { pop: 0, code: mcode.slice(0, 3) + "00" };
          a.pop += pop;
          cityAgg.set(gun, a);
        }
      }
      return;
    }
    const lv = Number(level);
    const next = rows[i + 1];
    const isLeaf = !next || Number(next[3]) <= lv || next[1] !== mcode;
    if (!isLeaf) return;
    const pop = num(total);
    if (pop <= 0) return;
    const m = muniMap.get(mcode);
    if (!m) return;
    const name = ((o1 === "-" ? "" : o1) + (o2 === "-" ? "" : o2)).replace("（番地）", "");
    if (!name) return;
    m.towns.push([tcode, name, pop]);
  });

  prefs.push([String(n).padStart(2, "0"), prefName, prefPop]);
  for (const m of muniMap.values()) munis.push([m.code, String(n).padStart(2, "0"), m.name, m.pop, m.towns]);
  for (const [name, a] of cityAgg) munis.push([a.code, String(n).padStart(2, "0"), name, a.pop, []]);
}

const out = { census: "令和7年国勢調査（2025年10月1日）", prefs, munis };
const json = JSON.stringify(out);
fs.mkdirSync("src/data", { recursive: true });
fs.writeFileSync("src/data/places.json.gz", zlib.gzipSync(json, { level: 9 }));
const towns = munis.reduce((s, m) => s + m[4].length, 0);
console.log({ prefs: prefs.length, munis: munis.length, towns, bytes: json.length });
console.log("total pop", prefs.reduce((s, p) => s + p[2], 0));
