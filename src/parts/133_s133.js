
/* ---------- CAD-233: バックアップに写真も入れる（2026-11-14）----------
   写真は IndexedDB（gosei-photos）にあり、これまでのバックアップ（書き出し・読み込み）には入らなかった。
   ・書き出し：現場・見積などの項目（今までどおり）＋全部の写真（原寸の blob とサムネイル）を、1つのファイルに入れる（v:2）
   ・読み込み：ファイルに写真があれば、同じ id の写真を上書きで戻す（無い写真はそのまま残る）。確認ボタンは、写真を戻し終えてから先へ進む
   ・古いバックアップ（写真なし）も、今までどおり読み込める
   ・取り込み側の手順（キーの合体・失敗時に元へ戻す）は、既存の bkImport のまま。 */
(function(){
  const b2d = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
  const d2b = async u => (await fetch(u)).blob();
  async function allPhotos(){ const db = await phOpen(); return phReq(db.transaction("ph").objectStore("ph").getAll()); }
  window.bkExport = async function(){
    try { save(); } catch(e){}
    const keys = {}; bkKeys().filter(k => k !== "gosei-pro-v1" && k !== "zochiku-bkprev-v1").forEach(k => { try { keys[k] = localStorage.getItem(k); } catch(e){} });
    let ps = []; try { ps = await allPhotos(); } catch(e){}
    const n = Object.keys(keys).length; if (!n && !ps.length){ toast("書き出すデータがありません"); return; }
    if (ps.length) toast(`写真${ps.length}枚を含めて書き出しています…`);
    const parts = ['{"app":"gosei-backup","v":2,"at":' + Date.now() + ',"keys":' + JSON.stringify(keys) + ',"photos":['];
    let np = 0;
    for (const p of ps){
      const o = {id: p.id, pj: p.pj, cat: p.cat, at: p.at};
      try { o.blob = p.blob ? await b2d(p.blob) : null; o.thumb = p.thumb ? await b2d(p.thumb) : null; } catch(e){ continue; }
      parts.push((np ? "," : "") + JSON.stringify(o)); np++;
    }
    parts.push("]}");
    const blob = new Blob(parts, {type: "application/json"});
    const d = new Date(), p2 = v => String(v).padStart(2, "0");
    const name = `${typeof APP_NAME === "string" ? APP_NAME : "見積即答CAD"}バックアップ_${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}.json`;
    const msg = `書き出しました（${n}項目・写真${np}枚）`;
    try { const f = new File([blob], name, {type: "application/json"}); if (navigator.canShare && navigator.canShare({files: [f]})){ await navigator.share({files: [f]}); toast(msg); return; } } catch(e){ if (e && e.name === "AbortError") return; }
    try { const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => { try { URL.revokeObjectURL(u); } catch(e){} }, 8000); toast(msg); return; } catch(e){}
    if (!np){ try { await navigator.clipboard.writeText(await blob.text()); toast("データをコピーしました"); return; } catch(e){} }
    toast("ここでは書き出せませんでした");
  };
  /* 読み込み：ファイルが選ばれたら、写真があれば戻す。確認ボタン（askOK）は、写真を戻し終えてから進める */
  document.addEventListener("change", ev => {
    const t = ev.target; if (!t || t.type !== "file" || !/json/.test(t.accept || "")) return;
    const f = t.files && t.files[0]; if (!f) return;
    window.__phBusy = (async () => {
      try {
        const o = JSON.parse(await f.text());
        if (o && o.app === "gosei-backup" && Array.isArray(o.photos) && o.photos.length){
          let n = 0;
          for (const p of o.photos){ try { if (!p || !p.id || !p.blob) continue; const rec = {id: p.id, pj: p.pj, cat: p.cat, at: p.at, blob: await d2b(p.blob)}; if (p.thumb) rec.thumb = await d2b(p.thumb); await phPut(rec); n++; } catch(e){} }
          toast(`写真${n}枚を戻しました`);
        }
      } catch(e){}
    })();
  }, true);
  const ask0 = window.askOK;
  if (typeof ask0 === "function") window.askOK = function(msg, okText, onOK, onCancel){
    const busy = window.__phBusy; window.__phBusy = null;
    return ask0.call(this, msg, okText, busy ? () => { busy.then(() => onOK && onOK()); } : onOK, onCancel);
  };
})();
