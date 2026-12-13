# 地名トレカ
## 公開手順
1. 公開リポジトリの main に、このフォルダの中身をすべて置く（`.github` も必要）。
2. Settings → Pages → Source を「GitHub Actions」にする。
3. Actions の build-and-deploy を実行する。47都道府県の境界データを自動で取得するため、時間がかかる。ログの最後に町丁・字等の収録件数が出る。

アプリIDは不要。人口は境界データの調査年（2025年版がなければ2020年）になる。
2025年の人口に置き換えるには、Secrets に `ESTAT_APP_ID` を登録するか、2025年の小地域CSVを `data/raw/` に置く。名前が一致した地域だけ置き換わる。
自動取得に失敗する場合は、都道府県ごとのShapefile(緯度経度)のzipを `data/boundary/01.zip`〜`47.zip` として置く。
