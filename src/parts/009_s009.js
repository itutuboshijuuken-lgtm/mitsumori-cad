/* CAD-194: 画面デザイン（黒×金）の先行適用。描画前に保存済みの見た目を付ける */
try{ if (localStorage.getItem("gosei-theme-v1") === "gold") document.body.classList.add("gold"); }catch(e){}