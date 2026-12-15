
/* ---------- CAD-888（翔伍 12/03「探せんだろこんなの。根本的にかえよう」・じゅうちゃん例外公開／金曜にClaude検査）
   平面図の床は、置くの隣の［床］ボタンからだけ変える。絵付きで階層をたどる：
   種類（絵）→［標準ボタン＝後の工程を全部省く］→ 形・色（カタログの色）・模様 → 置く段階は
   タップ＝部屋ぜんぶ／なぞって囲む＝その場所だけ（説明バー表示・囲んだ後は数字で調整）。
   座上げ・置き床は「土台＋上の仕上げ」を同じ決め方で選び、最後に高さを FL+○○mm で決める。
   部屋が選ばれている時に押すと、その部屋へすぐ反映して「他の部屋も？」を聞く。
   床の置き方そのものは今の仕組み（HB.__ltSeg50／HB.__pushFloor）を使い、見積の計算は変えない ---------- */
(function(){
  "use strict";
  var $id = function(i){ return document.getElementById(i); };
  var esc = function(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var modal = function(){ return $id("modal"); }, mbox = function(){ return $id("mbox"); };
  var closeModal = function(){ var m = modal(); if (m) m.hidden = true; };
  var say = function(t){ try { toast(t); } catch(e){} };
  var X894 = { flOki: "置き床", flAge: "座上げ（小上がり）", flSheet: "フローリング" };   /* CAD-894：札に「flOki」と出ていた */
  var nmOf = function(fk){ try { return (window.FLPAT789 && FLPAT789.names && FLPAT789.names[fk]) || X894[fk] || fk; } catch(e){ return X894[fk] || fk; } };
  var swOf = function(fk, w, h){ try { return window.FLPAT789 && FLPAT789.svg ? FLPAT789.svg(fk, w || 52, h || 36) : ""; } catch(e){ return ""; } };
  var roomName = function(r){
    if (!r) return "部屋";
    try { var md = MADO.read(); var q = (md.rooms || []).filter(function(x){ return x.id === "r" + r.cid; })[0]; if (q) return q.disp || q.name || "部屋"; } catch(e){}
    return r.label || "部屋";
  };
  var roomRecs = function(r, fk){
    return (S.tatami || []).filter(function(o){
      if (!o || o.part) return false;
      if (fk && o.fk !== fk) return false;
      var q = null; try { q = roomAt((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2); } catch(e){}
      return q && q.cid === r.cid;
    });
  };

  /* ===== 床を置く（setFloor と同じ手順を、使える道具だけで） ===== */
  function applyWhole(r, fk){
    if (!r || !r.p || !HB || typeof HB.__ltSeg50 !== "function") return false;
    var pt = r.p, ok = false, before = JSON.stringify(S.tatami || []), rp0 = HB.__roomPt433;
    try {
      HB.__roomPt433 = null;
      try { sel = null; } catch(e){}
      HB.__floorArm = fk; ok = !!HB.__ltSeg50(pt);
      if (ok && JSON.stringify(S.tatami || []) === before){
        if (undoStack.length && undoStack[undoStack.length - 1] === undoSnap()) undoStack.pop();
        var inR = function(o){ var e = Math.min(200, (o.x1 - o.x0) / 4, (o.y1 - o.y0) / 4), c = [[(o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2], [o.x0 + e, o.y0 + e], [o.x1 - e, o.y0 + e], [o.x1 - e, o.y1 - e], [o.x0 + e, o.y1 - e]]; return c.every(function(q){ var rr = null; try { rr = roomAt(q[0], q[1]); } catch(e){} return rr && rr.cid === r.cid; }); };
        var mine = (S.tatami || []).filter(function(o){ return o && !o.h && o.fk !== "flAge" && !o.rm && inR(o); });
        if (mine.length){
          pushUndo(); var top = undoStack.length;
          mine.forEach(function(o){ o.rm = 1; });
          var mid = JSON.stringify(S.tatami || []);
          HB.__floorArm = fk; HB.__ltSeg50(pt);
          if (undoStack.length > top) undoStack.splice(top, undoStack.length - top);
          if (JSON.stringify(S.tatami || []) === mid){ mine.forEach(function(o){ delete o.rm; }); undoStack.pop(); }
        }
      }
    } catch(e){ ok = false; }
    try { HB.__floorArm = null; HB.__roomPt433 = rp0; } catch(e){}
    return ok;
  }
  /* 決めた中身（商品・模様・高さ・上の仕上げ）を、その部屋の新しい床の記録へ付ける */
  function stamp(r, fk, spec){
    var R = roomRecs(r, fk);
    if (!spec){ R.forEach(function(o){ delete o.tk388; }); }
    else R.forEach(function(o){
      if (spec.tk) o.tk388 = spec.tk; else if (spec.clearTk) delete o.tk388;
      if (spec.pat) o.pat888 = spec.pat;
      if (spec.h != null){ o.h = spec.h; if (o.det){ o.det.h = spec.h; } }
      if (spec.fin){ o.fin = spec.fin; if (o.det) o.det.fin = spec.fin; }
    });
    try { save(); } catch(e){}
    try { if (typeof drawPlan === "function") drawPlan(); } catch(e){}
    return R.length;
  }

  /* ===== 選ぶ画面（シート） ===== */
  var cur = null;   /* {room|null} */
  function sheet(html){
    var mb = mbox(); if (!mb) return;
    mb.innerHTML = html;
    /* 標準ボタンは青枠で目立たせる（翔伍の指示）。アプリ側の .btn 規則に勝つよう、直接スタイルで固定する */
    mb.querySelectorAll("[data-std888]").forEach(function(b){
      b.style.setProperty("border", "3px solid #2563B0", "important");
      b.style.setProperty("background", "#EAF1FC", "important");
      b.style.setProperty("color", "#2563B0", "important");
      b.style.setProperty("box-shadow", "0 0 0 2px #fff, 0 0 0 5px #2563B0", "important");
      b.style.setProperty("border-radius", "10px", "important");
      b.style.setProperty("font-weight", "900", "important");
    });
    var m = modal(); if (m) m.hidden = false;
  }
  function picBtn(fk, label, sub, attr){
    return "<button type='button' class='btn sub fl888pb' " + attr + "><span class='fl888sw'>" + swOf(fk) + "</span><span style='flex:1;text-align:left'><b>" + esc(label) + "</b>" + (sub ? "<small>" + esc(sub) + "</small>" : "") + "</span></button>";
  }
  function foot(backFn){
    return "<div class='row' style='margin-top:10px;display:flex;gap:8px'>" +
      (backFn ? "<button type='button' class='btn' id='fl888Back' style='flex:1;min-height:46px'>◀ 戻る</button>" : "") +
      "<button type='button' class='btn' id='fl888X' style='flex:1;min-height:46px'>閉じる</button></div>";
  }
  function wireFoot(backFn){
    var x = $id("fl888X"); if (x) x.onclick = closeModal;
    var b = $id("fl888Back"); if (b && backFn) b.onclick = backFn;
  }

  /* CAD-902（翔伍 12/04 了承）：じゅうちゃんの床の絵（組1・10枚。枝 data の data/illust）を「絵で選ぶ」に。今ある種類に当てる。
     ヘリンボーン・シェブロン→ヘリンボーン／幅広・ウォールナット・ホワイトオーク→フローリング（複合）の幅・色／大判タイル・テラゾー→フロアタイル／
     大理石柄CF→クッションフロア／琉球畳→畳（縁なし）／タイルカーペット→タイルカーペット（新しい種類・単価は仮）。柄・色の違いは pat888 に名前で残す（金額は種類の単価） */
  var IL902 = { herringbone: ["floor-herringbone.png", "ヘリンボーン", "flHerring", "", 1], chevron: ["floor-chevron.png", "シェブロン", "flHerring", "chevron"], wide: ["floor-wide.png", "幅広フローリング", "flComp", "wide"],
    dark: ["floor-dark.png", "ウォールナット", "flComp", "walnut"], white: ["floor-white.png", "ホワイトオーク", "flComp", "whiteoak"], tilebig: ["floor-tile-big.png", "大判タイル", "floorFin", "big"],
    terrazzo: ["floor-tile-terrazzo.png", "テラゾー", "floorFin", "terrazzo"], marble: ["floor-cf-marble.png", "大理石柄CF", "flCF", "marble"], ryukyu: ["floor-tatami-ryukyu.png", "琉球畳", "tatami", "ryukyu"], carpet: ["floor-carpet.png", "タイルカーペット", "flCarpet", ""] };
  var IL902_BASE = "https://raw.githubusercontent.com/itutuboshijuuken-lgtm/mitsumori-cad/data/data/illust/";
  function ill902(keys){
    keys = keys || Object.keys(IL902);
    return "<div style='margin-top:12px;font-size:14px;font-weight:800'>絵で選ぶ</div>" +
      "<div style='display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:4px'>" + keys.map(function(k){ var v = IL902[k];
        return "<button type='button' class='btn sub' data-il902='" + k + "' style='display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px;min-height:0'>" +
          "<img src='" + IL902_BASE + v[0] + "' alt='' loading='lazy' style='width:100%;aspect-ratio:1;object-fit:contain;border-radius:6px;background:#F4F1EA' onerror=\"this.style.visibility='hidden'\">" +
          "<b style='font-size:12.5px;line-height:1.2'>" + esc(v[1]) + "</b></button>"; }).join("") + "</div>";
  }
  function wireIll902(backFn){
    mbox().querySelectorAll("[data-il902]").forEach(function(b){ b.onclick = function(){ var v = IL902[b.getAttribute("data-il902")]; if (!v) return;
      if (v[4]) color888(v[2]);   /* ヘリンボーンは色まで選べる今の流れ */
      else decide(v[3] ? { fk: v[2], pat: v[3] } : { fk: v[2] }); }; });
  }

  /* --- 第1段：種類（絵付き） --- */
  function home888(){
    var r = cur.room;
    var h = "<h3>" + (r ? esc(roomName(r)) + "の床" : "床を選ぶ") + "</h3>" +
      "<p class='hint' style='margin:2px 0 8px'>" + (cur && cur.cb ? (cur.hint943 || "選んだら、立体で置きます。") : r ? "選ぶと、この部屋の床がそれになります。" : "種類を選んだら、部屋をタップ（全面）か、指で引っぱって四角（その場所だけ）で置きます。") + "</p>" +
      "<div class='fl888grid'>" +
      picBtn("flComp", "フローリング", "形・色まで選べる／標準もあり", "data-go888='wood'") +
      picBtn("floorFin", "フロアタイル", "色・商品まで選べる／標準もあり", "data-go888='tile'") +
      picBtn("flCF", "クッションフロア", "色→模様→種類の順／標準もあり", "data-go888='cf'") +
      picBtn("tatami", "畳", "", "data-fk888='tatami'") +
      picBtn("flDoma", "土間", "", "data-fk888='flDoma'") +
      picBtn("flCarpet", "タイルカーペット", "500角", "data-fk888='flCarpet'") +
      picBtn("flAge", "座上げ（小上がり）", "上の仕上げ＋高さFL+", "data-go888='age'") +
      picBtn("flOki", "置き床", "上の仕上げ＋高さFL+", "data-go888='oki'") +
      "<button type='button' class='btn sub fl888pb' data-go888='cat'><span class='fl888sw' style='display:flex;align-items:center;justify-content:center;background:#F3E9D2;font-size:20px'>🔍</span><span style='flex:1;text-align:left'><b>カタログから選ぶ</b><small>もう決まっている人用・検索つき</small></span></button>" +
      "</div>" + ill902(null) + domaDzHtml(r) + foot(null);
    sheet(h); wireFoot(null); wireIll902(home888);
    mbox().querySelectorAll("[data-go888]").forEach(function(b){ b.onclick = function(){
      var g = b.getAttribute("data-go888");
      if (g === "wood") wood888();
      else if (g === "tile") tile888();
      else if (g === "cf") cfTone888();
      else if (g === "age") age888();
      else if (g === "oki") oki888();
      else if (g === "cat") cat888("all", "");
    }; });
    mbox().querySelectorAll("[data-fk888]").forEach(function(b){ b.onclick = function(){ decide({ fk: b.getAttribute("data-fk888") }); }; });
    wireDz(r);
  }

  /* --- 土間の下がり（今の floorSheet にあった物を、部屋が選ばれている時だけ出す） --- */
  function domaRecs(r){ return r ? (S.tatami || []).filter(function(o){ if (!o || o.fk !== "flDoma") return false; var c = null; try { c = roomAt((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2); } catch(e){} return c && c.cid === r.cid; }) : []; }
  function domaDzHtml(r){
    var L = domaRecs(r); if (!L.length) return "";
    var v = null; for (var i = 0; i < L.length; i++) if (typeof L[i].dz === "number") v = L[i].dz;
    return "<div style='margin-top:12px;font-size:14px;font-weight:800'>土間の下がり：" + (v == null ? "180mm（目安）" : v + "mm") + "</div>" +
      "<p class='hint' style='margin:2px 0 6px'>まわりの床から土間の面まで。上がり框の高さです（見積は変わりません）</p>" +
      "<div style='display:grid;grid-template-columns:repeat(4,1fr);gap:6px'>" +
      [150, 180, 200].map(function(n){ return "<button type='button' class='btn sub' data-dz888='" + n + "' style='min-height:44px" + (v === n ? ";border-color:var(--ai,#2563B0);color:var(--ai,#2563B0)" : "") + "'>" + n + "</button>"; }).join("") +
      "<button type='button' class='btn sub' data-dz888='pad' style='min-height:44px'>数字</button></div>";
  }
  function wireDz(r){
    mbox().querySelectorAll("[data-dz888]").forEach(function(b){ b.onclick = function(){
      var L = domaRecs(r); if (!L.length) return;
      var setDz = function(v){ try { pushUndo(); L.forEach(function(o){ o.dz = v; }); save(); } catch(e){} home888(); };
      var v = b.getAttribute("data-dz888");
      if (v === "pad"){ closeModal(); if (typeof openPad === "function") openPad({ title: "土間の下がり", sub: "まわりの床から土間の面まで（上がり框の高さ）", unit: "mm", std: false, value: (function(){ for (var i = 0; i < L.length; i++) if (typeof L[i].dz === "number") return L[i].dz; return 180; })(), done: function(nv){ if (nv != null && nv >= 0 && nv <= 600) setDz(Math.round(nv)); else home888(); } }); }
      else setDz(+v);
    }; });
  }

  /* --- フローリング：標準＋形の派生 --- */
  function wood888(){
    var h = "<h3>フローリング</h3>" +
      "<button type='button' class='btn fl888std' data-std888='1'>標準でいい</button>" +
      "<p class='hint' style='margin:0 0 8px'>こだわる人は、形から選んでください。</p>" +
      "<div class='fl888grid'>" +
      picBtn("flComp", "フローリング", "複合フローリング・色まで選べる", "data-wood888='flComp'") +
      picBtn("flMuku", "無垢板15ミリ", "", "data-wood888='flMuku'") +
      picBtn("flMuku30", "無垢板30ミリ", "", "data-wood888='flMuku30'") +
      picBtn("flHerring", "ヘリンボーン", "色まで選べる", "data-wood888='flHerring'") +
      "</div>" + ill902(["herringbone", "chevron", "wide", "dark", "white"]) + foot(home888);
    sheet(h); wireFoot(home888);
    mbox().querySelector("[data-std888]").onclick = function(){ decide({ fk: "flComp", std: 1 }); };
    wireIll902(wood888);
    mbox().querySelectorAll("[data-wood888]").forEach(function(b){ b.onclick = function(){
      var fk = b.getAttribute("data-wood888");
      if (fk === "flComp" || fk === "flHerring") color888(fk);
      else decide({ fk: fk });
    }; });
  }

  /* --- フロアタイル：標準＋色・商品 --- */
  function tile888(){
    var h = "<h3>フロアタイル</h3>" +
      "<button type='button' class='btn fl888std' data-std888='1'>標準でいい</button>" +
      "<p class='hint' style='margin:0 0 8px'>こだわる人は、カタログの色・商品から選んでください。</p>" +
      "<button type='button' class='btn sub' data-tilecat888='1' style='width:100%;min-height:50px'>色・商品を選ぶ（カタログ）</button>" +
      foot(home888);
    sheet(h); wireFoot(home888);
    mbox().querySelector("[data-std888]").onclick = function(){ decide({ fk: "floorFin", std: 1 }); };
    mbox().querySelector("[data-tilecat888]").onclick = function(){ cat888("floorFin", ""); };
  }

  /* --- 色（カタログの色・商品。形で絞ってある） --- */
  function colorEntries(fk){
    if (typeof TEIKA388 === "undefined") return [];
    return TEIKA388.filter(function(t){
      if (fk === "flHerring") return t.fk === "flComp" && String(t.name || "").indexOf("ヘリンボーン") >= 0;
      return t.fk === "flComp" && String(t.name || "").indexOf("ヘリンボーン") < 0;
    });
  }
  function color888(fk){
    var L = colorEntries(fk);
    var h = "<h3>" + esc(nmOf(fk)) + "：色を選ぶ</h3>" +
      "<button type='button' class='btn fl888std' data-std888='1'>色は標準でいい</button>" +
      "<input type='text' class='fl888q' id='fl888Q' placeholder='色・メーカー・品番で探す'>" +
      "<div id='fl888L'></div>" + foot(wood888);
    sheet(h); wireFoot(wood888);
    mbox().querySelector("[data-std888]").onclick = function(){ decide({ fk: fk, std: 1 }); };
    var list = function(q){
      var A = L.filter(function(t){ return !q || (t.maker + " " + t.name + " " + (t.hb || "")).indexOf(q) >= 0; }).slice(0, 120);
      $id("fl888L").innerHTML = A.length ? A.map(function(t){
        return "<button type='button' class='btn sub fl888row' data-tk888='" + esc(t.id) + "'>" + (t.hex ? "<span class='fl888chip' style='background:" + esc(t.hex) + "'></span>" : "") + "<span>" + esc(t.maker) + " " + esc(t.name) + "<br><small style='font-weight:700;color:#5B6673'>定価 " + fmt(t.price) + "円/㎡" + (t.hb ? "・" + esc(t.hb) : "") + "</small></span></button>";
      }).join("") : "<p class='hint'>見つかりません</p>";
      $id("fl888L").querySelectorAll("[data-tk888]").forEach(function(b){ b.onclick = function(){ decide({ fk: fk, tk: b.getAttribute("data-tk888") }); }; });
    };
    var qi = $id("fl888Q"); qi.oninput = function(){ list(qi.value.trim()); }; list("");
  }

  /* --- クッションフロア：色 → 模様 → 種類 --- */
  var CF_TONES = [
    { id: "lw", nm: "明るい木目色", base: "#DDBE96", line: "#B98F5E" },
    { id: "dw", nm: "濃い木目色", base: "#8A6844", line: "#66482A" },
    { id: "wh", nm: "白・石系", base: "#E9E6DF", line: "#B9B2A4" },
    { id: "gy", nm: "グレー系", base: "#A7ADB2", line: "#7E868C" },
    { id: "be", nm: "ベージュ系", base: "#DCC7A8", line: "#B89B72" }
  ];
  var CF_PATS = [
    { id: "wood", nm: "木目調" }, { id: "stone", nm: "石目調" }, { id: "tile", nm: "タイル調" },
    { id: "plain", nm: "無地" }, { id: "geo", nm: "幾何学" }
  ];
  function cfSvg(tone, pat, w, h){
    w = w || 52; h = h || 36;
    var b = tone.base, l = tone.line, inner = "";
    if (pat === "wood") inner = "<rect width='64' height='44' fill='" + b + "'/><path d='M0 15h64M0 30h64' stroke='" + l + "' stroke-width='1.6'/><path d='M22 0v15M44 15v15M14 30v14' stroke='" + l + "' stroke-width='1.2'/><path d='M4 7q10-3 20 0t20 0M30 22q10-3 20 0' stroke='" + l + "' stroke-width='.8' fill='none' opacity='.6'/>";
    else if (pat === "stone") inner = "<rect width='64' height='44' fill='" + b + "'/><path d='M6 30q14-16 30-10t22-8M10 8q10 8 4 18M40 34q6-12-2-20' stroke='" + l + "' stroke-width='1.1' fill='none' opacity='.65'/><circle cx='48' cy='12' r='2.2' fill='" + l + "' opacity='.4'/><circle cx='16' cy='36' r='1.6' fill='" + l + "' opacity='.4'/>";
    else if (pat === "tile") inner = "<rect width='64' height='44' fill='" + b + "'/><path d='M0 22h64M21 0v44M43 0v44' stroke='" + l + "' stroke-width='2'/>";
    else if (pat === "geo") inner = "<rect width='64' height='44' fill='" + b + "'/><path d='M16 4l16 18-16 18L0 22zM48 4l16 18-16 18-16-18z' fill='none' stroke='" + l + "' stroke-width='1.6'/>";
    else inner = "<rect width='64' height='44' fill='" + b + "'/>";
    return "<svg width='" + w + "' height='" + h + "' viewBox='0 0 64 44' preserveAspectRatio='none' style='display:block'>" + inner + "</svg>";
  }
  function cfTone888(){
    var h = "<h3>クッションフロア：色</h3>" +
      "<button type='button' class='btn fl888std' data-std888='1'>標準でいい</button>" +
      "<p class='hint' style='margin:0 0 8px'>まず色みを選んでください。次に模様を選びます。</p>" +
      "<div class='fl888grid'>" + CF_TONES.map(function(t){
        return "<button type='button' class='btn sub fl888pb' data-tone888='" + t.id + "'><span class='fl888sw'>" + cfSvg(t, "wood") + "</span><span style='flex:1;text-align:left'><b>" + t.nm + "</b></span></button>";
      }).join("") + "</div>" + foot(home888);
    sheet(h); wireFoot(home888);
    mbox().querySelector("[data-std888]").onclick = function(){ decide({ fk: "flCF", std: 1, pat: "lw|wood", tk: cfStdEntry() }); };
    mbox().querySelectorAll("[data-tone888]").forEach(function(b){ b.onclick = function(){ cfPat888(b.getAttribute("data-tone888")); }; });
  }
  function cfStdEntry(){
    if (typeof TEIKA388 === "undefined") return null;
    var e = TEIKA388.filter(function(t){ return t.fk === "flCF" && String(t.name || "").indexOf("1.8") >= 0; })[0];
    return e ? e.id : null;
  }
  function cfPat888(toneId){
    var tone = CF_TONES.filter(function(t){ return t.id === toneId; })[0] || CF_TONES[0];
    var h = "<h3>クッションフロア：模様</h3>" +
      "<p class='hint' style='margin:0 0 8px'>色は「" + tone.nm + "」。次は模様です。</p>" +
      "<div class='fl888grid'>" + CF_PATS.map(function(p){
        return "<button type='button' class='btn sub fl888pb' data-pat888='" + p.id + "'><span class='fl888sw'>" + cfSvg(tone, p.id) + "</span><span style='flex:1;text-align:left'><b>" + p.nm + "</b></span></button>";
      }).join("") + "</div>" + foot(cfTone888);
    sheet(h); wireFoot(cfTone888);
    mbox().querySelectorAll("[data-pat888]").forEach(function(b){ b.onclick = function(){ cfType888(toneId, b.getAttribute("data-pat888")); }; });
  }
  function cfType888(toneId, patId){
    var L = (typeof TEIKA388 !== "undefined") ? TEIKA388.filter(function(t){ return t.fk === "flCF"; }) : [];
    var h = "<h3>クッションフロア：種類</h3>" +
      "<p class='hint' style='margin:0 0 8px'>厚みとメーカーで選びます（模様の品番は、現場で見本帳から決めます）。</p>" +
      L.map(function(t){ return "<button type='button' class='btn sub fl888row' data-tk888='" + esc(t.id) + "'><span>" + esc(t.maker) + " " + esc(t.name) + "<br><small style='font-weight:700;color:#5B6673'>定価 " + fmt(t.price) + "円/㎡</small></span></button>"; }).join("") +
      "<button type='button' class='btn sub fl888row' data-tk888=''><span>種類は選ばない（今の単価のまま）</span></button>" +
      foot(function(){ cfPat888(toneId); });
    sheet(h); wireFoot(function(){ cfPat888(toneId); });
    mbox().querySelectorAll("[data-tk888]").forEach(function(b){ b.onclick = function(){
      var id = b.getAttribute("data-tk888");
      decide({ fk: "flCF", tk: id || null, pat: toneId + "|" + patId });
    }; });
  }

  /* --- 座上げ・置き床：上の仕上げ → 高さ（FL+） --- */
  var AGE_FINS = [["tatami", "畳"], ["flComp", "フローリング"], ["flMuku", "無垢板15ミリ"], ["flCF", "クッションフロア"]];
  function age888(){
    var h = "<h3>座上げ（小上がり）</h3>" +
      "<button type='button' class='btn fl888std' data-std888='1'>標準でいい（FL+300・畳）</button>" +
      "<p class='hint' style='margin:0 0 8px'>こだわる人は、上の仕上げから選んでください。最後に高さを決めます。</p>" +
      "<div class='fl888grid'>" + AGE_FINS.map(function(f){ return picBtn(f[0], f[1], "", "data-agefin888='" + f[0] + "'"); }).join("") + "</div>" +
      foot(home888);
    sheet(h); wireFoot(home888);
    mbox().querySelector("[data-std888]").onclick = function(){ decide({ fk: "flAge", fin: "tatami", h: 300, std: 1 }); };
    mbox().querySelectorAll("[data-agefin888]").forEach(function(b){ b.onclick = function(){ height888("flAge", b.getAttribute("data-agefin888"), age888); }; });
  }
  /* CAD-1124（翔伍 12/15「おき床の組み方も色々」「新築もね」「事務所のカーペットみたいなの」）：置き床は「組み方」も決められる（src/ok1124.js）。
     ここで決めた組み方は家の初期（S.ok1124）になり、これから置く置き床の記録に入る（086 の stdZa138）。上の仕上げに フロアタイル・タイルカーペット を足した。
     高さの「標準」と選べる高さは、組み方で入る高さ（OK1124.minH）より下にしない。OAフロアは、パネルの高さ＋タイルカーペットで決まり */
  var OKI_FINS1124 = AGE_FINS.concat([["floorFin", "フロアタイル"], ["flCarpet", "タイルカーペット"]]);
  function ok1124(){ try { return window.OK1124 ? OK1124.def() : null; } catch(e){ return null; } }
  function okiStd1124(fin){ var o = ok1124(); return o ? OK1124.stdH(o, fin || "floorFin") : 100; }
  function okiStdTx1124(){ var a = okiStd1124("floorFin"), b = okiStd1124("tatami"); return "FL+" + a + (b > a ? "〜" + b : ""); }   /* 標準の高さは、上の仕上げの厚みで変わる（薄い物〜畳） */
  function oki888(){
    var o23 = ok1124(), oa23 = !!(o23 && o23.ts === "oa");
    var h = "<h3>置き床</h3>" +
      (o23 ? "<button type='button' class='btn sub' data-ok1124='1' style='width:100%;min-height:54px;margin:0 0 8px;text-align:left;padding:6px 12px;line-height:1.35'><small style='display:block;color:#555;font-weight:600'>組み方（押すと、絵を見ながら変えられます）</small><b>" + esc(OK1124.short(o23)) + "　▸</b></button>" : "") +
      (oa23 ? "<button type='button' class='btn fl888std' data-oa1124='1'>OAフロア（高さ" + o23.oh + "）＋タイルカーペットで置く</button>"
        : "<button type='button' class='btn fl888std' data-std888='1'>高さは標準でいい（" + okiStdTx1124() + "）</button>" +
          "<p class='hint' style='margin:0 0 8px'>こだわる人は、上の仕上げから選んでください。最後に高さを決めます。</p>" +
          "<div class='fl888grid'>" + OKI_FINS1124.map(function(f){ return picBtn(f[0], f[1], "", "data-agefin888='" + f[0] + "'"); }).join("") + "</div>") +
      foot(home888);
    sheet(h); wireFoot(home888);
    var bo23 = mbox().querySelector("[data-ok1124]");
    if (bo23) bo23.onclick = function(){ closeModal(); OK1124.open(o23, { title: "これから置く置き床", za: true, finK: "", noH: true }, function(){ try { save(); } catch(e){} });   /* 高さは、この後の［高さ］の段で決める */
      var tm23 = setInterval(function(){ if (!document.getElementById("ok1124s")){ clearInterval(tm23); oki888(); var m23 = modal(); if (m23) m23.hidden = false; } }, 150); };
    var ba23 = mbox().querySelector("[data-oa1124]");
    if (ba23){ ba23.onclick = function(){ decide({ fk: "flOki", fin: "flCarpet", h: o23.oh }); }; return; }
    mbox().querySelector("[data-std888]").onclick = function(){ okiFin893(); };
    mbox().querySelectorAll("[data-agefin888]").forEach(function(b){ b.onclick = function(){ height888("flOki", b.getAttribute("data-agefin888"), oki888); }; });
  }
  /* CAD-893：置き床の［標準］は高さだけ FL+100 に決めて、上の仕上げは必ず聞く */
  function okiFin893(){
    var h = "<h3>置き床（高さは標準 " + okiStdTx1124() + "）：上の仕上げ</h3>" +   /* CAD-1124：組み方と上の仕上げで入る高さに合わせた標準 */
      "<p class='hint' style='margin:0 0 8px'>置き床の上に張る仕上げを選んでください。</p>" +
      "<div class='fl888grid'>" + OKI_FINS1124.map(function(f){ return picBtn(f[0], f[1], "", "data-okifin893='" + f[0] + "'"); }).join("") + "</div>" +
      foot(oki888);
    sheet(h); wireFoot(oki888);
    mbox().querySelectorAll("[data-okifin893]").forEach(function(b){ b.onclick = function(){ var f23 = b.getAttribute("data-okifin893"); decide({ fk: "flOki", fin: f23, h: okiStd1124(f23) }); }; });
  }
  function height888(fk, fin, backFn){
    var presets = fk === "flAge" ? [150, 300, 350, 450] : [50, 100, 150, 200];
    var o23 = fk === "flOki" ? ok1124() : null, min23 = o23 ? OK1124.minH(o23, fin) : 0;   /* CAD-1124：組み方で入らない高さは出さない */
    if (o23){ presets = o23.ts === "none" ? [min23] : presets.filter(function(n){ return n >= min23; }); var s23 = OK1124.stdH(o23, fin); [s23, s23 + 50, s23 + 100].forEach(function(n){ if (presets.length < 4 && presets.indexOf(n) < 0 && o23.ts !== "none") presets.push(n); }); presets.sort(function(a, b){ return a - b; }); }
    var finNm = (OKI_FINS1124.filter(function(f){ return f[0] === fin; })[0] || [])[1] || fin;
    var h = "<h3>" + esc(nmOf(fk)) + "：高さ</h3>" +
      "<p class='hint' style='margin:0 0 8px'>上の仕上げは「" + esc(finNm) + "」。最後に、床（FL）から何ミリ上げるか決めてください。" + (min23 ? (o23.ts === "none" ? "（束なしの組み方なので、高さは根太と板で決まります）" : "（今の組み方は " + min23 + "mm から）") : "") + "</p>" +
      "<div style='display:grid;grid-template-columns:repeat(4,1fr);gap:6px'>" +
      presets.map(function(n){ return "<button type='button' class='btn sub' data-h888='" + n + "' style='min-height:48px'>FL+" + n + "</button>"; }).join("") +
      "</div>" +
      "<button type='button' class='btn sub' data-h888='pad' style='width:100%;min-height:46px;margin-top:8px'>数字で入れる</button>" +
      foot(backFn);
    sheet(h); wireFoot(backFn);
    var done = function(v){ decide({ fk: fk, fin: fin, h: v }); };
    mbox().querySelectorAll("[data-h888]").forEach(function(b){ b.onclick = function(){
      var v = b.getAttribute("data-h888");
      if (v === "pad"){ closeModal(); if (typeof openPad === "function") openPad({ title: "高さ（FLから）", sub: "床の仕上がり面から何ミリ上げるか", unit: "mm", std: false, value: fk === "flAge" ? 300 : 100, done: function(nv){ if (nv != null && nv > 0 && nv <= 1000 && !(min23 && nv < min23)) done(Math.round(nv)); else { if (min23 && nv > 0 && nv < min23) say("今の組み方は " + min23 + "mm より低くできません"); height888(fk, fin, backFn); } } }); }
      else done(+v);
    }; });
  }

  /* --- カタログから選ぶ（決まっている人用・検索つき。形で絞れる） --- */
  function cat888(shape, q0){
    var shapes = [["all", "すべて"], ["flComp", "フローリング"], ["flHerring", "ヘリンボーン"], ["floorFin", "フロアタイル"], ["flCF", "クッションフロア"]];
    var h = "<h3>カタログから選ぶ</h3>" +
      "<div class='fl888chips'>" + shapes.map(function(s){ return "<button type='button' class='btn" + (shape === s[0] ? "" : " sub") + "' data-sh888='" + s[0] + "'" + (shape === s[0] ? " style='background:#2563B0;color:#fff;border-color:#2563B0'" : "") + ">" + s[1] + "</button>"; }).join("") + "</div>" +
      "<input type='text' class='fl888q' id='fl888Q' placeholder='名前・メーカー・品番で探す' value='" + esc(q0 || "") + "'>" +
      "<div id='fl888L'></div>" + foot(home888);
    sheet(h); wireFoot(home888);
    mbox().querySelectorAll("[data-sh888]").forEach(function(b){ b.onclick = function(){ cat888(b.getAttribute("data-sh888"), $id("fl888Q").value.trim()); }; });
    var match = function(t){
      if (shape === "all") return t.fk === "flComp" || t.fk === "floorFin" || t.fk === "flCF";
      if (shape === "flHerring") return t.fk === "flComp" && String(t.name || "").indexOf("ヘリンボーン") >= 0;
      if (shape === "flComp") return t.fk === "flComp" && String(t.name || "").indexOf("ヘリンボーン") < 0;
      return t.fk === shape;
    };
    var list = function(q){
      var L = (typeof TEIKA388 !== "undefined") ? TEIKA388.filter(function(t){ return match(t) && (!q || (t.maker + " " + t.name + " " + (t.hb || "")).indexOf(q) >= 0); }).slice(0, 120) : [];
      $id("fl888L").innerHTML = L.length ? L.map(function(t){
        var fk = String(t.name || "").indexOf("ヘリンボーン") >= 0 ? "flHerring" : t.fk;
        return "<button type='button' class='btn sub fl888row' data-tk888='" + esc(t.id) + "' data-fk888='" + fk + "'>" + (t.hex ? "<span class='fl888chip' style='background:" + esc(t.hex) + "'></span>" : "") + "<span>" + esc(t.maker) + " " + esc(t.name) + "<br><small style='font-weight:700;color:#5B6673'>定価 " + fmt(t.price) + "円/㎡" + (t.hb ? "・" + esc(t.hb) : "") + "</small></span></button>";
      }).join("") : "<p class='hint'>見つかりません</p>";
      $id("fl888L").querySelectorAll("[data-tk888]").forEach(function(b){ b.onclick = function(){ decide({ fk: b.getAttribute("data-fk888"), tk: b.getAttribute("data-tk888") }); }; });
    };
    var qi = $id("fl888Q"); qi.oninput = function(){ list(qi.value.trim()); }; list((q0 || "").trim());
  }

  /* ===== 決めた後の動き ===== */
  function specOf(d){
    if (d.std) return d.tk ? { tk: d.tk, pat: d.pat || null } : null;
    var s = {};
    if (d.tk) s.tk = d.tk; else s.clearTk = 1;
    if (d.pat) s.pat = d.pat;
    if (d.h != null) s.h = d.h;
    if (d.fin) s.fin = d.fin;
    return s;
  }
  function decide(d){
    closeModal();
    var spec = specOf(d);
    if (cur && typeof cur.cb === "function"){ var cb943 = cur.cb; cur.cb = null; try { cb943(d, spec); } catch(e){ try { console.warn("[FL888] pick", e); } catch(x){} } return; }   /* CAD-943（L6）：立体から開いた時は、選んだ物を立体へ返す */
    if (cur.room){
      var r = cur.room;
      if (applyWhole(r, d.fk)){ stamp(r, d.fk, spec); askMore(r, d, spec); }
      else { say("この部屋には置けませんでした"); startPlace(d, spec); }
    } else startPlace(d, spec);
  }
  function askMore(r, d, spec){
    var h = "<h3>" + esc(roomName(r)) + "を" + esc(nmOf(d.fk)) + "にしました</h3>" +
      "<p class='hint' style='margin:2px 0 10px'>他の部屋も同じにしますか？</p>" +
      "<button type='button' class='btn fl888std' id='fl888More' style='margin-bottom:8px'>他の部屋も（タップ・囲みで置く）</button>" +
      "<button type='button' class='btn' id='fl888End' style='width:100%;min-height:50px'>❌ おわる</button>";
    sheet(h);
    $id("fl888More").onclick = function(){ closeModal(); startPlace(d, spec); };
    $id("fl888End").onclick = closeModal;
  }

  /* ===== 置く段階：タップ＝全面／囲み＝その場所だけ（説明バー付き） ===== */
  var place = null;
  var svgCache = null;
  function planSvg(){
    if (svgCache && document.contains(svgCache)) return svgCache;
    /* 部屋の重心を画面に写して、画面の中に来る SVG が図面の物 */
    var probe = null;
    try { var md = MADO.read(); var r0 = (md.rooms || [])[0]; if (r0 && r0.poly) probe = [r0.poly.reduce(function(a, p){ return a + p[0]; }, 0) / r0.poly.length, r0.poly.reduce(function(a, p){ return a + p[1]; }, 0) / r0.poly.length]; } catch(e){}
    var best = null, ba = 0;
    document.querySelectorAll("svg").forEach(function(s){
      var r = s.getBoundingClientRect();
      if (r.width < 200 || r.height < 200 || !s.getScreenCTM) return;
      if (probe){
        try { var p = s.createSVGPoint(); p.x = probe[0]; p.y = probe[1]; var q = p.matrixTransform(s.getScreenCTM());
          if (q.x < 0 || q.y < 0 || q.x > innerWidth || q.y > innerHeight) return;
        } catch(e){ return; }
      }
      if (r.width * r.height > ba){ ba = r.width * r.height; best = s; }
    });
    svgCache = best;
    return best;
  }
  function toPlan888(svg, cx, cy){
    try { var p = svg.createSVGPoint(); p.x = cx; p.y = cy; var m = svg.getScreenCTM(); if (!m) return null; var q = p.matrixTransform(m.inverse()); return [q.x, q.y]; } catch(e){ return null; }
  }
  function roomAtPt(cx, cy){
    var svg = planSvg(); if (!svg) return null;
    var p = toPlan888(svg, cx, cy); if (!p) return null;
    var r = null; try { r = roomAt(p[0], p[1]); } catch(e){}
    return r ? { room: r, pt: p, svg: svg } : null;
  }
  function hideRoomBar(){
    document.querySelectorAll("div").forEach(function(d){
      if (d.id === "fl888Bar") return;
      if (d.children.length && d.textContent && d.textContent.indexOf("この部屋を直す") >= 0 && d.textContent.length < 300){
        var t = d; while (t.parentElement && t.parentElement !== document.body && (t.parentElement.textContent || "").indexOf("この部屋に付ける") < 0) t = t.parentElement;
        t.style.display = "none"; t.setAttribute("data-fl888hidden", "1");
      }
    });
  }
  function showRoomBar(){
    document.querySelectorAll("[data-fl888hidden]").forEach(function(d){ d.style.display = ""; d.removeAttribute("data-fl888hidden"); });
  }
  /* CAD-893（Claude・金曜検査）：置く段階は、凡例で床を持つのと同じ仕組み（KAKU3.fin.arm）に任せる。
     トン＝部屋ぜんぶ／なぞる＝その所だけ（描きながら直線・戻ると消える・壁を越えない）。平面・立体と同じ操作にそろえる。
     決めた中身（商品・模様・高さ・上の仕上げ）は、持っている間に新しくできた床の記録へ付ける。
     新しい記録かどうかは「種類＋四角」で見る（戻すで記録が作り直されても、前からある床には付けない） */
  var watch893 = null;
  function key893(o){ return [o.fk, Math.round(o.x0), Math.round(o.y0), Math.round(o.x1), Math.round(o.y1)].join(","); }
  function stopWatch893(){ if (watch893){ clearInterval(watch893.t); watch893 = null; } }
  function armPlace893(d, spec){
    var F = window.KAKU3 && KAKU3.fin;
    if (!F || typeof F.arm !== "function" || typeof F.armed !== "function") return false;
    stopWatch893();
    try { if (F.armed() !== d.fk) F.arm(d.fk); } catch(e){ return false; }
    var on0 = null; try { on0 = F.armed(); } catch(e){}
    if (on0 !== d.fk) return false;
    var seen = {}; (S.tatami || []).forEach(function(o){ if (o) seen[key893(o)] = 1; });
    watch893 = { fk: d.fk, t: setInterval(function(){
      var on = null; try { on = F.armed(); } catch(e){}
      if (on !== d.fk){ stopWatch893(); return; }
      var ch = false;
      (S.tatami || []).forEach(function(o){
        if (!o) return; var k = key893(o); if (seen[k]) return; seen[k] = 1;
        if (o.fk !== d.fk || !spec) return;
        if (spec.tk) o.tk388 = spec.tk; else if (spec.clearTk) delete o.tk388;
        if (spec.pat) o.pat888 = spec.pat;
        if (spec.h != null){ o.h = spec.h; if (o.det) o.det.h = spec.h; }
        if (spec.fin){ o.fin = spec.fin; if (o.det) o.det.fin = spec.fin; }
        ch = true;
      });
      if (ch){ try { save(); } catch(e){} try { if (typeof drawPlan === "function") drawPlan(); } catch(e){} try { if (window.ZUMEN) ZUMEN.redraw(); } catch(e){} }
    }, 250) };
    return true;
  }
  function startPlace(d, spec){
    stopPlace();
    /* CAD-1098（翔伍 12/14「やっぱこれよりなぞってやる方が自由度あるね」）：［床］の置く段階を、四角（CAD-894）から なぞる（CAD-893＝凡例で床を持つのと同じ）に戻す。
       トン＝部屋ぜんぶ／なぞる＝その所だけ（描きながら直線・戻ると消える・壁の面に吸い付く・虫眼鏡）。なぞれない時だけ今までの四角 */
    try { if (armPlace893(d, spec)) return; } catch(e){}
    /* CAD-894（翔伍 12/04「四角の機能はつかいやすかったから一部はなぞるではなく四角のまま」）：
       ［床］ボタンの置く段階は、CAD-888 の四角（引っぱって四角→数字で直して OK）に戻す。armPlace893 は使わない */
    var bar = document.createElement("div"); bar.id = "fl888Bar";
    bar.innerHTML = "<div class='fl888sw'>" + swOf(d.fk, 40, 28) + "</div>" +
      "<div class='fl888tx'><div class='fl888t1'>" + esc(nmOf(d.fk)) + (d.h != null ? "・FL+" + d.h : "") + "を持っています</div>" +
      "<div class='fl888t2'>部屋をタップ＝その部屋ぜんぶ／指で引っぱって四角＝その場所だけ（あとで数字で直せます）</div></div>";
    var x = document.createElement("button"); x.type = "button"; x.textContent = "❌ やめる"; x.onclick = function(){ stopPlace(); };
    bar.appendChild(x);
    document.body.appendChild(bar);
    place = { d: d, spec: spec, bar: bar, drag: null };
    hideRoomBar();
    document.addEventListener("pointerdown", pDown, true);
    document.addEventListener("pointermove", pMove, true);
    document.addEventListener("pointerup", pUp, true);
    document.addEventListener("pointercancel", pUp, true);
  }
  function stopPlace(){
    if (!place) return;
    document.removeEventListener("pointerdown", pDown, true);
    document.removeEventListener("pointermove", pMove, true);
    document.removeEventListener("pointerup", pUp, true);
    document.removeEventListener("pointercancel", pUp, true);
    if (place.drag && place.drag.el) try { place.drag.el.remove(); } catch(e){}
    if (place.bar) try { place.bar.remove(); } catch(e){}
    place = null;
    showRoomBar();
  }
  function evPlan(e){
    var svg = planSvg(); if (!svg) return null;
    var r = svg.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return null;
    var p = toPlan888(svg, e.clientX, e.clientY);
    return p ? { pt: p, svg: svg } : null;
  }
  function pDown(e){
    if (!place || !e.isPrimary) return;
    var m = modal(); if (m && !m.hidden) return;
    if (e.target && e.target.closest && e.target.closest("#fl888Bar")) return;
    if ($id("fl888Adj")) return;   /* CAD-962：範囲を直している間は、新しい四角を描き始めない（丸・四角の中は GRIP962 が受け持つ） */
    var v = evPlan(e); if (!v) return;
    var el = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    el.setAttribute("fill", "rgba(31,157,99,.15)"); el.setAttribute("stroke", "#1F9D63"); el.setAttribute("stroke-width", "2");   /* CAD-894：描く＝緑（翔伍の色の決まり） */
    el.setAttribute("stroke-dasharray", "6 4"); el.setAttribute("vector-effect", "non-scaling-stroke");
    v.svg.appendChild(el);
    place.drag = { x0: v.pt[0], y0: v.pt[1], x1: v.pt[0], y1: v.pt[1], sx: e.clientX, sy: e.clientY, el: el, svg: v.svg, moved: false };
  }
  function pMove(e){
    if (!place || !place.drag || !e.isPrimary) return;
    var v = evPlan(e); if (!v) return;
    var d = place.drag;
    d.x1 = v.pt[0]; d.y1 = v.pt[1];
    if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 12) d.moved = true;
    var x = Math.min(d.x0, d.x1), y = Math.min(d.y0, d.y1), w = Math.abs(d.x1 - d.x0), hh = Math.abs(d.y1 - d.y0);
    d.el.setAttribute("x", x); d.el.setAttribute("y", y); d.el.setAttribute("width", w); d.el.setAttribute("height", hh);
  }
  function pUp(e){
    if (!place || !place.drag || !e.isPrimary) return;
    var d = place.drag; place.drag = null;
    try { d.el.remove(); } catch(err){}
    if (!d.moved){
      var hit = roomAtPt(e.clientX, e.clientY);
      if (hit && hit.room){
        if (applyWhole(hit.room, place.d.fk)){ stamp(hit.room, place.d.fk, place.spec); say(roomName(hit.room) + "を" + nmOf(place.d.fk) + "にしました"); }
        else say("この部屋には置けませんでした");
      } else say("部屋の中をタップしてください（指で引っぱって四角にすると、その場所だけになります）");
      setTimeout(hideRoomBar, 80);
      return;
    }
    var rc = { x0: Math.min(d.x0, d.x1), y0: Math.min(d.y0, d.y1), x1: Math.max(d.x0, d.x1), y1: Math.max(d.y0, d.y1) };
    if (rc.x1 - rc.x0 < 200 || rc.y1 - rc.y0 < 200){ say("範囲が小さすぎます（200mm以上）"); return; }
    adjPlace(rc, d.svg);
  }
  /* 囲んだ場所：部屋の内側に寄せて、数字で調整してから置く */
  function inner888(rc){
    var md = null; try { md = MADO.read(); } catch(e){} if (!md) return null;
    var cx = (rc.x0 + rc.x1) / 2, cy = (rc.y0 + rc.y1) / 2;
    var inPoly = function(P, x, y){ var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++){ if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; } return c; };
    var rm = (md.rooms || []).filter(function(r){ return r.poly && inPoly(r.poly, cx, cy); }).sort(function(a, b){ return a.area - b.area; })[0];
    if (!rm) return null;
    var span = function(P, v, c, horiz){ var xs = []; for (var i = 0, j = P.length - 1; i < P.length; j = i++){ var a = P[j], b = P[i]; if (horiz){ if ((a[1] > v) !== (b[1] > v)) xs.push(a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1])); } else { if ((a[0] > v) !== (b[0] > v)) xs.push(a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0])); } } xs.sort(function(p, q){ return p - q; }); for (var k = 0; k + 1 < xs.length; k += 2) if (c >= xs[k] && c <= xs[k + 1]) return [xs[k], xs[k + 1]]; return null; };
    var sx = span(rm.poly, cy, cx, true) || [rm.box.x0, rm.box.x1], sy = span(rm.poly, cx, cy, false) || [rm.box.y0, rm.box.y1];
    var half = function(x, vert){ var t = 0; (md.walls || []).forEach(function(w){ var ax = w.a, bx = w.b || [w.a[0] + w.ux * w.len, w.a[1] + w.uy * w.len]; if (vert ? (Math.abs(ax[0] - x) < 5 && Math.abs(bx[0] - x) < 5) : (Math.abs(ax[1] - x) < 5 && Math.abs(bx[1] - x) < 5)) t = Math.max(t, (+w.th || 0) / 2); }); return t || 60; };
    return { x0: sx[0] + half(sx[0], true), x1: sx[1] - half(sx[1], true), y0: sy[0] + half(sy[0], false), y1: sy[1] - half(sy[1], false) };
  }
  function adjPlace(rc, svg){
    var ib = inner888(rc);
    if (ib) ["x0", "x1", "y0", "y1"].forEach(function(k){ if (Math.abs(rc[k] - ib[k]) < 150) rc[k] = ib[k]; });
    if (place && place.bar) place.bar.style.display = "none";
    var bar = document.createElement("div"); bar.id = "fl888Adj";
    bar.style.cssText = "position:fixed;left:8px;right:8px;bottom:calc(64px + env(safe-area-inset-bottom));z-index:59;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px;border-radius:12px;background:#fff;border:1px solid #DCE3EB;box-shadow:0 4px 14px rgba(0,0,0,.16);font-family:inherit";
    document.body.appendChild(bar);
    var el = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    el.setAttribute("fill", "rgba(31,157,99,.15)"); el.setAttribute("stroke", "#1F9D63"); el.setAttribute("stroke-width", "2");   /* CAD-894：描く＝緑（翔伍の色の決まり） */
    el.setAttribute("stroke-dasharray", "6 4"); el.setAttribute("vector-effect", "non-scaling-stroke");
    svg.appendChild(el);
    var B = "flex:1 1 0;min-width:0;min-height:44px;padding:0 2px;border-radius:10px;border:1px solid #DCE3EB;background:#fff;font:inherit;font-size:12.5px;font-weight:800;color:#18202A;line-height:1.15";
    var F = function(v){ return Math.round(v).toLocaleString("ja-JP"); };
    var grip = null;   /* CAD-962：丸を引っぱって大きさ・場所を直す */
    var close = function(){ if (grip) grip.detach(); grip = null; try { bar.remove(); } catch(e){} try { el.remove(); } catch(e){} if (place && place.bar) place.bar.style.display = ""; };
    var pad = function(title, val, extra, done){ if (typeof openPad !== "function") return; openPad({ title: title + "（mm）", unit: "mm", value: Math.round(val), extra: extra, done: function(v){ if (v != null && v >= 0) done(Math.round(v)); draw(); } }); };
    function draw(){
      el.setAttribute("x", rc.x0); el.setAttribute("y", rc.y0); el.setAttribute("width", rc.x1 - rc.x0); el.setAttribute("height", rc.y1 - rc.y0);
      if (grip) grip.layout();
      var w = rc.x1 - rc.x0, dep = rc.y1 - rc.y0;
      bar.innerHTML = "<div style='width:100%;font-size:13px;font-weight:800;color:#18202A'>" + esc(nmOf(place.d.fk)) + "の範囲：丸を引っぱる／数字で直して［OK］</div>";
      var mkb = function(lab, val, fn, css){ var b = document.createElement("button"); b.type = "button"; b.innerHTML = "<span style='display:block;font-size:11px;font-weight:700;color:#5B6673'>" + lab + "</span>" + val; b.style.cssText = B + (css || ""); b.onclick = fn; bar.appendChild(b); return b; };
      mkb("幅（横）", F(w), function(){ pad("幅（横）", w, ib ? [{ label: "部屋の幅いっぱい", fn: function(){ closePad(); rc.x0 = ib.x0; rc.x1 = ib.x1; draw(); } }] : null, function(v){ if (v >= 100) rc.x1 = rc.x0 + v; }); });
      mkb("奥行（縦）", F(dep), function(){ pad("奥行（縦）", dep, ib ? [{ label: "部屋の奥行いっぱい", fn: function(){ closePad(); rc.y0 = ib.y0; rc.y1 = ib.y1; draw(); } }] : null, function(v){ if (v >= 100) rc.y1 = rc.y0 + v; }); });
      if (ib){
        mkb("左の壁から", F(rc.x0 - ib.x0), function(){ pad("左の壁から", rc.x0 - ib.x0, [{ label: "0（壁ぎわ）", fn: function(){ closePad(); var w0 = rc.x1 - rc.x0; rc.x0 = ib.x0; rc.x1 = ib.x0 + w0; draw(); } }], function(v){ var w0 = rc.x1 - rc.x0; rc.x0 = ib.x0 + v; rc.x1 = rc.x0 + w0; }); });
        mkb("上の壁から", F(rc.y0 - ib.y0), function(){ pad("上の壁から", rc.y0 - ib.y0, [{ label: "0（壁ぎわ）", fn: function(){ closePad(); var d0 = rc.y1 - rc.y0; rc.y0 = ib.y0; rc.y1 = ib.y0 + d0; draw(); } }], function(v){ var d0 = rc.y1 - rc.y0; rc.y0 = ib.y0 + v; rc.y1 = rc.y0 + d0; }); });
      }
      mkb("", "OK", function(){
        close();
        if (!HB || typeof HB.__pushFloor !== "function"){ say("この画面では床の範囲を置けません"); return; }
        try {
          pushUndo(); HB.__pushFloor({ x0: rc.x0, y0: rc.y0, x1: rc.x1, y1: rc.y1 }, place.d.fk);
          var last = (S.tatami || [])[S.tatami.length - 1];
          if (last && last.x0 === rc.x0 && last.y1 === rc.y1){
            last.part = 1;
            if (place.spec){ if (place.spec.tk) last.tk388 = place.spec.tk; if (place.spec.pat) last.pat888 = place.spec.pat; if (place.spec.h != null){ last.h = place.spec.h; if (last.det) last.det.h = place.spec.h; } if (place.spec.fin){ last.fin = place.spec.fin; if (last.det) last.det.fin = place.spec.fin; } }
          }
          try { if (typeof fixAssign === "function") fixAssign(); } catch(e){}
          save(); if (typeof drawPlan === "function") drawPlan();
          say(nmOf(place.d.fk) + "にしました " + F(rc.x1 - rc.x0) + "×" + F(rc.y1 - rc.y0) + "（戻すで戻せます）");
        } catch(e){ say("置けませんでした"); }
      }, ";flex:0 0 64px;background:#2563B0;color:#fff;border-color:#2563B0;font-size:15px");
      mkb("", "やめる", close, ";flex:0 0 64px;font-size:13px");
    }
    draw();
    if (window.GRIP962) grip = GRIP962({ el: el, rc: rc, ib: ib, min: 200, onMove: function(){ draw(); } });
  }

  /* ===== 部屋タップの記録（部屋が選ばれている時に押したら、その部屋から始める） ===== */
  var lastRoom = null, downInfo = null;
  document.addEventListener("pointerdown", function(e){ downInfo = (e.isPrimary) ? { x: e.clientX, y: e.clientY, t: Date.now() } : null; }, true);
  document.addEventListener("pointerup", function(e){
    if (!downInfo || !e.isPrimary) return;
    var dd = downInfo; downInfo = null;
    if (Date.now() - dd.t > 400 || Math.hypot(e.clientX - dd.x, e.clientY - dd.y) > 10) return;
    var m = modal(); if (m && !m.hidden) return;
    if (place) return;
    var hit = roomAtPt(e.clientX, e.clientY);
    if (hit && hit.room) lastRoom = hit.room;
  }, true);

  /* ===== ［床］ボタン（置くの隣） ===== */
  function flashBtn(){
    var b = $id("fl888Btn"); if (!b) return;
    try { b.scrollIntoView({ block: "nearest", inline: "center" }); } catch(e){}
    b.classList.remove("fl888flash"); void b.offsetWidth; b.classList.add("fl888flash");
    setTimeout(function(){ b.classList.remove("fl888flash"); }, 1800);
  }
  function open888(){
    stopPlace(); stopWatch893();
    /* CAD-893（Claude・金曜検査）：前にタップした部屋を覚えたままだと、押しただけで別の部屋の床が変わる。
       今選んでいる部屋（部屋の帯が出ている部屋）の時だけ、その部屋から始める */
    var now893 = null; try { now893 = (window.KAKU3 && KAKU3.roomNow) ? KAKU3.roomNow() : null; } catch(e){}
    cur = { room: (lastRoom && now893 != null && String(now893) === String(lastRoom.cid)) ? lastRoom : null };
    home888();
  }
  function mountBtn(){
    var row = $id("kakuRow"), door = $id("k2Door");
    if (!row || !door || $id("fl888Btn")) return;
    var b = document.createElement("button");
    b.type = "button"; b.id = "fl888Btn"; b.className = door.className; b.setAttribute("aria-pressed", "false");
    b.innerHTML = "<span class='fl888ic'></span>床";
    b.onclick = function(){ open888(); };
    door.parentNode.insertBefore(b, door.nextSibling);
  }
  setInterval(mountBtn, 800);
  mountBtn();
  /* CAD-943（L6・翔伍の実機テスト）：立体の床も、平面図の［床］と同じ選び方（絵 →［標準］／形・色）。cb(d, spec) に返す */
  function pick943(cb, hint){ stopPlace(); stopWatch893(); cur = { room: null, cb: cb, hint943: hint || "" }; home888(); }
  function specRec943(o, spec){ if (!o || !spec) return; if (spec.tk) o.tk388 = spec.tk; else if (spec.clearTk) delete o.tk388; if (spec.pat) o.pat888 = spec.pat; if (spec.h != null){ o.h = spec.h; if (o.det) o.det.h = spec.h; } if (spec.fin){ o.fin = spec.fin; if (o.det) o.det.fin = spec.fin; } }
  function wholeAt943(pt, d, spec){ var r = null; try { r = roomAt(pt[0], pt[1]); } catch(e){} if (!r) return false; if (!applyWhole(r, d.fk)) return false; stamp(r, d.fk, spec); return true; }
  function pickFk961(fk, cb){ stopPlace(); stopWatch893(); cur = { room: null, cb: cb, hint943: "" };   /* CAD-961：仕様の［商品を選ぶ］は、その材料の色・商品の段から */
    if (fk === "flComp" || fk === "flHerring") color888(fk); else if (fk === "floorFin") tile888(); else if (fk === "flCF") cfTone888(); else home888(); }
  window.FL888 = { pickFk: pickFk961, pick: pick943, specRec: specRec943, wholeAt: wholeAt943, nm: function(fk){ return nmOf(fk); }, open: open888, flash: flashBtn, state: function(){ return place ? { fk: place.d.fk, drag: place.drag ? { moved: place.drag.moved, w: Math.round(Math.abs(place.drag.x1 - place.drag.x0)), h: Math.round(Math.abs(place.drag.y1 - place.drag.y0)) } : null } : null; } };
})();
