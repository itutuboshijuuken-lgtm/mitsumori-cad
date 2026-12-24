// @block ks1213
/* CAD-1213（翔伍 12/24「全部やって」の5）：窓枠と階段の部品を、カタログの実際の商品から選ぶ（じゅうちゃんの造作材データ＝ZOU935.rows）。
   ・階段＝メーカー → シリーズ → 色。段板・蹴込板・側板・廻りの段板・踊り場・上段框の数は、家の階段の形から（253 の stBuild389 → need）。
     選んだメーカーの品番と、売り方（1枚・3枚入り・4枚入り）から、いちばん安い組み合わせにする。無い部品は「仮」と書く。
   ・窓枠＝メーカー → 形 → 色。幅は 柱105＋ボード12.5 − 窓のかかり36 ＋ ちり8 ＝ 89.5 に近い物（変えられる）。定尺から切って組み合わせて、一番少ない本数。
     窓のかかり36mm：LIXIL MAN-398C（サーモス用和障子ユニット枠の説明書）「柱掛かり36mm」。
   ・選んだ物は S.zou936.kaidan ／ S.zou936.madowaku（家じゅう同じ）。見積・立体の色が、同じ所を読む。
   ・検査の口：KS1213._t */
(function(){
  "use strict";
  var ST = /^(dan|kekomi|sasara|kaidanKamachi)$/, C = { src: null, ix: null, mw: null };
  function rows(){ return (window.ZOU935 && ZOU935.rows) || []; }
  function fresh(){ var R = rows(); if (C.src !== R){ C.src = R; C.ix = null; C.mw = null; } return R; }
  function uniq(a){ return a.filter(function(x, i){ return a.indexOf(x) === i; }); }

  /* ---------- 階段の部品の読み分け ---------- */
  var NG = /化粧材|上張り|リフォーム|段鼻|ひな段|ひな壇|フリー板|オープン|露出|部材単品|変則|変形|均等|[4-9]段|四段|五段|七段|バリアフリー|無化粧|中央|見切|無垢 |鼻の出0|踏面\d+㎜以下/;
  function role(r){   /* 箱型（側板で挟む階段）の部品だけを、役目に分ける。それ以外は "" */
    var n = r.n, x = r.hb + " " + n, m; if (NG.test(n)) return "";
    if (r.k === "dan"){
      if (r.mk === "lixil"){ m = x.match(/-K([A-Z])J(\d)\d\d/); if (!m || m[2] !== "1") return ""; return { A: "dan", B: "m2", C: "m3", G: "odo" }[m[1]] || ""; }   /* LIXIL は品番の字で決まる（A＝踏板・B＝2段廻り・C＝3段廻り・G＝踊り場。1xx＝箱型用） */
      if (r.mk === "woodone" && /廻り踏板/.test(n)){ m = x.match(/H[LR]([23])\b|-([23])[LR]-/); return m ? "m" + (m[1] || m[2]) : ""; }
      if (r.mk === "woodone" && /踏板/.test(n) && !/-2H-/.test(x)) return "";
      if (/3段廻り|三段廻|まわり3段/.test(n)) return "m3";
      if (/2段廻り|二段廻|まわり2段/.test(n)) return "m2";
      if (/踊り場/.test(n)) return r.L <= 1300 ? "odo" : "";
      return r.H < 400 ? "dan" : ""; }
    if (r.k === "kekomi") return /セット/.test(n) ? "" : "keko";
    if (r.k === "kaidanKamachi") return "kama";
    if (r.k === "sasara") return /ささら|ササラ|^桁/.test(n) ? "" : /廻り側板|まわり側板|廻側板/.test(n) ? "msoku" : /側板|側桁/.test(n) ? "soku" : "";
    return "";
  }
  function ser(r){   /* シリーズの名前（部品の名前を取った残り） */
    var s = r.n.replace(/（(マット塗装|ピュアハード塗装)用）/, "・$1").replace(/（[^）]*）/g, ""), tk = (s.match(/・(マット塗装|ピュアハード塗装)/) || [""])[0]; if (tk) s = s.replace(tk, "");
    if (r.mk === "noda") s = s.split("・").pop();
    else if (r.mk === "panasonic") s = "ベリティス階段";
    else if (r.mk === "daiken") s = s.replace(/ 箱.*$/, "").replace(/・.*$/, "");
    else if (r.mk === "eidai") s = s.split("・").slice(1).join("・").replace(/〈[^〉]*〉/, "").replace(/・(無)?塗装品/, "").replace(/用$/, "");
    else if (r.mk === "lixil") s = s.replace(/ (踏板|踊り場|上段框|蹴込板).*?(・(ワイドラインタイプ|蓄光タイプ)|$)/, "$2").replace(/・商品コード.*$/, "");
    else s = s.replace(/ (ボックス型用)?(廻り|変形)?(まわり\d段|踏板|直段板|段板|踊り場|蹴込板|けこみ板|まわり側板|側板|側桁|上段框|上框).*$/, "");
    return (s + tk).replace(/\s+/g, " ").trim();
  }
  function index(R){   /* メーカー → シリーズ → 役目 → 部品 */
    var IX = {};
    R.forEach(function(r){ if (!ST.test(r.k)) return; var a = role(r); if (!a) return; var s = ser(r); if (!s) return;
      var M = IX[r.mk] || (IX[r.mk] = { maker: r.maker, S: {} }), Q = M.S[s] || (M.S[s] = {}); (Q[a] = Q[a] || []).push(r); });
    return IX;
  }
  function IX(){ fresh(); return C.ix || (C.ix = index(C.src)); }

  /* n 枚そろえるのに一番安い売り方の組み合わせ（1枚売り・3枚入り・4枚入りが混ざる） */
  function packs(L, n){
    var by = {}; L.forEach(function(r){ var q = r.q || 1; if (!by[q] || r.price < by[q].price) by[q] = r; });
    var Q = Object.keys(by).map(Number), mx = Math.max.apply(null, Q), D = [{ c: 0 }], i, b;
    for (i = 1; i <= n + mx; i++){ D[i] = { c: Infinity }; Q.forEach(function(q){ if (i - q >= 0 && D[i - q].c + by[q].price < D[i].c) D[i] = { c: D[i - q].c + by[q].price, q: q, f: i - q }; }); }
    b = n; for (i = n; i <= n + mx; i++) if (D[i].c < D[b].c) b = i;
    var U = {}; for (i = b; i > 0; i = D[i].f) U[D[i].q] = (U[D[i].q] || 0) + 1;
    return { cost: D[b].c, n: b, U: Object.keys(U).map(function(q){ return { r: by[q], n: U[q] }; }) };
  }
  function fitL(A, L0, col){   /* 長さ L0 以上で、いちばん近い大きさの物だけ */
    if (!A || !A.length) return null;
    var c = (col == null ? A : A.filter(function(r){ return r.col === col; })).filter(function(r){ return r.L >= L0 - 3; }); if (!c.length) return null;
    var l = Math.min.apply(null, c.map(function(r){ return r.L; })); c = c.filter(function(r){ return r.L === l; });
    var h = Math.min.apply(null, c.map(function(r){ return r.H; })); return c.filter(function(r){ return r.H === h; });
  }
  /* 色の合わせ方：同じシリーズの同じ色 → 同じメーカーの同じ色 → 同じシリーズの別の色 → 同じメーカーのいちばん安い物（後の2つは iro＝色ちがい） */
  function find(ix, ch, a, L0){
    var M = ix[ch.mk]; if (!M) return null; var Q = M.S[ch.ser] || {}, r = ch.col == null ? null : fitL(Q[a], L0, ch.col); if (r) return { L: r };
    var all = []; Object.keys(M.S).forEach(function(k){ all = all.concat(M.S[k][a] || []); });
    if (ch.col != null){ r = fitL(all, L0, ch.col); if (r) return { L: r }; }
    r = fitL(Q[a], L0); if (r){ r = r.slice().sort(function(x, y){ return x.price / x.q - y.price / y.q; }); var c0 = r[0].col; return { L: r.filter(function(x){ return x.col === c0; }), iro: ch.col == null ? "" : c0 }; }
    r = fitL(all, L0); if (r){ r = r.slice().sort(function(x, y){ return x.price / x.q - y.price / y.q; }); return { L: [r[0]], iro: ch.col == null ? "" : r[0].col }; }
    return null;
  }
  /* need＝[{a:役目, n:数, L:長さ, nm:名前}] と選んだ物 → 定価の合計と中身。kariOf(q)＝データに無い部品の仮の値段（ST389） */
  function cost(ch, need, kariOf){
    var ix = IX(), sum = 0, det = [], kari = [], iro = [], lr = 0;
    if (!ix[ch.mk] || !ix[ch.mk].S[ch.ser]) return null;
    need.forEach(function(q){
      if (!(q.n > 0)) return;
      var f = find(ix, ch, q.a, q.L), nn = q.n, jt = "";
      if (!f && q.a === "soku"){ var mx = 0, M = ix[ch.mk]; Object.keys(M.S).forEach(function(s){ (M.S[s].soku || []).forEach(function(r){ if (r.L > mx) mx = r.L; }); }); if (mx > 0){ var j = Math.ceil(q.L / mx); f = find(ix, ch, "soku", q.L / j); nn = q.n * j; jt = "（" + j + "本を継ぐ）"; } }   /* 直階段の側板が、いちばん長い物より長い時 */
      if (!f){ var k = kariOf ? kariOf(q) : null; if (k){ sum += k.cost; det.push(q.nm + " " + k.t); } if (kari.indexOf(q.nm) < 0) kari.push(q.nm); return; }
      if (/^m[23]$/.test(q.a) && f.L.some(function(r){ return f.L.some(function(t){ return t !== r && t.q === r.q && t.price === r.price; }); })) lr = 1;   /* 右回り・左回りで品番が分かれている */
      var p = packs(f.L, nn); sum += p.cost; if (f.iro && !iro.some(function(x){ return x.nm === q.nm; })) iro.push({ nm: q.nm, col: f.iro });
      det.push(q.nm + " " + p.U.map(function(u){ return hbT(ch, u.r) + (u.r.q > 1 ? "（" + u.r.q + "枚入り）" : "") + "×" + u.n; }).join("＋") + jt);
    });
    return { sum: sum, det: det, kari: kari, iro: iro, lr: lr, maker: ix[ch.mk].maker, ser: ch.ser, col: ch.col == null ? "" : ch.col };
  }
  function hbT(ch, r){ return ch.col == null && r.mk === "noda" ? r.hb.replace(/[A-Z]\d[RL]?$/, "") : r.hb; }   /* おまかせ（色を決めていない）は、色の字を出さない */
  var AUTO = { mk: "noda", ser: "カナエルCデザイン階段", col: null };
  function chosenStair(){ var c = null; try { c = S.zou936 && S.zou936.kaidan; } catch(e){ c = null; } return c && c.mk && c.ser ? c : null; }
  /* 見積から呼ばれる口（253 stBuild389）。データがまだ・無い時は null（今までの表 ST389 で計算） */
  function stairCost(need, kariOf){ var c = chosenStair(); if (c){ var r = cost(c, need, kariOf); if (r) return r; } var a = cost(AUTO, need, kariOf); if (a) a.auto = 1; return a; }

  /* ---------- 窓枠 ---------- */
  var NGM = /窓台|無目|非木造|出窓/;
  function mform(r){   /* 形の名前（大きさ・品番・売り方・縦横の別を取った残り） */
    return r.n.replace(/ ?・?(偶数本発注|1本発注|型番\d+|A寸法\d+mm)/g, "").replace(/ ?(タテ|ヨコ)部材/, "").replace(/[A-Z]{2,4}[□▼◆◇▲△][\w-]*/g, "").replace(/ ?短尺/, "").replace(/・MDF基材(\+合板)?|・化粧シート|・\d+本\/梱/g, "").replace(/^窓枠・/, "").replace(/\s+/g, " ").replace(/ ・/g, "・").trim();
  }
  function MW(){   /* メーカー → 形 → {maker, W:{幅:1}, R:[部品]} */
    fresh(); if (C.mw) return C.mw; var o = {};
    C.src.forEach(function(r){ if (r.k !== "madowaku" || NGM.test(r.n) || !(r.D > 0)) return;
      var f = mform(r), M = o[r.mk] || (o[r.mk] = { maker: r.maker, F: {} }), F = M.F[f] || (M.F[f] = { f: f, R: [] });
      var x = { hb: r.hb, L: r.L, D: r.D, H: r.H, col: r.col, q: r.q, price: r.price, yoko: /ヨコ部材/.test(r.n) ? 1 : 0, tate: /タテ部材/.test(r.n) ? 1 : 0 };
      if (/偶数本発注/.test(r.n) && x.q === 1){ x.q = 2; x.price = r.price * 2; }   /* ウッドワン：偶数本で頼む時の1本の値段 */
      F.R.push(x); if (x.tate || x.yoko) F.pair = 1; });
    return (C.mw = o);
  }
  var NEEDW = 105 + 12.5 - 36 + 8;   /* 89.5 */
  function widths(F){ return uniq(F.R.filter(function(r){ return !r.yoko; }).map(function(r){ return r.D; })).sort(function(a, b){ return a - b; }); }
  function bestW(F){ var W = widths(F), i; for (i = 0; i < W.length; i++) if (W[i] >= NEEDW - 1) return W[i]; return W[W.length - 1]; }
  function colsM(F, D){ return uniq(F.R.filter(function(r){ return r.D === D && !r.yoko; }).map(function(r){ return r.col; })); }
  function stockM(F, D, col, yoko){   /* その幅・色の定尺。LIXIL の横は縦より3mm細い組み合わせ */
    var A = F.R.filter(function(r){ return r.col === col && (F.pair ? (yoko ? r.yoko : r.tate) : 1); });
    if (!F.pair || !yoko) return A.filter(function(r){ return r.D === D; });
    var W = uniq(A.map(function(r){ return r.D; })).filter(function(w){ return w <= D && w >= D - 6; }).sort(function(a, b){ return b - a; }), w = W.indexOf(D - 3) >= 0 ? D - 3 : W[0];
    return A.filter(function(r){ return r.D === w; });
  }
  /* 切って組み合わせる：長い物から順に、入る定尺に入れる（切り代5）。定尺より長い物は継ぐ */
  function cut(P, R){
    var LS = uniq(R.map(function(r){ return r.L; })).sort(function(a, b){ return b - a; }), LX = LS[0], B = [], Q = [];
    P.forEach(function(p){ while (p > LX){ Q.push(LX); p -= LX - 150; } Q.push(p); });
    Q.sort(function(a, b){ return b - a; }).forEach(function(p){ var b = null; B.forEach(function(x){ if (x.r >= p && (!b || x.r < b.r)) b = x; }); if (!b){ b = { r: LX, u: 0 }; B.push(b); } b.r -= p + 5; b.u += p + 5; });
    var N = {}; B.forEach(function(b){ var l = LX; LS.forEach(function(s){ if (b.u - 5 <= s && unit(R, s) < unit(R, l)) l = s; }); N[l] = (N[l] || 0) + 1; });
    return Object.keys(N).map(Number).sort(function(a, b){ return b - a; }).map(function(l){ var rs = R.filter(function(r){ return r.L === l; }), p = packs(rs, N[l]); return { L: l, n: N[l], cost: p.cost, U: p.U }; });
  }
  function unit(R, l){ return Math.min.apply(null, R.filter(function(r){ return r.L === l; }).map(function(r){ return r.price / (r.q || 1); })); }
  function pieces(){   /* 見積の wakuLen206 と同じ窓・同じ数え方（縦は枠の厚みの分 ＋40。クロス巻きの腰窓は下のカウンターだけ＝両側30ずつ長く） */
    var T = [], Y = [];
    (S.sashes || []).forEach(function(s){ if (typeof wakuLen206 !== "function" || !(wakuLen206(s) > 0)) return;
      var n = +s.n || 1, hk = /掃き出し/.test(s.cat), i;
      for (i = 0; i < n; i++){ if (s.waku1135 === "cloth"){ Y.push(s.w + 60); continue; } Y.push(+s.w); if (!hk) Y.push(+s.w); T.push(s.h + 40, s.h + 40); } });
    return { T: T, Y: Y };
  }
  function isMado(o){ try { return ipOK(o) && /^(new|waku)$/.test(sState(o)) && !bathWin201(o); } catch(x){ return false; } }   /* 窓枠の付く窓（見積の wakuLen206 と同じ：新しい窓・窓枠交換の窓。浴室は樹脂の枠なので別） */
  function chosenMado(){ var c = null; try { c = S.zou936 && S.zou936.madowaku; } catch(e){ c = null; } return c && c.mk && c.f ? c : null; }
  function madoCost(c, P){
    var M = MW()[c.mk], F = M && M.F[c.f]; if (!F) return null;
    var G = F.pair ? [["縦", P.T, 0], ["横", P.Y, 1]] : [["", P.T.concat(P.Y), 0]], sum = 0, det = [], n = 0, i;
    for (i = 0; i < G.length; i++){ if (!G[i][1].length) continue; var R = stockM(F, c.D, c.col, G[i][2]); if (!R.length) return null;
      cut(G[i][1], R).forEach(function(q){ sum += q.cost; n += q.n; det.push((G[i][0] ? G[i][0] + " " : "") + q.U[0].r.hb + " " + (q.L / 1000).toFixed(2).replace(/0$/, "") + "m×" + q.n + "本" + (q.U.length === 1 && q.U[0].r.q === 1 ? "" : "（" + q.U.map(function(u){ return u.r.q > 1 ? u.r.q + "本入り×" + u.n : "1本×" + u.n; }).join("＋") + "）")); }); }
    return { sum: sum, det: det, n: n, maker: M.maker, f: F.f };
  }
  /* 見積の行（02 の wakuMatRow206 から）。選んでいない時は null（今までの行）、データを読んでいる間は wait */
  function madoRow(){
    var c = chosenMado(); if (!c) return null;
    var P = pieces(); if (!P.T.length && !P.Y.length) return null;
    var r = madoCost(c, P); if (!r) return window.ZOU935 && ZOU935.ready ? null : { wait: 1 };
    var rate = tkRatePct379(r.maker, "造作材"), tot = P.T.concat(P.Y).reduce(function(a, b){ return a + b; }, 0);
    return { name: "窓枠材 " + r.maker + " " + r.f.replace(/^窓枠 ?/, "") + "（幅" + c.D + "・" + c.col + "）", spec: "全窓 合計" + fmt(tot / 1000, 1) + "m → " + r.det.join("・") + "（切って組み合わせて一番少ない本数・縦は枠の厚みの分＋40）・定価" + fmt(r.sum) + "円×掛率" + fmt(rate, 1) + "%", qty: r.n + "本", cost: Math.round(r.sum * rate / 100), avg: false, fix: { kind: "teika379", maker: r.maker }, zk: "madowaku" };
  }

  /* ---------- 色の名前 → 目安の色（カタログに色見本のデータが無いので、名前から） ---------- */
  var SP = [[/ウォールナット|ウォルナット|ウオールナット/, "6b4a35"], [/チェリー/, "9a5f42"], [/マホガニー/, "7d4531"], [/チーク/, "9c7045"], [/オーク|ナラ/, "c9a77a"], [/アッシュ/, "d8c09a"], [/メープル|メイプル/, "e0c79f"], [/バーチ/, "dcc095"], [/シカモア/, "e3cfa8"], [/チェスナット|クルミ/, "a9825b"], [/エルム|ニレ/, "b48d64"],
    [/カバ/, "d9b98c"], [/アカシア/, "a87b4f"], [/サペリ/, "8c4f35"], [/ヒッコリー|ペカン/, "b98f66"], [/ビーチ/, "d9b48a"], [/サクラ/, "d9a68a"], [/クス|セン/, "d3b285"], [/杉|スギ|桧|ヒノキ|タモ|パイン|ピノ/, "dcb987"]];
  var PL = [[/アルミ|シルバー|ステン|SUS/, "b9bdc1"], [/ゴールド|真鍮|ブラス/, "b8973f"], [/ブロンズ/, "6a5646"], [/ホワイト|白|ブラン$|しっくい|シフォン/, "f1eee7"], [/アイボリー|ミルキー|バニラ|シェル|クリーム/, "ece2cd"], [/グレージュ/, "b9ab9a"], [/エクリュ|パールペール|ペール|ネイキッドライト/, "e4d5bb"], [/ブルーグレー/, "8797a3"], [/ベージュ|フィセル/, "d5bf9c"], [/ライトグレー|パールグレー|ミストグレー/, "c6c6c2"], [/グレー|グリ$|モルタル|スレート/, "9a9895"], [/ブラック|黒|ノワール|チャコール/, "34302d"],
    [/ディープシーブルー/, "3f5a70"], [/グリーン|マスカット/, "98a583"], [/マスタード/, "c79b3c"], [/トープ/, "8f8274"], [/モカ|ショコラ|セピア/, "5f4536"], [/ダーク|ディープ/, "553a2a"], [/シナモン|アンバー|ブラウン/, "8f5f40"], [/ラテ/, "a98a6c"], [/オーカー|キャメル|サーブル/, "c0935c"], [/ミディアム/, "a9774d"], [/ライト|クリア|無塗装|ナチュラル|ウォーム/, "d8b684"]];
  function mix(a, b, t){ var o = ""; for (var i = 0; i < 6; i += 2){ var v = Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t); o += ("0" + v.toString(16)).slice(-2); } return o; }
  function hex(col, q){   /* "#rrggbb"。分からない時は木の色（q＝分からない時は ""） */
    var s = String(col || ""), m = null, i;
    for (i = 0; i < SP.length && !m; i++) if (SP[i][0].test(s)) m = SP[i][1];
    if (m){
      var t = s.replace(/ブラックウォ|ブラックチェリー/, "");
      if (/ホワイト|ウォッシュド|ブリーチ/.test(t)) m = mix(m, "f3efe8", .55); else if (/グレージュ/.test(t)) m = mix(m, "b3a594", .55); else if (/グレー/.test(t)) m = mix(m, "9a9895", .6); else if (/ブラック/.test(t)) m = mix(m, "2e2a27", .78);
      else if (/ダーク|ディープ/.test(t)) m = mix(m, "241811", .38); else if (/ペール|ライト|ソフト|テンダー|アイボリー/.test(t)) m = mix(m, "f3e9d8", .38); else if (/ベージュ/.test(t)) m = mix(m, "d8c3a0", .4);
      return "#" + m; }
    for (i = 0; i < PL.length; i++) if (PL[i][0].test(s)) return "#" + PL[i][1];
    return q ? "" : "#cfab7b";
  }
  function plain(h){ var a = [1, 3, 5].map(function(i){ return parseInt(h.substr(i, 2), 16); }); return Math.min.apply(null, a) > 212; }   /* 白い色＝木目をうすく */
  function mat(kind){   /* 立体の材料の名前。選んでいない時は "" */
    var c = kind === "kaidan" ? chosenStair() : chosenMado(); if (!c || !c.col) return "";
    var h = hex(c.col); return "wframe:hx" + h.slice(1) + (plain(h) ? "p" : "");
  }
  function ring(){ var c = chosenMado(); return !!c && /ケーシング(付|タイプ)|L型|調整/.test(c.f) && !/ノンケーシング/.test(c.f); }   /* 壁の面にまわりの額縁が見える形か */
  function matR(){ var c = chosenStair(); if (!c || !c.col) return ""; var h = hex(c.col), d = "#" + mix(h.slice(1), "2a1d12", .1); return "wframe:hx" + d.slice(1) + (plain(h) ? "p" : ""); }   /* 蹴込板：同じ色を少しだけ暗く（段の角が見えるように） */

  /* ---------- 選ぶ画面 ---------- */
  function e(t){ return String(t == null ? "" : t).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function yen(v){ return Math.round(v).toLocaleString("ja-JP"); }
  function man(v){ return v >= 10000 ? (Math.round(v / 1000) / 10).toLocaleString("ja-JP") + "万円" : yen(v) + "円"; }
  function rng(a){ var lo = Math.min.apply(null, a), hi = Math.max.apply(null, a); return man(lo) + (man(hi) !== man(lo) ? "〜" + man(hi) : ""); }
  var WHAT = { madowaku: "窓枠（まどわく）：窓の内側をぐるっと囲む枠。クロスの端を隠して、窓まわりをきれいに見せます。", kaidan: "階段：足をのせる段板（だんいた）、段の立ち上がりの蹴込板（けこみいた）、両側の側板（がわいた）のセットです。" };
  var MD = [[/ケーシング付|ケーシングタイプ/, "枠のまわりに額縁（ケーシング）が付く形"], [/ノンケーシング/, "額縁の無い、すっきりした形"], [/スマート10/, "見える所が10mmの細い枠"], [/薄見付/, "見える所が細い枠"], [/L型/, "角がL字で、壁の端も隠れる形"], [/調整/, "壁の厚みに合わせて、幅を調整できる形"],
    [/しゃくり付|シャクリ付|アングル加工付|アングルしゃくり付|しゃくり付き/, "窓のつば（アングル）の分だけ、裏が欠いてある"], [/しゃくりなし|シャクリなし|加工なし|アングルなし/, "裏は欠いていない"], [/ねじレスアングル/, "ねじの見えないアングルの窓用"], [/ねじ付アングル/, "ねじで止めるアングルの窓用"], [/EW用/, "LIXILの窓EW用"], [/集成材/, "本物の木（集成材）"], [/ES型/, "見える所が斜めの形"]];
  function mdesc(f){ var o = []; MD.forEach(function(d){ if (o.length < 2 && d[0].test(f)) o.push(d[1]); }); return o.join("。"); }
  var SD = [[/挽き板|無垢/, "表面が本物の木（厚め）"], [/集成|LV|ピノ/, "本物の木"], [/トライウッド|チェルード/, "本物の木を張った板"], [/ツキ板|銘樹|Premium|MOMENT|ナチュラル|Live/, "表面が本物の木の薄い板"], [/蓄光/, "暗い所で段の先が光る"], [/ワイドライン/, "段の先に太いすべり止め"], [/シート|柄|トリニティ|イエリア|スタンダード|ラシッサ|スキスム|カナエル|デザイン|ユニカラー|ベリティス|コンカーボ|AIRiS|クオルテ|ハモンド/, "木目などを印刷したシート張り"]];
  function sdesc(s){ for (var i = 0; i < SD.length; i++) if (SD[i][0].test(s)) return SD[i][1]; return ""; }

  function ui(kind, done, KN){
    var mb = document.getElementById("mbox"), md = document.getElementById("modal"); if (!mb || !md) return null;
    var BT = 'style="display:block;width:100%;text-align:left;min-height:48px;padding:6px 12px;margin-top:6px;font-size:15px;white-space:normal"';
    return {
      btn: function(a, t, sub){ return '<button type="button" ' + a + " " + BT + "><b>" + e(t) + "</b>" + (sub ? '<br><span style="font-size:12.5px;line-height:1.45;color:#4A5563">' + e(sub).replace(/\n/g, "<br>") + "</span>" : "") + "</button>"; },
      show: function(title, h, back){ mb.innerHTML = "<h3>" + e(title) + "</h3>" + h + (back ? this.btn('data-k13b="1"', "◀ 戻る") : "") + '<button type="button" data-k13x="1" style="width:100%;margin-top:10px;min-height:44px">閉じる</button>';
        md.hidden = false; mb.scrollTop = 0; mb.querySelector("[data-k13x]").onclick = function(){ md.hidden = true; }; var b = mb.querySelector("[data-k13b]"); if (b) b.onclick = back; },
      on: function(at, fn){ mb.querySelectorAll("[data-" + at + "]").forEach(function(b){ b.onclick = function(){ fn(+b.getAttribute("data-" + at)); }; }); },
      sw: function(at, L){   /* 色の並び：色の四角と名前（3列） */
        return '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:8px">' + L.map(function(x, i){ return '<button type="button" data-' + at + '="' + i + '"' + (x.on ? ' aria-pressed="true"' : "") + ' style="display:flex;flex-direction:column;align-items:stretch;gap:4px;min-height:88px;padding:6px;border-radius:10px;white-space:normal' + (x.on ? ";outline:3px solid #2563B0;outline-offset:-1px" : "") + '"><span style="display:block;height:44px;border-radius:6px;border:1px solid rgba(0,0,0,.18);background:' + hex(x.col) + '"></span><span style="font-size:12.5px;line-height:1.3;font-weight:700">' + e(x.col || "（色の名前なし）") + "</span>" + (x.sub ? '<span style="font-size:12px;line-height:1.3;color:#4A5563">' + e(x.sub) + "</span>" : "") + "</button>"; }).join("") + "</div><p class='hint' style='margin:6px 0 0;font-size:12px'>色の四角は、色の名前から出した目安です</p>"; },
      fin: function(v, why){ md.hidden = true; try { pushUndo(); } catch(x){} S.zou936 = S.zou936 || {}; if (v) S.zou936[kind] = v; else delete S.zou936[kind]; try { save(); } catch(x){} try { toast(KN + (v ? "を「" + v.label + "」にしました" : why)); } catch(x){} if (done) done(); }
    };
  }
  function needNow(){   /* この家の階段1か所の部品の数（無ければ 2階建ての直階段） */
    var o = null, H = 0;
    try { [S].concat((S.fl || []).map(function(f){ return f && f.snap; })).forEach(function(q){ if (!o && q) o = (q.tenken || []).filter(function(t){ return t && t.k === "stair"; })[0] || null; }); } catch(x){}
    try { H = +(o && o.kh) || kaidaka1208(); } catch(x){ H = 2800; }
    var b = null; try { b = stNeed1213(o || { sf: "s" }, H); } catch(x){ b = null; } return b;
  }
  function openStair(done){
    var U = ui("kaidan", done, "階段"); if (!U) return; var ix = IX(), nb = needNow(), cur = chosenStair();
    var mks = Object.keys(ix); if (!mks.length || !nb){ U.show("階段", "<p class='hint'>" + (window.ZOU935 && ZOU935.ready ? "階段のカタログのデータがありません" : "カタログを読み込み中です。少し待ってから、もう一度押してください") + "</p>"); try { ZOU935.load(); } catch(x){} return; }
    var kf = window.stKari1213;
    function sers(mk){ return Object.keys(ix[mk].S).filter(function(s){ var q = ix[mk].S[s]; return q.dan && q.dan.length; }); }
    function cols(mk, s){ return uniq(ix[mk].S[s].dan.map(function(r){ return r.col; })); }
    function pr(mk, s, c){ var r = cost({ mk: mk, ser: s, col: c }, nb.need, kf); return r ? r.sum + (nb.plus || 0) : 0; }
    function prS(mk, s){ return cols(mk, s).map(function(c){ return pr(mk, s, c); }); }
    function miss(mk){ return !Object.keys(ix[mk].S).some(function(s){ return ix[mk].S[s].soku; }); }
    function maker(){
      var a = cost(AUTO, nb.need, kf);
      U.show("階段：メーカー", '<p class="hint" style="margin:0 0 6px;font-size:13px;line-height:1.5">' + e(WHAT.kaidan) + "<br>値段は、この家の階段1か所ぶんの部品の定価です。</p>" + U.btn('data-k13a="0"', "おまかせ（ノダ カナエル）", a ? "定価 " + man(a.sum + (nb.plus || 0)) + "・色はあとで決める" : "")
        + mks.map(function(mk, i){ var S1 = sers(mk), P = []; S1.forEach(function(s){ P = P.concat(prS(mk, s)); }); return U.btn('data-k13m="' + i + '"', ix[mk].maker, S1.length + "シリーズ・定価 " + rng(P) + (miss(mk) ? "\n側板だけデータが無いので、側板は仮の値段" : "")); }).join(""));
      U.on("k13a", function(){ U.fin(null, "はおまかせ（ノダ カナエル）にしました"); }); U.on("k13m", function(i){ series(mks[i]); });
    }
    function series(mk){
      var L = sers(mk).map(function(s){ return { s: s, P: prS(mk, s) }; }).sort(function(a, b){ return Math.min.apply(null, a.P) - Math.min.apply(null, b.P); });
      if (L.length === 1){ color(mk, L[0].s, maker); return; }
      U.show("階段：" + ix[mk].maker, "<p class='hint' style='margin:0 0 4px'>値段の安い順です</p>" + L.map(function(x, i){ var d = sdesc(x.s); return U.btn('data-k13s="' + i + '"', x.s, (d ? d + "\n" : "") + "定価 " + rng(x.P) + "・色" + x.P.length + "種類"); }).join(""), maker);
      U.on("k13s", function(i){ color(mk, L[i].s, function(){ series(mk); }); });
    }
    function color(mk, s, back){
      var K = cols(mk, s), P = K.map(function(c){ return pr(mk, s, c); }), same = uniq(P.map(man)).length === 1;
      U.show("階段：色", "<p class='hint' style='margin:0'>" + e(ix[mk].maker + " " + s) + (same ? "・定価 " + e(man(P[0])) : "") + "</p>" + U.sw("k13c", K.map(function(c, i){ return { col: c, sub: same ? "" : "定価 " + man(P[i]), on: cur && cur.mk === mk && cur.ser === s && cur.col === c }; })), back);
      U.on("k13c", function(i){ U.fin({ mk: mk, ser: s, col: K[i], key: [mk, s, K[i]].join("|"), label: ix[mk].maker + " " + s + "（" + K[i] + "）" }); });
    }
    maker();
  }
  function openMado(done){
    var U = ui("madowaku", done, "窓枠"); if (!U) return; var M = MW(), mks = Object.keys(M), cur = chosenMado(), P = pieces(), none = !P.T.length && !P.Y.length, PP = none ? { T: [1210, 1210], Y: [1690, 1690] } : P;
    if (!mks.length){ U.show("窓枠", "<p class='hint'>" + (window.ZOU935 && ZOU935.ready ? "窓枠のカタログのデータがありません" : "カタログを読み込み中です。少し待ってから、もう一度押してください") + "</p>"); try { ZOU935.load(); } catch(x){} return; }
    var wh = none ? "幅1.69m×高さ1.17mの窓1か所ぶん" : "この家の窓ぜんぶ";
    function pr(mk, f, D, c){ var r = madoCost({ mk: mk, f: f, D: D, col: c }, PP); return r ? r.sum : 0; }
    function forms(mk){ return Object.keys(M[mk].F).map(function(f){ var F = M[mk].F[f], D = bestW(F), c = colsM(F, D); return { f: f, F: F, D: D, P: c.map(function(x){ return pr(mk, f, D, x); }).filter(function(v){ return v > 0; }) }; }).filter(function(x){ return x.P.length; }); }
    function maker(){
      U.show("窓枠：メーカー", '<p class="hint" style="margin:0 0 6px;font-size:13px;line-height:1.5">' + e(WHAT.madowaku) + "<br>値段は、" + wh + "の定価です。</p>" + U.btn('data-k13a="0"', "選ばない（単価表の値段のまま）", "窓枠材（定尺3.9m）の1本の単価で計算します")
        + mks.map(function(mk, i){ var F = forms(mk), A = []; F.forEach(function(x){ A = A.concat(x.P); }); return U.btn('data-k13m="' + i + '"', M[mk].maker, F.length + "つの形・定価 " + rng(A)); }).join(""));
      U.on("k13a", function(){ U.fin(null, "は単価表の値段のままにしました"); }); U.on("k13m", function(i){ shape(mks[i]); });
    }
    function shape(mk){
      var L = forms(mk).sort(function(a, b){ return Math.min.apply(null, a.P) - Math.min.apply(null, b.P); });
      U.show("窓枠：" + M[mk].maker, "<p class='hint' style='margin:0 0 4px'>値段の安い順です</p>" + L.map(function(x, i){ var d = mdesc(x.f); return U.btn('data-k13s="' + i + '"', x.f, (d ? d + "\n" : "") + "定価 " + rng(x.P) + "・色" + x.P.length + "種類"); }).join(""), maker);
      U.on("k13s", function(i){ color(mk, L[i].F, L[i].D, function(){ shape(mk); }); });
    }
    function color(mk, F, D, back){
      var K = colsM(F, D), A = K.map(function(c){ return pr(mk, F.f, D, c); }), same = uniq(A.map(man)).length === 1, b = D === bestW(F);
      U.show("窓枠：色", "<p class='hint' style='margin:0'>" + e(M[mk].maker + " " + F.f) + (same ? "・定価 " + e(man(A[0])) : "") + "</p>"
        + '<div style="display:flex;align-items:center;gap:8px;margin-top:8px"><div style="flex:1;font-size:14px;line-height:1.4"><b>幅 ' + D + "mm</b>" + (b ? '<br><span style="font-size:12.5px;color:#4A5563">柱105・ボード12.5の壁に合う幅（ちり8前後）</span>' : "") + '</div><button type="button" data-k13w="0" style="flex:0 0 auto;min-height:44px;padding:4px 14px">幅を変える</button></div>'
        + U.sw("k13c", K.map(function(c, i){ return { col: c, sub: same ? "" : "定価 " + man(A[i]), on: cur && cur.mk === mk && cur.f === F.f && cur.D === D && cur.col === c }; })), back);
      U.on("k13w", function(){ width(mk, F, D, back); });
      U.on("k13c", function(i){ U.fin({ mk: mk, f: F.f, D: D, col: K[i], key: [mk, F.f, D, K[i]].join("|"), label: M[mk].maker + " " + F.f + "（幅" + D + "・" + K[i] + "）" }); });
    }
    function width(mk, F, D0, back){
      var W = widths(F), b = bestW(F), th = function(w){ return w + 36 - 8 - 12.5; };
      U.show("窓枠：幅", "<p class='hint' style='margin:0 0 4px'>窓のアングルから、壁の面より少し出る所まで（奥行き）の寸法です</p>" + '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">' + W.map(function(w, i){ return '<button type="button" data-k13d="' + i + '" style="min-height:52px;padding:4px;white-space:normal' + (w === D0 ? ";outline:3px solid #2563B0;outline-offset:-1px" : "") + '"><b style="font-size:16px">' + w + "</b>" + (w === b ? '<br><span style="font-size:12px;color:#4A5563">柱105に合う</span>' : Math.abs(th(w) - 120) <= 2.5 ? '<br><span style="font-size:12px;color:#4A5563">柱120に合う</span>' : "") + "</button>"; }).join("") + "</div>", function(){ color(mk, F, D0, back); });
      U.on("k13d", function(i){ color(mk, F, W[i], back); });
    }
    maker();
  }
  function open(kind, done){ if (kind === "kaidan") openStair(done); else openMado(done); }
  window.KS1213 = { open: open, isMado: isMado, stairCost: stairCost, madoRow: madoRow, hex: hex, mat: mat, matR: matR, ring: ring, _t: { role: role, ser: ser, IX: IX, MW: MW, cost: cost, packs: packs, cut: cut, pieces: pieces, bestW: bestW, widths: widths, colsM: colsM, madoCost: madoCost, needNow: needNow } };
})();
