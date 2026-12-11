
/* ================= CAD-368：カット寸法の画面 =================
   翔伍の指示（2026-11-18）：アプリが今どこまで把握できているか、わかる物を
   全部アプリ内に出しておく。後で本人が見て、いらない所・違う所を言う。
   入口は完成図の切り替えに「カット寸法」（CAD-347 伏図と同じ組み込み方）。
   中身は調査（プレカット-わかる事一覧-2026-11-18）の3分類：
   1. カット寸法まで分かる物＝ lum() に渡る1本ごとの必要長さ（calc の取り口で記録）
   2. 数が分かる物 ＝ 見積の行（ボード・合板・断熱など）＋筋かいの本数
   3. まだ分からない物 ＝ 正直に書く
   階ごとの数字は calc() 本体に計算させ、flLoad の差し替え位置で区切る
   （見積と全く同じ計算になる）。見るだけで、見積・保存は一切変えない。 */
(function(){
  "use strict";
  var cutOn = false, lastSig368 = "";
  function n368(v){ return Math.round(v).toLocaleString("ja-JP"); }
  function esc368(s){ return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  /* 柱は正寸で出す（呼び出し側で +120 のほぞ見込みが入っている。見積の行の
     spec も「長さ2,540」＝正寸表記で、調査の一覧も正寸がカット寸法） */
  var POST120 = {"柱": 1, "通し柱": 1, "1階 管柱": 1, "2階 管柱": 1, "内部の柱": 1, "下屋 柱": 1};
  /* 定尺だけの並びでも構造の正寸として残す物（念のための保険。通常は混ざる） */
  var KEEP1 = {"土台": 1, "桁": 1, "小屋梁": 1, "胴差": 1, "2階床梁": 1, "大引": 1, "柱": 1, "通し柱": 1, "1階 管柱": 1, "2階 管柱": 1, "内部の柱": 1, "下屋 柱": 1, "母屋・棟木": 1, "隅木": 1, "鼻隠し": 1, "破風板": 1, "間柱": 1, "巾木受け": 1, "巾木受け（和室・土間）": 1};   /* CAD-478：巾木受けは長さが要るので定尺だけの組へ回さない */

  /* 窓枠（窓ごと）：見積の wakuLen206 と同じ条件の窓だけ、1台分の部材を出す */
  function sashParts368(){
    var out = [];
    try {
      (S.sashes || []).forEach(function(s){
        if (typeof wakuLen206 !== "function" || !(wakuLen206(s) > 0)) return;
        var w = +s.w || 0, h = +s.h || 0;
        out.push({cat: s.cat || "窓", w: w, h: h, n: s.n || 1, ue: w, shita: /掃き出し/.test(s.cat || "") ? 0 : w, tate: h + 40});
      });
    } catch(e){}
    return out;
  }

  /* calc() を1回回して、材料取り（__capCut368）を階ごとに区切って集める。
     区切りは flLoad の差し替え位置（calc 本体が階を入れ替える所）。
     差し替えのたびに、その階の窓枠の材料も控える。 */
  function collect368(){
    var caps = [], sashSnaps = [sashParts368()];
    window.__capCut368 = caps;
    var origLoad = window.flLoad;
    window.flLoad = function(o){
      var r = origLoad.apply(this, arguments);
      try { sashSnaps.push(sashParts368()); } catch(e){ sashSnaps.push([]); }
      if (window.__capCut368) window.__capCut368.push({mark368: 1});
      return r;
    };
    var C = null;
    try { C = calc(); } catch(e){ C = null; }
    window.flLoad = origLoad;
    window.__capCut368 = null;
    var segs = [[]];
    caps.forEach(function(c){ if (c.mark368) segs.push([]); else segs[segs.length - 1].push(c); });
    var nonEmpty = [];
    segs.forEach(function(s, i){ if (s.length) nonEmpty.push({caps: s, sash: sashSnaps[i] || []}); });
    var nf = 1; try { if (S.fl && S.fl.length) nf = S.fl.length; } catch(e){}
    var floors = [], geya = [];
    if (nf > 1 && nonEmpty.length >= 2){
      nonEmpty.forEach(function(x, k){
        if (k < nf) floors.push({label: (S.fl[k] && S.fl[k].name) || (k + 1) + "階", caps: x.caps, sash: x.sash});
        else x.caps.forEach(function(c){ if (/^下屋/.test(c.name) || c.name === "垂木掛け") geya.push(c); });
      });
      if (geya.length) floors.splice(1, 0, {label: "下屋", caps: geya, sash: []});
    } else if (nonEmpty.length){
      var all = []; nonEmpty.forEach(function(x){ all = all.concat(x.caps); });
      floors.push({label: nf > 1 ? "1〜2階（まとめて計算）" : null, caps: all, sash: nonEmpty[0].sash});
    }
    try { if (typeof mergeHabaki478 === "function") mergeHabaki478(floors); } catch(e){}   /* CAD-478：巾木受けを足す（見積は変えない） */
    return {floors: floors, rows: C && C.rows ? C.rows : []};
  }

  function lenTxt368(needs){
    var m = {}, ks = [];
    needs.forEach(function(v){ var r = Math.round(v); if (!(r in m)){ m[r] = 0; ks.push(r); } m[r]++; });
    ks.sort(function(a, b){ return b - a; });
    return ks.map(function(r){ return n368(r) + " × " + m[r] + "本"; }).join("／");
  }

  /* 1階分（1区切り分）の HTML と、定尺だけの物（数が分かる物へ回す分）を返す */
  function segHtml368(fl){
    var order = [], map = {};
    fl.caps.forEach(function(c){
      if (c.key === "suji") return;   /* 筋かいは本数だけの組へ */
      var needs = c.needs.slice();
      if (POST120[c.name]) needs = needs.map(function(v){ return v - 120; });
      var k = c.name + "|" + c.a + "x" + c.b + "|" + c.sp;
      if (!map[k]){ map[k] = {name: c.name, key: c.key, a: c.a, b: c.b, sp: c.sp, needs: []}; order.push(map[k]); }   /* CAD-478：key を残す（巾木受けの小数表示の判定に使う） */
      map[k].needs = map[k].needs.concat(needs);
    });
    var g1 = [], g2 = [];
    order.forEach(function(e){
      var stockOnly = e.needs.length > 0 && e.needs.every(function(v){ return v === 3000 || v === 4000; });
      if (stockOnly && !KEEP1[e.name]) g2.push(e); else g1.push(e);
    });
    var h = "";
    if (fl.label) h += "<div class='cF'>■ " + esc368(fl.label) + "</div>";
    g1.forEach(function(e){
      h += "<div class='cM'><b>" + esc368(e.name) + "</b> <span class='cS'>" + esc368(e.sp) + " " + n368(e.a) + "×" + n368(e.b) + "</span><br>" + (e.key === "habakiUke478" && typeof lenTxtDec478 === "function" ? lenTxtDec478(e.needs) : lenTxt368(e.needs)) + "</div>";   /* CAD-478：巾木受けだけ 387.5 のような端数を出す */
    });
    if (fl.sash && fl.sash.length){
      h += "<div class='cM'><b>窓枠</b> <span class='cS'>窓ごと・1台分</span></div>";
      fl.sash.forEach(function(w){
        h += "<div class='cM'>" + esc368(w.cat) + " " + n368(w.w) + "×" + n368(w.h) + (w.n > 1 ? "（" + w.n + "台）" : "") + "<br>上枠 " + n368(w.ue) + (w.shita ? "・下枠 " + n368(w.shita) : "・下枠なし") + "・縦枠 " + n368(w.tate) + " × 2本</div>";
      });
    }
    return {h: h, g2: g2};
  }

  function render368(){
    var box = document.getElementById("cutList368"); if (!box) return;
    var D = collect368();
    var h = "<div class='cH'>長さまで分かる材料</div>";   /* CAD-477：改名（旧「カット寸法まで分かる物」） */
    h += "<div class='cN'>今の家の状態で、アプリが持っている材料の長さと数です。見るだけの画面で、見積と保存は変わりません。</div>";
    if (S.mode === "zo") h += "<div class='cN'>" + (S.precut ? "プレカットの方法：長さは実寸です。柱は正寸（ほぞ見込み120を引いた長さ）で出しています。" : "材木の方法：土台は+150、桁と梁は+300の継ぎ見込みが入った長さです。柱は正寸（ほぞ見込み120を引いた長さ）で出しています。") + "</div>";
    try { if (D.floors.some(function(fl){ return fl.caps.some(function(c){ return c.key === "habakiUke478"; }); })) h += "<div class='cN'>巾木受け：柱と間柱の面と面の間を1本ずつ数えています（巾木受けを先に打って、入隅を後から打つやり方です）。浴室の内側には入れていません。和室と土間は、合板が壁まで伸びていないので45幅では巾木の受けにならないため、30×105をおすすめします。</div>"; } catch(e){}   /* CAD-478 */
    var g2all = [], suji = null;
    if (!D.floors.length) h += "<div class='cM'>まだ図面がありません。</div>";
    D.floors.forEach(function(fl){
      var r = segHtml368(fl); h += r.h;
      r.g2.forEach(function(e){ g2all.push(e); });
      fl.caps.forEach(function(c){ if (c.key === "suji") suji = c; });
    });
    h += "<div class='cH'>数が分かる物（寸法の割り付けはまだ）</div>";
    var lines = [];
    if (suji) lines.push("<div class='cM'><b>筋かい</b> <span class='cS'>" + n368(suji.a) + "×" + n368(suji.b) + "</span><br>" + suji.needs.length + "本（1本の長さ " + n368(suji.needs[0] || 0) + "・入れる位置はまだ決めていません）</div>");
    g2all.forEach(function(e){
      lines.push("<div class='cM'><b>" + esc368(e.name) + "</b> <span class='cS'>" + esc368(e.sp) + " " + n368(e.a) + "×" + n368(e.b) + "</span><br>定尺 " + lenTxt368(e.needs) + "</div>");
    });
    var seen = {};
    (D.rows || []).forEach(function(r){
      if (!r || r.grp || !r.name) return;
      if (!(/ボード|合板|面材|断熱|幅木|巾木|見切り|雨樋|鋼製束|釘/.test(r.name) || (r.fix && r.fix.kind === "sheet"))) return;
      var dk = r.name + "|" + (r.qty || "") + "|" + (r.spec || "");
      if (seen[dk]) return; seen[dk] = 1;
      lines.push("<div class='cM'><b>" + esc368(r.name) + "</b>" + (r.qty ? "：" + esc368(r.qty) : "") + (r.spec ? "<br><span class='cS'>" + esc368(r.spec) + "</span>" : "") + "</div>");
    });
    h += lines.length ? lines.join("") : "<div class='cM'>（ありません）</div>";
    h += "<div class='cH'>まだ分からない物</div>";
    [
      "ボードの割り付け：部屋ごとのカット寸法は「プレカット図面」の「カット寸法・本数」に出しています（パターンA・開口の分は引いていません）。見積の枚数は面積から出しています。",
      "部屋ごとの天井下地：部屋ごとの野縁の寸法は「プレカット図面」の「カット寸法・本数」に出しています。見積は家全体で計算しています。",
      "床の仕上げ材：フローリング・フロアタイル・クッションフロアは㎡だけです。板の並べ方（割り付け）はまだです。",
      "基礎の材料：生コンの量・鉄筋の長さと本数・型枠の面積は、まだ計算していません。",
      "桁と梁の太さ：設定の値で決まっています。スパンから自動では決めていません。",
      "筋かいの位置：本数だけです。どの壁に入れるかは決めていません。",
      "垂木（寄棟の時）：1本ごとの長さではなく、4m材の本数で持っています。"
    ].forEach(function(t){ h += "<div class='cM'>" + esc368(t) + "</div>"; });
    box.innerHTML = h;
    var lg = document.getElementById("pvLegend");
    if (lg) lg.textContent = "材料：今の家で分かる、材料の長さと数です。見積は変わりません。";   /* CAD-477：改名 */
  }

  function segBtns368(){ var seg = document.getElementById("pvSeg"); return seg ? Array.prototype.slice.call(seg.querySelectorAll("[data-pv]")) : []; }
  function cutSet368(on){
    var st = document.getElementById("st6"); if (!st) return;
    cutOn = !!on;
    st.classList.toggle("cutOn368", cutOn);
    if (cutOn){
      try { if (HB.__fs347 && HB.__fs347.on()) HB.__fs347.set(false); } catch(e){}
      st.classList.add("pvOn");
      segBtns368().forEach(function(b){ b.setAttribute("aria-pressed", String(b.dataset.pv === "cut")); });
      render368();
      lastSig368 = sig368();
    }
  }
  function cutOff368(full){
    cutOn = false;
    var st = document.getElementById("st6"); if (!st) return;
    st.classList.remove("cutOn368");
    if (full){
      st.classList.remove("pvOn");
      segBtns368().forEach(function(b){ b.setAttribute("aria-pressed", String(b.dataset.pv === "iso")); });
    }
  }
  function sig368(){
    try { return [S.mode, S.fi, S.precut ? 1 : 0, (S.edges || []).length, JSON.stringify(S.edges || []).length, (S.sashes || []).length, (S.tenken || []).length, (S.parts2D || []).length, (S.zones || []).length, (S.tatami || []).length, (S.geya || []).length, (S.fl || []).length, S.ch || "", S.ch2 || "", S.ceilOrder || "", S.ceilKata || "", S.gbW || "", S.gbC || "", S.mabaSec || "", S.mabaKata || "", S.tenjoSec || "", S.ceilFrame || "", S.joistSec || "", S.floorKoho || ""].join("|"); } catch(e){ return ""; }   /* CAD-479：仕様の部材設定（間柱の断面・型ほか）も署名に入れる。設定を変えて戻っても材料の一覧が古いまま残る不具合の修正（巾木受け・間柱の行が連動しなかった） */
  }
  function cutInit368(){
    var seg = document.getElementById("pvSeg");
    if (!seg || document.getElementById("cutBtn368")) return;
    var b = document.createElement("button");
    b.type = "button"; b.id = "cutBtn368"; b.dataset.pv = "cut"; b.textContent = "材料";   /* CAD-477：表示名を「材料」に（本人の指示 2026-11-21。中身は材料の長さと本数の一覧） */
    b.setAttribute("aria-pressed", "false");
    seg.appendChild(b);
    b.addEventListener("click", function(){ if (cutOn) cutOff368(true); else cutSet368(true); });
    seg.addEventListener("click", function(e){
      var t = e.target && e.target.closest ? e.target.closest("[data-pv]") : null;
      if (t && t.dataset.pv !== "cut" && cutOn) cutOff368(false);
    }, true);
  }
  cutInit368();
  setInterval(function(){
    try {
      cutInit368();
      var b = document.getElementById("cutBtn368");
      if (b && b.getAttribute("aria-pressed") !== String(cutOn)) b.setAttribute("aria-pressed", String(cutOn));
      var st = document.getElementById("st6");
      if (cutOn && st && !st.classList.contains("pvOn")) cutOff368(false);
      if (cutOn && st && !st.hidden){
        var sg = sig368();
        if (sg && sg !== lastSig368){ lastSig368 = sg; render368(); }
      }
    } catch(e){}
  }, 700);
  HB.__cut368 = {on: function(){ return cutOn; }, render: render368, set: cutSet368};
})();
