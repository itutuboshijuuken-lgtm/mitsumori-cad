
/* ---------- CAD-30：新築にも「室内図」の手順を（間取りの次） ---------- */
(function(){
  // 室内図の手順に入る：部屋を選んで、展開図（室内図）の表示にする。go(6) の行き先を返す
  HB.__elevStep = function(){
    try {
      S.roomView = "elev";
      if (!selRoom()){ const R = roomsCalc(); if (R && R.rooms && R.rooms.length) S.roomPt = R.rooms[0].p; }
      save();
    } catch(e){}
    return 6;
  };
  // 手順バー：「室内図」ボタンは展開図へ、「完成図」ボタンは立体へ
  document.addEventListener("click", function(e){
    const t = e.target; if (!t || !t.closest) return;
    const b7 = t.closest('[data-step="7"]');
    if (b7){
      if (S.mode !== "zo"){ e.preventDefault(); e.stopImmediatePropagation(); return; }
      e.preventDefault(); e.stopImmediatePropagation();
      HB.__elevStep(); go(6); return;
    }
    const b6 = t.closest('[data-step="6"]');
    if (b6 && S.mode === "zo"){ try { S.roomView = "iso"; save(); } catch(err){} }
    if (b6 && S.mode === "rf"){ /* CAD-258：RF では step6 のボタン自体が「③室内図」。立体でなく室内図（立面）で開く */
      e.preventDefault(); e.stopImmediatePropagation();
      HB.__elevStep(); go(6); return;
    }
  }, true);
  // 画面6の「次へ」：室内図を見ている時は屋根へ、それ以外は仕様へ
  function fixFlow(){
    if (S.mode !== "zo") return;
    const fb = document.querySelector("#st6 .flowNext button");
    if (fb){
      const on = (typeof elevOn === "function") && elevOn();
      fb.textContent = on ? "次へ（屋根）" : "次へ（仕様）";
      fb.onclick = () => go(on ? 3 : 4);
    }
  }
  // 画面6に入った時：室内図表示なら「室内図」ボタンを現在地にする。部屋が未選択なら最初の部屋を選ぶ
  /* 旧 go ラッパー（別名 _go）は段階1で blk02 の統合 go へ畳み込み済み（後段として取り込み）。
     fixFlow はこの IIFE の局所関数のため、統合 go から呼べるよう HB へ出す（次の1行。window ミラーの94種には含めない HB 内部専用の口）。 */
  HB.__fixFlow = fixFlow;
  /* 旧 drawRoom ラッパー（別名 _dr・後段で fixFlow）は段階1で blk02 の統合 drawRoom へ畳み込み済み
     （後段として取り込み。fixFlow は上の HB.__fixFlow 経由で統合側から呼ぶ）。 */
})();

