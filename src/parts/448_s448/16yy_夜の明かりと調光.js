  /* ===== CAD-1151：夜を本物に近づける（Opus 12/15）=====
     翔伍 12/15「外は明るいし、電気ついてるのに暗いし。実際の感じに近づけないと。調光もできるとか、間接照明のときは調光じゃなくても他のライトも仮に調光できるとか」
     ・外：空の球（14 の sky1151）を夜空の色に。外の面の色（16z の sotoMat）も暗く。窓ガラスのつやは 16y で夜は消している
     ・器具の光：図面の照明（MODEL の lights＝down・ceil・rail ／ fx＝pendant・spot・sconce・duct）の所に本物の光を置く。
       ダウンライト＝真下の SpotLight（30°・ぼかし .5）、シーリング＝下向きの広い SpotLight（80°）、ペンダント＝下向きの SpotLight（60°）、
       レール・ダクトレール・壁のスポット＝細い SpotLight（長い物は長さに沿って2〜3個）、壁付け照明＝PointLight。
       シーリングとペンダントを点の光（PointLight）にしないわけ：点の光は上にも同じだけ出るので、すぐ上の天井だけが白く飛ぶ（本物は器具が上をさえぎる）
     ・光の数は決まった数（Spot 12＋Point 6・影なし）を、夜に初めてなった時に1回だけ作る（数が変わると、全部の材料の作り直しが起きて重い）。
       今いる部屋の器具を先に、近い順に割り当てる。余った光は強さ0。歩いて部屋が変わったら割り当て直す（11 の onMove）。昼は全部0
     ・明るさ：lm（カタログに無い間は ダウンライト600・シーリング3500・ペンダント800・スポット500・壁付け400）を光度（cd）にして LMK1151 を掛ける。
       6畳をシーリング3500lmで照らして「普通に明るい夜の部屋」になる所に合わせた。
     ・照り返し：床や壁に当たって戻る光で、天井と壁の上の方がほんのり明るくなる。今いる部屋の真ん中の床から上向きの広い SpotLight を1つ（Spot の最後の1つ）。
       強さは部屋の器具の lm の合計の45%。床は照らさない（上向きの光なので、床が二重に明るくならない）。ほかの所の暗がりは、ほのかな明るさ（hemi）を少しだけ
     ・影を作らない光は壁を通り抜けるので：光の届く距離を器具の部屋の大きさまでにする（となりの部屋・外の地面まで明るくしない）。
       家の外に出ている間は器具の光を止める（器具の光る面は光ったまま＝窓から見える）
     ・色：電球色2700K（ダウンライト・ペンダントなど）。シーリングは昼白色5000K
     ・調光：夜だけ、立体の下（絵に被らない所）に細い行［間接照明 ━●━］［ほかの照明 ━●━］（0〜100%）。間接照明の帯を開いた時も、同じ行が帯のすぐ上に来る。
       ほかの照明は試し（器具が調光でなくても暗くして見られる。見積は変わらない）。調光なしの間接照明があるのに100%未満にしたら「調光なし（試し）」 */
  var NL1151 = { made: false, sp: [], pt: [], fx: [], flux: 0, area: 0, bounce: 0, row: null, raf: 0, asg: false };
  var LMK1151 = .028, NSP1151 = 12, NPT1151 = 6;
  var BNK1164 = window.__bnk || .0018;   /* CAD-1165：部屋じゅうに回る照り返し（白い壁・天井は光の7〜8割を返すので、本物の部屋は隅まで明るい）。.00015 では影が強すぎた（翔伍 12/16「実際より影がありすぎる」） */
  var KEL1151 = { 2700: 0xffc690, 3500: 0xffdcb8, 5000: 0xfff4ea };
  var LFX1151 = { pendant: 1, spot: 1, sconce: 1, duct: 1 };
  function nlArea1151(P){ var s = 0; if (!Array.isArray(P)) return 0; for (var i = 0, j = P.length - 1; i < P.length; j = i++) s += (P[j][0] + P[i][0]) * (P[j][1] - P[i][1]); return Math.abs(s) / 2 / 1e6; }
  function nlFix1151(){   /* 夜に光る器具の一覧（図面の mm）。sp＝下向きの光（Spot）か */
    var out = []; if (!MODEL) return out;
    var rid = function(x, y){ try { var r = roomAt(MODEL, x, y); return r ? r.id : null; } catch(e){ return null; } };
    MODEL.units.forEach(function(u){
      var d = u.d; if (!d || d.state === "remove") return;
      if (d.list === "lights"){
        if (!fin(d.x) || !fin(d.y)) return; var ch = d.ch || MODEL.ch || 2400, rm = rid(d.x, d.y);
        if (d.k === "rail"){ var L = d.len || 1500, hz = d.dir !== "v", n = L > 2400 ? 3 : 2;
          for (var i = 0; i < n; i++){ var s = -L / 2 + L * (i + .5) / n, x = d.x + (hz ? s : 0), y = d.y + (hz ? 0 : s); out.push({ sp: 1, x: x, y: y, z: ch - 140, tx: x, ty: y, tz: 0, ang: 24, pen: .6, lm: 500, kel: 2700, room: rm }); }
          return; }
        var cl = d.k === "ceil";
        out.push({ sp: 1, x: d.x, y: d.y, z: ch - (cl ? 90 : 25), tx: d.x, ty: d.y, tz: 0, ang: cl ? 88 : 30, pen: cl ? .9 : .5, lm: cl ? 3500 : 600, kel: cl ? 5000 : 2700, room: rm });
      } else if (d.list === "fx" && LFX1151[d.k] && d.a && fin(d.u) && fin(d.ux) && fin(d.uy)){
        var sd = d.side === -1 ? -1 : 1, nx = -d.uy * sd, ny = d.ux * sd, f = (+d.th || 120) / 2, top = d.top || MODEL.ch || 2400, z = fin(d.z) && d.z > 0 ? d.z : top - 600;
        var P = function(uu, off){ return [d.a[0] + d.ux * uu + nx * (f + off), d.a[1] + d.uy * uu + ny * (f + off)]; };
        if (d.k === "duct"){ var L2 = d.len || 1500, n2 = L2 > 2400 ? 3 : 2;
          for (var j = 0; j < n2; j++){ var q = P(d.u + L2 * (j + .5) / n2, 300); out.push({ sp: 1, x: q[0], y: q[1], z: top - 160, tx: q[0], ty: q[1], tz: 0, ang: 24, pen: .6, lm: 500, kel: 2700, room: rid(q[0], q[1]) }); }
          return; }
        var c = P(d.u, d.k === "pendant" ? 150 : d.k === "sconce" ? 90 : 130), rm2 = rid(c[0], c[1]);
        if (d.k === "pendant") out.push({ sp: 1, x: c[0], y: c[1], z: z - 90, tx: c[0], ty: c[1], tz: 0, ang: 60, pen: .8, lm: 800, kel: 2700, room: rm2 });
        else if (d.k === "sconce") out.push({ sp: 0, x: c[0], y: c[1], z: z, lm: 400, kel: 2700, room: rm2 });
        else { var t2 = P(d.u, 1300); out.push({ sp: 1, x: c[0], y: c[1], z: z - 60, tx: t2[0], ty: t2[1], tz: 0, ang: 20, pen: .5, lm: 500, kel: 2700, room: rm2 }); }
      }
    });
    return out;
  }
  function nlMake1151(){   /* 光を決まった数だけ作る（1回だけ。強さ0で待たせる） */
    if (NL1151.made || !scene || !T) return; NL1151.made = true;
    for (var i = 0; i < NSP1151; i++){ var s = new T.SpotLight(0xffffff, 0, 0, Math.PI / 6, .5, 2); s.castShadow = false; s.name = "nl1151s" + i; scene.add(s); scene.add(s.target); NL1151.sp.push(s); }
    for (var j = 0; j < NPT1151; j++){ var p = new T.PointLight(0xffffff, 0, 0, 2); p.castShadow = false; p.name = "nl1151p" + j; scene.add(p); NL1151.pt.push(p); }
  }
  function nlAssign1151(){   /* 今いる部屋の器具を先に、近い順に光を割り当てる */
    if (!NL1151.made) return; NL1151.asg = true;
    var F = nlFix1151(), here = fp ? [fp.x / K, fp.z / K] : null, rm = fpRoom || null; NL1151.rm = rm;
    NL1151.fx = F;
    var key = function(f){ return (rm && f.room === rm ? 0 : 1e7) + (here ? Math.hypot(f.x - here[0], f.y - here[1]) : 0); };
    var S1 = F.filter(function(f){ return f.sp; }).sort(function(a, b){ return key(a) - key(b); }), P1 = F.filter(function(f){ return !f.sp; }).sort(function(a, b){ return key(a) - key(b); });
    var nb = NSP1151 - 1;   /* いちばん最後の Spot は照り返し用 */
    var reach = function(f, z){ var q = null; try { MODEL.rooms.forEach(function(r){ if (r.id === f.room) q = r; }); } catch(e){} if (!q || !Array.isArray(q.poly)) return 0; var m = 0; q.poly.forEach(function(p){ m = Math.max(m, Math.hypot(p[0] - f.x, p[1] - f.y)); }); return Math.hypot(m, z) * (f.room === rm ? 1.6 : 1.25) * K; };   /* 光の届く距離（その部屋の遠い角まで＋少し） */
    NL1151.sp.forEach(function(s, i){ var f = i < nb ? (S1[i] || null) : null; s.userData.f = f;
      if (f){ s.distance = reach(f, f.z); s.position.set(f.x * K, f.z * K, f.y * K); s.target.position.set(f.tx * K, f.tz * K, f.ty * K); s.target.updateMatrixWorld(); s.angle = f.ang * Math.PI / 180; s.penumbra = f.pen; s.color.setHex(KEL1151[f.kel] || KEL1151[2700]); } });
    NL1151.pt.forEach(function(p, i){ var f = P1[i] || null; p.userData.f = f; if (f){ p.distance = reach(f, Math.max(f.z, 2400 - f.z)); p.position.set(f.x * K, f.z * K, f.y * K); p.color.setHex(KEL1151[f.kel] || KEL1151[2700]); } });
    var fl = 0, kw = 0, kc = 0; F.forEach(function(f){ if (rm && f.room === rm){ fl += f.lm; kw += f.lm * f.kel; } }); if (fl > 0) kc = kw / fl;
    var ar = 0, cen = null; try { MODEL.rooms.forEach(function(q){ if (q.id !== rm || !Array.isArray(q.poly)) return; ar = nlArea1151(q.poly); var sx = 0, sy = 0; q.poly.forEach(function(p){ sx += p[0]; sy += p[1]; }); cen = [sx / q.poly.length, sy / q.poly.length]; if (!inRoom(cen[0], cen[1], q)) cen = here; }); } catch(e){}
    var bs = NL1151.sp[nb]; if (bs){ bs.userData.b = cen && fl > 0 ? { lm: fl } : null;   /* 照り返し：部屋の真ん中の床から上へ */
      if (cen){ var lv = 0; try { lv = lvOf(MODEL, cen[0], cen[1]) || 0; } catch(e){} bs.distance = reach({ x: cen[0], y: cen[1], room: rm }, 3000) / 1.6 * 1.4; bs.position.set(cen[0] * K, (lv + 20) * K, cen[1] * K); bs.target.position.set(cen[0] * K, (lv + 3000) * K, cen[1] * K); bs.target.updateMatrixWorld(); }
      bs.angle = 89 * Math.PI / 180; bs.penumbra = 1; bs.color.setHex(kc > 4200 ? KEL1151[5000] : kc > 3100 ? KEL1151[3500] : KEL1151[2700]); }
    NL1151.flux = fl; NL1151.area = ar; NL1151.n = { spot: Math.min(S1.length, nb), point: Math.min(P1.length, NPT1151), all: F.length };
    nlApply1151();
  }
  function nlCd1151(f){ var th = f.ang * Math.PI / 180, om = 2 * Math.PI * (1 - Math.cos(th)); return f.lm / Math.max(.3, om) * LMK1151; }   /* lm → 光度（下向きの円すいに入る分） */
  function nlApply1151(){   /* 強さ（つまみ）・器具の光る面・昼の「光の輪」 */
    var on = !!KN1140.on, dm = KN1140.dimO == null ? 1 : KN1140.dimO, lit = on && !(typeof SOTO !== "undefined" && SOTO && SOTO.out);   /* 外に出ている間は、器具の光を止める */
    NL1151.sp.forEach(function(s){ var f = s.userData.f, b = s.userData.b; s.intensity = lit && f ? nlCd1151(f) * dm : lit && b ? b.lm * .45 / (2 * Math.PI) * LMK1151 * dm : 0; });
    NL1151.pt.forEach(function(p){ var f = p.userData.f; p.intensity = lit && f ? f.lm / (4 * Math.PI) * LMK1151 * dm : 0; });
    NL1151.bounce = lit && NL1151.area > 0 ? Math.min(.9, NL1151.flux * dm / NL1151.area * BNK1164) : 0;   /* 隅のほのかな明るさ：6畳に3500lm で約 .05（照り返しは上の Spot） */
    var lm = MATS.lamp; if (lm){ if (lm.userData.c1151 == null) lm.userData.c1151 = lm.color.getHex();
      if (on && dm > .02){ lm.color.setHex(0xfff0dc); lm.color.multiplyScalar(1 + 3 * dm); } else if (on) lm.color.setHex(0x8d9399); else lm.color.setHex(lm.userData.c1151); }   /* 夜は器具の光る面を明るく（消した時は灰色） */
    if (MATS.pool) MATS.pool.visible = !on && QUAL === "hq";   /* 昼の「光の輪」は、夜は本物の光で */
  }
  function nlOut1151(on){   /* 外：空と外の面の色 */
    try { if (OUTG) OUTG.traverse(function(o){ if (o.userData && o.userData.sky1151 && o.material && o.material.color) o.material.color.setHex(on ? 0x0d1424 : 0xffffff); }); } catch(e){}
    try { if (SOTO && SOTO.mats) Object.keys(SOTO.mats).forEach(function(k){ var m = SOTO.mats[k]; if (!m || !m.color) return; if (m.userData.c1151 == null) m.userData.c1151 = m.color.getHex(); m.color.setHex(m.userData.c1151); if (on) m.color.multiplyScalar(.35); }); } catch(e){}
  }
  function nlNoDim1151(){ try { return (window.KAN1140 && KAN1140.list ? KAN1140.list() : []).some(function(r){ return r && r.on !== 0 && !r.dim; }); } catch(e){ return false; } }
  function nlRow1151(){   /* 夜だけの細い行：［間接照明 ━●━］［ほかの照明 ━●━］。立体の下のボタンの列（V.bot）のすぐ上＝絵に被らない。帯を開くと帯のすぐ上 */
    if (!V || !V.box || !V.bot) return null; var w = NL1151.row;
    if (w && w.parentNode === V.box) return w;
    w = NL1151.row = el("div", "display:none;flex-wrap:wrap;align-items:center;column-gap:12px;row-gap:0;padding:5px 10px 4px;background:var(--panel,#fff);border-top:1px solid var(--line,#DCE3EB);font-size:12px;font-weight:700;color:var(--ink,#1b2430);flex:0 0 auto");
    w.id = "rittaiDim1151";
    var mkS = function(label){ var box = el("label", "flex:1 1 140px;min-width:0;display:flex;align-items:center;gap:6px;min-height:34px"), r = document.createElement("input");
      r.type = "range"; r.min = "0"; r.max = "100"; r.step = "1"; r.value = "100"; r.setAttribute("aria-label", label + "の明るさ"); r.style.cssText = "flex:1 1 auto;min-width:50px;margin:0;accent-color:#E0A800;touch-action:pan-x";
      var v = el("span", "flex:0 0 auto;min-width:36px;text-align:right;color:var(--sub,#5B6673);font-variant-numeric:tabular-nums", "100%");
      box.appendChild(el("span", "flex:0 0 auto;white-space:nowrap", label)); box.appendChild(r); box.appendChild(v); w.appendChild(box); return { r: r, v: v }; };
    NL1151.uk = mkS("間接照明"); NL1151.uo = mkS("ほかの照明");
    NL1151.note = el("div", "flex:1 1 100%;display:none;font-size:10.5px;font-weight:700;color:#9A6B00;line-height:1.3;padding:0 0 1px", "調光なし（試し）：間接照明に調光が付いていないので、本当はこの明るさにできません"); w.appendChild(NL1151.note);
    NL1151.uk.r.addEventListener("input", function(){ KN1140.dimK = +NL1151.uk.r.value / 100; nlRowSync1151(); if (!NL1151.raf) NL1151.raf = requestAnimationFrame(function(){ NL1151.raf = 0; try { kanBuild1140(); } catch(e){} }); });
    NL1151.uo.r.addEventListener("input", function(){ KN1140.dimO = +NL1151.uo.r.value / 100; nlRowSync1151(); nlApply1151(); lightSet(); ask(); });
    try { V.box.insertBefore(w, V.bot); } catch(e){ return null; }
    return w;
  }
  function nlRowSync1151(){
    if (!NL1151.uk) return; var k = KN1140.dimK == null ? 1 : KN1140.dimK, o = KN1140.dimO == null ? 1 : KN1140.dimO;
    NL1151.uk.r.value = String(Math.round(k * 100)); NL1151.uk.v.textContent = Math.round(k * 100) + "%";
    NL1151.uo.r.value = String(Math.round(o * 100)); NL1151.uo.v.textContent = Math.round(o * 100) + "%";
    var nd = k < .995 && nlNoDim1151(); NL1151.note.style.display = nd ? "block" : "none";
  }
  function nlNight1151(on){   /* 16y の kanNight1140 から：夜・昼を切り替えた時と、明るさを決め直す時 */
    if (on){ nlMake1151(); if (!NL1151.asg) nlAssign1151(); }
    nlApply1151(); nlOut1151(on);
    var w = nlRow1151(); if (w){ var want = on ? "flex" : "none"; if (w.style.display !== want){ w.style.display = want; if (V && V.open && R){ try { resize(); } catch(e){} } } if (on) nlRowSync1151(); }
  }
  function nlChk1151(){   /* 11 の onMove・arrive：歩いて部屋が変わった・家の外に出た／入った時だけ、割り当て直す */
    if (!KN1140.on || !NL1151.made) return;
    var o = !!(typeof SOTO !== "undefined" && SOTO && SOTO.out), rm = fpRoom || null;
    if (o === !!NL1151.out && (o || rm === NL1151.rm)) return;
    NL1151.out = o; try { if (o) nlApply1151(); else nlAssign1151(); lightSet(); ask(); } catch(e){ warn("夜の明かりを割り当て直せませんでした", e); }
  }
  function nlState1151(){ return { made: NL1151.made, n: NL1151.n || null, on: NL1151.sp.filter(function(s){ return s.intensity > 0; }).length + NL1151.pt.filter(function(p){ return p.intensity > 0; }).length, bounce: Math.round(NL1151.bounce * 1000) / 1000, dimK: KN1140.dimK, dimO: KN1140.dimO, row: !!(NL1151.row && NL1151.row.style.display !== "none"), hemi: hemi ? Math.round(hemi.intensity * 1000) / 1000 : null, sun: sun ? sun.intensity : null, expo: R ? Math.round(R.toneMappingExposure * 100) / 100 : null, out: !!(typeof SOTO !== "undefined" && SOTO && SOTO.out) }; }
  function nlDim1151(k, o){   /* 17 の口 RITTAI.kan.dim（検査・ほかの所から）：0〜1 */
    if (fin(k)) KN1140.dimK = Math.max(0, Math.min(1, k)); if (fin(o)) KN1140.dimO = Math.max(0, Math.min(1, o));
    nlRowSync1151(); nlApply1151(); if (fin(k)) { try { kanBuild1140(); } catch(e){} } lightSet(); ask(); return nlState1151();
  }
