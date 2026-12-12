// Extract the complete place-name roster embedded in the original terrain pack.
// The source binary is read-only and remains byte-for-byte unchanged.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const root = process.cwd();
const html = fs.readFileSync(path.join(root, "public/todofuken-zukan/index.html"), "utf8");
const manifestMatch = html.match(/<script id="gh-manifest" type="application\/json">([\s\S]*?)<\/script>/);
if (!manifestMatch) throw new Error("Terrain manifest not found");
const manifest = JSON.parse(manifestMatch[1]);
const entry = manifest.entries.index;
const pack = fs.readFileSync(path.join(root, "public/todofuken-zukan", entry.file));
const indexJson = zlib.gunzipSync(pack.subarray(entry.offset, entry.offset + entry.bytes));
const source = JSON.parse(indexJson.toString("utf8"));
if (!Array.isArray(source.cities) || !Array.isArray(source.rows)) throw new Error("Invalid terrain index");
const roster = {
  v: 1,
  cities: source.cities,
  rows: source.rows,
};
const output = path.join(root, "public/terrain-roster.json.gz");
fs.writeFileSync(output, zlib.gzipSync(JSON.stringify(roster), { level: 9 }));
console.log(`Wrote ${output}: ${source.cities.length} municipalities, ${source.rows.length} town/area names, ${fs.statSync(output).size} bytes`);
