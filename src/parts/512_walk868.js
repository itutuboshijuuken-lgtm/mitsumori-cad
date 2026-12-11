
/* CAD-868（翔伍 12/1）：Claude版では［一緒に歩く］が外とつながれない。今開いている家をリンクに入れて、いつものアプリ（GitHub版）で開き、そのまま一緒に歩くを始める。
   ・Claude版：［一緒に歩く］→ 家を詰めたリンク（#w868=…）を作り、押すといつものアプリが開く。
   ・いつものアプリ：#w868= で開いたら、自分の現場として入れる（お客さん役にはしない）。同じ家を2回目に運んだ時は、前に運んだ現場を上書きする（増え続けない）。入れたら一緒に歩くを始める。 */
(function(){
  var APP = "https://itutuboshijuuken-lgtm.github.io/mitsumori-cad/";
  var inClaude = location.protocol === "https:" && !/github\.io$/.test(location.hostname);
  function payload(){
    var d = JSON.parse(JSON.stringify(S)); try { if (Array.isArray(d.fl) && d.fl.length > 1) d.fl[d.fi || 0].snap = null; } catch(e){}
    try { delete d.est776; delete d.share722; } catch(e){}
    var src = ""; try { src = String(PJ.cur || ""); } catch(e){}
    return { v: 1, kind: "self868", name: S.genba || "お家", src: src, data: d };
  }
  function sheetClaude(){
    var md = document.getElementById("modal"), mb = document.getElementById("mbox"); if (!md || !mb) return;
    if (!(S && S.edges && S.edges.length)){ try { toast("先に家の外枠を描いてから押してください"); } catch(e){} return; }
    mb.innerHTML = '<h3 style="margin:0 0 8px">一緒に歩く</h3><p style="margin:0 0 12px;line-height:1.6">この画面（Claude版）では、お客さんとつながれません。<br>今の家を持って、いつものアプリで開きます。開いたら、そのまま一緒に歩くが始まります。</p>'
      + '<a id="w868go" target="_blank" rel="noopener" style="display:block;text-align:center;padding:14px;border-radius:12px;background:#2563EB;color:#fff;font-weight:800;text-decoration:none;opacity:.5;pointer-events:none">家を用意しています…</a>'
      + '<button type="button" id="w868x" style="margin-top:10px;width:100%;min-height:44px;border-radius:10px;border:1px solid #CBD3DC;background:#fff;font:inherit;font-weight:800">やめる</button>';
    md.hidden = false; document.getElementById("w868x").onclick = function(){ md.hidden = true; };
    var a = document.getElementById("w868go");
    try {
      SHARE722.pack(payload()).then(function(t){ a.href = APP + "#w868=" + t; a.textContent = "いつものアプリで一緒に歩く"; a.style.opacity = "1"; a.style.pointerEvents = ""; a.onclick = function(){ setTimeout(function(){ md.hidden = true; }, 300); }; })
        .catch(function(){ a.textContent = "家を用意できませんでした"; });
    } catch(e){ a.textContent = "家を用意できませんでした"; }
  }
  function importSelf(P){
    var nm = (P.name || "お家") + "（Claude版）", map = {}, id = null, d = P.data;
    try { map = JSON.parse(localStorage.getItem("w868map") || "{}") || {}; } catch(e){}
    if (P.src && map[P.src] && PJ.list.some(function(x){ return x.id === map[P.src]; })) id = map[P.src];
    if (id){ PJ.list.forEach(function(x){ if (x.id === id){ x.name = nm; x.upd = Date.now(); } }); }
    else { id = "p" + Date.now().toString(36); PJ.list.unshift({ id: id, name: nm, upd: Date.now() }); }
    d.genba = nm; delete d.share722;
    localStorage.setItem("zochiku-p-" + id, JSON.stringify(d)); PJ.cur = id; localStorage.setItem("zochiku-projects-v1", JSON.stringify(PJ));
    if (P.src){ map[P.src] = id; try { localStorage.setItem("w868map", JSON.stringify(map)); } catch(e){} }
    loadProject(id);
    try { var kb = document.getElementById("kindBox"); if (kb) kb.remove(); document.getElementById("modal").hidden = true; } catch(e){}
    try { if (typeof go === "function") go(typeof step !== "undefined" ? step : 1); } catch(e){}
    try { if (window.ZUMEN){ ZUMEN.open(); setTimeout(function(){ try { ZUMEN.home(); } catch(e){} }, 200); } } catch(e){}
    try { toast("Claude版の家を開きました（" + nm + "）"); } catch(e){}
  }
  function fromHash(){
    var m = String(location.hash || "").match(/#w868=([A-Za-z0-9_\-]+)/); if (!m) return;
    var n = 0, t = setInterval(function(){
      if (!(document.readyState === "complete" && window.SHARE722 && SHARE722.unpack && typeof loadProject === "function" && typeof PJ !== "undefined")){ if (++n > 75) clearInterval(t); return; }
      clearInterval(t); try { history.replaceState(null, "", location.pathname + location.search); } catch(e){}
      SHARE722.unpack(m[1]).then(function(P){
        if (!P || P.kind !== "self868" || !P.data) throw new Error("bad");
        setTimeout(function(){   /* アプリの立ち上げ（最初の現場の用意など）が終わってから入れる */
          var want = JSON.stringify(P.data.sashes || []).length; importSelf(JSON.parse(JSON.stringify(P)));
          setTimeout(function(){   /* 入れた家が立ち上げに上書きされていないか確かめ、されていたらもう一度入れる */
            try { if (JSON.stringify(S.sashes || []).length !== want || (S.edges || []).length !== (P.data.edges || []).length) importSelf(JSON.parse(JSON.stringify(P))); } catch(e){}
            setTimeout(function(){ try { if (window.WALK843) WALK843.host(); } catch(e){} }, 800);
          }, 1200);
        }, 1200);
      }).catch(function(){ try { toast("リンクを読めませんでした（途中で切れているかもしれません）"); } catch(e){} });
    }, 200);
  }
  function wrap(){ var W = window.WALK843; if (!W) return false; if (!W.__w868){ W.__w868 = 1; if (inClaude) W.host = sheetClaude; } return true; }
  if (!wrap()){ var k = 0, tt = setInterval(function(){ if (wrap() || ++k > 40) clearInterval(tt); }, 250); }
  if (!inClaude) fromHash();
})();
