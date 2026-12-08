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
  var MK = { daiken: "大建工業", panasonic: "Panasonic", woodtec: "朝日ウッドテック", asahi: "朝日ウッドテック", ikuta: "イクタ", noda: "ノダ", woodone: "ウッドワン", lixil: "LIXIL", eidai: "永大産業", toyotex: "東洋テックス" };
  var KEY = "fl991", rows = [];
  function base(){ return window.CAT705_BASE || "https://raw.githubusercontent.com/itutuboshijuuken-lgtm/mitsumori-cad/data/data/catalog/"; }
  function get(u){ return fetch(u, { cache: "no-cache" }).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function num(v){ v = +v; return isFinite(v) && v > 0 ? v : 0; }
  function flat(e, d){
    var mk = String(e.maker || (d && d.maker) || "").toLowerCase(), maker = MK[mk] || e.maker || mk, SN = {}, out = [];
    ((d && d.pick) || []).forEach(function(p){ if (p && p.id === "kind") (p.values || []).forEach(function(v){ if (v && v.id) SN[v.id] = v.name || ""; }); });
    ((d && Array.isArray(d.base)) ? d.base : []).forEach(function(r){
      if (!r) return;
      var hb = String(r.hinban || r.hb || "").trim(), ser = r.series || SN[r.kind] || "", nm = String(r.name || ((ser ? ser + " " : "") + (r.color || ""))).trim();
      var a = num(r.atari) || (r.unit === "坪" ? 3.3 : 0);
      var pr = r.perUnit === "㎡" && num(r.perPrice) ? num(r.perPrice) : (num(r.teika) && a ? Math.round(num(r.teika) / a) : 0);
      if (!hb || !nm || !pr) return;
      var w = num(r.sizeW), l = num(r.sizeH);
      var col = r.color || (ser && nm.indexOf(ser) === 0 ? nm.slice(ser.length).replace(/^[\s　：:・]+/, "") : "");
      out.push({ id: "c991-" + mk + "-" + hb.replace(/[^\w\-]/g, ""), maker: maker, name: nm + (w && l ? "（" + w + "×" + l + "）" : ""), price: pr, fk: "flComp", hb: hb, col: col || undefined, w: w || undefined, l: l || undefined,
        hex: /^#[0-9a-f]{6}$/i.test(r.colHex || "") ? r.colHex.toLowerCase() : undefined, src: (d && d.src ? d.src : maker + " 公式カタログ") + (r.page ? " p." + r.page : "") + "（じゅうちゃん収集・税抜定価）" });
    });
    return out;
  }
  /* 足す：同じメーカー・同じ品番がもうある時（CAD-793 に書き込んである3社など）は足さない */
  function add(R){
    var have = {}, n = 0; TEIKA388.forEach(function(t){ have[t.id] = 1; if (t.hb) have[t.maker + "|" + t.hb] = 1; });
    R.forEach(function(e){ if (have[e.id] || have[e.maker + "|" + e.hb]) return; have[e.id] = have[e.maker + "|" + e.hb] = 1; TEIKA388.push(e); n++; });
    return n;
  }
  try { var c = JSON.parse(localStorage.getItem(KEY) || "null"); if (c && Array.isArray(c.rows)){ rows = c.rows; add(rows); } } catch(e){}
  function load(){
    get(base() + "index.json").then(function(I){
      var E = (Array.isArray(I) ? I : []).filter(function(e){ return e && e.group === "フローリング" && e.file; });
      if (!E.length) return;
      return Promise.all(E.map(function(e){ return get(base() + e.file).then(function(d){ return flat(e, d); }, function(){ return null; }); })).then(function(D){
        var R = [], miss = {};
        D.forEach(function(x, i){ if (x) R = R.concat(x); else miss[MK[String(E[i].maker).toLowerCase()] || E[i].maker] = 1; });
        R = R.concat(rows.filter(function(r){ return miss[r.maker]; }));   /* 読めなかったメーカーは前の控え */
        if (!R.length) return;
        rows = R; add(R);
        try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), rows: R })); } catch(e){}
      });
    }).catch(function(){});
  }
  window.fl991 = { load: load, count: function(){ return rows.length; } };
  setTimeout(load, 1500);   /* 開いてすぐの重さを避けて、少し後に裏で読む */
})();
