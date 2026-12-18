// @block mimawari
/* 見回りの口（CAD-1193 Opus 12/18。設計 test/見回りの設計.md §4）
   見回り（test/mimawari.mjs）がアプリを見る時は、この口だけを使う。アプリの中の関数名を見回りが直接呼ばない＝画面を作り替えても見回りが壊れない。
   中の名前が変わった時は、ここだけ直す。口の関数は「読むだけ」。家を変えてよいのは open・tsukuru・modosu・susumeru だけ。
   画面・操作・見積には何も足していない（エラーを覚えておく見張りだけ。表には出ない）。 */
(function(){
  "use strict";
  var q = function(fn, d){ try { var v = fn(); return v === undefined ? d : v; } catch(e){ return d; } };
  var num = function(v){ var n = Number(v); return isFinite(n) ? Math.round(n * 100) / 100 : v; };
  /* アプリが自分で覚えるエラー（画面まで届いた物だけ。黙って続ける所の物は、見回りがブラウザの道具で数える） */
  var ERR = [];
  var keep = function(kind, msg, src){ try { if (ERR.length >= 50) ERR.shift(); ERR.push({k: kind, m: String(msg || "").slice(0, 300), s: String(src || "").slice(0, 120), t: Date.now()}); } catch(e){} };
  try {
    window.addEventListener("error", function(ev){ keep("error", ev && (ev.message || (ev.error && ev.error.message)), ev && ev.filename ? ev.filename.split("/").pop() + ":" + ev.lineno : ""); });
    window.addEventListener("unhandledrejection", function(ev){ var r = ev && ev.reason; keep("promise", r && (r.message || r), ""); });
  } catch(e){}

  /* 見積：画面・PDF と同じ calc() の行を、工事の札ごとに */
  function mitsumori(){
    var C = calc(), koji = "", out = [], mk0 = 1 / (1 - ((S && S.margin) || 0) / 100);   /* 行に mk が無い時（あとから足す金物代など）は、calc と同じく工事の利益率 */
    (C.rows || []).forEach(function(r){
      if (!r) return;
      if (r.grp){ koji = String(r.grp).replace(/^■\s*/, ""); return; }
      out.push({koji: koji, name: r.name == null ? "" : String(r.name), spec: r.spec == null ? "" : String(r.spec).replace(/\s+/g, " "), qty: r.qty == null ? "" : String(r.qty), genka: num(r.cost), uri: num((+r.cost || 0) * (r.mk || mk0)), note: r.note ? String(r.note).replace(/\s+/g, " ") : "", chui: !!(r.zoNote || r.intNote || r.sjNote)});
    });
    return {rows: out, genka: num(C.genka), mitsu: num(C.mitsu), genkaReal: num(C.genkaReal), nobeT: num(C.nobeT), tsubo: num(C.tsubo), area: num(C.area)};
  }
  /* 見積の前のチェック（画面と同じ物） */
  function chui(){ return (HB.__check434() || []).map(function(o){ return {lv: o.lv || 1, t: String(o.t || "")}; }); }
  /* 図面集（ぜんぶ）：画面と同じ dzOpen411 で作って、紙を読む。keep の時は開いたまま（見回りが紙の中を測る）。 */
  function kami(opt){
    opt = opt || {};
    var all0 = window.__dzAll1113; window.__dzAll1113 = true;
    try { dzOpen411(); } finally { window.__dzAll1113 = all0; }
    var box = document.getElementById("dz411"); if (!box) return [];
    var names = box.querySelectorAll(".dzActName"), L = [];
    box.querySelectorAll(".dzSheet").forEach(function(sh, i){
      var t = names[i] ? names[i].textContent : "", m = t.match(/^(\S+)\s+(.*)$/), svg = sh.querySelector("svg.dzSvg");
      L.push({no: m ? m[1] : t, name: m ? m[2] : "", ok: !/この図面は、まだ描けません/.test(sh.textContent), sen: svg ? svg.querySelectorAll("line,path,polyline,polygon,rect,circle,ellipse").length : 0, ji: svg ? svg.querySelectorAll("text").length : 0});
    });
    if (!opt.keep) kamiClose();
    return L;
  }
  function kamiClose(){ var box = document.getElementById("dz411"); if (box){ box.style.display = "none"; box.innerHTML = ""; } document.body.classList.remove("dzPrint411"); }
  /* 全部の階の物（今の階は S、ほかの階は控え S.fl[i].snap） */
  function zenkai(k){
    var out = [];
    if (Array.isArray(S.fl) && S.fl.length > 1) S.fl.forEach(function(f, i){ var L = i === (S.fi || 0) ? S[k] : (f && f.snap ? f.snap[k] : null); (L || []).forEach(function(x){ out.push([i + 1, x]); }); });
    else (S[k] || []).forEach(function(x){ out.push([1, x]); });
    return out;
  }
  /* 家の中身（数を比べる元） */
  function mono(){
    var R = q(function(){ return roomsCalc().rooms; }, []) || [];
    return {
      heya: R.map(function(r){ return {name: String(r.label || r.name || ""), menseki: num(r.area)}; }),
      tategu: q(function(){ return zenkai("sashes").filter(function(a){ return a[1] && a[1].drawn !== false; }).map(function(a){ var s = a[1]; return {kai: a[0], cat: s.cat || "", name: s.name || "", w: s.w, h: s.h, st: s.st || "new"}; }); }, []),
      shomei: q(function(){ return zenkai("lights").map(function(a){ return {kai: a[0], k: a[1].k, act: a[1].act || "new"}; }); }, []),
      setsubi: q(function(){ return (S.extras || []).map(function(x){ return {k: x.k, n: x.n || 1}; }); }, []),
      kai: q(function(){ return Array.isArray(S.fl) ? S.fl.length : 1; }, 1), mode: q(function(){ return S.mode; }, "")
    };
  }
  /* 読み込みが落ち着くまで（カタログ・絵）：新しい読み込みが ms の間なければ終わり */
  function ready(ms, max){
    ms = ms || 1200; max = max || 20000;
    return new Promise(function(res){
      var t0 = Date.now(), n0 = -1, tq = Date.now();
      (function tick(){
        var n = q(function(){ return performance.getEntriesByType("resource").length; }, 0);
        if (n !== n0){ n0 = n; tq = Date.now(); }
        if (Date.now() - tq >= ms || Date.now() - t0 >= max) return res({ok: Date.now() - t0 < max, yonda: n});
        setTimeout(tick, 200);
      })();
    });
  }
  window.MIMAWARI = {
    ver: 1,
    /* 現場1つ分の記録を仮の現場「見回り」として開く（ページを開き直す）。翔伍の現場一覧のほかの現場には触らない */
    open: function(kiroku){
      var id = "mimawari";
      localStorage.setItem("zochiku-p-" + id, JSON.stringify(kiroku || {}));
      var P = q(function(){ return JSON.parse(localStorage.getItem("zochiku-projects-v1")); }, null) || {list: []};
      P.list = (P.list || []).filter(function(x){ return x && x.id !== id; }).concat([{id: id, name: "見回り", mode: (kiroku && kiroku.mode) || "zo", upd: Date.now()}]);
      P.cur = id; localStorage.setItem("zochiku-projects-v1", JSON.stringify(P));
      location.reload();
    },
    ready: ready,
    /* 後から読むカタログ（造作材など）が読めたか。読めない時（電波なし）は見回りが時間で切る */
    ready0: function(){ return q(function(){ return !window.ZOU935 || ZOU935.ready; }, true); },
    mitsumori: mitsumori,
    chui: chui,
    kami: kami, kamiClose: kamiClose,
    mono: mono,
    kiroku: function(){ return JSON.parse(JSON.stringify(S)); },
    hozon: function(){ try { save(); return true; } catch(e){ return false; } },
    /* 戻す・進める：画面のボタンと同じ所を押す（ボタンが無い時は false） */
    modosu: function(){ var b = document.getElementById("undoBtn"); if (!b || b.disabled) return false; b.click(); return true; },
    susumeru: function(){ var b = document.getElementById("redoBtn"); if (!b || b.disabled) return false; b.click(); return true; },
    /* 試しの1手：明かりを1つ足す（戻すの控えを取ってから。指で置いた時と同じく pushUndo を通す） */
    akariTasu: function(x, y){ pushUndo(); S.lights = (S.lights || []).concat([{k: "down", x: x, y: y, act: "new", nid: "lmm" + Date.now().toString(36)}]); try { save(); } catch(e){} try { undoUi(); } catch(e){} return S.lights.length; },
    errors: function(){ return ERR.slice(); },
    /* 画面：図面の点（mm）が画面のどこか（ロボットが部屋・壁を指で押す時に使う）。図面が見えていなければ null */
    gamen: {
      xy: function(x, y){ var sv = document.getElementById("k2Ov") || document.getElementById("k3Ov"); if (!sv) return null; var M = sv.getScreenCTM(); if (!M) return null; var r = sv.getBoundingClientRect(); if (r.width < 50) return null; return [M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f]; },
      heya: function(){ return q(function(){ return (S.roomNames || []).map(function(r){ return {name: r.name, p: r.p}; }); }, []); },
      kabe: function(){ return q(function(){ var P = pts(), L = []; P.forEach(function(p, i){ var n = P[(i + 1) % P.length]; L.push({name: "外壁" + (i + 1), p: [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2]}); }); (S.parts2D || []).forEach(function(z, i){ L.push({name: "間仕切り" + (i + 1), p: [(z.x1 + z.x2) / 2, (z.y1 + z.y2) / 2]}); }); return L; }, []); }
    },
    /* ［おかしい所を知らせる］（CAD-1196）：その時の家の記録・直前の5手（戻すの控え）・版・覚えているエラーを1つのファイルにして、
       iPhone の共有で Claude に渡す。受け取った Claude は node test/mimawari.mjs --ie <ファイル> でそのまま見回りにかけられる（説明を書かなくても同じ家で試せる） */
    okashii: function(){
      var memo = "";
      try { memo = window.prompt("どこがおかしい？（書かなくても大丈夫です）", "") || ""; } catch(e){}
      var d = new Date(), z = function(n){ return ("0" + n).slice(-2); };
      var rep = {kind: "見積即答CAD おかしい報告", v: 1, toki: d.toISOString(), memo: memo,
        ban: q(function(){ return window.APP_VER || ""; }, ""),
        gamen: {w: innerWidth, h: innerHeight, ua: navigator.userAgent.slice(0, 160)},
        kiroku: q(function(){ return JSON.parse(JSON.stringify(S)); }, null),
        tejun: q(function(){ return undoStack.slice(-5); }, []),
        errors: ERR.slice(-20)};
      var name = "okashii-houkoku-" + d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + "-" + z(d.getHours()) + z(d.getMinutes()) + ".json";
      var blob = new Blob([JSON.stringify(rep)], {type: "application/json"}), file = null;
      try { file = new File([blob], name, {type: "application/json"}); } catch(e){}
      var dl = function(){ var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function(){ try { URL.revokeObjectURL(a.href); a.remove(); } catch(e){} }, 4000); };
      try { if (file && navigator.canShare && navigator.canShare({files: [file]})) { navigator.share({files: [file], title: "おかしい所", text: memo || "見積即答CAD のおかしい所"}).catch(function(){}); return name; } } catch(e){}
      dl(); return name;
    }
  };
})();
