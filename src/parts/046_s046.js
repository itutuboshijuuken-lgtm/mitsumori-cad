
/* ---------- CAD-183: 屋根の重さとモジュール（柱・間柱の基準） ----------
   ・「柱の間隔（自動／手で決める）」は廃止（本人の決定 2026-11-12）。
     柱の間隔の基準はモジュールだけ：910ピッチ→最大1820mm、1000モジュール→最大2000mm。
     calc の間だけ S.colP をモジュール基準の値に差し替える（従来の自動計算と同じ仕組み）。
     設定画面の「柱の間隔」の項目も廃止した（SETS から削除）。見積の注記行も出さない。
   ・屋根の重さ（S.roofW）は柱の間隔以外にも使われているため残す：
     屋根仕上げの単価（roofKey/roofLbl）、小屋梁が飛ばせる長さの目安（beamLimit→内部の柱・基礎）、
     壁量（筋交い）の係数。見出しの説明を実態に合わせて直した。 */
function colPEff183(){ return S.modul === "1000" ? 2000 : 1820; }
(function(){
  /* calc の旧ラッパー（別名 c0・around 型）は段階1で blk02 の統合 calc へ移設済み（S.colP の一時差し替え＋finally 復元）。ここでは除去のみ。colPEff183 は統合 calc からも呼ばれるためこのブロックに残る。 */
  // 仕様の画面：屋根の重さ・モジュール
  function box(){
    try {
      const anchor = document.getElementById("kisoBeta") || document.getElementById("kisoCh"); if (!anchor) return;
      let b = document.getElementById("colBox");
      if (!b){ b = document.createElement("div"); b.id = "colBox"; anchor.after(b); }
      const rw = S.roofW === "light" ? "light" : S.roofW === "slate" ? "slate" : "kawara", md = S.modul === "1000" ? "1000" : "910";
      const ce = +S.colPe === 1820 || +S.colPe === 2000 ? "wide" : "std", ci = +S.colPi === 1820 || +S.colPi === 2000 ? "wide" : "std", se = S.shoene458 === false ? "off" : "on", sig = rw + "|" + md + "|" + ce + "|" + ci + "|" + se;
      if (b.dataset.sig === sig) return; b.dataset.sig = sig;
      b.innerHTML = `<h2>屋根の重さ</h2><div class="seg"><button type="button" data-rw="kawara" aria-pressed="${rw === "kawara"}">瓦（重い）</button><button type="button" data-rw="light" aria-pressed="${rw === "light"}">金属など（軽い）</button><button type="button" data-rw="slate" aria-pressed="${rw === "slate"}">スレート（中）</button></div>
      <p class="hint">屋根の仕上げの金額、小屋梁が飛ばせる長さの目安、壁量の計算に使います。</p>
      <h2>モジュール（柱・間柱の基準）</h2><div class="seg"><button type="button" data-md="910" aria-pressed="${md === "910"}">910ピッチ</button><button type="button" data-md="1000" aria-pressed="${md === "1000"}">1000モジュール</button></div>
      <p class="hint">内側の柱と柱の間は、最大で ${md === "1000" ? "2,000" : "1,820"}mm まで。図面の寸法は変わりません。</p>
      <h2>外周の柱の間隔</h2><div class="seg"><button type="button" data-ce="std" aria-pressed="${ce === "std"}">${md === "1000" ? "1,000" : "910"}ごと（ふつう）</button><button type="button" data-ce="wide" aria-pressed="${ce === "wide"}">${md === "1000" ? "2,000" : "1,820"}ごと（本数を減らす）</button></div>
      <p class="hint">外周は${md === "1000" ? "1,000" : "910"}ごとが現場のふつう。筋交いが全部の柱の間に入れられ、サッシ・外壁の下地も受けやすい。窓・ドアの所は、その両脇に立てます。</p>
      <h2>内側の柱の間隔</h2><div class="seg"><button type="button" data-ci="std" aria-pressed="${ci === "std"}">${md === "1000" ? "1,000" : "910"}ごと（ふつう）</button><button type="button" data-ci="wide" aria-pressed="${ci === "wide"}">${md === "1000" ? "2,000" : "1,820"}ごと（本数を減らす）</button></div>
      <h2>断熱（省エネ基準）</h2><div class="seg"><button type="button" data-se="on" aria-pressed="${se === "on"}">あり（新築はこちら）</button><button type="button" data-se="off" aria-pressed="${se === "off"}">なし</button></div>
      <p class="hint">2025年から、断熱材の重さも壁量の計算に入ります（天井・外壁の断熱材）。あり＝必要な壁が少し増えます。</p>`;
      b.querySelectorAll("[data-ci]").forEach(x => x.onclick = () => { if (x.dataset.ci === "wide") S.colPi = md === "1000" ? 2000 : 1820; else delete S.colPi; S.sujiN = null; save(); b.dataset.sig = ""; try { drawEst(); } catch(e){} box(); });
      b.querySelectorAll("[data-se]").forEach(x => x.onclick = () => { if (x.dataset.se === "off") S.shoene458 = false; else delete S.shoene458; S.sujiN = null; save(); b.dataset.sig = ""; try { drawEst(); } catch(e){} box(); });
      b.querySelectorAll("[data-ce]").forEach(x => x.onclick = () => { if (x.dataset.ce === "wide") S.colPe = md === "1000" ? 2000 : 1820; else delete S.colPe; S.sujiN = null; save(); b.dataset.sig = ""; try { drawEst(); } catch(e){} box(); });
      b.querySelectorAll("[data-rw]").forEach(x => x.onclick = () => { S.roofW = x.dataset.rw; save(); b.dataset.sig = ""; try { drawEst(); } catch(e){} box(); });
      b.querySelectorAll("[data-md]").forEach(x => x.onclick = () => { S.modul = x.dataset.md; S.colP = colPEff183(); save(); b.dataset.sig = ""; try { drawEst(); } catch(e){} box(); });
    } catch(e){}
  }
  setInterval(box, 800); box();
})();
