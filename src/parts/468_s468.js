
/* ---------- CAD-749：あり得ない階段の収まりを警告（2026-11-27 Opus）----------
   翔伍の頼み：読み込む時も、お客さんが置いた・変えた時も、あり得ない収まりなら警告して。
   見る事：①上がり切る先が外壁でまっすぐ（2階へ出られない）②上り始めが外壁でまっすぐ（入れない）③上の階の間仕切りが階段の上を通る ④蹴上げが230を超える
   出す所：変わった時（保存の知らせ mado-change）にトースト、階段の帯（平面図・立体）に赤い字。記録は変えない（見るだけ） */
(function(){
  "use strict";
  if (window.stairWarn748) return;
  var TD = 227.5;
  function outlineSegs(){ try { var P = pts(); return P.map(function(a, i){ return [a, P[(i + 1) % P.length]]; }); } catch(e){ return []; } }
  function sd(x, y, a, b){ var ex = b[0] - a[0], ey = b[1] - a[1], L2 = ex * ex + ey * ey, t = L2 > 0 ? Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / L2)) : 0; return Math.hypot(x - a[0] - ex * t, y - a[1] - ey * t); }
  function onOuter(p, segs){ return segs.some(function(s){ return sd(p[0], p[1], s[0], s[1]) < 90; }); }
  function rectOf(o){ var e = (typeof tkExt === "function") ? tkExt(o) : [(o.w || 910) / 2, (o.d || 910) / 2]; return { x0: o.x - e[0], y0: o.y - e[1], x1: o.x + e[0], y1: o.y + e[1] }; }
  /* 上る向きの先の端（中点）と、上り始めの端（中点） */
  function ends(o, r){ var d = o.dir || "n", cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
    if (d === "n") return { top: [cx, r.y0], bot: [cx, r.y1] }; if (d === "s") return { top: [cx, r.y1], bot: [cx, r.y0] };
    if (d === "e") return { top: [r.x1, cy], bot: [r.x0, cy] }; return { top: [r.x0, cy], bot: [r.x1, cy] }; }
  function partsOf(o){ try { return window.__st306 ? __st306.partsOf(o) : null; } catch(e){ return null; } }
  function heightOf(o){ return +o.kh || ((typeof S !== "undefined" && S) ? ((S.ch || 2400) + (+S.dosa || 240) + (S.fuko > 0 ? S.fuko + 40 : 0)) : 2640); }
  function crosses(r, walls){ var m = 40; return (walls || []).some(function(w){ if (!w || w.st === "remove") return false; var x1 = +w.x1, y1 = +w.y1, x2 = +w.x2, y2 = +w.y2; if (![x1, y1, x2, y2].every(isFinite)) return false;
    if (Math.abs(x1 - x2) < 1){ var x = x1; return x > r.x0 + m && x < r.x1 - m && Math.max(y1, y2) > r.y0 + m && Math.min(y1, y2) < r.y1 - m; }
    if (Math.abs(y1 - y2) < 1){ var y = y1; return y > r.y0 + m && y < r.y1 - m && Math.max(x1, x2) > r.x0 + m && Math.min(x1, x2) < r.x1 - m; } return false; }); }
  /* o：階段の記録。upWalls：上の階の間仕切り（無ければ上の階の記録から） */
  function warn(o, upWalls){
    var W = []; if (!o || o.k !== "stair" || typeof o.x !== "number") return W;
    var r = rectOf(o), segs = outlineSegs(), P = partsOf(o) || [], first = P[0], last = P[P.length - 1], E = ends(o, r);
    var sf = null; try { sf = __st306.sfOfParts(P); } catch(e){}
    var topStraight = last && last.t === "s" && (sf === "s" || sf === "d"), botStraight = first && first.t === "s" && (sf === "s" || sf === "u" || sf === "k");
    if (topStraight && onOuter(E.top, segs)) W.push("上がり切る先が外壁です。まっすぐ上がると、2階へ出られません（上で向きを変える形＝上回り・上下回りに）");
    if (botStraight && onOuter(E.bot, segs)) W.push("上り始めが外壁です。まっすぐでは入れません（横から入って向きを変える形＝下回りに）");
    try { var fi = S.fi || 0, up = upWalls || (Array.isArray(S.fl) && S.fl[fi + 1] && S.fl[fi + 1].snap && S.fl[fi + 1].snap.parts2D); if (up && crosses(r, up)) W.push((fi + 2) + "階の間仕切りが、階段の上（吹き抜け）を通っています"); } catch(e){}
    try { var H = heightOf(o), C = (typeof stairCount750 === "function") ? stairCount750(o, H) : null, rz = C ? C.riser : 0; if (rz > 230) W.push("蹴上げが約" + Math.round(rz) + "mmで、230mmを超えています（段数を増やすか、形を変える）"); } catch(e){}   /* CAD-751：見積・立体と同じ段数で */
    return W;
  }
  /* 今の階の全部の階段と、2階なら下の階の階段（この階の間仕切りが上を通っていないか） */
  function all(){
    var out = []; if (typeof S === "undefined" || !S) return out;
    (S.tenken || []).forEach(function(o){ if (o && o.k === "stair") warn(o).forEach(function(t){ out.push(t); }); });
    try { var fi = S.fi || 0, dn = fi > 0 && S.fl && S.fl[fi - 1] && S.fl[fi - 1].snap; if (dn) (dn.tenken || []).forEach(function(o){ if (o && o.k === "stair" && crosses(rectOf(o), S.parts2D)) out.push("この階の間仕切りが、" + fi + "階の階段の上（吹き抜け）を通っています"); }); } catch(e){}
    return out.filter(function(t, i, a){ return a.indexOf(t) === i; });
  }
  var lastKey = "", tmr = null;
  function check(){ var L = all(), key = JSON.stringify([S && S.fi, L]); if (key === lastKey) return; lastKey = key; if (L.length) { try { toast("⚠ 階段：" + L.join(" ／ ")); } catch(e){} } }
  window.addEventListener("mado-change", function(){ clearTimeout(tmr); tmr = setTimeout(function(){ try { check(); } catch(e){} }, 700); });
  window.stairWarn748 = warn; window.stairWarnAll748 = all;
  window.stairWarnHtml748 = function(L){ return L && L.length ? "<div style='flex:1 1 100%;font-size:12.5px;line-height:1.45;color:#B91C1C;font-weight:700;background:#FDECEC;border-radius:8px;padding:6px 8px'>⚠ " + L.join("<br>⚠ ") + "</div>" : ""; };
})();
