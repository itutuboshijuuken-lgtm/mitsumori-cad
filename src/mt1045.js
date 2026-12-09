// @block mt1045
/* ===== CAD-1045（翔伍 12/09「提案すべて取り入れる」）：現場の打ち合わせで使う物 =====
   ① 決まった事・まだの事の一覧（階ごと。カタログで選んだ物＝決まり、まだの物＝仮）→ LINE などで送れる
   ② 予算の帯：お客さんの予算（税込）を入れると、今の見積との差（残り／オーバー）を出す。選ぶ画面にも「この品にしたら残り」を出す
   ③ 前の色と見比べる（キッチン・ドアの選ぶ画面の［⇄ 前と見比べ］）… CAT705 の中
   ④ その場で確認のサイン（指で書く＋日付）。決まった事の一覧の下
   ⑤ 声でメモ：立体・図面で物を押した帯の［メモ］。キーボードのマイクで話すと文字になる。一覧にも出る
   記録：S.budget1045（円・税込）、S.sign1045 {img, t, n}、各物の memo1045 */
(function(){
  "use strict";
  if (window.MT1045) return;
  var TT = 0, TV = 0;
  function el(t, css, tx){ var e = document.createElement(t); if (css) e.style.cssText = css; if (tx != null) e.textContent = tx; return e; }
  function esc(t){ return String(t == null ? "" : t).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function yen(n){ return Math.round(n).toLocaleString("ja-JP"); }
  function man(n){ var a = Math.abs(n); return (a >= 10000 ? (Math.round(a / 1000) / 10) + "万" : yen(a)) + "円"; }
  function say(t){ try { if (typeof toast === "function") toast(t); } catch(e){} }
  /* 今の見積の合計（税込）。重いので3秒は覚えておく */
  function total(force){
    if (!force && Date.now() - TT < 3000) return TV;
    var s = 0; try { (window.EST721 && EST721._groups ? EST721._groups() : []).forEach(function(g){ s += g[2] || 0; }); } catch(e){}
    TT = Date.now(); TV = Math.round(s * 1.1); return TV;
  }
  function budget(){ var b = +(typeof S === "object" && S && S.budget1045) || 0; return b > 0 ? b : 0; }
  /* 予算の帯（html）。nw・old＝この品の見積の値（税抜）。両方 null なら今の見積だけ */
  function bar(nw, old){
    var b = budget(); if (!b) return "";
    var t = total() + (nw != null ? Math.round(((nw || 0) - (old || 0)) * 1.1) : 0), r = b - t, ov = r < 0, pc = Math.max(0, Math.min(100, t / b * 100));
    return "<div style='margin-top:6px'><div style='display:flex;justify-content:space-between;font-size:12px;font-weight:800;color:" + (ov ? "#B91C1C" : "#047857") + "'><span>" + (nw != null ? "この品にすると " : "見積 ") + man(t) + (nw != null ? "（税込・目安）" : "（税込）") + "</span><span>" + (ov ? "予算オーバー " + man(-r) : "予算まで残り " + man(r)) + "</span></div>" +
      "<div style='height:8px;border-radius:4px;background:#E5E7EB;overflow:hidden;margin-top:3px'><div style='height:100%;width:" + pc.toFixed(1) + "%;background:" + (ov ? "#DC2626" : pc > 90 ? "#D97706" : "#059669") + "'></div></div></div>";
  }
  function setBudget(done){
    var go = function(v){ try { if (typeof pushUndo === "function") pushUndo(); if (v > 0) S.budget1045 = Math.round(v); else delete S.budget1045; if (typeof save === "function") save(); } catch(e){} TT = 0; if (done) done(); };
    if (typeof openPad === "function") openPad({ title: "お客さんの予算（税込・円）", unit: "円", value: budget() || "", done: function(v){ if (v != null) go(+v || 0); } });
    else { var v = window.prompt("お客さんの予算（税込・円）", budget() || ""); if (v != null) go(+String(v).replace(/[^\d]/g, "") || 0); }
  }
  /* ---- 一覧の中身 ---- */
  var KN = { kitchen: "キッチン", wc: "トイレ", bath: "ユニットバス", senmen: "洗面化粧台", tearai: "手洗い器", geta: "下駄箱", makura: "枕棚", chudan: "中段棚" };
  function nmOf(list, o){
    if (list === "sashes") return String(o.cat || "") + " " + String(o.name || "");
    if (list === "tenken"){ try { if (typeof TKN !== "undefined" && TKN[o.k]) return TKN[o.k]; } catch(e){} return KN[o.k] || o.k; }
    try { if (typeof FK !== "undefined" && FK[o.k]) return FK[o.k][0]; } catch(e){} return o.k || "物";
  }
  function floors(){
    var out = [], fl = (typeof S === "object" && S && Array.isArray(S.fl) && S.fl.length > 1) ? S.fl : null;
    if (!fl) return [["", S]];
    fl.forEach(function(f, i){ out.push([(i + 1) + "階", i === (S.fi || 0) ? S : (f.snap || {})]); });
    return out;
  }
  function gather(){
    var dec = [], tbd = [], memo = [];
    floors().forEach(function(F){
      var D = F[1] || {}, pre = F[0] ? F[0] + " " : "";
      var wn = 0, wt = 0, wc = {};   /* 窓はまとめて1行（翔伍 12/09「そうして」）。色が窓ごとに違う・外と中の貼り分けは注意で出す */
      (D.sashes || []).forEach(function(o){ if (!o || o.drawn === false || o.state === "remove") return; var n = pre + nmOf("sashes", o) + (o.w ? "（" + o.w + "×" + (o.h || "") + "）" : "");
        var win = /窓|FIX|掃き出し|テラス|サッシ|小窓|天窓/.test(String(o.cat || "") + String(o.name || "")) && !/ドア|玄関|勝手口|引き戸|折れ戸|引戸/.test(String(o.cat || ""));
        if (win){ wn++; if (o.cat705 && o.cat705.label){ var cn = o.cat705.colorName || "（色の記録なし）"; wc[cn] = (wc[cn] || 0) + 1; } else wt++; if (o.memo1045) memo.push([n, o.memo1045]); return; }
        if (o.cat705 && o.cat705.label) dec.push([n, o.cat705.label, o.cat705.colorName || ""]); else tbd.push([n, "色・商品がまだ（仮の値段）"]); if (o.memo1045) memo.push([n, o.memo1045]); });
      if (wn){ var ck = Object.keys(wc), n2 = pre + "窓 " + wn + "か所";
        if (wt) tbd.push([n2, "サッシの色・商品がまだ（" + wt + "か所）。外と中で色を変える（貼り分け）かも決める"]);
        if (ck.length) dec.push([n2 + (wt ? "のうち " + (wn - wt) + "か所" : ""), ck.map(function(c){ return c + (ck.length > 1 ? " " + wc[c] + "か所" : ""); }).join("／") + (ck.length > 1 ? "　※色がそろっていません" : "")]); }
      (D.tenken || []).forEach(function(o){ if (!o || o.state === "remove") return; var n = pre + nmOf("tenken", o), cat = /^(kitchen|wc|bath|senmen|tearai)$/.test(o.k);
        if (o.cat705 && o.cat705.label) dec.push([n, o.cat705.label, o.cat705.colorName || ""]); else if (cat) tbd.push([n, "商品がまだ（仮の値段）"]); if (o.memo1045) memo.push([n, o.memo1045]); });
      ["fx", "lights"].forEach(function(L){ (D[L] || []).forEach(function(o){ if (o && o.memo1045) memo.push([pre + nmOf(L, o), o.memo1045]); }); });
    });
    return { dec: dec, tbd: tbd, memo: memo };
  }
  function text(G){
    var g = G || gather(), L = [];
    L.push("【" + String((S && S.genba) || "現場") + "】打ち合わせで決まった事（" + new Date().toLocaleDateString("ja-JP") + "）");
    if (g.dec.length){ L.push(""); L.push("■ 決まった物"); g.dec.forEach(function(x){ L.push("・" + x[0] + "：" + x[1]); }); }
    if (g.tbd.length){ L.push(""); L.push("■ まだ決まっていない物（" + g.tbd.length + "個）"); g.tbd.forEach(function(x){ L.push("・" + x[0]); }); }
    if (g.memo.length){ L.push(""); L.push("■ メモ"); g.memo.forEach(function(x){ L.push("・" + x[0] + "：" + x[1]); }); }
    var b = budget(); if (b){ var t = total(true); L.push(""); L.push("予算 " + yen(b) + "円（税込）／今の見積 " + yen(t) + "円（税込）" + (b - t >= 0 ? "　残り " + yen(b - t) + "円" : "　オーバー " + yen(t - b) + "円")); }
    if (S && S.sign1045 && S.sign1045.t) L.push("", "お客様確認：" + new Date(S.sign1045.t).toLocaleString("ja-JP") + " サイン済み");
    return L.join("\n");
  }
  function share(){
    var t = text();
    try { if (navigator.share){ navigator.share({ text: t }).catch(function(){}); return; } } catch(e){}
    try { navigator.clipboard.writeText(t).then(function(){ say("文字をコピーしました（LINE に貼り付けてください）"); }); } catch(e){ say("送れませんでした"); }
  }
  /* ---- 決まった事の一覧（全画面） ---- */
  function sheet(){
    var old = document.getElementById("mt1045"); if (old) old.remove();
    var g = gather(), ov = el("div", "position:fixed;inset:0;z-index:2147483300;background:#fff;display:flex;flex-direction:column;font-size:14px;color:#18202A"); ov.id = "mt1045";
    var hd = el("div", "display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 10px;border-bottom:1px solid #DCE3EB");
    hd.appendChild(el("div", "flex:1;font-size:17px;font-weight:900", "決まった事・まだの事"));
    var bx = el("button", "min-height:40px;padding:0 14px;border-radius:10px;border:1px solid #DCE3EB;background:#fff;font:inherit;font-weight:800", "閉じる"); bx.type = "button"; bx.onclick = function(){ ov.remove(); }; hd.appendChild(bx);
    var bd = el("div", "flex:1;overflow-y:auto;padding:10px 12px 16px;-webkit-overflow-scrolling:touch");
    var h = "";
    var b = budget();
    h += "<div style='border:1px solid #DCE3EB;border-radius:12px;padding:10px 12px'><div style='display:flex;align-items:center;gap:8px'><b style='flex:1'>お客さんの予算</b><button type='button' data-mt='bud' style='min-height:36px;padding:0 12px;border-radius:9px;border:1.5px solid #1F6FB5;background:#fff;color:#1F6FB5;font:inherit;font-weight:800'>" + (b ? yen(b) + "円 ▸" : "入れる ▸") + "</button></div>" + (b ? bar(null, null) : "<div style='font-size:12px;color:#5B6673;margin-top:4px'>入れると、選ぶたびに「残り○万円」が出ます</div>") + "</div>";
    h += "<div style='margin-top:12px;font-size:15px;font-weight:900'>まだ決まっていない物 <span style='color:" + (g.tbd.length ? "#B91C1C" : "#047857") + "'>" + (g.tbd.length ? g.tbd.length + "個" : "なし") + "</span></div>";
    h += g.tbd.length ? g.tbd.map(function(x){ return "<div style='padding:7px 0;border-bottom:1px solid #EEF1F4'><b>" + esc(x[0]) + "</b><div style='font-size:12px;color:#B45309'>" + esc(x[1]) + "</div></div>"; }).join("") : "<div style='font-size:12.5px;color:#5B6673;padding:4px 0'>全部決まっています</div>";
    h += "<div style='margin-top:12px;font-size:15px;font-weight:900'>決まった物 " + g.dec.length + "個</div>";
    h += g.dec.length ? g.dec.map(function(x){ return "<div style='padding:7px 0;border-bottom:1px solid #EEF1F4'><b>" + esc(x[0]) + "</b><div style='font-size:12px;color:#5B6673'>" + esc(x[1]) + "</div></div>"; }).join("") : "<div style='font-size:12.5px;color:#5B6673;padding:4px 0'>まだありません（物を押して［商品・色］で選ぶと、ここに入ります）</div>";
    if (g.memo.length) h += "<div style='margin-top:12px;font-size:15px;font-weight:900'>メモ " + g.memo.length + "</div>" + g.memo.map(function(x){ return "<div style='padding:7px 0;border-bottom:1px solid #EEF1F4'><b>" + esc(x[0]) + "</b><div style='font-size:13px;white-space:pre-wrap'>" + esc(x[1]) + "</div></div>"; }).join("");
    var sg = S && S.sign1045;
    h += "<div style='margin-top:14px;font-size:15px;font-weight:900'>お客様の確認（サイン）</div>" + (sg && sg.img ? "<div style='font-size:12px;color:#047857;font-weight:800'>" + esc(new Date(sg.t).toLocaleString("ja-JP")) + " にサインをもらいました（決まった物 " + (sg.n || 0) + "個の時）</div><img src='" + sg.img + "' alt='サイン' style='display:block;width:100%;max-width:360px;border:1px solid #DCE3EB;border-radius:10px;margin-top:4px;background:#fff'>" : "") +
      "<div style='font-size:12px;color:#5B6673;margin:4px 0'>上の内容でよければ、指でお名前を書いてもらってください</div><canvas id='mt45c' width='640' height='220' style='display:block;width:100%;max-width:360px;height:auto;aspect-ratio:640/220;border:1.5px dashed #9AA6B2;border-radius:10px;background:#fff;touch-action:none'></canvas>" +
      "<div style='display:flex;gap:6px;margin-top:6px;max-width:360px'><button type='button' data-mt='clr' style='flex:0 0 auto;min-height:40px;padding:0 12px;border-radius:9px;border:1px solid #DCE3EB;background:#fff;font:inherit;font-weight:800'>書き直す</button><button type='button' data-mt='sig' style='flex:1;min-height:40px;border-radius:9px;border:0;background:#1F6FB5;color:#fff;font:inherit;font-weight:800'>このサインで確認済みにする</button></div>";
    bd.innerHTML = h;
    var ft = el("div", "display:flex;gap:8px;padding:8px 12px calc(env(safe-area-inset-bottom,0px) + 8px);border-top:1px solid #DCE3EB");
    var bs = el("button", "flex:1;min-height:48px;border-radius:12px;border:0;background:#06C755;color:#fff;font:inherit;font-size:15px;font-weight:900", "LINE などで送る（文字）"); bs.type = "button"; bs.onclick = share; ft.appendChild(bs);
    ov.appendChild(hd); ov.appendChild(bd); ov.appendChild(ft); document.body.appendChild(ov);
    var cv = bd.querySelector("#mt45c"), cx = cv.getContext("2d"), drawn = false, dn = false;
    cx.lineWidth = 5; cx.lineCap = "round"; cx.lineJoin = "round"; cx.strokeStyle = "#111";
    var pt = function(e){ var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    cv.addEventListener("pointerdown", function(e){ dn = true; drawn = true; var p = pt(e); cx.beginPath(); cx.moveTo(p[0], p[1]); try { cv.setPointerCapture(e.pointerId); } catch(x){} e.preventDefault(); });
    cv.addEventListener("pointermove", function(e){ if (!dn) return; var p = pt(e); cx.lineTo(p[0], p[1]); cx.stroke(); e.preventDefault(); });
    cv.addEventListener("pointerup", function(){ dn = false; }); cv.addEventListener("pointercancel", function(){ dn = false; });
    bd.querySelector("[data-mt=clr]").onclick = function(){ cx.clearRect(0, 0, cv.width, cv.height); drawn = false; };
    bd.querySelector("[data-mt=sig]").onclick = function(){ if (!drawn){ say("先に指でサインを書いてもらってください"); return; }
      try { if (typeof pushUndo === "function") pushUndo(); S.sign1045 = { img: cv.toDataURL("image/png"), t: Date.now(), n: g.dec.length }; if (typeof save === "function") save(); } catch(e){}
      try { window.SND1047 && SND1047.play("ok"); } catch(e){} say("確認済みにしました（日付とサインを残しました）"); sheet(); };
    bd.querySelector("[data-mt=bud]").onclick = function(){ setBudget(function(){ sheet(); }); };
  }
  /* ---- 声でメモ（物ごと） ---- */
  function memo(o, title, done){
    if (!o) return; var old = document.getElementById("mt1045m"); if (old) old.remove();
    var ov = el("div", "position:fixed;inset:0;z-index:2147483400;background:rgba(0,0,0,.35);display:flex;align-items:flex-end"); ov.id = "mt1045m";
    var pn = el("div", "width:100%;background:#fff;border-radius:16px 16px 0 0;padding:12px 12px calc(env(safe-area-inset-bottom,0px) + 12px);box-sizing:border-box");
    pn.appendChild(el("div", "font-size:15px;font-weight:900", "メモ：" + (title || "")));
    pn.appendChild(el("div", "font-size:12px;color:#5B6673;margin:2px 0 6px", "キーボードのマイク（🎤）を押して話すと、そのまま文字になります"));
    var ta = el("textarea", "width:100%;box-sizing:border-box;min-height:96px;border:1.5px solid #9AA6B2;border-radius:10px;padding:8px;font:inherit;font-size:16px"); ta.value = o.memo1045 || ""; ta.placeholder = "例：ここは来年でいい／色は奥さんが決める";
    pn.appendChild(ta);
    var r = el("div", "display:flex;gap:6px;margin-top:8px");
    var mk = function(t, css, fn){ var b = el("button", "min-height:46px;border-radius:10px;font:inherit;font-weight:800;" + css, t); b.type = "button"; b.onclick = fn; r.appendChild(b); };
    var fin = function(v){ ov.remove(); if (done) done(v); };
    if (o.memo1045) mk("消す", "flex:0 0 auto;padding:0 12px;border:1px solid #F3C2C2;background:#fff;color:#B91C1C", function(){ fin(""); });
    mk("やめる", "flex:0 0 auto;padding:0 12px;border:1px solid #DCE3EB;background:#fff", function(){ ov.remove(); });
    mk("残す", "flex:1;border:0;background:#1F6FB5;color:#fff", function(){ fin(String(ta.value || "").trim()); });
    pn.appendChild(r); ov.appendChild(pn); document.body.appendChild(ov); setTimeout(function(){ try { ta.focus(); } catch(e){} }, 60);
  }
  /* 見積の画面のボタン（data-e7mt） */
  document.addEventListener("click", function(e){
    var b = e.target && e.target.closest ? e.target.closest("[data-e7mt]") : null; if (!b) return;
    if (b.dataset.e7mt === "list") sheet(); else if (b.dataset.e7mt === "bud") setBudget(function(){ try { if (window.EST721 && EST721.isOpen()){ EST721.close(); EST721.open(); } } catch(x){} });
  });
  window.MT1045 = { v: 1, sheet: sheet, bar: bar, total: total, budget: budget, setBudget: setBudget, memo: memo, text: text, gather: gather };
})();