/* ---------- CAD-30：仕様のトイレは、便器から出す（部屋は作らない） ---------- */
(function(){
  const _sync = window.syncFixtures;
  window.syncFixtures = function(){
    const ch = _sync.apply(this, arguments);
    try {
      if (!Array.isArray(S.tenken)) return ch;
      S.extras = S.extras || [];
      S.tenken.forEach(o => { if (o.k === "wc" && !o.fid) o.fid = "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4); });
      const wcs = S.tenken.filter(o => o.k === "wc" && o.fid);
      S.extras = S.extras.filter(e => !e.tid || wcs.some(o => o.fid === e.tid));
      wcs.forEach(o => {
        if (!S.extras.some(x => x.k === "toilet" && x.tid === o.fid)){
          const e = normEx({k: "toilet", tid: o.fid});
          e.fa = 1.66; e.n = 1;
          if (S.mode === "zo"){ e.nw = true; e.cf = false; e.cross = false; e.acc = false; }
          S.extras.push(e);
        }
      });
    } catch(err){ console.warn(err); }
    return ch;
  };
})();

/* ---------- CAD-30：床仕様は「範囲」で決める（土間と同じやり方） ----------
   ・壁は作らない（S.tatami に仕上げ範囲として持つだけ）
   ・見積では、全体の床から範囲の分を引いて、二重に数えない（tatArea が引く）
   ・部屋をタップすると、その部屋全部がその仕様になる（囲むのは一部だけの時） */
(function(){
  const FLN = {flComp: "フローリング", floorFin: "フロアタイル", flCF: "クッションフロア", flMuku: "無垢板15ミリ", flMuku30: "無垢板30ミリ", flHerring: "ヘリンボーン", flCarpet: "タイルカーペット", flDoma: "土間", flOki: "置き床", flAge: "小上がり", tatami: "畳"};
  const FLKS = ["flComp", "floorFin", "flCF", "flMuku", "flMuku30", "flDoma", "flOki", "flAge", "tatami"];
  const FLCOL = {flComp: "#EAC288", floorFin: "#C9CED4", flCF: "#A9D8CF", flMuku: "#DFA95E", flMuku30: "#CE8F35", flDoma: "#ABA29A", flOki: "#DCBE8C", flAge: "#9DBE8C"};
  HB.__FLN = FLN;
  const AGEFIN = {tatami: "畳", flComp: "フローリング", flMuku: "無垢板15ミリ", flCF: "クッションフロア"};
  HB.__ageLabel = r => "小上がり／FL+" + (r.h || 300) + "・" + (AGEFIN[r.fin] || "畳");
  HB.__tatEdges1116 = function(bb){   /* CAD-1116：畳の縁の長さ（m）。yose＝畳寄せ・gama＝畳框・nohb＝巾木を回さない畳の壁ぎわ（建具の所は除く。巾木の見積から引く）。bb＝部屋の四角（その中の畳だけ） */
    /* CAD-1114（翔伍 12/14「敷居があるやつなら畳寄せいらないけど、敷居無いやつは畳寄せいるよね？畳つらまで」「隣の部屋と床がちがっても畳寄せ４方回す場合もある」、綾羅木の和室のLDK側＝畳寄せ）：
       畳の各辺を所ごとに分けて数える。
       ・壁の所＝畳寄せ。ただし敷居のある建具（引き戸・引違い・引込み・襖・障子・折れ戸の下レール・掃き出し窓）の所は数えない。
         敷居の無い開口（開き戸・親子ドア・開口（建具なし）・上吊り・アウトセット）は畳寄せ（畳つらまで）
       ・壁の無い所：となりも畳＝何も無し／となりが違う床（同じ高さ）＝畳寄せ（範囲で「畳框」を選んだ時は畳框）／段差（土間・小上がり・置き床）＝畳框
       ・長さは壁の面から面（壁のある辺は、壁の厚みの半分＝外壁75・間仕切り60 を引いた内側で数える）
       前は辺ごとに「半分以上に壁があれば辺ぜんぶ畳寄せ、無ければぜんぶ畳框」で、壁の芯の長さ・建具も引かず、畳どうしの所まで畳框にしていた（2階を全部畳にすると畳框 39m） */
    let gama = 0, yose = 0, nohb = 0;
    const T = 80, recs = S.tatami || [], walls = [], doors = [];
    const lin = (x1, y1, x2, y2, o) => { if (Math.abs(x1 - x2) < 1 && Math.abs(y1 - y2) >= 1) return Object.assign({vt: 1, c: x1, lo: Math.min(y1, y2), hi: Math.max(y1, y2)}, o); if (Math.abs(y1 - y2) < 1 && Math.abs(x1 - x2) >= 1) return Object.assign({vt: 0, c: y1, lo: Math.min(x1, x2), hi: Math.max(x1, x2)}, o); return null; };
    (S.parts2D || []).forEach(q => { if (!q || q.wf === "open" || q.fl2 || (typeof pState === "function" && pState(q) === "remove")) return; const w = lin(q.x1, q.y1, q.x2, q.y2, {h: 60}); if (w) walls.push(w); });
    let P = []; try { P = pts(); } catch(e){ P = []; }
    P.forEach((p, i) => { const n = P[(i + 1) % P.length], w = n && lin(p[0], p[1], n[0], n[1], {h: 75}); if (w) walls.push(w); });
    const sillOf = s => { if (s.sill === 0) return false; if (s.sill) return true; const t = String(s.name || "") + String(s.cat || "");
      if (/上吊り/.test(t) || s.frame === "outset") return false;
      if (/折れ戸/.test(t)) return false;   /* CAD-1136（翔伍 12/15「折れ戸、畳寄せも数えよう」）：折れ戸は敷居なし＝畳寄せを数える */
      if (/引|襖|障子|掃き出し|玄関|勝手口/.test(t)) return true;
      return false; };
    (S.sashes || []).forEach(s => {
      if (!s || s.fl2 || s.fl === 2 || !/室内ドア|クローゼット|掃き出し|玄関|勝手口|襖|障子|開口/.test(String(s.cat || "") + String(s.name || ""))) return;   /* 床まである開口だけ（腰窓などは下が壁） */
      if (typeof sState === "function"){ try { if (sState(s) === "remove") return; } catch(e){} }
      let a, b;
      if (s.host && s.host.t === "p"){ const q = (S.parts2D || [])[s.host.i]; if (!q) return; a = [q.x1, q.y1]; b = [q.x2, q.y2]; }
      else { const wi = s.host ? s.host.i : s.wall; if (wi == null || wi < 0 || !P.length) return; a = P[wi]; b = P[(wi + 1) % P.length]; if (!a || !b) return; }
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!(L > 1)) return;
      const w = +s.w || 0, o0 = Math.max(0, Math.min(+s.pos || 0, Math.max(0, L - w))), f = t => [a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L], p0 = f(o0), p1 = f(o0 + w);
      const d = lin(p0[0], p0[1], p1[0], p1[1], {sill: sillOf(s)}); if (d) doors.push(d);
    });
    /* 1本の線の上の区間の足し引き */
    const uni = iv => { const o = []; iv.filter(v => v[1] - v[0] > .5).sort((x, y) => x[0] - y[0]).forEach(v => { const l = o[o.length - 1]; if (l && v[0] <= l[1] + .5) l[1] = Math.max(l[1], v[1]); else o.push([v[0], v[1]]); }); return o; };
    const cap = (iv, a0, a1) => uni(iv.map(v => [Math.max(a0, v[0]), Math.min(a1, v[1])]));
    const sub = (iv, cut) => { let o = iv.map(v => v.slice()); cut.forEach(c => { o = o.flatMap(v => c[1] <= v[0] || c[0] >= v[1] ? [v] : [[v[0], c[0]], [c[1], v[1]]].filter(x => x[1] - x[0] > .5)); }); return o; };
    const len = iv => iv.reduce((a, v) => a + v[1] - v[0], 0);
    const on = (arr, vt, c) => arr.filter(w => w.vt === vt && Math.abs(w.c - c) <= T);
    const step = r => r.fk === "flDoma" || r.fk === "flAge" || r.fk === "flOki" || !!r.h || !!r.za;
    const across = (r, x, y) => {   /* となりの床：tat＝畳／step＝段差／flat＝同じ高さの違う床 */
      for (let i = recs.length - 1; i >= 0; i--){ const o = recs[i]; if (!o || o === r || !(x > o.x0 && x < o.x1 && y > o.y0 && y < o.y1)) continue; if (step(o)) return "step"; return o.fk ? "flat" : "tat"; }
      if ((S.zones || []).some(z => z && z.k === "doma" && x > Math.min(z.x0, z.x1) && x < Math.max(z.x0, z.x1) && y > Math.min(z.y0, z.y1) && y < Math.max(z.y0, z.y1))) return "step";
      return "flat"; };
    recs.forEach(r => {
      if (bb && !((r.x0 + r.x1) / 2 > bb.x0 && (r.x0 + r.x1) / 2 < bb.x1 && (r.y0 + r.y1) / 2 > bb.y0 && (r.y0 + r.y1) / 2 < bb.y1)) return;
      const w = (r.x1 - r.x0) / 1000, d = (r.y1 - r.y0) / 1000;
      if (r.fk === "flAge"){ if ((r.fin || "tatami") === "tatami") gama += 2 * (w + d); return; }
      if (r.fk || !(r.x1 > r.x0 && r.y1 > r.y0)) return;
      /* 4辺：[縦か, 線の位置, 始まり, 終わり, 外へ向く向き] 左・上・右・下 */
      const sd = [[1, r.x0, r.y0, r.y1, -1], [0, r.y0, r.x0, r.x1, -1], [1, r.x1, r.y0, r.y1, 1], [0, r.y1, r.x0, r.x1, 1]];
      const wl = sd.map(e => cap(on(walls, e[0], e[1]).map(v => [v.lo, v.hi]).concat(on(doors, e[0], e[1]).map(v => [v.lo, v.hi])), e[2], e[3]));
      const ins = sd.map((e, k) => { if (len(wl[k]) < (e[3] - e[2]) * .3) return 0; return Math.max(0, ...on(walls, e[0], e[1]).filter(v => v.hi > e[2] && v.lo < e[3]).map(v => v.h)); });
      const lo = [r.y0 + ins[1], r.x0 + ins[0], r.y0 + ins[1], r.x0 + ins[0]], hi = [r.y1 - ins[3], r.x1 - ins[2], r.y1 - ins[3], r.x1 - ins[2]];   /* 内々の範囲 */
      sd.forEach((e, k) => {
        const a0 = lo[k], a1 = hi[k]; if (!(a1 - a0 > 1)) return;
        const wk = cap(wl[k], a0, a1), sl = cap(on(doors, e[0], e[1]).filter(v => v.sill).map(v => [v.lo, v.hi]), a0, a1);
        yose += len(sub(wk, sl)) / 1000;
        if (!r.hb1116) nohb += len(sub(wk, cap(on(doors, e[0], e[1]).map(v => [v.lo, v.hi]), a0, a1))) / 1000;   /* CAD-1116：畳寄せの上に巾木を回さない（標準・綾羅木）＝この壁ぎわは巾木を数えない */
        sub([[a0, a1]], wk).forEach(v => {   /* 壁の無い所：となりを 100 ごとに見る */
          for (let t = v[0]; t < v[1] - .5; t += 100){ const t1 = Math.min(v[1], t + 100), m = (t + t1) / 2, k2 = e[0] ? across(r, e[1] + e[4] * 100, m) : across(r, m, e[1] + e[4] * 100), L = (t1 - t) / 1000;
            if (k2 === "step" || (k2 === "flat" && r.ed1114 === "kam")) gama += L; else if (k2 === "flat") yose += L; }
        });
      });
    });
    return {yose: yose, gama: gama, nohb: nohb};
  };
  HB.__trimRows = function(work){
    const e = HB.__tatEdges1116();
    if (e.gama > 0.05) work("tatGama", "畳框", Math.round(e.gama * 10) / 10, "m");
    if (e.yose > 0.05) work("tatYose", "畳寄せ", Math.round(e.yose * 10) / 10, "m");
  };
  HB.__floorArm = null;

  // 見積：仕上げ範囲の分を、その仕上げで拾う（全体の床からは tatArea が引いている）
  HB.__floorRows = function(floorFin){
    const by = {};
    (S.tatami || []).forEach(r => { if (r.fk){ const k388 = r.fk + "\u0001" + (r.tk388 || ""); by[k388] = by[k388] || { fk: r.fk, tk: r.tk388 || "", a: 0 }; by[k388].a += (r.x1 - r.x0) * (r.y1 - r.y0) / 1e6; } });
    Object.keys(by).forEach(k388 => { const g388 = by[k388]; if (g388.a > 0.05) floorFin(g388.a, "", g388.fk, g388.tk || undefined); });   /* CAD-388：定価の選択（r.tk388）ごとに分けて渡す。選択が無ければ従来と同一 */
  };

  function floorSnap(rc){
    const xs = [], ys = [];
    (S.parts2D || []).filter(q => pState(q) !== "remove").forEach(q => { xs.push(q.x1, q.x2); ys.push(q.y1, q.y2); });
    pts().forEach(q => { xs.push(q[0]); ys.push(q[1]); });
    const sn = (v, arr) => { let best = v, bd = 250; arr.forEach(a => { const d = Math.abs(a - v); if (d < bd){ bd = d; best = a; } }); return best; };
    return {x0: sn(rc.x0, xs), y0: sn(rc.y0, ys), x1: sn(rc.x1, xs), y1: sn(rc.y1, ys)};
  }
  function subFloor140(a, r){
    const ix0 = Math.max(a.x0, r.x0), ix1 = Math.min(a.x1, r.x1), iy0 = Math.max(a.y0, r.y0), iy1 = Math.min(a.y1, r.y1);
    if (ix0 >= ix1 || iy0 >= iy1) return [a];
    const out = [];
    if (iy0 > a.y0) out.push(cpRec141(a, {y1: iy0}));
    if (iy1 < a.y1) out.push(cpRec141(a, {y0: iy1}));
    if (ix0 > a.x0) out.push(cpRec141(a, {x1: ix0, y0: iy0, y1: iy1}));
    if (ix1 < a.x1) out.push(cpRec141(a, {x0: ix1, y0: iy0, y1: iy1}));
    /* CAD-795：角の斜め・R（cut781）は、元の角をそのまま持っている切れ端にだけ残す（細い切れ端に大きいRが付いていた） */
    if (a.cut781 && typeof a.cut781 === "object") out.forEach(q => { const c = {}, mx = Math.min(q.x1 - q.x0, q.y1 - q.y0) * .5;
      Object.keys(a.cut781).forEach(k => { const own = (k[0] === "t" ? q.y0 === a.y0 : q.y1 === a.y1) && (k[1] === "l" ? q.x0 === a.x0 : q.x1 === a.x1), v = a.cut781[k], n = v && typeof v === "object" ? +v.v : +v; if (own && n > 0 && n <= mx) c[k] = (v && typeof v === "object") ? Object.assign({}, v) : v; });
      if (Object.keys(c).length) q.cut781 = c; else delete q.cut781; });
    return out.filter(q => q.x1 > q.x0 && q.y1 > q.y0);
  }
  function pushFloor(rect, fk){
    S.tatami = S.tatami || [];
    // CAD-140: 部分的に重なる既存の仕上げは、重なり分だけ引く。従来は「少しでも
    // 重なれば記録ごと削除」で、重なっていない残りが標準仕上げに化けた。
    S.tatami = S.tatami.flatMap(o => subFloor140(o, rect));
    if (fk === "tatami"){ const trec = {x0: rect.x0, y0: rect.y0, x1: rect.x1, y1: rect.y1, st: "new"}; S.tatami.push(trec); if (HB.__detNow141) HB.__detNow141(trec); }
    else { const rec = {x0: rect.x0, y0: rect.y0, x1: rect.x1, y1: rect.y1, fk: fk, st: "fl:" + fk};
      if (fk === "flAge"){ rec.h = 300; rec.fin = "tatami"; }
      S.tatami.push(rec);
      // CAD-141: 置いた瞬間に、そのレコードへ det を直接付ける（旧: save 時に一斉付与）
      if (HB.__detNow141) HB.__detNow141(rec);
      if (fk === "flAge"){ const recObj = S.tatami[S.tatami.length - 1]; setTimeout(() => { const ix = S.tatami.indexOf(recObj); if (ix >= 0) try { tatSheet(ix); } catch(e){} }, 60); } }
  }
  HB.__pushFloor = pushFloor;

  // 部屋タップ：その部屋全部を、その仕上げにする
  /* 旧 ltPlanClick ラッパー（別名 _lpc）は段階1で blk02 の統合 ltPlanClick へ畳み込み済み（段3）。
     本体はこの IIFE の局所（floorSnap・subFloor140・pushFloor・FLN）を使うため、本体そのままを
     HB 内部専用の段として登録だけ残す（構え条件に当たれば処理して true、外れれば false を返す。
     元に try は無く、例外はそのまま伝播する点も元のまま。registry の94種には含めない）。 */
  HB.__ltSeg50 = function(mm){
    if (HB.__floorArm && !sel && !(typeof enclMode !== "undefined" && enclMode) && !ltTool && !HB.__put){
      const r = roomAt(mm[0], mm[1]);
      if (r){
        /* 床の作り直し（2026-11-24・承認された形1）：床の手順で部屋バーが開いている時、
           構えた仕上げの適用先は「バーを開いている部屋」だけ。別の部屋をタップしたら
           適用せず、その部屋の選択（バー）へ切り替える。タップは常に「選ぶ」だけ。
           まとめて指定中（multi375）は従来どおり続けて付けられる。 */
        try {
          if (typeof HB !== "undefined" && HB.__step399 && HB.__step399() === "floor"
              && HB.__roomPt433 && !(HB.__multi375 && HB.__multi375())){
            const bp = HB.__roomPt433();
            if (bp){
              const brm = roomAt(bp[0], bp[1]);
              if (brm && brm.cid !== r.cid && HB.__openRoomContext24){
                HB.__tapSelectSwitch = mm;   /* CAD-397 の包みへ「適用ではなく選択の切り替え」と伝える印。床の作り直し（2026-11-25）：時刻ではなく、このタップの mm その物を印にする。openRoom176 の drawPlan が1秒を超える環境では時刻の窓が切れ、切り替えを適用と誤判定してバーを閉じてしまう事を実測で確認したため */
                HB.__openRoomContext24(mm);
                return true;
              }
            }
          }
        } catch(e){}
        const R = roomsCalc();
        // CAD-140: 部屋のセルを四角に分けて置く（横の連続ラン＋同じ横幅の行は縦に
        // つなぐ）。従来はセルの外接四角（bbox）で置いたため、L字型の部屋では
        // bbox に入る別の部屋（間仕切りで区切られた部屋）まで一緒に変わって
        // しまった（本人の動画 2026-11-10）。
        const rowMap = {};
        r.cells.forEach(k => { const a = k % R.NX, b = (k - a) / R.NX; (rowMap[b] = rowMap[b] || []).push(a); });
        const cellRects = [], openR = {};
        Object.keys(rowMap).sort((x, y) => x - y).forEach(bj => {
          const j = +bj, arr = rowMap[bj].sort((x, y) => x - y);
          const runs = []; let s = arr[0], p = arr[0];
          for (let ii = 1; ii < arr.length; ii++){ if (arr[ii] === p + 1) p = arr[ii]; else { runs.push([s, p]); s = arr[ii]; p = arr[ii]; } }
          runs.push([s, p]);
          const seenK = {};
          runs.forEach(([a, b2]) => {
            const key = a + "|" + b2; seenK[key] = 1;
            if (openR[key] && openR[key].j1 === j - 1) openR[key].j1 = j;
            else { if (openR[key]) cellRects.push(openR[key]); openR[key] = {i0: a, i1: b2, j0: j, j1: j}; }
          });
          Object.keys(openR).forEach(key => { if (!seenK[key]){ cellRects.push(openR[key]); delete openR[key]; } });
        });
        Object.keys(openR).forEach(key => cellRects.push(openR[key]));
        const rects = cellRects.map(c => floorSnap({x0: R.b.x0 + c.i0 * R.st, y0: R.b.y0 + c.j0 * R.st, x1: R.b.x0 + (c.i1 + 1) * R.st, y1: R.b.y0 + (c.j1 + 1) * R.st}));
        pushUndo();
        /* CAD-170: 囲みで置いた仕上げ（土間・畳など）が部屋タップで消える不具合の修正
           （本人の実機報告 2026-11-11。間仕切りが無い家では「部屋」＝家全体になるため、
           タップ1回で囲みの土間が丸ごと消えていた。仕切りのある部屋でも同様だった）。
           部屋タップで置いた記録には rm の印を付け、囲みの記録（印なし）は残して
           部屋の残りの部分にだけ新しい仕上げを置く。印つきの記録は pushFloor の
           引き算で置き換わるので、部屋の仕上げ変更は従来通りできる。
           印なしの記録だけで部屋がすき間なく埋まっている場合は、旧版の部屋タップの
           記録とみなして従来通り部屋全体を置き換える（古いデータでも変更できる）。
           CAD-343: ただし、覆っている記録に「囲みなどで置いた範囲」（畳・土間・
           座上げ・ec印つき・種類の混ざった記録）が含まれていたら、それは本人が
           置いた範囲なので置き換えず、すき間だけに置く。床を別に払うゾーン
           （土間・浴室など、zoneCutQ198 の対象）も、すき間の計算で先に引いて
           部屋タップで上書きしない。 */
        let targets170 = rects;
        let kept383 = false;
        {
          let gaps170 = rects.slice();
          const cover343 = [];
          /* CAD-397（追加）：rm印つきの記録も、全部合わせても今の部屋全体を
             覆っていない時は「置いた範囲」として守る。既に合体した状態で保存
             された家では、合体の操作がもう起きず、合体時の rm 外し（主案）だけ
             では直らないため。部屋全体を覆っている時は従来どおり rm の扱いに
             して、部屋全体の決め直しを塞がない。 */
          const rmRecs397 = (S.tatami || []).filter(o => o.rm);
          let rmWhole397 = false;
          if (rmRecs397.length){
            let left397 = rects.slice();
            rmRecs397.forEach(o => { left397 = left397.flatMap(p => subFloor140(p, o)); });
            /* ゾーン（土間・浴室）は元々すき間計算で別に引かれる範囲なので、
               全体判定でも引いておく（読み込み時にゾーンで分割された記録でも
               「部屋全体を覆っている」と正しく判定するため） */
            (S.zones || []).forEach(z => { if (typeof zoneCutQ198 === "function" && zoneCutQ198(z)) left397 = left397.flatMap(p => subFloor140(p, z)); });
            const roomA397 = rects.reduce((a, rc) => a + (rc.x1 - rc.x0) * (rc.y1 - rc.y0), 0);
            const leftA397 = left397.reduce((a, rc) => a + (rc.x1 - rc.x0) * (rc.y1 - rc.y0), 0);
            rmWhole397 = leftA397 <= Math.max(1, roomA397 * 0.001);
          }
          /* CAD-404：全体判定を種類で分ける（診断 diag-floor-old-data-2026-11-20）。
             畳（fk無し）・土間（flDoma）・座上げ（za）の rm 記録は、その種類だけの
             合算が部屋全体を覆う時だけ決め直し可とする。他の種類と合わせて全体に
             なる場合（一部だけの畳・土間＋残りの部屋タップ記録で敷き詰め）でも守る。
             ゾーンは全体判定（rmWhole397）の従来の扱いにそろえて引く（読み込み時
             にゾーンで分割された記録でも全体と正しく判定するため）。通常仕上げの
             rm 記録は従来どおり全体の合算（rmWhole397）で判定する。 */
          const kindOf404 = o => o.za ? "za" : (!o.fk ? "tatami" : (o.fk === "flDoma" ? "doma" : ""));
          const kindWhole404 = {};
          {
            const roomAk404 = rects.reduce((a, rc) => a + (rc.x1 - rc.x0) * (rc.y1 - rc.y0), 0);
            ["tatami", "doma", "za"].forEach(kd => {
              const recsK = rmRecs397.filter(o => kindOf404(o) === kd);
              if (!recsK.length){ kindWhole404[kd] = false; return; }
              let leftK = rects.slice();
              recsK.forEach(o => { leftK = leftK.flatMap(p => subFloor140(p, o)); });
              (S.zones || []).forEach(z => { if (typeof zoneCutQ198 === "function" && zoneCutQ198(z)) leftK = leftK.flatMap(p => subFloor140(p, z)); });
              const leftAk = leftK.reduce((a, rc) => a + (rc.x1 - rc.x0) * (rc.y1 - rc.y0), 0);
              kindWhole404[kd] = leftAk <= Math.max(1, roomAk404 * 0.001);
            });
          }
          (S.tatami || []).forEach(o => {
            const kd404 = o.rm ? kindOf404(o) : "";
            if (!o.rm || (kd404 ? !kindWhole404[kd404] : !rmWhole397)){ gaps170 = gaps170.flatMap(p => subFloor140(p, o)); cover343.push(o); }
          });
          (S.zones || []).forEach(z => { if (typeof zoneCutQ198 === "function" && zoneCutQ198(z)) gaps170 = gaps170.flatMap(p => subFloor140(p, z)); });
          const roomA170 = rects.reduce((a, rc) => a + (rc.x1 - rc.x0) * (rc.y1 - rc.y0), 0);
          const gapA170 = gaps170.reduce((a, rc) => a + (rc.x1 - rc.x0) * (rc.y1 - rc.y0), 0);
          if (gapA170 > Math.max(1, roomA170 * 0.001)) targets170 = gaps170;
          else if (cover343.some(o => !o.fk || o.fk === "flDoma" || o.za || o.ec) || new Set(cover343.map(o => o.fk || "")).size > 1) targets170 = gaps170;
          kept383 = targets170 !== rects && gapA170 < roomA170 * 0.999;
        }
        /* CAD-397：置き換わった範囲の実態も見る。rm印つきの畳・土間・座上げが
           対象に含まれて置き換わる時は、kept383 が立っていても「置いた範囲は
           そのまま」とは言わない（診断の S3・S4：守られた範囲が他にあると
           kept383 だけで判定して実態と違うトーストが出ていた）。 */
        let replaced397 = false;
        if (kept383) (S.tatami || []).forEach(o => {
          if (replaced397 || !o.rm || !(!o.fk || o.fk === "flDoma" || o.za)) return;
          if (targets170.some(rc => Math.min(o.x1, rc.x1) - Math.max(o.x0, rc.x0) > 1 && Math.min(o.y1, rc.y1) - Math.max(o.y0, rc.y0) > 1)) replaced397 = true;
        });
        let placed343 = 0;
        targets170.forEach(rc => { pushFloor(rc, HB.__floorArm); const rec170 = S.tatami[S.tatami.length - 1]; if (rec170) rec170.rm = 1; placed343++; });
        fixAssign(); save(); drawPlan();
        toast(placed343 ? "床を" + FLN[HB.__floorArm] + "にしました" + (kept383 ? (replaced397 ? "（置いた範囲の一部は変わりました）" : "（置いた範囲はそのまま）") : "（部屋全体）") : "この部屋は、置いた床の範囲で決まっています");
      } else toast("部屋の上をタップしてください");
      return true;
    }
    return false;
  };

  // CAD-158: 床の指定は「タップ＝部屋全体」「なぞる＝囲んだ形そのまま」の2通りで受ける。
  // 旧作りは pointerdown の瞬間に部屋タップとして置いていたため、なぞっても部屋全体
  // （間仕切りが無い所では家全体）になってしまった（本人の実機動画 2026-11-10）。
  // 確定は pointerup で行う。click は、押した瞬間の再描画で要素が消えるとブラウザに
  // 取り消されるため、当てにしない（従来と同じ理由）。
  let flInk158 = null;
  function flInkClear158(){ if (flInk158){ if (flInk158.el) try { flInk158.el.remove(); } catch(er){} flInk158 = null; } }
  /* 床の作り直し（2026-11-24）：変換（HB.__planT）の写し（T0）で mm 化する。
     バーを開いた直後は planT がまだ古い事があり（実測で oy が記録の途中に
     98→165 へ動いた）、そのまま記録すると最初の辺だけずれた（診断 D-1）。
     ただし落ち着かせ（drawPlan）を pointerdown で行うと、#plan の中身が
     作り直されてタップの着地点（子要素）が外れ、後段の blk176／blk177 の
     pointerdown が「#plan の中か」の判定で落ちて部屋タップが記録されなく
     なる（実測：トイレ等のタップが無言で消えた）。そのため落ち着かせは
     ストロークの終わり（flInkEnd158）まで遅らせ、貯めた sv（planPt の生
     座標＝レイアウトに依らず正しい）から mm を作り直す。タップで終わる
     ストロークでは再描画自体が起きず、部屋タップは従来どおり通る。 */
  function flSettle158(){
    try { if (typeof drawPlan === "function") drawPlan(); } catch(er){}
    const T = HB.__planT;
    return T ? {s: T.s, ox: T.ox, oy: T.oy} : null;
  }
  function flMM158(T0, p){ return T0 ? [(p[0] - T0.ox) / T0.s, (p[1] - T0.oy) / T0.s] : toMM(p); }
  function flInkGate158(){
    try {
      if (typeof sel !== "undefined" && sel) return false;
      if (typeof enclMode !== "undefined" && enclMode) return false;
      if (typeof ltTool !== "undefined" && ltTool) return false;
      if (HB.__put || HB.__partDraw) return false;
      if (HB.__eraTool && HB.__eraTool()) return false;
      if (HB.__delMode && HB.__delMode()) return false;
      if (HB.__zaActive138 && HB.__zaActive138()) return false;
      if (document.body.classList.contains("nbtutRun")) return false;
      return true;
    } catch(er){ return false; }
  }
  function flInkLine158(){
    const pl = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    pl.setAttribute("fill", "rgba(37,99,176,.10)"); pl.setAttribute("stroke", "#2563B0"); pl.setAttribute("stroke-width", "8"); pl.setAttribute("stroke-opacity", ".45"); pl.setAttribute("stroke-linecap", "round"); pl.setAttribute("stroke-linejoin", "round");
    const svg = document.getElementById("plan"); if (svg) svg.appendChild(pl);
    return pl;
  }
  document.addEventListener("pointerdown", e => {
    if (flInk158 && e.pointerId !== flInk158.id) flInkClear158();
    if (e.isPrimary === false) return;
    if (!HB.__pageM) return;
    const t = e.target;
    if (!t || !t.closest || !t.closest("#plan") || t.closest("button")) return;
    if (HB.__floorArm){
      if (!flInkGate158()) return;
      e.preventDefault(); e.stopPropagation();
      const T0 = HB.__planT ? {s: HB.__planT.s, ox: HB.__planT.ox, oy: HB.__planT.oy} : null;   /* 仮の写し。確定は flInkEnd158 の落ち着かせで作り直す */
      const p = planPt(e);
      flInk158 = {id: e.pointerId, sv: [p], mm: [flMM158(T0, p)], T0: T0};
      flInk158.el = flInkLine158();
      return;
    }
    /* 構えなし（承認された形4）：床の手順では構えずにそのままなぞれば囲みが始まる。
       ここでは記録だけ始め、イベントを止めるのは実際に動いてからにする
       （タップは従来どおり blk176 の部屋選択に任せる）。 */
    let floorStep = false;
    try { floorStep = !!(HB.__step399 && HB.__step399() === "floor"); } catch(er){}
    if (!floorStep || !flInkGate158()) return;
    const T0u = HB.__planT ? {s: HB.__planT.s, ox: HB.__planT.ox, oy: HB.__planT.oy} : null;   /* 仮の写し（同上） */
    const pu = planPt(e);
    flInk158 = {id: e.pointerId, sv: [pu], mm: [flMM158(T0u, pu)], T0: T0u, unarm: true, took: false, cx: e.clientX, cy: e.clientY};
  }, true);
  document.addEventListener("pointermove", e => {
    if (!flInk158 || e.pointerId !== flInk158.id) return;
    const p = planPt(e), l = flInk158.sv[flInk158.sv.length - 1];
    if (flInk158.unarm && !flInk158.took){
      /* 構えなし：タップの範囲（14px）を超えるまでは止めず、記録だけ続ける。
         超えた時点で囲みとして引き受ける（線を出し、以降は従来のなぞりと同じ）。 */
      if (Math.hypot(p[0] - l[0], p[1] - l[1]) >= 2){ flInk158.sv.push(p); flInk158.mm.push(flMM158(flInk158.T0, p)); }
      if (Math.hypot(e.clientX - flInk158.cx, e.clientY - flInk158.cy) <= 14) return;
      flInk158.took = true;
      e.preventDefault(); e.stopPropagation();
      flInk158.el = flInkLine158();
      flInk158.el.setAttribute("points", flInk158.sv.map(q => q.join(",")).join(" "));
      return;
    }
    e.preventDefault(); e.stopPropagation();
    if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 2) return;
    flInk158.sv.push(p); flInk158.mm.push(flMM158(flInk158.T0, p));
    if (flInk158.el) flInk158.el.setAttribute("points", flInk158.sv.map(q => q.join(",")).join(" "));
  }, true);
  const flInkEnd158 = e => {
    if (!flInk158 || e.pointerId !== flInk158.id) return;
    if (flInk158.unarm && !flInk158.took){ flInkClear158(); return; }   /* タップだった：何もせず、選択は blk176 に任せる */
    e.stopPropagation();
    /* ここで初めて落ち着かせ（drawPlan）を行い、貯めた sv から mm を全部
       作り直す（D-1 のずれ対策はこの作り直しで効く。pointerdown では
       再描画しない＝タップの着地点が外れない）。 */
    { const T9 = flSettle158(); if (T9){ flInk158.T0 = T9; flInk158.mm = flInk158.sv.map(q => flMM158(T9, q)); } }
    const mm = flInk158.mm, fk = HB.__floorArm, wasUnarm = !!flInk158.unarm;
    flInkClear158();
    if (wasUnarm){
      const xs = mm.map(q => q[0]), ys = mm.map(q => q[1]);
      const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
      if (w < 150 && h < 150) return;
      const rect = floorRectFromStroke(mm);
      if (!rect){ toast("もう少し大きくなぞってください"); return; }
      /* 構えなしの囲みは範囲だけ確定し、仕上げは囲みバーで選ぶ（CAD-507 の
         fl507 と同じ形）。開いていた部屋バーは閉じる。 */
      try { if (HB.__closeRoom176) HB.__closeRoom176(); } catch(er){}
      enclMode = true; HB.__flEncl507 = true; enclNew = S.mode === "zo"; tatMode = false; eraMode = false;
      encl = {r: {x0: rect.x0, y0: rect.y0, x1: rect.x1, y1: rect.y1, ax0: false, ax1: false, ay0: false, ay1: false}, pick: "floor507", raw: rect, fl507: true};
      document.body.classList.remove("tatmode", "eramode"); document.body.classList.add("enclmode");
      try { drawToolsUI(); } catch(er){}
      drawEnclBar(); drawPlan();
      return;
    }
    if (!fk) return;
    const xs = mm.map(q => q[0]), ys = mm.map(q => q[1]);
    const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    if (w < 150 && h < 150){ // タップ：従来通り、その部屋全体をその床にする
      try { ltPlanClick(mm[0]); } catch(er){}
      /* 床の作り直し（2026-11-25）：このタップは pointerup で処理済み。続く click が
         #plan の click ハンドラでもう一度 ltPlanClick を呼び、切り替え後の新しい
         planT で座標を変換するため、タップ位置が部屋の外にずれて「何もない所の
         タップ」としてバーが閉じていた（実測で特定）。CAD-399 の guardTap176 と
         同じ形で、このタップの続きの click だけを止める。 */
      flTapGuard158 = {x: e.clientX, y: e.clientY, ts: (typeof e.timeStamp === "number" ? e.timeStamp : Date.now())};   /* 床の作り直し（2026-11-25）：照合はイベントの timeStamp で行う。Date.now() だと、pointerup の後処理が重い環境で窓（800ms）が切れて click の二重処理を通してしまう事を実測で確認したため */
      return;
    }
    const rect = floorRectFromStroke(mm);
    if (!rect){ toast("もう少し大きくなぞってください"); return; }
    /* CAD-174: チップを先に選んでから囲んだ時も、即適用せず囲みの寸法入力の段を
       通す（本人の実機報告 2026-11-11「土間置いた後寸法がかえれなくなってる」。
       CAD-173 の復活は「なぞってから囲みバーで選ぶ順」だけだった）。
       囲みは、なぞる時（slotM 経路）と全く同じ形で開き、先に選ばれていた仕上げは
       CAD-138 側のフックが保留（pendEncl173）へ引き継ぐ。幅・奥行などの数字は
       囲みバーの寸法ボタンで直し、「決定」で初めて適用される（173 の形）。
       フックが無い・失敗した時だけ、従来の即適用に倒す。 */
    /* CAD-519：範囲はなぞった形そのまま（raw）に一本化する。従来は表示・寸法用に
       壁へ吸着した四角（eraFromStroke）を使い、無編集の決定だけ raw を使うため、
       バーの表示と実際に付く範囲が食い違っていた（CAD-507 の形にそろえる）。
       あわせて「先に床を選んで囲んだ」印 flPre519 を付ける（enclApply の門番用）。 */
    enclMode = true; enclNew = S.mode === "zo"; tatMode = false; eraMode = false;
    encl = {r: {x0: rect.x0, y0: rect.y0, x1: rect.x1, y1: rect.y1, ax0: false, ax1: false, ay0: false, ay1: false}, pick: "room", raw: rect, flPre519: true};
    document.body.classList.remove("tatmode", "eramode"); document.body.classList.add("enclmode");
    let pendOk174 = false;
    try { pendOk174 = !!(HB.__enclArmPend174 && HB.__enclArmPend174()); } catch(er){}
    if (!pendOk174){
      enclReset();
      pushUndo(); pushFloor(rect, fk); fixAssign(); save(); drawPlan();
      toast(`床を${FLN[fk] || fk}にしました`);
      return;
    }
    try { drawToolsUI(); } catch(er){}
    drawEnclBar(); drawPlan();
  };
  document.addEventListener("pointerup", flInkEnd158, true);
  /* 上の flTapGuard158 の受け側：処理済みタップの続きの click を止める */
  var flTapGuard158 = null;
  document.addEventListener("click", function(e){
    if (!flTapGuard158) return;
    var g = flTapGuard158; flTapGuard158 = null;
    if (typeof e.timeStamp === "number" && typeof g.ts === "number" && e.timeStamp - g.ts > 300) return;   /* 同じタップの click は timeStamp がほぼ同時。処理の遅さに左右されない */
    if (Math.abs(e.clientX - g.x) > 8 || Math.abs(e.clientY - g.y) > 8) return;
    var t = e.target, pl = document.getElementById("plan");
    if (!t || !pl || !(t === pl || (t.closest && t.closest("#plan")))) return;   /* 止めるのは図面への click だけ（バーのボタン等は止めない） */
    e.stopPropagation(); e.preventDefault();
  }, true);
  document.addEventListener("pointercancel", e => { if (flInk158 && e.pointerId === flInk158.id) flInkClear158(); }, true);

  // ツールタブに「床」タブ＋仕上げチップのパネルを足す
  HB.__floorTab = false;
  function floorPanelSync(){
    const tabs = document.getElementById("toolTabs"); if (!tabs) return;
    /* CAD-367：床仕様ボタン（#floorBtn）は廃止。床は部屋のコントローラーの中に
       移したパネルで選ぶ。既に作られている物があれば取り除く。 */
    const fb367 = document.getElementById("floorBtn"); if (fb367) fb367.remove();
    let panel = document.getElementById("floorPanel");
    if (!panel){
      panel = document.createElement("div");
      panel.id = "floorPanel";
      panel.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin:6px 0";
      panel.innerHTML = FLKS.map(fk => `<button type="button" data-flk="${fk}" style="flex:1 1 30%;min-height:44px">${FLN[fk]}</button>`).join("")
        + `<button type="button" data-flk="" style="flex:1 1 30%;min-height:44px">×</button>`
        + `<div style="flex:1 1 100%;font-size:12px;color:#555">部屋をタップすると、その部屋全部がその床になります。一部だけの時は、決めた後に、そのまま指でぐるっと囲んでください（囲んだ形がそのまま範囲になります）。</div>`;
      const anchor = document.getElementById("toolCh3") || tabs;
      anchor.insertAdjacentElement("afterend", panel);
      panel.querySelectorAll("[data-flk]").forEach(b => b.onclick = () => {
        panel.querySelectorAll("[data-flk]").forEach(x => x.classList.remove("armBlink"));
        if (!b.dataset.flk){ HB.__floorArm = null; toast("床の指定をやめました"); return; }
        HB.__floorArm = b.dataset.flk; b.classList.add("armBlink");
        toast(FLN[b.dataset.flk] + "：部屋をタップ／一部は指で囲む（続けて指定できます）");
        HB.__floorTab = false; try { floorPanelSync(); } catch(e){}
      });
    }
    /* CAD-367：パネルは部屋バー（コントローラー）の中にある時だけ出す。
       それ以外の場所（上の道具の列）では出さない。 */
    if (panel.closest && panel.closest("#roomBar176")){ panel.hidden = false; panel.style.display = "flex"; }
    else { panel.hidden = true; panel.style.display = "none"; panel.querySelectorAll("[data-flk]").forEach(x => x.classList.remove("armBlink")); }
  }
  /* 旧 drawToolTabs ラッパー（別名 _dtt・後段で床タブを閉じて floorPanelSync）は段階1で blk02 の
     統合 drawToolTabs へ畳み込み済み（後段として取り込み）。実体はこの IIFE の局所関数
     floorPanelSync を使うため、統合側が HB 経由で呼べる様に登録だけ残す
     （registry の94種には含めない HB 内部専用の口）。 */
  HB.__dttPost50 = function(){
    try {
      if (typeof toolOpen !== "undefined" && toolOpen !== null && HB.__floorTab){ HB.__floorTab = false; HB.__floorArm = null; }
      floorPanelSync();
    } catch(e){ console.warn(e); }
  };

  // 囲んだ範囲のバーにも、床の種類を足す
  function applyFloorEncl(fk){
    if (typeof encl === "undefined" || !encl || !encl.r) return;
    // CAD-158: 床は、壁に吸着させた四角ではなく「なぞった形」を使う（手直し後は今の四角）
    const r = (!encl.edit && encl.raw) ? encl.raw : encl.r, rect = {x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1};
    pushUndo();
    if (encl.edit){ const arr = encl.edit.kind === "t" ? S.tatami : S.zones; if (arr) arr.splice(encl.edit.i, 1); }
    pushFloor(rect, fk);
    enclFinish("床 " + FLN[fk] + " " + fmt((rect.x1 - rect.x0) * (rect.y1 - rect.y0) / 1e6, 1) + "㎡");
  }
  /* 旧 drawEnclBar ラッパー（別名 _deb・後段で囲みバーに床仕様の行を足す）は段階1で blk02 の統合 drawEnclBar へ
     畳み込み済み（後段として取り込み）。実体はこの IIFE の局所（FLN・FLKS・applyFloorEncl）を使うため、統合側が
     HB 経由で呼べる様に登録だけ残す（registry の94種には含めない HB 内部専用の口）。 */
  HB.__debPost50 = function(){
    try {
      const bar = document.getElementById("enclBar");
      if (!bar || typeof encl === "undefined" || !encl || !encl.r || bar.querySelector("[data-eflk]")) return;
      const row = document.createElement("div");
      row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center";
      row.innerHTML = `<span style="font-size:12px;color:#555;font-weight:700">床仕様にする：</span>` + FLKS.map(fk => `<button type="button" data-eflk="${fk}" style="min-height:40px;padding:0 10px">${FLN[fk]}</button>`).join("");
      bar.appendChild(row);
      row.querySelectorAll("[data-eflk]").forEach(b => b.onclick = () => applyFloorEncl(b.dataset.eflk));
    } catch(e){ console.warn(e); }
  };

  function ageHtml(r){
    const hs = [150, 200, 250, 300, 350, 400, 450].map(v => `<button type="button" data-ageh="${v}" aria-pressed="${(r.h || 300) === v}">FL+${v}</button>`).join("");
    const fs = Object.keys(AGEFIN).map(k => `<button type="button" data-agef="${k}" aria-pressed="${(r.fin || "tatami") === k}">${AGEFIN[k]}</button>`).join("");
    return `<p class="hint" style="margin:10px 0 4px">高さ（FLから）</p><div class="seg" style="flex-wrap:wrap">${hs}</div><p class="hint" style="margin:10px 0 4px">上の仕上げ</p><div class="seg" style="flex-wrap:wrap">${fs}</div>`;
  }

  // 床の範囲をタップした時のシート（仕上げの変更・消去）
  /* 旧 tatSheet ラッパー（別名 _ts・r.fk があれば床の範囲のシートを自前で出す分岐置き換え）は段階1で blk02 の
     統合 tatSheet へ畳み込み済み（分岐として取り込み。blk66 の分岐より後に判定する元の順序のまま）。実体は
     この IIFE の局所（FLN・FLKS・ageHtml）を使うため、統合側が HB 経由で呼べる様に登録だけ残す（対象外＝
     r.fk 無しは false を返して委ねる。registry の94種には含めない HB 内部専用の口）。 */
  HB.__tatSheetBranch50 = function(i){
    const r = (S.tatami || [])[i];
    if (!r || !r.fk) return false;
    $("mbox").innerHTML = `<h3>${r.fk === "flAge" ? HB.__ageLabel(r) : "床 " + FLN[r.fk]}　${fmt((r.x1 - r.x0) * (r.y1 - r.y0) / 1e6, 1)}㎡</h3><p class="hint" style="margin-top:0">${fmt(r.x1 - r.x0)}×${fmt(r.y1 - r.y0)}　仕上げを変えられます</p>`
      + `<div class="seg" style="flex-wrap:wrap">${FLKS.map(fk => `<button type="button" data-ffk="${fk}" aria-pressed="${r.fk === fk}">${FLN[fk]}</button>`).join("")}</div>`
      + (r.fk === "flAge" ? ageHtml(r) : "") + `<div class="row"><button class="btn sub" id="fsDel" type="button" style="color:var(--ng)">この床を消す</button><button class="btn pri" id="fsOk" type="button">OK</button></div>`;
    $("modal").hidden = false;
    $("mbox").querySelectorAll("[data-ffk]").forEach(b => b.onclick = () => {
      pushUndo();
      if (b.dataset.ffk === "tatami"){ delete r.fk; r.st = "new"; } else { r.fk = b.dataset.ffk; r.st = "fl:" + b.dataset.ffk; }
      save(); drawPlan(); tatSheet(i);
    });
    $("mbox").querySelectorAll("[data-ageh]").forEach(b => b.onclick = () => { pushUndo(); r.h = +b.dataset.ageh; save(); drawPlan(); tatSheet(i); });
    $("mbox").querySelectorAll("[data-agef]").forEach(b => b.onclick = () => { pushUndo(); r.fin = b.dataset.agef; save(); drawPlan(); tatSheet(i); });
    $("fsOk").onclick = () => { $("modal").hidden = true; };
    $("fsDel").onclick = () => { pushUndo(); S.tatami.splice(i, 1); save(); $("modal").hidden = true; drawPlan(); };
    return true;
  };

  // 床の範囲の見た目（仕上げの色＋名前）
  /* 旧 tatSvg ラッパー（別名 _tsv・r.fk があれば自前描画の分岐置き換え）は段階1で blk02 の統合
     tatSvg へ畳み込み済み（分岐として取り込み）。実体はこの IIFE の局所（FLN・FLCOL・AGEFIN）を
     使うため、統合側が HB 経由で呼べる様に登録だけ残す（対象外＝r.fk 無しは null を返して委ねる。
     registry の94種には含めない HB 内部専用の口）。 */
  HB.__tatBranch50 = function(r, P){
    if (!r.fk) return null;
    const a = P([r.x0, r.y0]), b = P([r.x1, r.y1]), c = P([(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2]);
    const area = (r.x1 - r.x0) * (r.y1 - r.y0) / 1e6;
    /* CAD-623：小上がりの仕上げが畳の時は、畳の割り付け（tatTile）も描く。
       従来は色だけの四角で、畳の継ぎ目が一切出なかった（翔伍の実機指摘「畳の割り方もなおってない」）。 */
    const ageMats = r.fk === "flAge" && (r.fin || "tatami") === "tatami" && typeof tatTile === "function" ? tatTile(r.x1 - r.x0, r.y1 - r.y0).map(m => { const p0 = P([r.x0 + m.x, r.y0 + m.y]), p1 = P([r.x0 + m.x + m.w, r.y0 + m.y + m.h]); return `<rect x="${p0[0] + 1}" y="${p0[1] + 1}" width="${Math.max(0, p1[0] - p0[0] - 2)}" height="${Math.max(0, p1[1] - p0[1] - 2)}" fill="${m.k === "f" ? "#DCE3B5" : "#D6DDAE"}" stroke="#7E8752" stroke-width=".7"/>`; }).join("") : "";
    return `<g pointer-events="none"><rect x="${a[0]}" y="${a[1]}" width="${b[0] - a[0]}" height="${b[1] - a[1]}" fill="${FLCOL[r.fk] || "#DDD"}" fill-opacity=".8" stroke="#8A6D2F" stroke-width="1" stroke-dasharray="5 3"/>${ageMats}<text x="${c[0]}" y="${c[1]}" text-anchor="middle" style="font-size:11px;font-weight:800;fill:#5B4A1F">${r.fk === "flAge" ? "小上がり／FL+" + (r.h || 300) : "床 " + (FLN[r.fk] || "")}</text><text x="${c[0]}" y="${c[1] + 13}" text-anchor="middle" style="font-size:9px;font-weight:700;fill:#5B4A1F">${r.fk === "flAge" ? (AGEFIN[r.fin] || "畳") + " " : ""}${fmt(area, 1)}㎡</text></g>`;
  };

  // 囲みの編集で床の範囲を開いた時、状態を引き継がない（畳に化けないように）
  /* 旧 enclStartEdit ラッパー（別名 _ese・後段で encl.edit.st を "new" に戻す）は段階1で blk02 の統合
     enclStartEdit へ畳み込み済み（後段として取り込み。後段は全局しか使わないため原文を統合側へ取り込み、
     このブロックが評価済みである印だけを残す）。 */
  HB.__eseSeg50 = true;
})();
