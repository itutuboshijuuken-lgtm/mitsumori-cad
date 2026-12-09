// @block ks1042
/* ===== CAD-1041（翔伍 12/09「リフォームの便利な機能」・引き継ぎ 2-11 実際の日数を覚える／2-16 住みながら工事／2-14 床の傾き）=====
   ・工程表（見積のくわしく）の下に［工事が終わったら：実際の日数を入れる］。工程ごとに「予定○日 → 実際○日」を入れる（S.kouAct）。
     端末に工程ごとの実績を覚え（localStorage "kou1042"）、3現場以上たまったら、次の工程表の日数を「実績の平均の割合」で寄せる（すぐには変えない）。寄せた工程には「実績より」
   ・［住みながら工事の表］：工事のある部屋ごとに「工事の日」「家具を動かす先」を書いて、お客さんに送る文をコピー（S.sumi1042）
   ・部屋の仕上げの画面に［床の高さ（傾き）］：距離計・レーザーで測った高さを部屋の四隅と真ん中に入れる（S.lv1042）→ 一番高い所との差を色で。
     差に合わせて「そのまま／合板・レベラーで調整／床組（大引・根太）から高さ調整」を出す（見積には自動で入れない。床の③で選ぶ） */
(function(){
"use strict";
if (window.KS1042) return;
var KEY = "kou1042", NEED = 3;
var PHN = {ashiba1: "足場組立", kaitai: "解体・撤去", kiso: "基礎・土間", daiku: "大工工事", setsubi: "設備", denki: "電気工事", naiso: "内装", gaibu: "外部", ashiba2: "足場解体", seisou: "完了清掃"};
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function ld(){ try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch(e){ return {}; } }
function sv(o){ try { localStorage.setItem(KEY, JSON.stringify(o)); } catch(e){} }
function pj(){ try { return PJ.cur; } catch(e){ return "?"; } }
/* 実績の割合（実際÷予定）の平均。3現場以上の時だけ */
function factor(k){ var L = (ld()[k] || []).filter(function(x){ return x.plan > 0 && x.act > 0; }); if (L.length < NEED) return null; var r = L.slice(-6).reduce(function(a, x){ return a + x.act / x.plan; }, 0) / Math.min(6, L.length); return Math.max(0.5, Math.min(2, r)); }
var lastD = null, used = {};
function learn(d){ used = {}; lastD = JSON.parse(JSON.stringify(d)); Object.keys(d).forEach(function(k){ if (!(d[k] > 0)) return; var f = factor(k); if (f && Math.abs(f - 1) >= 0.05){ d[k] = Math.max(0.5, Math.round(d[k] * f * 2) / 2); used[k] = f; } }); }
function after(box, d){
  if (!box) return;
  Object.keys(used).forEach(function(k){ var sp = box.querySelectorAll("span"); [].forEach.call(sp, function(s){ if (s.textContent.indexOf(PHN[k] || "@@") === 0 && !s.querySelector(".ks42")) s.insertAdjacentHTML("beforeend", '<small class="ks42" style="color:#047857;font-weight:800">　実績より×' + used[k].toFixed(2) + "</small>"); }); });
  var w = document.createElement("div"); w.style.cssText = "display:flex;flex-direction:column;gap:6px;margin-top:8px";
  w.innerHTML = '<button type="button" class="btn sub" data-ks="act" style="width:100%;min-height:44px">工事が終わったら：実際の日数を入れる' + (S.kouAct ? "（入れ済み）" : "") + '</button>' + (S.mode !== "zo" ? '<button type="button" class="btn sub" data-ks="sumi" style="width:100%;min-height:44px">住みながら工事の表（お客さんに送る）</button>' : "");
  box.appendChild(w);
  w.onclick = function(e){ var b = e.target.closest("[data-ks]"); if (!b) return; if (b.dataset.ks === "act") actSheet(d); else sumiSheet(); };
}
function modal(h){ var md = document.getElementById("modal"), mb = document.getElementById("mbox"); mb.innerHTML = h; md.hidden = false; return mb; }
function actSheet(d){
  var P = lastD || d, K = Object.keys(P).filter(function(k){ return P[k] > 0; }), A = S.kouAct || {};
  var mb = modal("<h3>実際の日数</h3><p class='hint' style='margin-top:0'>工事が終わったら、工程ごとに実際にかかった日数を入れます。3現場分たまると、次の工程表の日数が実績に寄ります。</p>" + K.map(function(k){ return "<button type='button' class='set' data-k='" + k + "'><span>" + esc(PHN[k] || k) + "<small>予定 " + P[k] + "日</small></span><b>" + (A[k] ? "実際 " + A[k] + "日" : "入れる") + "</b></button>"; }).join("") + "<div class='row' style='margin-top:10px'><button type='button' class='btn' id='ks42ok' style='width:100%;min-height:46px'>閉じる</button></div>");
  mb.querySelectorAll("[data-k]").forEach(function(b){ b.onclick = function(){ var k = b.dataset.k; if (typeof openPad !== "function") return;
    openPad({title: (PHN[k] || k) + "：実際の日数", sub: "予定 " + P[k] + "日", unit: "日", value: A[k] || P[k], done: function(v){ if (!(v > 0)) return; S.kouAct = S.kouAct || {}; S.kouAct[k] = v; try { save(); } catch(x){}
      var o = ld(), L = (o[k] || []).filter(function(x){ return x.pj !== pj(); }); L.push({pj: pj(), plan: P[k], act: v, at: Date.now()}); o[k] = L.slice(-12); sv(o); actSheet(d); }}); }; });
  document.getElementById("ks42ok").onclick = function(){ document.getElementById("modal").hidden = true; };
}
function rooms(){ var R = null; try { R = roomsCalc(); } catch(e){} if (!R) return []; return R.rooms.filter(function(r){ var e = null; try { e = roomFinOf(r); } catch(x){} return !e || !(e.f === "none" && e.w === "none" && e.c === "none"); }); }
function sumiOf(r){ var cid = r.cid, R = roomsCalc(); return (S.sumi1042 || []).filter(function(o){ var i = Math.floor((o.p[0] - R.b.x0) / R.st), j = Math.floor((o.p[1] - R.b.y0) / R.st); return R.comp[j * R.NX + i] === cid; })[0] || null; }
function sumiSet(r, k, v){ var o = sumiOf(r); if (!o){ o = {p: r.p.slice()}; S.sumi1042 = S.sumi1042 || []; S.sumi1042.push(o); } o[k] = v; try { save(); } catch(e){} }
function sumiSheet(){
  var L = rooms(), lbl = function(r){ try { return roomLbl(r); } catch(e){ return "部屋"; } };
  var mb = modal("<h3>住みながら工事の表</h3><p class='hint' style='margin-top:0'>工事のある部屋ごとに、工事の日と、家具を動かす先を書きます。文にしてお客さんに送れます。</p>" + L.map(function(r){ var o = sumiOf(r) || {}; return "<div style='border:1px solid #e3e8ef;border-radius:10px;padding:8px;margin-top:6px'><b>" + esc(lbl(r)) + "</b><input data-c='" + r.cid + "' data-f='d' value='" + esc(o.d || "") + "' placeholder='工事の日（例：12/15〜12/17）' style='width:100%;min-height:40px;margin-top:4px;font-size:16px;box-sizing:border-box'><input data-c='" + r.cid + "' data-f='mv' value='" + esc(o.mv || "") + "' placeholder='家具を動かす先（例：和室へ）' style='width:100%;min-height:40px;margin-top:4px;font-size:16px;box-sizing:border-box'></div>"; }).join("") + "<div class='row' style='margin-top:10px'><button type='button' class='btn' id='ks42cp' style='width:100%;min-height:46px'>お客さんに送る文をコピー</button></div><div class='row'><button type='button' class='btn sub' id='ks42x' style='width:100%;min-height:44px'>閉じる</button></div>");
  var R = roomsCalc();
  mb.querySelectorAll("input[data-c]").forEach(function(inp){ inp.onchange = function(){ var r = R.byCid[inp.dataset.c]; if (r) sumiSet(r, inp.dataset.f, inp.value.trim()); }; });
  document.getElementById("ks42x").onclick = function(){ document.getElementById("modal").hidden = true; };
  document.getElementById("ks42cp").onclick = function(){ mb.querySelectorAll("input[data-c]").forEach(function(inp){ var r = R.byCid[inp.dataset.c]; if (r) sumiSet(r, inp.dataset.f, inp.value.trim()); });
    var g = ""; try { g = S.genba || ""; } catch(e){} var t = "【" + (g ? g + " " : "") + "工事の予定（住みながらの工事）】\n";
    L.forEach(function(r){ var o = sumiOf(r) || {}; if (!o.d && !o.mv) return; t += "\n■ " + lbl(r) + "\n" + (o.d ? "・工事の日：" + o.d + "\n" : "") + (o.mv ? "・家具を動かす先：" + o.mv + "\n" : ""); });
    t += "\n工事の前日までに、家具・小物の移動をお願いします。分からない所はお気軽にご相談ください。";
    var ok = function(){ try { toast("文をコピーしました。LINEに貼ってください"); } catch(x){} }; try { navigator.clipboard.writeText(t).then(ok, function(){ prompt("コピーしてください", t); }); } catch(x){ prompt("コピーしてください", t); } };
}
/* ---------- 床の高さ（傾き）：部屋の画面の中 ---------- */
var PTS = [["lt", "左上"], ["rt", "右上"], ["c", "真ん中"], ["lb", "左下"], ["rb", "右下"]];
function lvOf(r){ var R = roomsCalc(); return (S.lv1042 || []).filter(function(o){ var i = Math.floor((o.p[0] - R.b.x0) / R.st), j = Math.floor((o.p[1] - R.b.y0) / R.st); return R.comp[j * R.NX + i] === r.cid; })[0] || null; }
function lvMount(host, r){
  if (!host) return; var o = lvOf(r) || {h: {}}, H = o.h || {}, vals = PTS.map(function(p){ return H[p[0]]; }).filter(function(v){ return typeof v === "number"; });
  var mx = vals.length ? Math.max.apply(null, vals) : 0, mn = vals.length ? Math.min.apply(null, vals) : 0, df = vals.length > 1 ? mx - mn : 0;
  var col = function(v){ if (typeof v !== "number" || vals.length < 2) return "#fff"; var t = mx > mn ? (mx - v) / (mx - mn) : 0; return t < .34 ? "#e8f5ec" : t < .67 ? "#fff4d6" : "#ffe1e1"; };
  var tip = vals.length < 2 ? "2か所以上入れると、差が出ます" : df <= 5 ? "差 " + df + "mm：このままで大丈夫な範囲（目安）" : df <= 15 ? "差 " + df + "mm：合板・調整材（レベラー）で高さを合わせる（床の③で「仕上げ」「下地板」から）" : "差 " + df + "mm：床組（大引・根太）から高さを合わせる（床の③で「根太」「大引」から）";
  host.innerHTML = '<div class="lv42"><div class="g">' + PTS.map(function(p){ var v = H[p[0]]; return '<button type="button" data-p="' + p[0] + '" style="background:' + col(v) + '"><small>' + p[1] + "</small>" + (typeof v === "number" ? v + "mm" : "－") + "</button>"; }).join("") + '</div><div class="tp">' + esc(tip) + "</div></div>";
  host.querySelectorAll("[data-p]").forEach(function(b){ b.onclick = function(){ if (typeof openPad !== "function") return; var k = b.dataset.p;
    openPad({title: "床の高さ（" + PTS.filter(function(p){ return p[0] === k; })[0][1] + "）", sub: "レーザー・距離計で測った高さ（どこかを基準に）", unit: "mm", value: typeof H[k] === "number" ? H[k] : "", done: function(v){ var o2 = lvOf(r); if (!o2){ o2 = {p: r.p.slice(), h: {}}; S.lv1042 = S.lv1042 || []; S.lv1042.push(o2); } if (v === "" || v == null || isNaN(+v)) delete o2.h[k]; else o2.h[k] = Math.round(+v); try { save(); } catch(x){} lvMount(host, r); }}); }; });
}
(function(){ if (document.getElementById("ks1042css")) return; var c = document.createElement("style"); c.id = "ks1042css";
  c.textContent = ".lv42 .g{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}.lv42 .g button{border:1.5px solid #d5dde8;border-radius:10px;min-height:52px;font:inherit;font-weight:800;font-size:13px;color:#18202a;display:flex;flex-direction:column;align-items:center;justify-content:center}.lv42 .g small{font-size:10.5px;color:#6b7280;font-weight:700}.lv42 .tp{font-size:12.5px;font-weight:700;color:#374151;margin-top:6px;line-height:1.5}";
  document.head.appendChild(c); })();
window.KS1042 = {learn: learn, after: after, factor: factor, lvMount: lvMount};
})();
