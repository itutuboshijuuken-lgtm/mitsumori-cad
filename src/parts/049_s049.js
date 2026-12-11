
/* ---------- 成長メーター（見積）／試用版の帯・感想 ---------- */
(function(){
  // 成長メーター：あなたの単価で出した行／全部の行
  function grow(){
    try {
      if (typeof step === "undefined" || step !== 5) return;
      const top = document.getElementById("estTop"); if (!top) return;
      const C = calc(), rows = C.rows.filter(r => !r.grp && !r.note && r.cost > 0), tot = rows.length, own = rows.filter(r => !r.avg && !r.miss).length;
      let b = document.getElementById("growBox");
      if (!b){ b = document.createElement("div"); b.id = "growBox"; b.style.cssText = "margin:8px 0;padding:10px 12px;border-radius:12px;background:#EAF7EE;border:1.5px solid #9AD3AE;color:#1F5A33;font-size:14px;line-height:1.5"; top.after(b); }
      const pct = tot ? Math.round(own * 100 / tot) : 0, sig = own + "/" + tot;
      if (b.dataset.sig === sig) return; b.dataset.sig = sig;
      b.innerHTML = `🌱 <b>あなたの単価で出した行：${own} / ${tot}</b>（${pct}%）<div style="height:8px;border-radius:4px;background:#CDEBD6;margin:6px 0;overflow:hidden"><div style="height:100%;width:${pct}%;background:#2E9B57"></div></div><small>現場をこなすほど増えます。「仮」の行をタップして、自分の単価を入れてください。</small>`;
    } catch(e){}
  }
  setInterval(grow, 1000);
  // 最初の「何をつくりますか？」の上に、売り文句
  setInterval(() => { try { const kb = document.getElementById("kindBox"); const hh = kb && [...kb.querySelectorAll("*")].find(e => e.children.length === 0 && /何をつくりますか/.test(e.textContent)); if (kb && hh && !document.getElementById("pitchLine") && getComputedStyle(kb).display !== "none"){ const d = document.createElement("div"); d.id = "pitchLine"; d.style.cssText = "text-align:center;font-weight:800;font-size:15px;color:#1F5A33;background:#EAF7EE;border-radius:10px;padding:8px 10px;margin:0 0 10px;line-height:1.5"; d.innerHTML = "🌱 現場をこなすほど、<br>一緒に成長するアプリ"; hh.parentNode.insertBefore(d, hh); } } catch(e){} }, 500);
  // 試用版だけ
  if (!HB.__TRIAL) return;
  const bar = document.createElement("div");
  bar.id = "trialBar"; bar.style.cssText = "background:#FFF3C4;color:#5A4300;font-size:13px;line-height:1.4;padding:6px 10px;display:flex;gap:8px;align-items:center;justify-content:space-between;border-bottom:1px solid #F0D27A";
  bar.innerHTML = `<span>🔰 <b>試用版</b>　単価は、全国の目安です</span><button type="button" id="trFb" style="flex:none;min-height:32px;padding:0 12px;border-radius:16px;border:1.5px solid #B8860B;background:#fff;font-weight:800;font-size:13px">感想を送る</button>`;
  document.body.prepend(bar);
  const ST = {ok: "", pay: "", stuck: "", want: ""};
  function fb(){
    const chip = (g, v) => `<button type="button" class="btn sub" data-fb="${g}" data-v="${v}" style="min-height:42px;font-size:14px;padding:0 4px;${ST[g] === v ? "background:var(--ai);color:#fff" : ""}">${v}</button>`;
    $("mbox").innerHTML = `<h3>感想を教えてください（1分）</h3>
      <h3 style="font-size:14px;margin:8px 0 4px">見積づくりに、役立ちそうですか？</h3><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">${["はい", "どちらとも", "いいえ"].map(v => chip("ok", v)).join("")}</div>
      <h3 style="font-size:14px;margin:8px 0 4px">月いくらなら、使いたいですか？</h3><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">${["使わない", "980円", "1,980円", "2,980円", "それ以上", "買い切りなら"].map(v => chip("pay", v)).join("")}</div>
      <h3 style="font-size:14px;margin:8px 0 4px">迷った所・止まった所</h3><textarea id="fbStuck" style="width:100%;height:64px;font:inherit;font-size:14px;border:2px solid var(--line);border-radius:10px;padding:6px">${esc(ST.stuck)}</textarea>
      <h3 style="font-size:14px;margin:8px 0 4px">ほしい機能</h3><textarea id="fbWant" style="width:100%;height:64px;font:inherit;font-size:14px;border:2px solid var(--line);border-radius:10px;padding:6px">${esc(ST.want)}</textarea>
      <div class="row" style="margin-top:10px"><button class="btn sub" id="fbX" type="button">閉じる</button><button class="btn pri" id="fbGo" type="button">コピーして送る</button></div>
      <p class="hint" style="margin-top:6px">「コピーして送る」を押したら、LINEなどに貼り付けて、教えてくれた人に送ってください。</p>`;
    $("modal").hidden = false;
    $("mbox").querySelectorAll("[data-fb]").forEach(b => b.onclick = () => { ST.stuck = $("fbStuck").value; ST.want = $("fbWant").value; ST[b.dataset.fb] = b.dataset.v; fb(); });
    $("fbX").onclick = () => { $("modal").hidden = true; };
    $("fbGo").onclick = async () => {
      ST.stuck = $("fbStuck").value; ST.want = $("fbWant").value;
      const tx = `【リフォームCAD 試用版の感想】\n役立ちそう：${ST.ok || "—"}\n月の金額：${ST.pay || "—"}\n迷った所：${ST.stuck || "—"}\nほしい機能：${ST.want || "—"}`;
      try { if (navigator.share){ await navigator.share({text: tx}); return; } } catch(e){ if (e && e.name === "AbortError") return; }
      try { await navigator.clipboard.writeText(tx); toast("コピーしました"); } catch(e){ toast("文を長押ししてコピーしてください"); $("mbox").insertAdjacentHTML("beforeend", `<pre style="white-space:pre-wrap;font-size:13px;margin-top:8px">${esc(tx)}</pre>`); }
    };
  }
  document.getElementById("trFb").onclick = fb;
})();
