// @block same1047
/* ===== CAD-1047（翔伍 12/09「2と8やってみて」）=====
   ② 同じ物（Minecraft の「ブロックをつまむ」）：置いてある物を押して［同じ物］→ 商品・色・大きさまで同じ物を「持つ」。
      あとは壁・床をタップするたびに同じ物が付く（図面でも立体でも。終わる時は［終わり］／［やめる］）。
      向き・位置・メモは写さない（置いた所で決まる）。枕棚・中段は幅を写さない（置いた所の壁いっぱい）。
   ⑧ 音（タウンスケーパーの手ごたえ）：置いた＝「コトッ」、消した＝「スッ」、決めた＝「チン」。設定の［音］で消せる（localStorage）。 */
(function(){
  "use strict";
  if (window.SAME1047) return;
  /* ---- 音（ファイルを使わず、その場で作る短い音） ---- */
  var AC = null, KEY = "snd1047off";
  function on(){ try { return localStorage.getItem(KEY) !== "1"; } catch(e){ return true; } }
  function ctx(){ if (!AC){ var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { AC = new C(); } catch(e){ return null; } } try { if (AC.state === "suspended") AC.resume(); } catch(e){} return AC; }
  /* CAD-1063（翔伍 12/09「描く時効果音ついてないよ」）：iPhone は、指を離した・タップした時でないと音の口が開かない。
     描く時の最初の音は指を動かしている間（開けられない時）に鳴らすので、無音のままだった → 最初に画面を触って離した時に、黙って口を開けておく */
  function unlock(){
    var c = ctx(); if (!c) return;
    try { var b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch(e){}
    if (c.state === "running") ["touchend", "pointerup", "click", "keydown"].forEach(function(ev){ document.removeEventListener(ev, unlock, true); });
  }
  ["touchend", "pointerup", "click", "keydown"].forEach(function(ev){ document.addEventListener(ev, unlock, true); });
  function tone(c, t0, f0, f1, dur, vol, type){
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(f0, t0); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function play(kind){
    if (!on()) return; var c = ctx(); if (!c) return; var t = c.currentTime + 0.005;
    try {
      if (kind === "put"){ tone(c, t, 520, 300, 0.09, 0.22, "triangle"); tone(c, t + 0.012, 1400, 900, 0.03, 0.05, "sine"); }   /* コトッ（木を置いた音） */
      else if (kind === "del"){ tone(c, t, 700, 260, 0.13, 0.12, "sine"); }   /* スッ（下がる音） */
      else if (kind === "pita"){ tone(c, t, 210, 120, 0.06, 0.16, "sine"); tone(c, t, 1900, 1500, 0.018, 0.06, "square"); }   /* CAD-1062：ピタッ（壁にくっついた） */
      else if (kind === "tick"){ tone(c, t, 2300, 1700, 0.03, 0.15, "square"); tone(c, t, 900, 700, 0.025, 0.08, "triangle"); }   /* CAD-1063：iPhone の小さいスピーカーでも聞こえるように少し強く */   /* CAD-1048：カチッ（ペン先が角に吸い付いて降りた） */
      else if (kind === "ton"){ tone(c, t, 330, 200, 0.05, 0.12, "sine"); }   /* CAD-1048：トン（何も無い所にペンが降りた） */
      else if (kind === "ok"){ tone(c, t, 988, 988, 0.16, 0.14, "sine"); tone(c, t + 0.09, 1319, 1319, 0.22, 0.12, "sine"); }   /* チン */
    } catch(e){}
  }
  /* ---- 同じ物 ---- */
  var SKIP = {
    sashes: ["host", "wall", "pos", "nid", "id", "drawn", "flip", "memo1045"],
    tenken: ["x", "y", "nid", "id", "dir", "memo1045", "seF", "seFk", "room"],
    fx: ["wall", "u", "side", "room", "nid", "id", "at", "x", "y", "memo1045"],
    lights: ["x", "y", "nid", "id", "room", "memo1045"]
  };
  function copyOf(list, o){
    var c = JSON.parse(JSON.stringify(o || {}));
    (SKIP[list] || []).forEach(function(k){ delete c[k]; });
    Object.keys(c).forEach(function(k){ if (k.charAt(0) === "_") delete c[k]; });
    if (list === "tenken" && (o.k === "makura" || o.k === "chudan")) delete c.w;   /* 置いた所の壁いっぱい（CAD-1044） */
    return c;
  }
  function nameOf(list, o){
    var n = "";
    if (list === "sashes") n = (o.cat || "") + (o.name && o.name !== o.cat ? " " + o.name : "") + " " + (o.w || "");
    else { try { n = (list === "tenken" && typeof TKN !== "undefined" && TKN[o.k]) || (typeof FK !== "undefined" && FK[o.k] && FK[o.k][0]) || ""; } catch(e){} if (!n) n = list === "lights" ? (o.k === "down" ? "ダウンライト" : o.k === "ceil" ? "シーリング" : "照明") : (o.k || "物"); }
    if (o && o.cat705 && o.cat705.colorName) n += "（" + o.cat705.colorName + "）";
    return "同じ物：" + n;
  }
  /* 押した物を「持つ」。返り：持てた spec／null（持てない理由は say で出す） */
  function hold(list, o){
    var K2 = window.KAKU2, say = window.toast || function(){};
    if (!o || !K2 || !K2.spec){ return null; }
    try { if (!K2.state().usable){ say("同じ物は、平面図を開いている時（平面図から立体を開いた時も）に使えます"); return null; } } catch(e){ return null; }
    var sp, lab = nameOf(list, o), cp = copyOf(list, o);
    if (list === "sashes") sp = { cat: o.cat, name: o.name, w: o.w, h: o.h, frame: o.frame || "fixed", kind: "door", label: lab, copy1047: cp };
    else if (list === "tenken") sp = { put: "tk", k: o.k, label: lab, copy1047: cp };
    else if (list === "fx") sp = { put: "fx", k: o.k, label: lab, copy1047: cp };
    else if (list === "lights") sp = { put: "lt", k: o.k, label: lab, copy1047: cp };
    else return null;
    try { return K2.spec(sp); } catch(e){ return null; }
  }
  window.SND1047 = { play: play, on: on, set: function(v){ try { if (v) localStorage.removeItem(KEY); else localStorage.setItem(KEY, "1"); } catch(e){} } };
  window.SAME1047 = { v: 1, hold: hold, copyOf: copyOf };
})();
