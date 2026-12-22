# kousa-taisaku(考査対策)

公開用の HTML を置くリポジトリ。解き方スライドを作るための元ファイルはここには置いていない。自己診断(shindan/)だけは、データ・テスト・仕様書もここにある。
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

## 自己診断(shindan)
生徒が考査対策プリントの○×をマスに写すと、弱い型が分かり、その型の類題を解けるページ。1考査1ページ。

| 科目・考査 | 公開ファイル | データファイル | 解き方スライド |
|---|---|---|---|
| 数学A 学年末 | shindan/3A-gakunenmatsu.html | shindan/3A-gakunenmatsu.data.js | suuA/07_gakunenmatsu_slide.html |

- 画面と動きは shindan/common/shindan.js・shindan.css(全科目で共通)。マスと型の対応・類題の作り方・ヒントの文・出さない数値は、考査ごとのデータファイルに書く。
- KaTeX は shindan/common/katex/(daily-math から写したもの)。キーの並びと式の表示は毎日3分数学に合わせている。
- 解き方スライドのファイル名は、データファイルの SLIDE_FILE の1か所だけ。リンクはスライドの目印(#kataA〜#kataL)で開く。
- 保存キーは shindan:3A-R8-gakunenmatsu(変えない)。名前・番号は保存しない。
- 類題には、プリントの数値と、解き方スライドの知識スライドの例の数値を出さない(データファイルの PRINT・EXAMPLE。テストにも同じ一覧がある)。
- テスト: このフォルダで node shindan/tests/3A-gakunenmatsu.test.js(NG 0 を確かめる)。データか common を変えたら必ず実行する。
- 仕様は shindan/自己診断_数学A学年末_仕様.md。型B・G・H の数値の条件は 2026-12-21 に広げた(B: g 2〜9・m, n 2〜6・最小公倍数 120 以下、G: 素数は 2〜19・n 3000 以下、H: a 2〜7・b 2〜9)。
- 数学Ⅰ・Ⅱの学年末を足すときは、データファイルとテストを1組ずつ足す。common を変えたら、全科目のテストを実行する。
- ポータル(quiz-portal)には、3年の「テスト対策」にカード「学年末対策 自己診断」がある(2026-12-21 追加。quiz-portal/index.html の APPS。`e: "学年末"`・`b: "2026-fuyu"` で、冬休みが始まると出る)。ファイル名を変えるとリンクが切れる。

## 注意
- 数学Ⅱ・数学Aの build.js は、数学Ⅰの公開版(suu1/06_2gakki_kimatsu_slide.html)から
  CSS と操作のスクリプトを取り込む。数学Ⅰを作り直すと、数学Ⅱ・Aを次に組み立てたときにも変わる。
- 保存キー(suu1/suu2/suuA-kimatsu2-all-pos)は変えない。ファイル名も変えない(ポータルが直接リンクしている)。
- 拡大機能(11/27)は3科目とも公開版に入っている。元ファイルから組み立て直したあとも残っているか確かめる。
