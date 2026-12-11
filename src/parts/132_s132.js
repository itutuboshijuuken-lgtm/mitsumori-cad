
/* ---------- CAD-232: バックアップを見つけやすく・忘れにくく（2026-11-14）----------
   バックアップの書き出し・読み込みは、もともと有る（bkExport / bkImport）。ここでは「入口・お知らせ・消えにくくする」だけを足す。
   ・「⋯」メニューに「バックアップ保存」「バックアップを読み込む」を置く
   ・最後に書き出した日を覚えて（rcad_lastbk。バックアップの対象外）、14日以上たつと下にお知らせを出す（あとで＝1日お休み）
   ・ブラウザに「データを消さないで」とお願いする（navigator.storage.persist）
   計算・保存・単価・書類の部分には触れない。 */
(function(){
  const LK = "rcad_lastbk", SK = "rcad_bksnooze", DAY = 86400000;
  const get = k => { try { return +localStorage.getItem(k) || 0; } catch(e){ return 0; } };
  const set = (k, v) => { try { localStorage.setItem(k, String(v)); } catch(e){} };
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch(e){}
  try {   // 書き出せたら日付を覚える（toast の文言で判定：書き出せた時だけ「書き出しました」と出る）
    const t0 = window.toast;
    if (typeof t0 === "function") window.toast = function(t){ try { if (typeof t === "string" && t.indexOf("書き出しました") === 0){ set(LK, Date.now()); hide(); } else if (typeof t === "string" && t.indexOf("データをコピーしました") >= 0){ set(LK, Date.now()); hide(); } } catch(e){} return t0.apply(this, arguments); };
  } catch(e){}
  function hasData(){ try { for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if (k && k.indexOf("zochiku-p-") === 0){ const v = JSON.parse(localStorage.getItem(k) || "null"); if (v && (v.edges || v.genba || (v.extras || []).length || v.daicho)) return true; } } } catch(e){} return false; }
  function hide(){ const b = document.getElementById("bkBan"); if (b) b.remove(); }
  function ban(){
    try {
      if (document.getElementById("bkBan") || !hasData()) return;
      const m = document.getElementById("modal"); if (m && !m.hidden) return;
      const last = get(LK), now = Date.now();
      if (last && now - last < 14 * DAY) return; if (now - get(SK) < DAY) return;
      const d = last ? Math.floor((now - last) / DAY) + "日前" : "まだ取っていません";
      const b = document.createElement("div"); b.id = "bkBan";
      b.style.cssText = "position:fixed;left:8px;right:8px;bottom:calc(6px + env(safe-area-inset-bottom,0px));z-index:60;background:#18202A;color:#fff;border:1px solid #E3C777;border-radius:10px;padding:5px 8px;display:flex;gap:6px;align-items:center;box-shadow:0 3px 12px rgba(0,0,0,.3);font-size:13px;line-height:1.3";
      b.innerHTML = `<span style="flex:1">💾 バックアップ（最後：${d}）<br><span style="font-size:11px;opacity:.85">データは自動で保存されています。バックアップは、別の場所に控えを残すためのものです</span></span><button type="button" id="bkNow" style="min-height:36px;padding:0 12px;border:0;border-radius:8px;background:#E3C777;color:#18202A;font-weight:800">いま保存</button><button type="button" id="bkLater" style="min-height:36px;padding:0 8px;border:0;background:transparent;color:#cfd6df">あとで</button>`;
      document.body.appendChild(b);
      document.getElementById("bkNow").onclick = () => { hide(); try { bkExport(); } catch(e){} };
      document.getElementById("bkLater").onclick = () => { set(SK, Date.now()); hide(); };
    } catch(e){}
  }
  function menu(){
    try {
      const mm = document.querySelector("details.mo .mm"); if (!mm || document.getElementById("bkMenuOut")) return;
      const mk = (id, t, fn) => { const x = document.createElement("button"); x.type = "button"; x.id = id; x.textContent = t; x.onclick = () => { try { document.querySelector("details.mo").open = false; } catch(e){} try { fn(); } catch(e){} }; mm.appendChild(x); };
      mk("bkMenuOut", "バックアップ保存", () => bkExport()); mk("bkMenuIn", "バックアップを読み込む", () => bkImport()); const nt = document.createElement("div"); nt.id = "bkMenuNote"; nt.style.cssText = "font-size:11px;line-height:1.4;padding:2px 8px 6px;opacity:.75"; nt.textContent = "バックアップ＝全部のデータを1つのファイルに控えるもの。ふだんのデータは自動で保存されています。"; mm.appendChild(nt);
    } catch(e){}
  }
  setInterval(menu, 1500); menu();
  setTimeout(ban, 6000); setInterval(ban, 60000);
})();
