// @block dk1006
/* CAD-1007（翔伍 12/08 決定・B）：仕様の［断熱・気密］タブ
   ・床・基礎／壁／天井・屋根／矢切／家ぜんぶ を1画面のタブ分けで（新築・増築）
   ・断熱の場所は断面の絵を押して選ぶ：床⇄基礎、天井⇄屋根、柱の間⇄外張り⇄両方。新しい現場は 床・柱の間・天井（今まで通り）。厚さは地域の標準（CAD-266）のまま
   ・矢切は断熱の場所に自動で合わせる（天井で包む→何もしない、屋根で包む→断熱を入れる）。あとで変えられる
   ・気密仕様をオンで見積に足す：防湿気密シートとテープ／先張りシート／気密の小物（気密パッキン・気密コンセントボックス・配管の気密部材）／気密測定（C値）
   ・記録：S.dk1006 = { yuka:"yuka"|"kiso", kabe:"ju"|"soto"|"both", ten:"tenjo"|"yane", yagiri:"auto"|"on"|"off", kimitsu:true|false }
   ・見積は calc の行を置き換えるだけ（断熱 床→基礎断熱、断熱 天井→屋根断熱、断熱 壁→外張り）。面積は今の行の数量から出すので二重に数えない
   ・材料のカタログ（断熱材・気密部材）はデータが届いてから（無い物は出さない）
   ※ この部材は src/dk1006.js が元。index.html は tools/build.py でつないだ物 */
