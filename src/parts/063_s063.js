
/* ---------- CAD-22：課金の分け方（タダの範囲と、有料版の鍵） ----------
   タダ：描く・数量・金額まで、何軒でも。見積書・請求書・領収書も作れる（書類はCADへの入口）
   有料版：CADで単価を自分の物に変える事、工事台帳、請負契約書
   書類アプリ単体の単価は、CADとつながらない物なのでタダで変えられる
   解約すると、単価は最初の仮単価に戻る（ご案内と解約の両方に明記する）
   CAD-143：書類アプリ自体の入口鍵は外した。台帳・契約書の鍵は書類側の保存/PDFにある */
(function(){
  var KEY = "gosei-pro-v1";
  var CODE = "350";   /* 有料版の合言葉（村田が渡す。今は仮の合言葉） */
  /* CAD-231：試作段階の開放スイッチ（本人の決定 2026-11-14）。true の間は、CAD側の単価まわり
     （単価の変更・保存／利益率の変更／単価表の入口と編集）だけを、合言葉なしで使える。
     販売開始の時は、この true を false に変えるだけで従来の鍵に戻る（閉じる場所はここ1か所）。
     見積帳への受け渡し口 HB.__goseiIsPro143 には触らない：請負契約書は行政書士の確認が
     終わってから開放するので、書類側の鍵（fmWrite143）は閉じたままにする。 */
  var BETA_OPEN231 = true;
  HB.__betaOpen231 = function(){ return BETA_OPEN231; };
  function betaOpen(){ return BETA_OPEN231; }
  function isPro(){ try { return localStorage.getItem(KEY) === "1"; } catch(e){ return false; } }
  HB.__goseiIsPro143 = isPro;   /* CAD-143：有料判定はここ1か所に寄せる（利益率ロック・書類アプリも同じ判定を使う） */
  function inTut(){ try { return !!HB.__nbtut; } catch(e){ return false; } }
  function say(m){ try { toast(m); } catch(e){} }

  /* 単価の書き換えを止める：単価表・見積の行・写真の読み取り、全部 saveP を通る */
  var snap = null;
  try { snap = localStorage.getItem("zochiku-price-v1") || null; } catch(e){}
  if (typeof saveP === "function"){
    /* 旧 saveP ラッパー（別名 origSaveP・有料ゲート）は段階1で blk02 の統合 saveP へ畳み込み済み。
       ゲートの実体はこの IIFE の局所（snap／isPro／inTut／say）を使うため、HB 内部専用の口として登録だけ残す（registry の94種には含めない）。
       引数 origSaveP は統合側が渡す本体の実処理（core）。分岐条件・巻き戻し・snap の更新を含む本文は verbatim のまま1文字も変えていない。 */
    HB.__savePGate45 = function(origSaveP){
      if (!betaOpen() && !isPro() && !inTut()){
        var cur = null;
        try { cur = JSON.stringify(PR); } catch(e){}
        if (cur && snap && cur !== snap){
          try { PR = JSON.parse(snap); } catch(e){}
          origSaveP.apply(this, arguments);
          say("単価を変えるのは有料版です");
          return;
        }
      }
      var r = origSaveP.apply(this, arguments);
      try { snap = localStorage.getItem("zochiku-price-v1") || snap; } catch(e){}
      return r;
    };
  }

  /* ご案内のシート */
  var sheet = null, bypass = false, viewOnly = false;
  function refreshSheet(){
    if (!sheet) return;
    var st = sheet.querySelector("#proState"), ca = sheet.querySelector("#proCancel"), rw = sheet.querySelector("#proCodeRow");
    var bn231 = sheet.querySelector("#proBetaNote231");
    if (bn231) bn231.style.display = betaOpen() ? "" : "none";
    if (betaOpen() && !isPro()){
      /* CAD-231：試作の開放中は、合言葉の入力欄も解約の欄も出さない（単価まわりはそのまま使える） */
      if (st) st.innerHTML = "";
      if (rw) rw.style.display = "none";
      if (ca) ca.innerHTML = "";
      return;
    }
    if (isPro()){
      if (st) st.innerHTML = "<div style=\"font-size:14px;font-weight:800;color:#2E7D32;margin-top:10px\">いまは有料版を使っています</div>";
      if (rw) rw.style.display = "none";
      if (ca) ca.innerHTML = "<button type=\"button\" id=\"proCancelBtn\" style=\"width:100%;font-size:14px;font-weight:700;padding:10px;border-radius:10px;border:1.5px solid #B00020;color:#B00020;background:#fff\">解約する</button><div style=\"font-size:12.5px;color:#B00020;margin-top:6px\">解約すると、単価は最初の仮単価に戻ります。工事台帳・請負契約書は新しく作れなくなりますが、作ったデータは消えません。</div>";
      var b = sheet.querySelector("#proCancelBtn");
      if (b) b.onclick = function(){
        ca.innerHTML = "<div style=\"font-size:14px;font-weight:800;color:#B00020\">本当に解約しますか？</div><div style=\"font-size:13px;margin:4px 0 8px\">単価は最初の仮単価に戻ります。元には戻せません。工事台帳・請負契約書のデータは消えません（見るだけになります）。</div><button type=\"button\" id=\"proCancelGo\" style=\"width:100%;font-size:14px;font-weight:800;padding:10px;border-radius:10px;border:0;background:#B00020;color:#fff\">本当に解約する</button>";
        sheet.querySelector("#proCancelGo").onclick = function(){
          try { localStorage.removeItem(KEY); localStorage.removeItem("zochiku-price-v1"); } catch(e){}
          location.reload();
        };
      };
    } else {
      if (st) st.innerHTML = "";
      if (rw) rw.style.display = "";
      if (ca) ca.innerHTML = "";
    }
  }
  function buildSheet(){
    if (sheet) return sheet;
    sheet = document.createElement("div");
    sheet.id = "proSheet";
    sheet.style.cssText = "position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.45);display:none;align-items:flex-end;justify-content:center";
    sheet.innerHTML = "<div style=\"background:#fff;width:100%;max-width:480px;max-height:88vh;overflow:auto;border-radius:16px 16px 0 0;padding:18px 16px 20px;box-sizing:border-box\">"
      + "<div style=\"font-size:17px;font-weight:900\">有料版のご案内</div>"
      + "<div id=\"proBetaNote231\" style=\"display:none;font-size:13.5px;line-height:1.65;margin-top:10px;padding:10px 12px;border:1.5px solid #F9A825;border-radius:10px;background:#FFF8E1\">今は試作の公開中です。単価の変更など、ほとんどの機能を無料で使えます。請負契約書は、行政書士の確認が終わってから使えるようにします。正式な販売の時には、自分の単価に変える事と、請負契約書が有料になります。</div>"
      + "<div style=\"font-size:14px;line-height:1.65;margin-top:8px\">タダで使える所：描く・数量・金額まで、何軒でも。見積書・請求書・領収書も作れます。<br>書類だけなら、ずっと無料です。単価も自分で変えられます。図面とつながると、描いた図面から金額が出て、そのまま見積書になります。ここからが有料で、月980円です。工事台帳と請負契約書も使えます。<br>有料版で使える所：CADで<b>単価を自分の物に変える事</b>と、<b>工事台帳・請負契約書</b>。<br><span style=\"color:#B00020\">解約すると、単価は最初の仮単価に戻ります。</span></div>"
      + "<div id=\"proState\"></div>"
      + "<div id=\"proCodeRow\" style=\"display:flex;gap:8px;margin-top:12px\"><input id=\"proCode\" type=\"text\" placeholder=\"合言葉（コード）\" style=\"flex:1;min-width:0;font-size:16px;padding:10px;border:1.5px solid #BBB;border-radius:10px;box-sizing:border-box\"><button type=\"button\" id=\"proGo\" style=\"font-size:15px;font-weight:800;padding:10px 14px;border-radius:10px;border:0;background:#FFC400\">入れる</button></div>"
      + "<div style=\"display:flex;gap:8px;margin-top:10px\"><button type=\"button\" id=\"proView\" style=\"flex:1;font-size:14px;font-weight:700;padding:10px;border-radius:10px;border:1.5px solid #999;background:#fff\">単価表を見るだけ</button><button type=\"button\" id=\"proClose\" style=\"flex:1;font-size:14px;font-weight:700;padding:10px;border-radius:10px;border:1.5px solid #999;background:#fff\">閉じる</button></div>"
      + "<div id=\"proCancel\" style=\"margin-top:14px\"></div>"
      + "</div>";
    document.body.appendChild(sheet);
    sheet.querySelector("#proClose").onclick = function(){ sheet.style.display = "none"; };
    sheet.addEventListener("click", function(ev){ if (ev.target === sheet) sheet.style.display = "none"; });
    sheet.querySelector("#proGo").onclick = function(){
      var v = (sheet.querySelector("#proCode").value || "").trim();
      if (v === CODE){
        try { localStorage.setItem(KEY, "1"); } catch(e){}
        try { snap = localStorage.getItem("zochiku-price-v1") || snap; } catch(e){}
        refreshSheet();
        say("有料版になりました");
      } else say("合言葉が違います");
    };
    sheet.querySelector("#proView").onclick = function(){
      sheet.style.display = "none";
      viewOnly = true;
      var pb = document.getElementById("priceBtn");
      if (pb){ bypass = true; pb.click(); }
    };
    return sheet;
  }
  function openSheet(){ buildSheet(); refreshSheet(); sheet.style.display = "flex"; }
  function closeMenu(){ var d = document.querySelector("details.mo"); if (d) d.removeAttribute("open"); }

  /* ⋯メニューに、有料版の入口を足す */
  var mm = document.querySelector(".mm");
  if (mm){
    var mb = document.createElement("button");
    mb.type = "button"; mb.id = "proMenuBtn"; mb.textContent = "有料版のご案内";
    mb.onclick = function(){ closeMenu(); openSheet(); };
    mm.appendChild(mb);
  /* ⋯メニューに「練習をもう一度」を足す */
  var tb = document.createElement("button");
  tb.type = "button"; tb.id = "tutAgainBtn"; tb.textContent = "練習をもう一度";
  tb.onclick = function(){
    closeMenu();
    try { localStorage.removeItem("gosei-nbtut-done-v2"); localStorage.removeItem("gosei-nbtut-v1"); } catch(e){}
    if (window.chooseKind){ window.chooseKind();
      var kb = document.getElementById("kdNew");
      if (kb){ var old = kb.onclick; kb.onclick = function(){ if (old) old(); setTimeout(function(){ if (window.startNbTut) window.startNbTut(); }, 600); }; }
    }
  };
  mm.appendChild(tb);
  }

  /* 入口の鍵：単価表と書類は、有料版だけ（練習中は止めない） */
  document.addEventListener("click", function(ev){
    var t = ev.target;
    if (!t || !t.closest) return;
    if (viewOnly && !betaOpen() && t.closest("#priceList,#workList,#itemAdd,#ocrBtn")){
      ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
      say("見るだけです。単価を変えるのは有料版です");
      return;
    }
    if (t.closest("#priceBtn")){
      if (bypass){ bypass = false; return; }
      if (betaOpen() || isPro() || inTut()) return;
      ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
      closeMenu(); openSheet();
      return;
    }
    /* CAD-143：書類（見積書・請求書・領収書）は無料の入口なので、ここでは止めない。
       工事台帳・請負契約書の鍵は、書類アプリ側の保存・PDFの所に移した */
  }, true);
  setInterval(function(){
    if (viewOnly){ var stp = document.getElementById("stP"); if (stp && stp.hidden) viewOnly = false; }
  }, 700);
})();
