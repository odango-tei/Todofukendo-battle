# 地名トレカ（サブページ配置）

このフォルダは `chimei-toreka.zip`（Google Drive 受取）の内容を、元のリポジトリ
`Todofukendo-battle` の**サブページ**として配置したものです。ルートのカードゲーム
サイトはそのまま残り、このアプリは次の URL で公開されます。

```
https://odango-tei.github.io/Todofukendo-battle/chimei-toreka/
```

## フォルダ構成

- `index.html` / `style.css` / `app.js` — アプリ本体（このフォルダがサイトルート）
- `data/` — ビルド済みデータ（`index.json` ＋ 都道府県ごとの `NN.json`）
- `src/` — 再構築用ソース（`build.py`、`seed.txt`）。本体とは独立。

## データの更新（再構築）

現在の `data/` は ZIP 内の `data/seed.txt`（収録見本）から生成した 56 件の見本です。
全国の町丁を入れる場合は、元の ZIP の構成で行ってください。

1. `src/` を元のレイアウト（`scripts/`、`data/`）に展開する。
2. `python3 src/build.py` を実行（e-Stat の `ESTAT_APP_ID` か `data/raw/*.csv` が
   あれば全国データ、なければ `seed.txt` の見本になります）。
3. 生成された `docs/data/` の内容を、このフォルダの `data/` に上書きコピーする。

## 元の ZIP との違い

- 元の ZIP は独立した GitHub Pages プロジェクトで、`.github/workflows/pages.yml` が
  `docs/` を丸ごとデプロイします。本配置ではそのワークフローは使わず、このリポジトリの
  Pages（main ブランチのルートを静的公開）のサブパスとして配信しています。
- そのため、配信ルートは `docs/` ではなく**このフォルダ直下**です。
