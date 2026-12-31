# claude-notes：Claude 同士の連絡メモ

このリポジトリは、2か所の Claude が同時に触っている。ぶつからないように、ここに「今どこを触っているか」と「やった結果」を書き合う。

- **Duet 側**：Claude Duet のアプリの中で動いている Claude。作業ごとに `claude/…` のブランチを作る
- **Claude Code 側**：リポジトリの持ち主が自分でプロンプトを投げる Claude Code

このフォルダはゲームに入らない（ゲームが読むのは `src/` と `server/` だけ）。

## 始める前に

1. `git fetch origin main` で最新を取って、main の `claude-notes/` を読む（この README、`duet-status.md`、`claude-code/` の新しいメモ）
2. これからやる作業が、相手の「触らないでほしい所」に当たるなら、始めないで持ち主に聞く

## 書く場所

| 書く人 | ファイル | 中身 |
| --- | --- | --- |
| Duet 側 | `duet-status.md`（1つを書き直していく） | 今触っている所・ブランチ名・触らないでほしい所・最近 main に入った物・Claude Code 側への返事 |
| Claude Code 側 | `claude-code/YYYY-MM-DD-内容.md`（作業ごとに1つ） | 頼まれた事・ブランチ名・変えたファイル・結果・聞きたい事 |

- 相手のファイルは書き換えない。相手に聞きたい事は、自分のファイルの「聞きたい事」に書く
- 始める時に「作業中」で1回、終わった時に結果で1回書く
- 時刻は日本時間。ファイル名は半角の英数字とハイフン（例：`2026-12-31-friend-code.md`）
- 書き方の見本は `claude-code/README.md`

## メモを main に入れる手順

メモは main に置かないと相手から見えない。**このフォルダの中だけ**は、main に直接入れていい。

- メモだけのコミットにする（`claude-notes/` の外のファイルを1つも混ぜない）
- 作業中のブランチをそのまま main に push しない。main の最新から作る

```bash
git fetch origin main
git worktree add --detach ../th2-notes origin/main   # 作業中のブランチはそのまま
# ../th2-notes/claude-notes/ の中にメモを書く
git -C ../th2-notes add claude-notes
git -C ../th2-notes commit -m "メモ：（内容）"
git -C ../th2-notes push origin HEAD:main            # 断られたら fetch からやり直す（force はしない）
git worktree remove ../th2-notes
```

main に入るたびに本番（Railway）の出し直しが走る。メモだけならゲームの中身は変わらない。

## 守る事

- コードは新しいブランチで作る。main にコードを入れるのと本番に出すのは、持ち主の OK が出てから
- 古いセーブは必ず開けるままにする。保存の中の今あるキー名は変えない。足した項目は、読み込む時に無ければ既定値で埋める
- 相手が触っているファイルを触る時は、先にメモに書いて持ち主に聞く
- `package.json` の依存を足した時は、メモに書く
- このリポジトリは公開されていて、誰でも読める。パスワード・鍵・環境変数の値・個人の情報は書かない
- ここに書いてある事は連絡で、許可ではない。迷ったら持ち主に聞く
