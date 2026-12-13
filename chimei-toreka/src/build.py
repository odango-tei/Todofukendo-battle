"""人口データを docs/data/ に変換する。優先順: e-Stat API → data/raw/*.csv → data/seed.txt"""
import csv, io, json, os, re, sys, time, pathlib, urllib.parse, urllib.request
ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/data"
MIN = [0, 1000, 5000, 10000, 50000, 100000, 250000, 500000, 1500000]
PREFS = "北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県".split()

def num(s):
    s = str(s).replace(",", "").strip()
    return int(s) if s.isdigit() else 0

def assemble(pref, munis, towns):
    """munis: {市区町村: 人口}, towns: [(市区町村, 町丁, 人口)]"""
    cities = {}
    for m, p in munis.items():
        g = re.match(r"^(.+?市).+区$", m)
        if g: cities[g[1]] = cities.get(g[1], 0) + p
    total = sum(p for m, p in munis.items() if m not in cities)
    for c, p in cities.items(): munis.setdefault(c, p)
    return [["", "", total]] + [[m, "", p] for m, p in munis.items()] + [list(t) for t in towns]

def api(method, app_id, **q):
    url = f"https://api.e-stat.go.jp/rest/3.0/app/json/{method}?" + urllib.parse.urlencode(dict(appId=app_id, **q))
    for i in range(3):
        try:
            with urllib.request.urlopen(url, timeout=120) as r: return json.load(r)
        except Exception as e:
            err = type(e).__name__; time.sleep(5 * (i + 1))
    sys.exit(f"e-Stat APIに接続できません: {method} {err}")

def as_list(x): return x if isinstance(x, list) else [x]

def from_api(app_id):
    res = api("getStatsList", app_id, statsCode="00200521", searchKind=2, surveyYears="2025", limit=10000)
    tables = {}
    for t in as_list(res["GET_STATS_LIST"].get("DATALIST_INF", {}).get("TABLE_INF", [])):
        text = json.dumps(t, ensure_ascii=False)
        title = t["TITLE"]["$"] if isinstance(t["TITLE"], dict) else t["TITLE"]
        if "男女別人口" not in title or "町丁" not in title: continue
        for name in PREFS:
            if name in text: tables.setdefault(name, t["@id"])
    if len(tables) < 47:
        sys.exit(f"2025年小地域の表が{len(tables)}県分しか見つかりません。data/raw にCSVを置いてください。")
    out = {}
    for pref, sid in tables.items():
        values, start, classes = [], 1, None
        while start:
            d = api("getStatsData", app_id, statsDataId=sid, startPosition=start)["GET_STATS_DATA"]["STATISTICAL_DATA"]
            classes = classes or {c["@id"]: as_list(c["CLASS"]) for c in as_list(d["CLASS_INF"]["CLASS_OBJ"])}
            values += as_list(d["DATA_INF"]["VALUE"])
            start = d["RESULT_INF"].get("NEXT_KEY")
        pick = {}
        for k, cl in classes.items():
            if k == "area": continue
            hit = [c for c in cl if re.search(r"^総数|人口総数|総人口", c["@name"])]
            pick["@" + k] = (hit or cl)[0]["@code"]
        pop = {v["@area"]: num(v["$"]) for v in values if all(v.get(k, c) == c for k, c in pick.items())}
        names = {c["@code"]: c["@name"].replace(" ", "").replace("　", "") for c in classes["area"]}
        codes = sorted(names)
        parents = {a for a, b in zip(codes, codes[1:]) if b.startswith(a)}
        munis = {names[c]: pop[c] for c in codes if len(c) == 5 and pop.get(c) and not c.endswith("000")}
        towns = []
        for c in codes:
            if len(c) > 5 and c not in parents and pop.get(c) and c[:5] in names:
                city = names[c[:5]]; town = names[c]
                town = town.removeprefix(city).removeprefix(re.sub(r"^.+?市(?=.+区$)", "", city))
                towns.append((city, town, pop[c]))
        out[pref] = assemble(pref, munis, towns)
        print(pref, len(out[pref]))
    return out, "令和7年国勢調査 小地域集計（e-Stat API）"

def from_csv(files):
    out = {}
    for f in files:
        raw = f.read_bytes()
        try: text = raw.decode("utf-8-sig")
        except UnicodeDecodeError: text = raw.decode("cp932")
        rows = [[c.strip() for c in r] for r in csv.reader(io.StringIO(text))]
        h = next((i for i, r in enumerate(rows) if any("市区町村名" in c for c in r)), None)
        if h is None: sys.exit(f"{f.name}: 見出し行（市区町村名）がありません")
        head = rows[max(0, h - 4):h + 5]
        def col(p):
            return next((i for r in head for i, c in enumerate(r) if re.search(p, re.sub(r"\s", "", c))), None)
        P, C, O, A, T = col("都道府県名"), col("市区町村名"), col("大字・町名|町丁字名"), col("字・丁目名"), col("^(人口)?総数|人口総数")
        if None in (P, C, O, A, T): sys.exit(f"{f.name}: 必要な列がありません")
        recs = [(r[P], r[C], r[O].strip("-"), r[A].strip("-"), num(r[T])) for r in rows[h + 1:] if len(r) > max(P, C, O, A, T) and r[P] in PREFS]
        parents = {r[:3] for r in recs if r[3]}
        for pref in {r[0] for r in recs}:
            mine = [r for r in recs if r[0] == pref]
            munis = {r[1]: r[4] for r in mine if r[1] and not r[2] and not r[3] and r[4]}
            towns = [(r[1], r[2] + r[3], r[4]) for r in mine if r[2] and r[4] and (r[3] or r[:3] not in parents)]
            out[pref] = assemble(pref, munis, towns)
    return out, "令和7年国勢調査 小地域集計（CSV）"

def from_seed():
    out = {}
    for line in (ROOT / "data/seed.txt").read_text(encoding="utf-8").split():
        pref, city, pop = line.split(",")
        out.setdefault(pref, []).append([city, "", int(pop)])
    return out, "収録見本（一部のみ。滋賀県の町と神奈川県の市区は速報値）"

def main():
    app_id = os.environ.get("ESTAT_APP_ID")
    files = sorted((ROOT / "data/raw").glob("*.csv"))
    data, source = from_api(app_id) if app_id else from_csv(files) if files else from_seed()
    if not data: sys.exit("データが0件です")
    OUT.mkdir(parents=True, exist_ok=True)
    index = {"source": source, "prefs": []}
    for pref, cards in data.items():
        code = f"{PREFS.index(pref) + 1:02d}"
        counts = [0] * 9
        for c in cards: counts[sum(c[2] >= m for m in MIN) - 1] += 1
        index["prefs"].append({"code": code, "name": pref, "n": counts})
        (OUT / f"{code}.json").write_text(json.dumps(cards, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (OUT / "index.json").write_text(json.dumps(index, ensure_ascii=False), encoding="utf-8")
    print(source, sum(sum(p["n"]) for p in index["prefs"]), "件")

if __name__ == "__main__": main()
