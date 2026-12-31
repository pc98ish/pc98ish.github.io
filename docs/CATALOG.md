# PC98ish 標準搭載ソフトの管理手順

## 編集するファイルは1つ

[site/approved-packages.json](../site/approved-packages.json) の entries だけで
標準搭載の掲載・削除を管理する。ID は既存データや個別起動URLの識別子なので、
同じソフトの更新時は原則変えない。

- type: archive — ユーザー提供・再配布条件を確認した書庫。
  path は approved/ 以下のファイル名（大文字小文字も一致）、size は実バイト数、
  sha256 は実ファイルの64桁ハッシュ、command はDOS起動コマンド。
  permission / audioRights / source は実際に確認した情報を記載する。
- type: builtin — 既存の内蔵起動定義を使うソフト。id / title / type / group を指定する。
  group は games / bio / utility / os のいずれか。ファイルサイズやハッシュは
  必要に応じてビルドが生成する。起動定義を変更する場合のみ bundled.js を編集する。
- controls — 起動時の標準操作方式。game（Game1）、arcade（GAME2）、game2（OMF、旧設定互換）、keyboard（KEY）、
  mouse（PAD）、screen（none）のいずれか。
- orientation — landscape（横画面）または portrait（縦画面）。
  例: FLIXX は `"controls": "mouse", "orientation": "landscape"`。
  一覧の歯車で端末固有の操作設定を変更できる。同じChromeプロファイルの個別
  ホーム画面起動にもソフトIDで引き継ぐ。「標準に戻す」でJSONの標準値に戻る。
  個人設定はJSONに書き戻さない。手動登録のみのソフトには旧来の標準値を使用する。
- 削除するには entries の該当オブジェクトを削除する。publish: false は
  明示的に一時非公開にする場合だけ指定する。自動的に追加しない。
- JSON の構文、ID重複、実ファイルのハッシュ、起動確認はビルドで検査する。

Apple II の内蔵ゲーム（blocks、orbit、prism）は games/apple2 のソースから生成した140 KiBのディスクを使う。操作は GAME2。公開前に6502での起動とキー入力を確認する。

内蔵タイトルの例（登録例であり、現在の掲載一覧ではない）:

```json
{"id":"microef","title":"Micro E-Forest","type":"builtin","group":"games"}
```

内蔵起動定義のIDは microef / starchase / numberdash / freedos / basic / elks /
hello98 および上記のApple II用ID。掲載可否はこの定義ではなく、上記JSONでのみ決まる。
開発用テストは非掲載の内蔵ゲームでも動作確認に使えるように残している。
FreeDOSの起動ディスクは書庫からの起動に必要なため、FreeDOS自体を非掲載にしても
内部依存ファイルとして配信される。

## 公開の流れ

1. main ブランチの最新JSONを確認し、必要な項目だけ編集する。
2. コミット・プッシュする。GitHub Actions が検証・生成・公開を実行する。
3. [Actions](https://github.com/pc98ish/pc98ish.github.io/actions) の
   Publish PC98ish が成功してから確認する。
4. [配信中の一覧JSON](https://pc98ish.github.io/auto-library.json) と
   Chromeの表示を照合する。ソフトの追加・削除にアプリの版番号更新は不要。

生成物 auto-library.json / thumbnails.json / shortcut-games.json /
offline-assets.json / launch/ は手動編集しない。
JSON にない自動登録ソフトは一覧から消えるが、端末のセーブデータと手動登録は残る。
通信失敗時は最後に取得した一覧を使用し、それもない場合は端末に保存済みのソフトを表示する。

## 次のチャットで確認すること

- 最新の main と README のリリース履歴を確認する。
- 標準搭載の変更は site/approved-packages.json に集約する。
- ユーザーが編集した内容を保持し、別の掲載制御や無断の非公開設定を追加しない。
- 端末の保存データを消さない。
- テスト結果、コミット、公開状況、未確認事項を明示する。

## FreeDOS内の実用ソフト

FreeDOSの標準掲載は上記JSONの freedos の1項目で管理。内部の実用ソフトは site/workstation.js の workstationPackages で管理する。元の書庫を改変せず公開し、利用端末で必要なメンバーを展開する。EL_BASICはINTRO.TXTの非営利・全内容/構成不変条件、FDはFD.DOCのDOC添付・無料・改造なし条件、CALPETは作者のVector配布許可に基づく。作業データはB:、A:は起動用。元書庫と全説明書は workstation/ 以下に残る。
