
/* ---------- CAD-699：触って候補の表（KOHO）（2026-11-27 Claude/Opus）----------
   翔伍の決め（11/25・11/26）：触った場所から、したいことを予想して候補を出す。候補は最大3つ＋「その他」。
   予想は決まった表（AIの推測は使わず、毎回同じ結果）。平面図と立体（Fable）で同じ表を使う（名前・順番をそろえる）。
   品物の名前と置き方は今の［置く］の一覧（KAKU2.puts）と同じ。表を直す時はここだけ。
   ・where：wall（壁の面）／room（床・天井。平面図では床と天井を分けられないので両方）／floor／ceil（立体用）
   ・room：部屋の名前（名前から部屋の種類を決める）。mode：zo（新築・増築）／rf（リフォーム）
   ・KOHO.cands(ctx) → [[put, k, 名前], …] 最大3つ。KOHO.all(where) → [[分け名, [[put, k, 名前], …]], …]（その他の中身） */
(function(){
  "use strict";
  if (window.KOHO) return;
  var KIND = [
    ["wc", /トイレ|便所|ＷＣ|WC/i], ["bath", /浴室|風呂|バス|UB|ＵＢ|ユニットバス/i], ["senmen", /洗面|脱衣|ランドリー/], ["kitchen", /キッチン|台所|ＤＫ|DK|ダイニング/i],
    ["genkan", /玄関|土間|ポーチ/], ["storage", /収納|クローゼット|押入|納戸|物入|ＷＩＣ|WIC|パントリー/i], ["hall", /廊下|ホール|階段/],
    ["washitsu", /和室|座敷/], ["living", /リビング|居間|ＬＤＫ|LDK|ＬＤ|LD/i], ["bed", /寝室|洋室|子供|子ども|主寝室|書斎|個室/]
  ];
  function kind(name){ name = String(name || ""); for (var i = 0; i < KIND.length; i++) if (KIND[i][1].test(name)) return KIND[i][0]; return "other"; }
  /* 表：部屋の種類ごとに、壁・床・天井で多い順 */
  var T = {
    wall: {
      wc: ["fx:paper", "fx:towel", "fx:rail"], bath: ["fx:rail", "fx:towel"] /* CAD-1148：浴室の中にコンセント・姿見は付かない */, senmen: ["fx:outlet", "fx:towel", "fx:mirror"],
      kitchen: ["fx:outlet", "fx:switch", "fx:cshelf"], genkan: ["fx:switch", "fx:doorphone", "fx:rail"], storage: ["fx:pipe", "fx:shelf", "tk:makura"],
      hall: ["fx:switch", "fx:outlet", "fx:rail"], washitsu: ["fx:outlet", "fx:switch", "fx:picrail"], living: ["fx:outlet", "fx:switch", "fx:tv"],
      bed: ["fx:outlet", "fx:switch", "fx:lan"], other: ["fx:outlet", "fx:switch", "fx:rail"]
    },
    floor: {
      wc: ["tk:wc", "tk:tearai", "tk:floor"], bath: ["tk:bath", "tk:floor", "tk:ceil"], senmen: ["tk:senmen", "tk:senpan", "tk:floor"],
      kitchen: ["tk:kitchen", "tk:yukashu", "tk:floor"], genkan: ["tk:geta", "tk:dansa", "tk:floor"], storage: ["tk:chudan", "tk:makura", "tk:floor"],
      hall: ["tk:stair", "tk:floor", "tk:pillar"], washitsu: ["tk:floor", "tk:pillar", "tk:dansa"], living: ["tk:floor", "tk:stair", "tk:pillar"],
      bed: ["tk:floor", "tk:pillar", "tk:stair"], other: ["tk:floor", "tk:pillar", "tk:stair"]
    },
    ceil: {
      wc: ["lt:down", "lt:ceil", "tk:ceil"], bath: ["lt:down", "tk:ceil", "lt:ceil"], senmen: ["lt:down", "lt:ceil", "tk:ceil"],
      kitchen: ["lt:down", "lt:ceil", "lt:rail"], genkan: ["lt:down", "lt:ceil", "tk:ceil"], storage: ["lt:down", "lt:ceil", "tk:ceil"],
      hall: ["lt:down", "lt:ceil", "tk:ceil"], washitsu: ["lt:ceil", "lt:down", "tk:ceil"], living: ["lt:ceil", "lt:down", "lt:rail"],
      bed: ["lt:ceil", "lt:down", "tk:ceil"], other: ["lt:ceil", "lt:down", "tk:ceil"]
    }
  };
  /* 平面図の部屋のタップ（床と天井を分けられない）：その部屋で一番多い1つ目の物を先に。水まわり・玄関・収納は床の物、ほかは照明 */
  var ROOMMIX = { wc: ["tk:wc", "tk:tearai", "lt:down"], bath: ["tk:bath", "lt:down", "tk:ceil"], senmen: ["tk:senmen", "tk:senpan", "lt:down"],
    kitchen: ["tk:kitchen", "lt:down", "lt:ceil"], genkan: ["tk:geta", "lt:down", "tk:dansa"], storage: ["tk:chudan", "tk:makura", "lt:down"],
    hall: ["lt:down", "tk:stair", "tk:floor"], washitsu: ["lt:ceil", "lt:down", "tk:floor"], living: ["lt:ceil", "lt:down", "tk:floor"],
    bed: ["lt:ceil", "lt:down", "tk:floor"], other: ["lt:ceil", "lt:down", "tk:floor"] };
  var WALLT = { pt: 1, seg: 1, area: 1, wall: 1 };
  function puts(){ try { return (window.KAKU2 && window.KAKU2.puts) ? window.KAKU2.puts() : []; } catch(e){ return []; } }
  function find(id){ var q = id.split(":"), hit = null; puts().forEach(function(g){ g[1].forEach(function(it){ if (!hit && it[0] === q[0] && it[1] === q[1]) hit = it; }); }); return hit; }
  function okMode(it, mode){ return !(it[0] === "fx" && it[1] === "demo" && mode !== "rf"); }
  /* CAD-847：床下の物（床下点検口・床下収納）は1階だけ。2階では出さない（翔伍「2階の部屋に床下点検口が出る」）。代わりに天井点検口などで埋める */
  var UNDER = { "tk:floor": 1, "tk:yukaten": 1, "tk:yukashu": 1 };
  function upper(){ try { return typeof S !== "undefined" && S && (S.fi || 0) > 0; } catch(e){ return false; } }
  function under(id){ return !!UNDER[id]; }
  function underWhy(){ return "2階には床下点検口・床下収納は付きません（床の下は1階の天井です）"; }
  var ONE_HOUSE1105 = { "tk:kitchen": 1, "tk:stair": 1, "fx:panel": 1, "fx:doorphone": 1, "tk:floor": 1, "tk:yukaten": 1 };
  var ONE_ROOM1105 = { "tk:wc": 1, "tk:bath": 1, "tk:senmen": 1, "tk:senpan": 1, "tk:geta": 1, "tk:tearai": 1, "tk:yukashu": 1 };
  function inPoly1105(P, x, y){ var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++){ if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; } return c; }
  function have1105(id, roomName){
    try { if (!ONE_HOUSE1105[id] && !ONE_ROOM1105[id]) return false; var q = id.split(":");
      if (q[0] === "fx") return (S.fx || []).some(function(f){ return f && (f.k || f.kind) === q[1]; });
      var L = (S.tenken || []).filter(function(o){ return o && o.k === q[1]; }); if (!L.length) return false; if (ONE_HOUSE1105[id]) return true;
      var md = window.MADO && MADO.read ? MADO.read() : null, rs = ((md && md.rooms) || []).filter(function(r){ return r && r.poly && r.poly.length > 2 && String(r.name || "") === String(roomName || ""); });
      return L.some(function(o){ return rs.some(function(r){ return inPoly1105(r.poly, o.x, o.y); }); });
    } catch(e){ return false; }
  }
  function cands(ctx){
    ctx = ctx || {}; var k = kind(ctx.room), w = ctx.where || "room", L = w === "wall" ? T.wall[k] : w === "floor" ? T.floor[k] : w === "ceil" ? T.ceil[k] : ROOMMIX[k];
    var up = ctx.upper != null ? !!ctx.upper : upper();
    L = (L || []).slice(); if (up){ L = L.filter(function(id){ return !UNDER[id]; }); ["tk:ceil", "lt:down", "lt:ceil", "tk:pillar"].forEach(function(id){ if (L.indexOf(id) < 0) L.push(id); }); }
    /* CAD-1105（翔伍 12/14「キッチンとか何個もつくもんではないから、キッチン置かれた後は優先して標示しなくていい」）：
       1つしか付かない物は、もう置いてあれば先に出さない（［ほか］からは選べる）。家に1つ＝キッチン・階段・分電盤・ドアホン・床下点検口／部屋に1つ＝便器・浴槽・洗面台・洗濯機パン・下駄箱・手洗い・床下収納 */
    L = L.filter(function(id){ return !have1105(id, ctx.room); });
    if (L.length < 3 && !(k === "bath" && w === "wall")){ (w === "wall" ? ["fx:outlet", "fx:switch", "fx:rail"] : up ? ["lt:down", "lt:ceil", "tk:ceil", "tk:pillar"] : ["lt:down", "lt:ceil", "lt:rail", "tk:pillar"]).forEach(function(id){ if (L.indexOf(id) < 0 && !have1105(id, ctx.room)) L.push(id); }); }
    return L.map(find).filter(function(it){ return it && okMode(it, ctx.mode); }).slice(0, 3);
  }
  /* その他：壁＝壁に付く物（fx と 枕棚・中段棚）、床・天井＝照明と設備（tk）。新築ではリフォームだけの物を出さない */
  function all(where, mode){
    var out = [];
    puts().forEach(function(g){
      var L = g[1].filter(function(it){
        if (!okMode(it, mode || ((typeof S !== "undefined" && S && S.mode === "rf") ? "rf" : "zo"))) return false;
        if (upper() && UNDER[it[0] + ":" + it[1]]) return false;
        if (where === "wall") return it[0] === "fx" || (it[0] === "tk" && (it[1] === "makura" || it[1] === "chudan"));
        return it[0] === "lt" || (it[0] === "tk" && it[1] !== "makura" && it[1] !== "chudan");
      });
      if (L.length) out.push([g[0], L]);
    });
    return out;
  }
  window.KOHO = { v: 1, kind: kind, cands: cands, all: all, table: T, roomMix: ROOMMIX, upper: upper, under: under, underWhy: underWhy };
})();
