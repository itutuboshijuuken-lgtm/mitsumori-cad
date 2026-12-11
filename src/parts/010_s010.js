/* CAD-319: 尺／mm 全体切替の状態と寸法の物差し。本体より前に置き、描画の時に
   いつでも使える様にする。保存は新規キー gosei-unit-v1 のみ（初期値は mm）。
   データは常に mm のままで、ここは表示だけの換算。尺はモジュール物差し
   （910mm＝3尺、1尺＝910/3mm）で「7尺5寸」の形（分まで・0の位は省く）。 */
function unit319(){ try { return localStorage.getItem("gosei-unit-v1") === "shaku" ? "shaku" : "mm"; } catch(e){ return "mm"; } }
function shakuFmt319(v){ var bun = Math.round(v * 300 / 910); if (!(bun > 0)) return "0"; var sk = Math.floor(bun / 100), sn = Math.floor((bun % 100) / 10), bu = bun % 10, s = ""; if (sk) s += sk + "尺"; if (sn) s += sn + "寸"; if (bu) s += bu + "分"; return s || "0"; }
function fmtD319(v){ return unit319() === "shaku" ? shakuFmt319(v) : fmt(v); }
function fmtDR319(v){ return unit319() === "shaku" ? shakuFmt319(Math.round(v)) : fmt(Math.round(v)); }
function dimTxtW319(t){ return String(t).replace(/[^\x00-\xff]/g, "##").length; }
