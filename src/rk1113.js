// @block rk1113
/* ===== CAD-1113（翔伍 12/14「リフォームこそ継手とか出んと」「いりそうなのは表示せんとよ」）=====
   リフォームの図面集に K-02「補修の継手（根継ぎ・土台差し替え）」：
   ・部屋の［壁］の絵で選んだ 根継ぎ（金輪継ぎ／台持ち継ぎ・継ぐ高さ）・柱の取り替え・土台差し替え（緊結）を、場所ごとに番号を付けて表にする
   ・図には部屋の名前と、その部屋の番号（○）を描く（どこの工事か分かるように）
   ・追加の工事で直接入れた 土台差し替え・柱の差し替え も出す（場所は「追加の工事」）
   ・土台差し替えの継手は、K-01（新築の刻みの一覧）の「土台の継手」と同じ（初期は 腰掛け鎌継ぎ）
   中身は今のデータ（S.roomFin の wc、S.extras の dodai／hashira）を読むだけ。見積は変えない */
(function(){
"use strict";
if (window.RK1113) return;
function fm(v){ v = Math.round(v * 100) / 100; return String(v); }
function cut(t, n){ t = String(t || ""); return t.length > n ? t.slice(0, n - 1) + "…" : t; }
function list(){
  var out = [], R = null; try { R = roomsCalc(); } catch(e){}
  var at = function(p){ try { var q = roomAt(p[0], p[1]), r = q && R && R.byCid ? R.byCid[q.cid] : null; return { nm: r ? (roomLbl(r) || "") : "", p: (r && r.p) ? r.p : p, cid: q ? q.cid : null }; } catch(e){ return { nm: "", p: p, cid: null }; } };
  var dj = "腰掛け鎌継ぎ"; try { if (S.kk1016 && S.kk1016.dodaiTsugi) dj = S.kk1016.dodaiTsugi; } catch(e){}
  (S.roomFin || []).forEach(function(e){
    if (!e || !e.wc || !Array.isArray(e.p) || !window.WC1034 || !WC1034.planW) return;
    var P; try { P = WC1034.planW(e.wc); } catch(x){ return; }
    var a = at(e.p), wc = e.wc;
    if (P.nk) out.push({ at: a, k: "柱の根継ぎ", j: wc.nk && wc.nk.joint === "daimochi" ? "台持ち継ぎ" : "金輪継ぎ", n: P.nk + "本", x: "床から" + (+(wc.nk && wc.nk.jh) || 600) });
    if (P.kae) out.push({ at: a, k: "柱の取り替え", j: "仕口は今の柱に合わせる", n: P.kae + "本", x: "—" });
    if (P.dodai) out.push({ at: a, k: "土台差し替え", j: dj + "（両端）", n: fm(+wc.dodai.len || 1.82) + "m", x: wc.dodai.kin === "mashi" ? "基礎増し打ち" : wc.dodai.kin === "anchor" ? "ケミカルアンカー" : "緊結が未定" });
  });
  (S.extras || []).forEach(function(x){
    if (!x || x.w1034) return;   /* 部屋の壁で選んだ分は上で数えた */
    if (x.k === "hashira") out.push({ at: null, k: "柱の差し替え・根継ぎ", j: "（壁の絵で選ぶと出ます）", n: (+x.n || 1) + "本", x: "—" });
    if (x.k === "dodai") out.push({ at: null, k: "土台差し替え", j: dj + "（両端）", n: fm(+x.len || 1.82) + "m", x: x.method === "mashi" ? "基礎増し打ち" : "ケミカルアンカー" });
  });
  out.forEach(function(r, i){ r.no = i + 1; });
  return out;
}
function on(){ try { return S.mode === "rf" && list().length > 0; } catch(e){ return false; } }
/* h＝{ln, tx, table, frame, base}（図面集の道具） */
function sheet(h){
  var L = list(), F = h.frame(), W = F.W, g = h.base(F, 2.4), R = null; try { R = roomsCalc(); } catch(e){}
  /* 部屋の名前（小さく）と、工事の番号（○）を名前の下に並べる（字に重ねない） */
  var by = {}; L.forEach(function(r){ if (!r.at || r.at.cid == null) return; (by[r.at.cid] = by[r.at.cid] || []).push(r.no); });
  if (R && R.byCid) Object.keys(R.byCid).forEach(function(cid){ var r = R.byCid[cid]; if (!r || !r.p) return; var q = F.P(r.p), nm = ""; try { nm = roomLbl(r) || ""; } catch(e){}
    if (nm) g += h.tx(q[0], q[1], nm, 7);
    var ns = by[cid] || []; ns.forEach(function(n, i){ var cx = q[0] + (i - (ns.length - 1) / 2) * 11, cy = q[1] + 10;
      g += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="4.6" fill="#fff" stroke="#B45309" stroke-width="0.9"/>' + h.tx(cx, cy + 2.4, String(n), 6.5, "middle", ";fill:#B45309;font-weight:700"); }); });
  var y0 = F.H + 4, rh = 14, cw = [22, 46, 80, 106, 34, 70];
  var rows = [["番号", "場所", "工事", "継手・仕口", "数", "継ぐ高さ・緊結"]].concat(L.map(function(r){ return [String(r.no), r.at ? cut(r.at.nm || "—", 5) : "追加の工事", cut(r.k, 10), cut(r.j, 13), r.n, cut(r.x, 8)]; }));
  g += h.table(rows, cw, 2, y0, rh);
  var ny = y0 + rh * rows.length + 10;
  ["番号は図の○と同じ。部屋の［壁］の絵（壁の中）で選んだ根継ぎ・柱の取り替え・土台差し替え。", "土台と基礎の緊結は見積書にも書き、契約の前にお客さんへ両方の方法を説明する。"].forEach(function(t, i){ g += h.tx(2, ny + i * 9, t, 6.5, "start"); });
  return { g: g, W: W, H: ny + 2 * 9 + 6, info: { title: "補修の継手（根継ぎ・土台差し替え）", scale: "", s: F.s } };
}
window.RK1113 = { list: list, on: on, sheet: sheet };
})();
