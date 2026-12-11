
/* CAD-194: 画面デザインの切り替え（標準／黒×金）。保存は新規キー gosei-theme-v1 のみ。
   既定は「標準」。選んだ見た目は次に開いた時もそのまま（<body> 直後の先行適用と対になる）。 */
const THEME_KEY194 = "gosei-theme-v1";
/* CAD-822（翔伍 11/30「色切り替え黒金いらない。代わりにシンプル。万人受けするような」「ボタンの背景とかも全部白のシンプル」）：色は［標準］（木目・フェルト）と［シンプル］（白・細い灰色の線）の2つ。前に黒金を選んでいた人は標準に戻る */
/* CAD-823：翔伍「シンプルだけにして」「色のボタンも消して」→ 色はシンプルだけ（切り替えなし） */
function themeNow194(){ return "simple"; }
function applyTheme194(){ document.body.classList.remove("gold"); document.body.classList.add("simple822"); }
function setTheme194(t){ try { localStorage.setItem(THEME_KEY194, t === "simple" ? "simple" : "std"); } catch(e){} applyTheme194(); }
applyTheme194();
