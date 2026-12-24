// @block fl991
/* ---------- CAD-991（翔伍 12/08「じゅうちゃんの報告よんでアプリに入れ込んで」）：床（フローリング）のカタログを、じゅうちゃんの枝 data から自動で読む。
   今までの床のカタログ（CAD-793）は、大建・Panasonic・朝日ウッドテックをアプリの中に書き込んだままで、12/07 にじゅうちゃんが足した
   イクタ・ノダ・ウッドワン・LIXIL・永大・東洋テックスが出ていなかった。
   index.json で group が「フローリング」の物を全部読み、TEIKA388（床の定価）に足す（じゅうちゃんがメーカーを足せば、アプリを直さなくても入る）。
   値段は㎡単価（税抜・定価）：perPrice（円/㎡）があればそれ、無ければ ケース定価 ÷ 1ケースの㎡（atari）。同じ品番がもうある時は足さない。
   読んだ物は端末に控えて、次からは電波が無くても出る。床の画面（メーカー → 商品）にそのまま並ぶ ---------- */
(function(){
  "use strict";
  if (typeof TEIKA388 === "undefined") return;
  var MK = { daiken: "大建工業", panasonic: "Panasonic", woodtec: "朝日ウッドテック", asahi: "朝日ウッドテック", ikuta: "イクタ", noda: "ノダ", woodone: "ウッドワン", lixil: "LIXIL", eidai: "永大産業", toyotex: "東洋テックス", sangetsu: "サンゲツ", toli: "東リ", tajima: "タジマ" };
  var FK1212 = { "フローリング": "flComp", "フロアタイル": "floorFin", "クッションフロア": "flCF" };   /* CAD-1212：フロアタイル・クッションフロアも同じ仕組みで（前はサンゲツ・東リをアプリに書き込んだ分だけで、タジマなどを足しても出なかった） */
  var KEY = "fl991", rows = [];
  function base(){ return window.CAT705_BASE || "data/catalog/"; }
  function get(u){ return fetch(u, { cache: "no-cache" }).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function num(v){ v = +v; return isFinite(v) && v > 0 ? v : 0; }
  function flat(e, d){
    var mk = String(e.maker || (d && d.maker) || "").toLowerCase(), maker = MK[mk] || e.maker || mk, SN = {}, out = [];
    ((d && d.pick) || []).forEach(function(p){ if (p && p.id === "kind") (p.values || []).forEach(function(v){ if (v && v.id) SN[v.id] = v.name || ""; }); });
    ((d && Array.isArray(d.base)) ? d.base : []).forEach(function(r){
      if (!r) return;
      var hb = String(r.hinban || r.hb || "").trim(), ser = r.series || SN[r.kind] || "", nm = String(r.name || ((ser ? ser + " " : "") + (r.color || ""))).trim(), fk = FK1212[e.group] || "flComp";
      if (fk !== "flComp" && r.name && ser && nm.indexOf(ser) < 0) nm = ser + " " + nm;   /* タイルは「Aサイズ」だけでは分からないので、シリーズの名前を付ける */
      var a = r.unit === "坪" ? 3.3 : num(r.atari);   /* CAD-1212：単位が「坪」の値段は1坪（3.3㎡）の値段。前は1ケースの面積（1.65㎡＝半坪）で割っていて、東洋テックスの12品が倍の値段だった */
      var pr = r.perUnit === "㎡" && num(r.perPrice) ? num(r.perPrice) : (num(r.teika) && a ? Math.round(num(r.teika) / a) : 0);
      if (!hb || !nm || !pr) return;
      var w = num(r.sizeW), l = num(r.sizeH);
      var col = r.color || (ser && nm.indexOf(ser) === 0 ? nm.slice(ser.length).replace(/^[\s　：:・]+/, "") : "");
      out.push({ id: "c991-" + mk + "-" + hb.replace(/[^\w\-]/g, ""), maker: maker, name: nm + (w && l ? "（" + w + "×" + l + "）" : ""), price: pr, fk: fk, hb: hb, col: col || undefined, w: w || undefined, l: l || undefined,
        hex: /^#[0-9a-f]{6}$/i.test(r.colHex || "") ? r.colHex.toLowerCase() : undefined, src: (d && d.src ? d.src : maker + " 公式カタログ") + (r.page ? " p." + r.page : "") + "（じゅうちゃん収集・税抜定価）" });
    });
    return out;
  }
  /* 足す：同じメーカー・同じ品番がもうある時（CAD-793 に書き込んである3社など）は足さない */
  function add(R){
    var have = {}, n = 0; TEIKA388.forEach(function(t){ have[t.id] = t; if (t.hb) have[t.maker + "|" + t.hb] = t; });
    R.forEach(function(e){ var o = have[e.id] || have[e.maker + "|" + e.hb]; if (o){ if (o !== e && String(o.id).indexOf("c991-") === 0 && o.id === e.id) Object.assign(o, e); return; }   /* CAD-1212：端末の控え（前の値段）で先に並べた物は、読めたカタログの値段に替える */
      have[e.id] = have[e.maker + "|" + e.hb] = e; TEIKA388.push(e); n++; });
    return n;
  }
  /* CAD-1197：カタログの控えは IndexedDB（大きい入れ物）に。localStorage（約5MB）に入れていたら造作材だけで いっぱい（約5M字）になり、
     現場の保存まで書けなくなっていた（見回り 12/18：QuotaExceededError）。前の控えは localStorage から消して空ける */
  var KV1197 = (function(){ var dbp = null; function db(){ return dbp || (dbp = new Promise(function(ok, ng){ try { var r = indexedDB.open("mitsumori-cache", 1); r.onupgradeneeded = function(){ r.result.createObjectStore("kv"); }; r.onsuccess = function(){ ok(r.result); }; r.onerror = function(){ ng(r.error); }; } catch(e){ ng(e); } })); }
    return { get: function(k){ return db().then(function(d){ return new Promise(function(ok){ try { var t = d.transaction("kv").objectStore("kv").get(k); t.onsuccess = function(){ ok(t.result || null); }; t.onerror = function(){ ok(null); }; } catch(e){ ok(null); } }); }).catch(function(){ return null; }); },
      set: function(k, v){ return db().then(function(d){ return new Promise(function(ok){ try { var tx = d.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = function(){ ok(true); }; tx.onerror = function(){ ok(false); }; } catch(e){ ok(false); } }); }).catch(function(){ return false; }); } };
  })();
  function oldLS1197(k){ var c = null; try { var s = localStorage.getItem(k); if (s){ c = JSON.parse(s); localStorage.removeItem(k); } } catch(e){ try { localStorage.removeItem(k); } catch(x){} } return c; }
  (function(){ var use = function(c){ if (c && Array.isArray(c.rows) && c.rows.length && !rows.length){ rows = c.rows; add(rows); } };
    var o = oldLS1197(KEY); if (o){ use(o); KV1197.set(KEY, o); } else KV1197.get(KEY).then(use); })();
  function load(){
    get(base() + "index.json").then(function(I){
      var E = (Array.isArray(I) ? I : []).filter(function(e){ return e && FK1212[e.group] && e.file; });
      if (!E.length) return;
      return Promise.all(E.map(function(e){ return get(base() + e.file).then(function(d){ return flat(e, d); }, function(){ return null; }); })).then(function(D){
        var R = [], miss = {};
        D.forEach(function(x, i){ if (x) R = R.concat(x); else miss[MK[String(E[i].maker).toLowerCase()] || E[i].maker] = 1; });
        R = R.concat(rows.filter(function(r){ return miss[r.maker]; }));   /* 読めなかったメーカーは前の控え */
        if (!R.length) return;
        rows = R; add(R);
        KV1197.set(KEY, { at: Date.now(), rows: R });
      });
    }).catch(function(){});
  }
  window.fl991 = { load: load, count: function(){ return rows.length; } };
  setTimeout(load, 1500);   /* 開いてすぐの重さを避けて、少し後に裏で読む */
})();
