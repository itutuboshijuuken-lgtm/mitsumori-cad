
/* CAD-478（Opus）：新築なのに付帯工事（地盤・申請・仮設・引込）や外構が見積に入っていない時、見積の画面で知らせて1回で入れられるようにする。
   入れるのは今ある「部分工事」の「新築の費用」「外構工事」と同じ物（新しい行は作らない＝被らない）。外構は寸法が要るので、入れた後に部分工事の欄で数字を入れる。 */
(function(){
  if (typeof drawEst !== "function") return;
  var od = drawEst;
  function addEx(k){ var e = {k: k}; EXT[k].f.forEach(function(f){ e[f[0]] = f[3]; }); Object.assign(e, JSON.parse(JSON.stringify(EXT[k].d))); S.extras = S.extras || []; S.extras.push(e); save(); try { drawExtras(); } catch(er){} drawEst(); }
  function anyEx(k){ var has = (S.extras || []).some(function(e){ return e.k === k && !e.auto; }); try { (S.fl || []).forEach(function(f, i){ if (i !== S.fi && f.snap && (f.snap.extras || []).some(function(e){ return e.k === k; })) has = true; }); } catch(er){} return has; }
  drawEst = function(){
    var r = od.apply(this, arguments);
    try {
      var top = document.getElementById("estTop"); if (!top) return r;
      var box = document.getElementById("fz478box"); if (!box){ box = document.createElement("div"); box.id = "fz478box"; }   /* script の id と同じ名前にしない（getElementById が script を返す） */
      var place = function(){ var g = document.getElementById("growBox"), at = (g && g.parentNode === top.parentNode) ? g : top; if (at.nextSibling !== box) at.after(box); };
      place(); setTimeout(place, 50);   /* 成長メーターの下（無ければ見積金額の下） */
      var isNew = S.mode === "zo" && !(+S.house >= 0);
      var noS = isNew && !anyEx("shinchiku"), noG = isNew && !anyEx("gaiko");
      if (!noS && !noG){ box.innerHTML = ""; return r; }
      var h = '<div style="border:2px solid #E0A800;background:#FFF8E1;border-radius:12px;padding:10px 12px;margin:10px 0">' +
        '<b style="color:#8A5A00">新築で入っていない工事があります</b>';
      if (noS) h += '<div style="font-size:13px;color:#6B4F00;line-height:1.5;margin:4px 0 6px">地盤調査・確認申請・仮設・水道と電気の引込（家の工事とは別にかかる物）</div><button class="btn pri" id="fz478s" type="button" style="width:100%">新築の費用を入れる</button>';
      if (noG) h += '<div style="font-size:13px;color:#6B4F00;line-height:1.5;margin:8px 0 6px">外構（駐車場の土間・フェンス・門まわり）。入れた後に、部分工事の欄で広さを入れます</div><button class="btn sub" id="fz478g" type="button" style="width:100%">外構を入れる</button>';
      h += '</div>';
      box.innerHTML = h;
      if (noS) document.getElementById("fz478s").onclick = function(){ addEx("shinchiku"); toast("新築の費用を入れました（中身は「部分工事」で直せます）"); };
      if (noG) document.getElementById("fz478g").onclick = function(){ addEx("gaiko"); toast("外構を入れました。部分工事の欄で広さを入れてください"); };
    } catch(e){}
    return r;
  };
})();
