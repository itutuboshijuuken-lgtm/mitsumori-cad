  /* ----- 指の操作：なぞる＝見回す、2本指＝広さ、タップ＝足あとへ歩く ----- */
  function noDrag(){ return CTL === "stick" && SHOWR && VIEW === "eye" && !POSE; }   /* 棒で歩いていて、向きの丸が出ている時（Fable 692） */
  function bind(cvs){
    var ps = Object.create(null), pinch = 0, cen = null, down = null;
    var hold = 0;
    function holdFire(){   /* CAD-911：窓・物の上で指を止めたまま → その物をつまんで、そのまま動かす */
      hold = 0; var d = down, p = d ? ps[d.id] : null, h, f = TOUCH;
      if (!d || !p || d.multi || NPTR !== 1 || SQ || POSE || !f || !MODEL || !fp || d.far >= (noDrag() ? 18 : 9)) return;
      h = hitOf(p[0], p[1]); if (!h || (h.kind !== "thing" && h.kind !== "sash")) return;
      if (h.kind === "thing" && (h.list === "tatami" || h.list === "zones" || h.list === "below")) return;   /* 床の範囲・下の階の段は、つままない */
      if (VIEW === "top" && (h.kind === "sash" || h.list === "fx")) return;   /* 壁の物は、目線の時だけ（上からだと、目線に切り替わってしまう） */
      HOLD911 = { set: 0, node: null };
      try { f(h, "hold"); } catch(e){ warn("触った場所の知らせ先で、うまくいきませんでした", e); }
      var pend = HOLD911; HOLD911 = null;
      if (!SQ || SQ.mode !== "move" || SQ.ptr !== null || !SQ.hold911){ if (pend.set) barSet(pend.node); return; }   /* 知らせ先が、動かす道具を開いた時だけ、指を引き継ぐ */
      SQ.pend911 = pend;
      delete ps[d.id]; NPTR = ks().length; down = null; pinch = 0; cen = null;
      SQ.ptr = d.id; SQ.dn = { x: p[0], y: p[1], lx: p[0], ly: p[1], t: performance.now(), far: 0, g: sqPick(p[0], p[1]), base: [SQ.s[0], SQ.s[1]], hist: [], hit: h };
      if (HINT911 < 2){ HINT911++; say("つまみました。指を離した所に置きます。", 1800); }
      mv(); ask();   /* CAD-1022（翔伍 12/08「物を動かす時に虫眼鏡いる？邪魔でしかない。線をなぞる時の様に指と被って見えなくなる物だけに」）：つまんで動かす時は虫眼鏡を出さない */
    }
    function ks(){ return Object.keys(ps); }
    /* CAD-972（翔伍 12/07「置いた物をつまんで、その場ですぐ動かす」の立体版）：今選んである窓・物（SEL910＝帯が出ている物）の上を押したか。
       選んでいない物は今まで通り 0.45秒 押さえてつまむ（間違えて動かさない）。押しただけで離せばタップと同じ（holdFire の後の決まり） */
    function selHit972(x, y){
      try { if (!SEL910 || SQ || POSE || !MODEL || !fp) return false; var h = hitOf(x, y);
        return !!(h && (h.kind === "thing" || h.kind === "sash") && (h.kind === "sash" ? "sashes" : String(h.list || "")) === SEL910.list && String(h.id) === SEL910.id); } catch(e){ return false; }   /* 窓・ドアは SEL910 では list＝"sashes"（selSet910 と同じ読み方） */
    }
    function dist(){ var k = ks(); return k.length < 2 ? 0 : Math.hypot(ps[k[0]][0] - ps[k[1]][0], ps[k[0]][1] - ps[k[1]][1]); }
    function mid(){ var k = ks(); return k.length < 2 ? null : [(ps[k[0]][0] + ps[k[1]][0]) / 2, (ps[k[0]][1] + ps[k[1]][1]) / 2]; }
    function up(e){
      if (hold && down && down.id === e.pointerId){ clearTimeout(hold); hold = 0; }
      if (!ps[e.pointerId]) return;
      delete ps[e.pointerId]; NPTR = ks().length; pinch = 0; cen = null;
      var lax = noDrag(), isTap = down && down.id === e.pointerId && e.type === "pointerup" && !down.multi && down.far < (lax ? 18 : 9) && ((down.te > 0 && e.timeStamp > 0) ? e.timeStamp - down.te : performance.now() - down.t) < (lax ? 700 : 450);   /* 指が動いた時刻で測る（Fable 702） */
      if (!NPTR || isTap) down = null;
      if (isTap) tap(e.clientX, e.clientY);
      if (!NPTR){ mv(); posSave(); }
    }
    cvs.addEventListener("pointerdown", function(e){
      if (SQ){ sqDown(e); e.preventDefault(); return; }   /* 指で引っ張って決める道具（Fable 701）の間 */
      if (KH1144 && kanDown1144(e)){ e.preventDefault(); return; }   /* CAD-1144：間接照明の矢印をつかんだ（矢印の外は今までどおり） */
      ps[e.pointerId] = [e.clientX, e.clientY]; NPTR = ks().length; try { cvs.setPointerCapture(e.pointerId); } catch(x){}
      if (NPTR === 1) down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), te: e.timeStamp > 0 ? e.timeStamp : 0, far: 0, multi: false }; else if (down) down.multi = true;
      clearTimeout(hold); hold = 0; if (NPTR === 1 && !POSE) hold = setTimeout(holdFire, selHit972(e.clientX, e.clientY) ? 0 : 450);   /* CAD-911：つまむ／CAD-972：選んである物は待たずに、すぐつまむ（平面の CAD-969 とそろえる） */
      pinch = NPTR === 2 ? dist() : 0; cen = NPTR === 2 ? mid() : null; mv(); e.preventDefault();
    });
    cvs.addEventListener("pointermove", function(e){
      if (SQ && SQ.ptr === e.pointerId){ sqMove(e); return; }
      if (KH1144 && KH1144.ptr === e.pointerId){ kanMove1144(e); return; }   /* CAD-1144 */
      var p = ps[e.pointerId]; if (!p || !fp) return;
      var dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
      if (down && down.id === e.pointerId) down.far = Math.max(down.far, Math.hypot(e.clientX - down.x, e.clientY - down.y));
      if (NPTR === 1 && down && !down.multi && down.far < 9) return;   /* タップかもしれない間は、動かさない */
      if (POSE) return;
      if (VIEW === "top" && TV){
        if (NPTR === 1){ TV.yaw -= dx * .006; TV.pitch = clamp(TV.pitch + dy * .005, SOTO.show ? .1 : .5, 1.5);   /* CAD-1091：外の工事の間は、横からも見られる */ }
        else if (NPTR === 2){
          var d2 = dist(), c2 = mid();
          if (pinch > 0 && d2 > 0) TV.dist = clamp(TV.dist * pinch / d2, TV.fit * .3, TV.fit * 1.4);
          if (cen && c2){ var sc = 2 * TV.dist * Math.tan(TV.fov * Math.PI / 360) / Math.max(1, V.mid.clientHeight), mx = (c2[0] - cen[0]) * sc, my = (c2[1] - cen[1]) * sc / Math.max(.5, Math.sin(TV.pitch)), cy = Math.cos(TV.yaw), sy = Math.sin(TV.yaw), lim = TV.fit * .6; TV.cx = clamp(TV.cx - mx * cy - my * sy, TV.hx - lim, TV.hx + lim); TV.cz = clamp(TV.cz + mx * sy - my * cy, TV.hz - lim, TV.hz + lim); }
          pinch = d2; cen = c2;
        }
      } else {
        if (NPTR === 1 && noDrag()) return;   /* 棒で歩く時：絵をなぞっても向きを変えない（向きは右の丸。置きたい所を触る時に、絵が動かないように） */
        if (TW) TW.free = true;
        if (NPTR === 1){ var k = fp.fov / 60 * .0045; fp.yaw -= dx * k; fp.p = clamp(fp.p + dy * k, -1.2, 1.2); }
        else if (NPTR === 2){ var d3 = dist(); if (pinch > 0 && d3 > 0){ fp.fov = clamp(fp.fov * pinch / d3, 45, fovMax()); fovUser = true; FOVT = fp.fov; } pinch = d3; }
        if (!TW) mapDraw();
      }
      ask();
    });
    cvs.addEventListener("pointerup", up); cvs.addEventListener("pointercancel", up); cvs.addEventListener("pointerup", sqUp); cvs.addEventListener("pointercancel", sqUp); cvs.addEventListener("pointerup", kanUp1144); cvs.addEventListener("pointercancel", kanUp1144);
    cvs.addEventListener("wheel", function(e){ if (!fp || POSE) return; var f = e.deltaY > 0 ? 1.06 : .94; if (VIEW === "top" && TV) TV.dist = clamp(TV.dist * f, TV.fit * .3, TV.fit * 1.4); else { fp.fov = clamp(fp.fov * f, 45, fovMax()); fovUser = true; FOVT = fp.fov; } ask(); e.preventDefault(); }, { passive: false });
  }
  function nearJoy(mid){   /* CAD-869：丸の少し外（40px）を触っても丸を触ったことにする（外れて床の欄が開かないように） */
    mid.addEventListener("pointerdown", function(e){
      if (SQ || POSE || e.target !== V.cvs) return;
      [[V.joyL, JL], [V.joyR, JR]].some(function(q){ var pd = q[0], st = q[1]; if (!st || !st.begin || pd.style.display !== "block" || st.id != null) return false;
        var rc = pd.getBoundingClientRect(), r = rc.width / 2; if (Math.hypot(e.clientX - rc.left - r, e.clientY - rc.top - r) > r + 40) return false;
        e.stopPropagation(); e.preventDefault(); st.begin(e); return true; });
    }, true);
  }
  function bindJoy(pad){   /* スティック：指は倒し具合を決めるだけ。動かすのは loop 一本（今のアプリと同じ手ごたえ） */
    var st = { x: 0, y: 0, id: null, cx: 0, cy: 0 }, knob = pad.firstChild, RJ = 34;
    function setK(e){ var dx = e.clientX - st.cx, dy = e.clientY - st.cy, d = Math.hypot(dx, dy); if (d > RJ){ dx *= RJ / d; dy *= RJ / d; } knob.style.transform = "translate(" + dx + "px," + dy + "px)"; st.x = dx / RJ; st.y = dy / RJ; }
    function end(e){ if (st.id == null || st.id !== e.pointerId) return; st.id = null; st.x = st.y = 0; knob.style.transform = ""; posSave(); }
    function begin(e){ folStop1068("stick"); try { pad.setPointerCapture(e.pointerId); } catch(x){} var rc = pad.getBoundingClientRect(); st.id = e.pointerId; st.cx = rc.left + rc.width / 2; st.cy = rc.top + rc.height / 2; setK(e); sheetShow(false); if (TW){ TW = null; ringHide(); } kick(); watchSay("walk"); }
    pad.addEventListener("pointerdown", function(e){ e.preventDefault(); e.stopPropagation(); begin(e); });
    st.begin = begin;
    pad.addEventListener("pointermove", function(e){ if (st.id !== e.pointerId) return; e.preventDefault(); setK(e); });
    pad.addEventListener("pointerup", end); pad.addEventListener("pointercancel", end); pad.addEventListener("lostpointercapture", end);
    try { (window.__joy1066 = window.__joy1066 || []).push({ el: pad, id: function(){ return st.id; }, end: function(){ end({ pointerId: st.id }); } }); } catch(e){}   /* CAD-1066：指を離したのに倒れっぱなし、を防ぐ（joy1066） */
    return st;
  }

