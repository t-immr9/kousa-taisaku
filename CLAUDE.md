# kousa-taisaku(考査対策)

公開用の HTML だけを置くリポジトリ。作るための元ファイルはここには置いていない。
push は先生が GitHub Desktop で行う(push するとすぐ生徒の画面に出る)。

## 解き方スライド(2学期期末)
| 科目 | 公開ファイル | 元ファイル | 組み立て方 |
|---|---|---|---|
| 数学Ⅰ | suu1/06_2gakki_kimatsu_slide.html | Documents\kousa-slides\ | `npm run all` → できた HTML を suu1/ にコピー |
| 数学Ⅱ | suu2/06_2gakki_kimatsu_slide.html | Documents\kousa-slides\suu2\ | `npm run check` → 出力確認.html を先生が確認してから suu2/ にコピー |
| 数学A | suuA/06_2gakki_kimatsu_slide.html | Documents\kousa-slides\suuA\ | `npm run build`(公開ファイルを直接上書き) |

## 解き方スライド(学年末)
| 科目 | 公開ファイル | 元ファイル | 組み立て方 |
|---|---|---|---|
| 数学A | suuA/07_gakunenmatsu_slide.html | Documents\kousa-slides\suuA\(slidesA_gakunen.js・confA_gakunen.js) | `npm run build:gakunen`(公開ファイルを直接上書き。2学期期末の `npm run build` とは別) |

- 保存キーは `suuA-gakunen-all-pos`。
- URL の最後に `#kataA`〜`#kataL` を付けると、その型の最初のスライドが開く(`#p番号` も使える)。目印の一覧は kousa-slides\suuA\CLAUDE.md。

## 注意
- 数学Ⅱ・数学Aの build.js は、数学Ⅰの公開版(suu1/06_2gakki_kimatsu_slide.html)から
  CSS と操作のスクリプトを取り込む。数学Ⅰを作り直すと、数学Ⅱ・Aを次に組み立てたときにも変わる。
- 保存キー(suu1/suu2/suuA-kimatsu2-all-pos)は変えない。ファイル名も変えない(ポータルが直接リンクしている)。
- 拡大機能(11/27)は3科目とも公開版に入っている。元ファイルから組み立て直したあとも残っているか確かめる。
