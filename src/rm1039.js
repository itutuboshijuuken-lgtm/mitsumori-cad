// @block rm1039
/* ===== CAD-1038（翔伍 12/09「リフォームの便利な機能」・引き継ぎ 2-3 既存・新設・撤去を全部そろえる）：窓・ドアの［撤去（ふさぐ）］=====
   窓・ドアの［状態］に、リフォームの時だけ「撤去（ふさぐ）」を足す（今は 新設／既存／窓枠交換／インプラス… だけで、外して壁にする選び方が無かった）。
   撤去にした窓・ドアは S.sashes から外して S.rm1039 に控える → 壁・柱・ボード・立体・図面集は「その場所は壁」として今まで通り数える（二重にしない）。
   図面（新しい平面図）には、元の場所に赤い点線（凡例の「撤去」と同じ）。押すと［撤去をやめる（元に戻す）］。
   見積：「撤去・ふさぎ（窓・ドア）」に 取外し・処分（か所）と 開口ふさぎ（㎡：外壁の窓は外壁の補修込み／間仕切りは内壁だけ）。単価は仮。
   戻す（undo）にも入る（undoSnap に rm を足した）。
   床・壁・天井の「はがす・新しく・そのまま」は部屋の押して選ぶ（CAD-959・1034）、照明は CAD-678、間仕切りは CAD-671 で、もうそろっている */
