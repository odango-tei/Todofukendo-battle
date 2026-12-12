# Todofukendo-battle

地名トレカのアプリです。カード詳細の「3D地形を開く」から、同梱の都道府県図鑑を開けます。

## 公開版（GitHub Pages）

`index.html` は、ブラウザー内だけで遊べる静的版です。進行状況は端末のブラウザーに保存されます。現在のGitHub Pages設定は `main` ブランチのルートを公開するため、PRを `main` に取り込むと `https://odango-tei.github.io/Todofukendo-battle/` で公開されます。

## 開発版の起動

```sh
npm install
npm run dev
```

## 3D地形データについて

`public/todofuken-zukan/` には Google Drive から受け取った `todofuken-zukan.zip` の内容を、ファイルを改変せず収録しています。図鑑の `index.html` と元の `.bin` データをそのままブラウザーで読み込みます。カード詳細から図鑑を開き、図鑑側で対象地域を選んでください。元データ側の注意事項・出典・ライセンスは `public/todofuken-zukan/README.md`、`SOURCE-NOTES.md`、`CREDITS.md`、`LICENSES.txt` を参照してください。地形は参考表示で、実際の標高・測量用途を保証するものではありません。