(function(){
  "use strict";
  if (window.DK1006) return;
  try { WORK.push(
    ["dkKiso", "基礎断熱（押出法PS 50mm・立ち上がりの内側と底盤の折り返し・材工）（仮）", "円/㎡", 0, 3500],
    ["dkSoto", "外張り断熱（押出法PS 30mm・柱の外・留めビス共・材工）（仮）", "円/㎡", 0, 4500],
    ["dkYane", "屋根断熱（垂木の間 GW 155mm・通気層の部材共・材工）（仮）", "円/㎡", 0, 3000],
    ["dkYagiri", "矢切の断熱（妻の三角の壁 GW 105mm・材工）（仮）", "円/㎡", 0, 1000],
    ["dkSheet", "防湿気密シート・気密テープ（材工）（仮）", "円/㎡", 0, 600],
    ["dkSaki", "先張りシート（胴差・桁・間仕切りの上）（仮）", "円/m", 0, 800],
    ["dkPack", "気密パッキン（土台の下）（仮）", "円/m", 0, 400],
    ["dkKomono", "気密の小物（気密コンセントボックス・配管の気密部材）（仮）", "円/坪", 0, 1000],
    ["dkSokutei", "気密測定（C値・1回）（仮）", "円/回", 0, 60000]
  ); } catch(e){}
  var DEF = { yuka: "yuka", kabe: "ju", ten: "tenjo", yagiri: "auto", kimitsu: false };
  function st(){ var o = (typeof S !== "undefined" && S && S.dk1006 && typeof S.dk1006 === "object") ? S.dk1006 : {}; var r = {}; Object.keys(DEF).forEach(function(k){ r[k] = o[k] != null ? o[k] : DEF[k]; }); return r; }
  function put(k, v){ S.dk1006 = st(); S.dk1006[k] = v; try { save(); } catch(e){} }
  function yagiriOn(){ var s = st(); return s.yagiri === "on" || (s.yagiri === "auto" && s.ten === "yane"); }
  function fm(n){ try { return fmt(Math.round(n)); } catch(e){ return String(Math.round(n)); } }
  function f1(n){ try { return fmt(n, 1); } catch(e){ return String(Math.round(n * 10) / 10); } }
  function per(){ try { return S.edges.reduce(function(a, e){ return a + (+e.v || 0); }, 0) / 1000; } catch(e){ return 0; } }
  function yagiriArea(){   /* 妻の三角の壁（片流れは棟側の壁も）。寄棟は無し */
    try { var R = roof(); if (S.roof === "yose") return 0;
      if (S.roof === "kata") return (R.W * R.topRise + R.D * R.topRise) / 1e6;
      return R.W * (R.W / 2 * R.t) / 1e6; } catch(e){ return 0; } }
  function wp(k){ try { return workP(k); } catch(e){ return { p: 0, avg: true }; } }
  function row(k, name, q, unit, spec){ var w = wp(k); return { name: name, spec: spec + " × " + fm(w.p) + "円", qty: "", cost: w.p * q, avg: w.avg, miss: !w.p, fix: { kind: "work", key: k }, q: q }; }
  /* ---------- 見積の行 ---------- */
  function rows(C){
    if (!C || !C.rows || S.mode !== "zo") return; var s = st(), R = C.rows, ch = false;
    var fi = function(key, re){ for (var i = 0; i < R.length; i++){ var r = R[i]; if (!r.grp && r.fix && r.fix.key === key && re.test(r.name || "")) return i; } return -1; };
    var iF = fi("danF", /^断熱 床/), iW = fi("danW", /^断熱 壁/), iC = fi("danC", /^断熱 天井/), qW = iW >= 0 ? +R[iW].q || 0 : 0, qC = iC >= 0 ? +R[iC].q || 0 : 0, qO = 0;
    R.forEach(function(r){ if (!qO && !r.grp && r.fix && (r.fix.key === "sheet" || /^(siding|yakisugi|nuri)$/.test(r.fix.key || "")) && /^(透湿防水シート|外壁 )/.test(r.name || "")) qO = +r.q || 0; });   /* 外壁の面積（間仕切りの断熱を入れない） */
    var nobeT = +C.nobeT || 0, P = per(), floors = S.floors === 2 ? 2 : 1, add = [];
    if (s.yuka === "kiso" && iF >= 0){
      var hk = (+S.kiso || 400) / 1000 + 0.05, a = P * (hk + 0.91);
      R[iF] = row("dkKiso", "基礎断熱（立ち上がりの内側・底盤の折り返し）", a, "㎡", "まわり " + f1(P) + "m ×（高さ " + f1(hk) + "m ＋ 折り返し 0.91m）＝ " + f1(a) + "㎡");
      for (var j = R.length - 1; j >= 0; j--) if (!R[j].grp && /断熱受けピン/.test(R[j].name || "")) R.splice(j, 1);
      ch = true; }
    if (s.ten === "yane" && iC >= 0){ iC = fi("danC", /^断熱 天井/); var k = 0.4; try { k = roof().t; } catch(e){} var aY = qC * Math.hypot(1, k);
      R[iC] = row("dkYane", "屋根断熱（垂木の間）", aY, "㎡", "天井 " + f1(qC) + "㎡ × 屋根の傾き " + (Math.round(Math.hypot(1, k) * 1000) / 1000) + " ＝ " + f1(aY) + "㎡"); ch = true; }
    if ((s.kabe === "soto" || s.kabe === "both") && iW >= 0 && qO > 0){ iW = fi("danW", /^断熱 壁/);
      var rS = row("dkSoto", "外張り断熱（柱の外）", qO, "㎡", "外壁 " + f1(qO) + "㎡");
      if (s.kabe === "soto") R[iW] = rS; else add.push(rS); ch = true; }
    var aG = yagiriOn() ? yagiriArea() : 0;
    if (aG > 0){ add.push(row("dkYagiri", "矢切の断熱（妻の三角の壁）", aG, "㎡", (S.roof === "kata" ? "妻の三角2面＋棟側の壁 " : "妻の三角2面 ") + f1(aG) + "㎡")); ch = true; }
    if (s.kimitsu){
      var aS = (qO || qW) + (s.ten === "yane" ? qC * Math.hypot(1, (function(){ try { return roof().t; } catch(e){ return 0.4; } })()) : qC) + aG;
      if (aS > 0) add.push(row("dkSheet", "防湿気密シート・気密テープ", aS, "㎡", "壁" + (s.ten === "yane" ? "・屋根" : "・天井") + (aG > 0 ? "・矢切" : "") + " " + f1(aS) + "㎡"));
      if (P > 0) add.push(row("dkSaki", "先張りシート（胴差・桁・間仕切りの上）", P * floors, "m", "外まわり " + f1(P) + "m × " + floors + "階 ＝ " + f1(P * floors) + "m"));
      if (P > 0) add.push(row("dkPack", "気密パッキン（土台の下）", P, "m", "外まわり " + f1(P) + "m"));
      if (nobeT > 0) add.push(row("dkKomono", "気密の小物（気密コンセントボックス・配管の気密部材）", nobeT, "坪", "延床 " + f1(nobeT) + "坪"));
      add.push(row("dkSokutei", "気密測定（C値）", 1, "回", "1回")); ch = true; }
    if (add.length){ var last = -1, g = -1; for (var i = 0; i < R.length; i++){ if (R[i].grp === "断熱材") g = i; else if (g >= 0 && R[i].grp) break; if (g >= 0 && i > g) last = i; }
      if (g < 0){ R.push({ grp: "断熱材" }); last = R.length - 1; }
      R.splice.apply(R, [last + 1, 0].concat(add)); }
    if (ch) C.genka = R.reduce(function(a, r){ return a + (r.grp ? 0 : (r.cost || 0)); }, 0);
  }
  /* ---------- 仕様の［断熱・気密］タブの中身 ---------- */
  var sub = "yuka", box = null, sigL = "";
  var SUBS = [["yuka", "床・基礎"], ["kabe", "壁"], ["ten", "天井・屋根"], ["yagiri", "矢切"], ["ie", "家ぜんぶ"]];
  var ZT = { yuka: ["yuka", "kiso"], kabe: ["ju", "soto"], ten: ["tenjo", "yane"], yagiri: ["yagiri"], ie: [] };
  function on(z){ var s = st(); if (z === "yuka") return !!S.danF && s.yuka === "yuka"; if (z === "kiso") return !!S.danF && s.yuka === "kiso"; if (z === "ju") return !!S.danW && s.kabe !== "soto"; if (z === "soto") return !!S.danW && s.kabe !== "ju"; if (z === "tenjo") return !!S.danC && s.ten === "tenjo"; if (z === "yane") return !!S.danC && s.ten === "yane"; if (z === "yagiri") return yagiriOn(); return false; }
  var NM = { yuka: "床", kiso: "基礎", ju: "柱の間", soto: "外張り", tenjo: "天井", yane: "屋根", yagiri: "矢切" };
  function svg(){
    var Z = ZT[sub] || [], c = function(z){ var a = Z.indexOf(z) >= 0, o = on(z); return 'class="z1006' + (a ? " act" : "") + (o ? " on" : "") + '" data-z1006="' + z + '"'; };
    var kata = S.roof === "kata", yose = S.roof === "yose";   /* 屋根の形に合わせる（片流れ・寄棟・切妻） */
    /* CAD-1086：屋根の線が天井の断熱（y51〜59）に刺さらない高さに上げ、壁（桁）の上に乗せた。屋根の断熱は屋根のすぐ下・壁の間だけ。矢切も天井の断熱に重ねない。字は線に重ねない */
    var RF = kata ? { roof: "26,44 274,10", yane: "50,46.7 250,19.3", yg: "54,50 54,45 246,19 246,50" } : { roof: "26,48 150,8 274,48", yane: "50,46.3 150,14 250,46.3", yg: yose ? "" : "54,50 54,44 150,13 246,44 246,50" };
    var hit = function(x, y, w, h){ return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="transparent"/>'; };
    return '<svg viewBox="0 0 300 186" class="sv1006" role="img" aria-label="家の断面">'
      + '<line x1="6" y1="168" x2="294" y2="168" stroke="#9b8466" stroke-width="1.5"/>'
      + '<rect x="40" y="140" width="10" height="34" fill="#cfcfcf"/><rect x="250" y="140" width="10" height="34" fill="#cfcfcf"/><rect x="50" y="166" width="200" height="8" fill="#d9d9d9"/>'
      + '<rect x="40" y="42" width="10" height="98" fill="#eadfca" stroke="#b9a587" stroke-width=".8"/><rect x="250" y="42" width="10" height="98" fill="#eadfca" stroke="#b9a587" stroke-width=".8"/>'
      + '<rect x="50" y="134" width="200" height="4" fill="#c49a5c"/><rect x="50" y="60" width="200" height="3" fill="#d6d6d6"/>'
      + '<polyline points="' + RF.roof + '" fill="none" stroke="#4b5563" stroke-width="4" stroke-linejoin="round"/>'
      + (RF.yg ? '<g ' + c("yagiri") + '><polygon points="' + RF.yg + '" class="f"/>' + '<polygon points="' + RF.yg + '" fill="transparent"/></g>' : "")
      + '<g ' + c("yane") + '><polyline points="' + RF.yane + '" class="s" fill="none" stroke-width="7"/><polyline points="' + RF.yane + '" fill="none" stroke="transparent" stroke-width="22"/></g>'
      + '<g ' + c("tenjo") + '><rect x="50" y="51" width="200" height="8" class="f"/>' + hit(50, 44, 200, 18) + '</g>'
      + '<g ' + c("ju") + '><rect x="42" y="64" width="6" height="70" class="f"/><rect x="252" y="64" width="6" height="70" class="f"/>' + hit(36, 64, 18, 70) + hit(246, 64, 18, 70) + '</g>'
      + '<g ' + c("soto") + '><rect x="33" y="42" width="6" height="124" class="f"/><rect x="261" y="42" width="6" height="124" class="f"/>' + hit(24, 42, 16, 124) + hit(260, 42, 16, 124) + '</g>'
      + '<g ' + c("yuka") + '><rect x="50" y="139" width="200" height="8" class="f"/>' + hit(56, 136, 188, 16) + '</g>'
      + '<g ' + c("kiso") + '><rect x="50" y="142" width="5" height="24" class="f"/><rect x="245" y="142" width="5" height="24" class="f"/><rect x="55" y="160" width="40" height="5" class="f"/><rect x="205" y="160" width="40" height="5" class="f"/>' + hit(50, 150, 50, 18) + hit(200, 150, 50, 18) + '</g>'
      + Z.map(function(z){ var p = { yuka: [150, 158], kiso: [75, 182], ju: [70, 100], soto: [16, 150], tenjo: [150, 75], yane: kata ? [150, 14] : [222, 22], yagiri: kata ? [215, 46] : [150, 46] }[z]; return '<text x="' + p[0] + '" y="' + p[1] + '" text-anchor="middle" class="t1006">' + NM[z] + "</text>"; }).join("")
      + "</svg>";
  }
  function pRow(k){ var w = wp(k), W0 = (WORK.filter(function(x){ return x[0] === k; })[0] || [k, k, ""]); return '<button type="button" class="pr1006" data-pk1006="' + k + '"><span>' + esc(W0[1].replace(/（仮）$/, "")) + "</span><b>" + (w.avg ? '<i class="kari">仮</i> ' : "") + fm(w.p) + "円/" + esc(String(W0[2]).replace(/^円\//, "")) + "</b></button>"; }
  function seg(k, list){ var s = st(); return '<div class="sg1006">' + list.map(function(x){ return '<button type="button" data-sk1006="' + k + '" data-sv1006="' + x[0] + '" aria-pressed="' + (String(s[k]) === String(x[0])) + '">' + x[1] + "</button>"; }).join("") + "</div>"; }
  function sprow(key){ try { var b = document.querySelector('#st4 .sprow [data-dan="' + key + '"]'); return b ? b.closest(".sprow") : null; } catch(e){ return null; } }
  function draw(){
    if (!box) return; var s = st(), h = '<div class="tb1006">' + SUBS.map(function(x){ return '<button type="button" data-sub1006="' + x[0] + '" aria-pressed="' + (x[0] === sub) + '">' + x[1] + "</button>"; }).join("") + "</div>";
    h += '<div class="pic1006">' + svg() + (ZT[sub].length > 1 ? '<div class="hi1006">絵の黄色い所を押して、断熱の場所を選びます</div>' : "") + "</div>";
    /* CAD-1086：基礎を選んだ時は床の断熱の行（床・厚み）を出さない（見出しが「床」のまま・厚み65と単価50の食い違いをなくす。基礎は50mm＝立体も50） */
    if (sub === "yuka"){ h += seg("yuka", [["yuka", "床"], ["kiso", "基礎"]]) + '<div class="dan1006" data-d1006="danF"' + (s.yuka === "kiso" ? ' data-only1006="1"' : "") + '></div>' + (s.yuka === "kiso" ? '<p class="n1006">基礎の立ち上がりの内側と、底盤のまわり910に板の断熱（50mm）。床の断熱と受けピンは無くなります。</p>' + pRow("dkKiso") : ""); }
    else if (sub === "kabe"){ h += seg("kabe", [["ju", "柱の間"], ["soto", "外張り"], ["both", "両方"]]) + (s.kabe !== "soto" ? '<div class="dan1006" data-d1006="danW"></div>' : '<div class="dan1006" data-d1006="danW" data-only1006="1"></div>') + (s.kabe !== "ju" ? '<p class="n1006">柱の外に板の断熱（外壁の面積で）。</p>' + pRow("dkSoto") : ""); }
    else if (sub === "ten"){ h += seg("ten", [["tenjo", "天井"], ["yane", "屋根"]]) + '<div class="dan1006" data-d1006="danC"></div>' + (s.ten === "yane" ? '<p class="n1006">屋根の垂木の間に断熱（天井の面積 × 屋根の傾き）。</p>' + pRow("dkYane") : ""); }
    else if (sub === "yagiri"){ var a = yagiriArea(); h += seg("yagiri", [["auto", "自動"], ["on", "入れる"], ["off", "入れない"]]) + '<p class="n1006">' + (s.yagiri === "auto" ? (s.ten === "yane" ? "屋根で包むので、矢切に断熱を入れます。" : "天井で包むので、矢切は何もしません。") : s.yagiri === "on" ? "矢切に断熱を入れます。" : "矢切は何もしません。") + (S.roof === "yose" ? "（寄棟なので矢切はありません）" : a > 0 ? "（矢切 " + f1(a) + "㎡）" : "") + "</p>" + (yagiriOn() ? pRow("dkYagiri") : ""); }
    else { h += '<div class="h1006">気密仕様</div>' + seg("kimitsu", [[false, "なし"], [true, "あり"]]) + (s.kimitsu ? '<p class="n1006">見積に足す物：</p>' + ["dkSheet", "dkSaki", "dkPack", "dkKomono", "dkSokutei"].map(pRow).join("") : '<p class="n1006">「あり」で、防湿気密シートとテープ・先張りシート・気密の小物・気密測定（C値）を見積に足します。</p>')
      + '<div class="h1006" style="margin-top:12px">この家の断熱</div><p class="n1006" style="font-size:14px;color:#18202a;font-weight:800">' + ["yuka", "kiso", "ju", "soto", "tenjo", "yane", "yagiri"].filter(on).map(function(z){ return NM[z]; }).join("・") + "</p>"; }
    h += '<p class="n1006" style="margin-top:10px">断熱材・気密部材の商品は、カタログが届いたら選べるようになります。</p>';
    var park = document.getElementById("dk1006park"); if (!park){ park = document.createElement("div"); park.id = "dk1006park"; park.hidden = true; (document.getElementById("st4") || document.body).appendChild(park); }
    [].forEach.call(box.querySelectorAll(".sprow"), function(r){ park.appendChild(r); });   /* 消さないように、前の行を先に外へ */
    box.innerHTML = h;
    [].forEach.call(box.querySelectorAll("[data-d1006]"), function(d){ var r = sprow(d.dataset.d1006); if (r){ d.appendChild(r); r.classList.remove("hid254"); } });
  }
  function click(e){
    var t = e.target.closest && e.target.closest("[data-sub1006],[data-sk1006],[data-z1006],[data-pk1006]"); if (!t || !box.contains(t)) return;
    if (t.dataset.sub1006){ sub = t.dataset.sub1006; draw(); return; }
    if (t.dataset.pk1006){ var k = t.dataset.pk1006, W0 = WORK.filter(function(x){ return x[0] === k; })[0]; openPad({ title: W0[1], sub: "原価の単価", unit: W0[2], value: PR.work[k] || "", done: function(v){ PR.work[k] = v || 0; PR.myw = PR.myw || {}; if (v > 0) PR.myw[k] = 1; try { saveP(); } catch(x){} draw(); } }); return; }
    try { pushUndo(); } catch(x){}
    if (t.dataset.sk1006){ var v = t.dataset.sv1006, sk = t.dataset.sk1006; put(sk, v === "true" ? true : v === "false" ? false : v);
      /* CAD-1086：下のボタンで場所を選んだ時も、絵を押した時と同じく断熱を入れる（基礎・外張りは「入れる」の行を隠すため） */
      if (sk === "yuka") S.danF = true; else if (sk === "kabe") S.danW = true; else if (sk === "ten") S.danC = true; }
    else if (t.dataset.z1006){ var z = t.dataset.z1006; if (ZT[sub].indexOf(z) < 0){ return; }
      if (z === "yuka" || z === "kiso"){ put("yuka", z); S.danF = true; }
      else if (z === "ju" || z === "soto"){ var c = st().kabe, nx = z === "ju" ? (c === "soto" ? "both" : c === "both" ? "soto" : "ju") : (c === "ju" ? "both" : c === "both" ? "ju" : "soto"); put("kabe", nx); S.danW = true; }
      else if (z === "tenjo" || z === "yane"){ put("ten", z); S.danC = true; }
      else if (z === "yagiri") put("yagiri", yagiriOn() ? "off" : "on");
      try { save(); } catch(x){} }
    draw();
  }
  function css(){ if (document.getElementById("dk1006css")) return; var c = document.createElement("style"); c.id = "dk1006css";
    c.textContent = "#dk1006box{padding:2px 0}#dk1006box .tb1006{display:flex;gap:4px;flex-wrap:wrap;margin:0 0 8px}#dk1006box .tb1006 button{flex:1 1 auto;min-height:40px;padding:0 6px;border-radius:10px;border:1.5px solid #d5dde8;background:#fff;font:inherit;font-size:13.5px;font-weight:800;color:#1b2430}#dk1006box .tb1006 button[aria-pressed=true]{background:#1f2937;border-color:#1f2937;color:#fff}"
      + "#dk1006box .pic1006{background:#f8fafc;border:1px solid #e3e8ef;border-radius:12px;padding:6px}#dk1006box .sv1006{display:block;width:100%;height:auto;max-height:230px}"
      + "#dk1006box .z1006 .f{fill:#F2B544;opacity:0}#dk1006box .z1006 .s{stroke:#F2B544;opacity:0}#dk1006box .z1006.on .f,#dk1006box .z1006.on .s{opacity:1}#dk1006box .z1006{pointer-events:none}#dk1006box .z1006.act{pointer-events:all;cursor:pointer}"
      + "#dk1006box .z1006.act:not(.on) .f{opacity:.28;stroke:#D98A00;stroke-width:.8;stroke-dasharray:3 2}#dk1006box .z1006.act:not(.on) .s{opacity:.35}#dk1006box .z1006.act.on .f{stroke:#B86E00;stroke-width:1}"
      + "#dk1006box .t1006{font-size:11px;font-weight:800;fill:#7a4a00}#dk1006box .hi1006{font-size:12px;color:#6b7280;text-align:center;margin-top:2px}"
      + "#dk1006box .sg1006{display:flex;gap:6px;margin:10px 0 6px}#dk1006box .sg1006 button{flex:1;min-height:46px;border-radius:11px;border:1.5px solid #d5dde8;background:#fff;font:inherit;font-size:15px;font-weight:800;color:#18202a}#dk1006box .sg1006 button[aria-pressed=true]{background:#1f2937;border-color:#1f2937;color:#fff}"
      + "#dk1006box .n1006{font-size:12.5px;color:#6b7280;margin:6px 2px;line-height:1.5}#dk1006box .h1006{font-size:15px;font-weight:900;margin:4px 2px}"
      + "#dk1006box .pr1006{display:flex;width:100%;align-items:center;gap:8px;min-height:46px;margin:4px 0;padding:6px 10px;border-radius:10px;border:1px solid #e3e8ef;background:#fff;font:inherit;text-align:left;color:#18202a}#dk1006box .pr1006 span{flex:1;font-size:13px;font-weight:700}#dk1006box .pr1006 b{font-size:14px;white-space:nowrap}#dk1006box .pr1006 i.kari{font-style:normal}"
      + "#dk1006box .dan1006[data-only1006] .sprow{display:none}";
    document.head.appendChild(c); }
  function mount(){
    if (box && box.isConnected) return;
    css(); box = document.getElementById("dk1006box");
    if (!box){ box = document.createElement("div"); box.id = "dk1006box"; var st4 = document.getElementById("st4"); (st4 || document.body).appendChild(box); }
    box.addEventListener("click", click);
  }
  setInterval(function(){
    try { mount(); if (!box.offsetParent) return; var sig = sub + JSON.stringify(st()) + [S.danF, S.danW, S.danC, S.roof, S.k, S.danFT, S.danWT, S.danCT, S.danFMat].join(",") + ["dkKiso", "dkSoto", "dkYane", "dkYagiri", "dkSheet", "dkSaki", "dkPack", "dkKomono", "dkSokutei"].map(function(k){ return wp(k).p; }).join(",");
      var away = ["danF", "danW", "danC"].some(function(k){ var r = sprow(k); return r && !box.contains(r); });
      if (sig !== sigL || !box.firstChild || away){ sigL = sig; draw(); } } catch(e){}
  }, 600);
  try { mount(); } catch(e){}
  window.DK1006 = { v: 1, rows: rows, st: st, yagiriArea: yagiriArea, draw: draw };
})();