(function(){
"use strict";
if (window.RM1039) return;
try { WORK.push(
  ["rmMado", "窓・ドアの取外し・処分（仮）", "円/か所", 0, 12000],
  ["rmFusagiG", "開口ふさぎ 外壁（間柱・断熱・ボード・クロス・外壁の補修）（仮）", "円/㎡", 0, 28000],
  ["rmFusagiN", "開口ふさぎ 間仕切り（間柱・ボード両面・クロス）（仮）", "円/㎡", 0, 16000]
); } catch(e){}
function L(){ if (!Array.isArray(S.rm1039)) S.rm1039 = []; return S.rm1039; }
function fm(n, d){ try { return fmt(n, d); } catch(e){ return String(Math.round(n)); } }
function nm(o){ try { return sashLabel(o); } catch(e){ return (o.cat || "") + " " + (o.name || ""); } }
function H(o){ return +o.h > 0 ? +o.h : (/室内ドア|玄関|勝手口|クローゼット|掃き出し/.test(o.cat || "") ? 2000 : /腰窓/.test(o.cat || "") ? 1100 : 600); }
function remove(i){
  var o = (S.sashes || [])[i]; if (!o) return false;
  var seg = null; try { seg = o.host ? hostSeg(o.host) : null; } catch(e){}
  var A = null, B = null;
  if (seg){ var Ln = Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]) || 1, u = [(seg[1][0] - seg[0][0]) / Ln, (seg[1][1] - seg[0][1]) / Ln], p0 = +o.pos || 0; A = [seg[0][0] + u[0] * p0, seg[0][1] + u[1] * p0]; B = [A[0] + u[0] * (+o.w || 0), A[1] + u[1] * (+o.w || 0)]; }
  try { pushUndo(); } catch(e){}
  L().push({o: JSON.parse(JSON.stringify(o)), A: A, B: B, out: !!(o.host && o.host.t === "e"), at: Date.now()});
  S.sashes.splice(i, 1);
  try { save(); } catch(e){} try { drawPlan(); } catch(e){} try { if (window.ZUMEN && ZUMEN.isOpen && ZUMEN.isOpen()) ZUMEN.redraw(); } catch(e){}
  try { toast(nm(o) + "を撤去にしました（図面に赤い点線・見積に取外しと開口ふさぎ）"); } catch(e){}
  return true;
}
/* CAD-1092：消しゴム・つかむ等の道具を持っている時は、赤い点線を押しても［撤去をやめる］を出さない（道具の方へ通す＝消しゴムで消せる） */
function tool1092(){ try { var t = window.KAKU2 && KAKU2.state && KAKU2.state().tool; return !!t; } catch(e){ return false; } }
function undoRm(k){
  var r = L()[k]; if (!r) return; try { pushUndo(); } catch(e){}
  S.sashes = S.sashes || []; S.sashes.push(r.o); L().splice(k, 1);
  try { save(); } catch(e){} try { drawPlan(); } catch(e){} try { if (window.ZUMEN && ZUMEN.isOpen && ZUMEN.isOpen()) ZUMEN.redraw(); } catch(e){}
  try { toast("撤去をやめて、元の" + nm(r.o) + "に戻しました"); } catch(e){}
}
/* 見積の行（計算のあとに足す。DK1006 と同じ所） */
function rows(C){
  var R = L(); if (!C || !C.rows || !R.length || S.mode === "zo") return;
  var add = [{grp: "撤去・ふさぎ（窓・ドア）"}];
  var row = function(k, name, q, unit, spec){ var w = {p: 0, avg: true}; try { w = workP(k); } catch(e){} add.push({name: name, spec: spec + " × " + fm(w.p) + "円", qty: "", cost: w.p * q, avg: w.avg, miss: !w.p, fix: {kind: "work", key: k}, q: q}); };
  R.forEach(function(r){ var o = r.o, a = (+o.w || 0) * H(o) / 1e6, n = nm(o);
    row("rmMado", n + " 取外し・処分", 1, "か所", "1か所（幅" + fm(+o.w || 0) + "）");
    if (a > 0) row(r.out ? "rmFusagiG" : "rmFusagiN", n + " 開口ふさぎ（" + (r.out ? "外壁" : "間仕切り") + "）", a, "㎡", "幅" + fm(+o.w || 0) + "×高さ" + fm(H(o)) + " ＝ " + fm(a, 2) + "㎡"); });
  C.rows.push.apply(C.rows, add);
  C.genka = C.rows.reduce(function(s, r){ return s + (r.grp ? 0 : (+r.cost || 0)); }, 0);
}
/* 新しい平面図に赤い点線（凡例の撤去と同じ）。押すと［撤去をやめる］ */
var sigL = "";
function tick(){
  var root = document.getElementById("zumenRoot"), svg = root && root.offsetWidth > 0 ? root.querySelector('svg[aria-label="平面図"]') : null; if (!svg) return;
  var R = L(), g = svg.querySelector("#rm1039g");
  var sig = JSON.stringify(R.map(function(r){ return [r.A, r.B]; })) + svg.getAttribute("viewBox");
  if (g && sig === sigL && g.parentNode === svg && svg.lastElementChild === g) return;
  sigL = sig; if (g) g.remove(); if (!R.length) return;
  var vb = (svg.getAttribute("viewBox") || "0 0 8000 8000").split(/\s+/).map(Number), sw = Math.max(vb[2], vb[3]) / 260;
  g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.id = "rm1039g";
  g.innerHTML = R.map(function(r, k){ if (!r.A || !r.B) return ""; return '<g data-rm1039="' + k + '" style="cursor:pointer"><line x1="' + r.A[0] + '" y1="' + r.A[1] + '" x2="' + r.B[0] + '" y2="' + r.B[1] + '" stroke="#C62828" stroke-width="' + sw + '" stroke-dasharray="' + sw * 3 + " " + sw * 2 + '"/><line x1="' + r.A[0] + '" y1="' + r.A[1] + '" x2="' + r.B[0] + '" y2="' + r.B[1] + '" stroke="transparent" stroke-width="' + sw * 10 + '"/></g>'; }).join("");
  svg.appendChild(g);
  g.querySelectorAll("[data-rm1039]").forEach(function(e){ var stop = function(ev){ if (!tool1092()) ev.stopPropagation(); }; e.addEventListener("pointerdown", stop); e.addEventListener("pointerup", stop); e.addEventListener("click", function(ev){ if (tool1092()) return; ev.stopPropagation(); ask(+e.dataset.rm1039); }); });
}
function ask(k){
  var r = L()[k]; if (!r) return; var md = document.getElementById("modal"), mb = document.getElementById("mbox"); if (!md || !mb) return;
  mb.innerHTML = "<h3>撤去する" + esc(nm(r.o)) + "</h3><p class='hint' style='margin-top:0'>外して壁にする所です（赤い点線）。見積に 取外し・処分 と 開口ふさぎ が入っています。</p><div class='row'><button type='button' class='btn sub' id='rm39back' style='width:100%;min-height:48px'>撤去をやめる（元の" + esc(nm(r.o)) + "に戻す）</button></div><div class='row'><button type='button' class='btn' id='rm39ok' style='width:100%;min-height:46px'>このまま</button></div>";
  md.hidden = false; document.getElementById("rm39ok").onclick = function(){ md.hidden = true; }; document.getElementById("rm39back").onclick = function(){ md.hidden = true; undoRm(k); };
}
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
setInterval(function(){ try { tick(); } catch(e){} }, 700);
window.RM1039 = {remove: remove, undoRm: undoRm, rows: rows, list: L, tick: tick};
})();
