
/* CAD-459（Opus）：声で画面を出す。🎤を押して「間仕切り」と言えば間仕切りを描ける状態、「浴槽」と言えば浴槽を置ける状態になる。
   聞き取りは端末（Safari/Chrome）の音声認識。言葉は表のどれかを含めばよい（ひらがな・カタカナ・聞き間違いもいくつか入れてある）。
   見つからない時は、今の画面に出ているボタンの文字から探す。見積・保存データには触らない（今までのボタンを押すのと同じ） */
(function(){
  "use strict";
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function kana(t){ return String(t || "").replace(/[ァ-ヶ]/g, function(c){ return String.fromCharCode(c.charCodeAt(0) - 0x60); }).replace(/[\s、。・]/g, ""); }
  function clickSel(q){ var b = document.querySelector(q); if (b && !b.disabled){ b.click(); return true; } return false; }
  function step(s){ var b = document.querySelector('.steps [data-step="' + s + '"]'); if (b && !b.getAttribute("aria-current") && b.getAttribute("aria-pressed") !== "true") b.click(); else if (b) b.click(); }
  function sub(k){ try { if (HB.__setStep399) HB.__setStep399(k); } catch(e){} }
  function later(f, ms){ setTimeout(function(){ try { f(); } catch(e){} }, ms || 120); }
  function leaf(k){
    try { window.grp136 = "put"; window.putLeaf136 = k; toolOpen = k; if (HB.__partDrawOff) HB.__partDrawOff(true); drawToolsUI(); drawPlan(); } catch(e){}
  }
  /* その場のボタンの中から、言葉に合う物を押す（data-tk・data-tool・data-lt の行） */
  function pressIn(rows, words){
    var bs = []; rows.forEach(function(id){ var r = document.getElementById(id); if (r && !r.hidden) bs = bs.concat([].slice.call(r.querySelectorAll("button"))); });
    for (var i = 0; i < words.length; i++){ var w = kana(words[i]); for (var j = 0; j < bs.length; j++){ var t = kana(bs[j].textContent); if (t && (t.indexOf(w) >= 0 || w.indexOf(t) >= 0) && t.length > 1){ bs[j].click(); return bs[j].textContent.trim(); } } }
    return null;
  }
  /* 言葉の表：[聞こえる言葉の候補], 動き, ボタンの名前（押す物） */
  var PUT = [
    [["浴槽", "よくそう", "よく想", "欲そう", "お風呂", "おふろ", "風呂", "ふろ", "ユニットバス", "バス"], "mizu", ["浴槽"]],
    [["便器", "べんき", "トイレ", "といれ"], "mizu", ["便器"]],
    [["手洗", "てあらい"], "mizu", ["手洗い"]],
    [["洗面", "せんめん"], "mizu", ["洗面台"]],
    [["洗濯", "せんたく", "パン"], "mizu", ["洗濯機パン"]],
    [["キッチン", "きっちん", "台所", "だいどころ", "流し"], "mizu", ["キッチン"]],
    [["ダウンライト", "だうんらいと"], "light", ["ダウンライト"]],
    [["シーリング", "しーりんぐ"], "light", ["シーリング"]],
    [["エアコン", "えあこん"], "light", ["エアコン"]],
    [["コンセント", "こんせんと"], "light", ["コンセント"]],
    [["スイッチ", "すいっち"], "light", ["スイッチ"]],
    [["照明", "しょうめい", "電気", "でんき", "ライト"], "light", []],
    [["カウンター"], "etc", ["カウンター"]],
    [["枕棚", "まくらだな"], "etc", ["枕棚"]],
    [["中段", "ちゅうだん"], "etc", ["中段棚"]],
    [["点検口", "てんけん"], "etc", ["点検"]],
    [["手すり", "手摺", "てすり"], "etc", ["手すり"]],
    [["掃き出", "はきだし"], "win", ["掃き出し"]],
    [["小窓", "こまど"], "win", ["小窓"]],
    [["FIX", "ふぃっくす", "はめ殺", "はめごろし"], "win", ["FIX"]],
    [["引違", "引き違", "ひきちがい"], "win", ["腰窓"]],
    [["腰窓", "こしまど"], "win", ["腰窓"]],
    [["窓", "まど", "サッシ", "さっし"], "win", []],
    [["玄関", "げんかん"], "gen", ["玄関"]],
    [["勝手口", "かってぐち"], "gen", ["勝手口"]],
    [["片引", "かたびき"], "door", ["片引"]],
    [["片開", "かたびらき"], "door", ["片開"]],
    [["折れ戸", "おれど"], "door", ["折れ"]],
    [["クローゼット", "くろーぜっと"], "door", ["クローゼット"]],
    [["ドア", "どあ", "扉", "とびら", "建具", "たてぐ", "引き戸", "ひきど"], "door", []]
  ];
  var STEP = [
    [["見積", "みつもり", "金額", "いくら"], "5"], [["仕様", "しよう"], "4"], [["屋根", "やね", "勾配"], "3"],
    [["完成図", "図面", "伏図", "立面", "パース", "立体"], "6"], [["室内図", "しつない"], "7"], [["外形", "外周", "がいしゅう", "描き直", "書き直"], "1"]
  ];
  function has(said, list){ for (var i = 0; i < list.length; i++){ if (said.indexOf(kana(list[i])) >= 0) return true; } return false; }
  function run(alts){
    var all = alts.map(kana);
    var hit = function(list){ for (var a = 0; a < all.length; a++) if (has(all[a], list)) return true; return false; };
    /* 間仕切り・壁 */
    if (hit(["間仕切", "まじきり", "まじきる", "仕切", "しきり", "壁を描", "壁をかく", "かべ"])){
      step("M"); later(function(){ sub("part"); try { toolOpen = "part"; if (HB.__partDrawOn) HB.__partDrawOn(); drawToolsUI(); drawPlan(); } catch(e){} toast("🎤 間仕切り：指でなぞって描けます"); }, 150); return true; }
    /* 床 */
    var FL = ["床", "ゆか", "畳", "たたみ", "土間", "どま", "フローリング", "ふろーりんぐ", "クッションフロア", "フロアタイル", "ふろあ"];
    if (hit(FL)){
      step("M"); later(function(){ sub("floor"); later(function(){ var w = null; FL.slice(2).forEach(function(x){ if (!w && hit([x])) w = x; });
        var got = w ? pressIn(["floorPanel", "floorTypes", "toolCh", "toolCh2"], [w === "どま" ? "土間" : w === "たたみ" ? "畳" : w]) : null;
        toast("🎤 床" + (got ? "：" + got : "") + "：床を決める部屋をタップしてください（一部だけなら「囲んで一部だけ」）"); }, 200); }, 150); return true; }
    for (var i = 0; i < PUT.length; i++){
      if (!hit(PUT[i][0])) continue;
      var lf = PUT[i][1], names = PUT[i][2];
      step("M");
      (function(lf, names){ later(function(){ sub(lf === "door" || lf === "win" || lf === "gen" ? "ds" : "put"); leaf(lf);
        later(function(){ var got = names.length ? pressIn(["toolCh2", "toolCh3", "toolCh"], names) : null;
          toast("🎤 " + (got || ({door: "建具", win: "窓", gen: "玄関", mizu: "水まわり", light: "電気", etc: "造作"})[lf]) + (got ? "：置く場所をタップしてください" : "：種類を選んでください")); }, 150); }, 150); })(lf, names);
      return true;
    }
    for (var s = 0; s < STEP.length; s++) if (hit(STEP[s][0])){ step(STEP[s][1]); toast("🎤 " + STEP[s][0][0] + "の画面"); return true; }
    /* 表に無い言葉：今出ているボタンの文字から探す */
    var vis = [].slice.call(document.querySelectorAll("button")).filter(function(b){ return b.offsetParent && !b.disabled && b.id !== "mic459"; });
    for (var a = 0; a < all.length; a++){ for (var j = 0; j < vis.length; j++){ var t = kana(vis[j].textContent); if (t.length >= 2 && all[a].indexOf(t) >= 0){ vis[j].click(); toast("🎤 " + vis[j].textContent.trim()); return true; } } }
    return false;
  }
  function partitionVoiceChoice(text){
    const spoken=kana(text);
    if (/片引|かたびき|引き戸|ひきど/.test(spoken)) return "hiki";
    if (/片開|かたびらき/.test(spoken)) return "door";
    if (/どあ|扉|とびら|建具|たてぐ/.test(spoken)) return "any";
    return null;
  }
  HB.__contextVoice24 = callback=>{
    if(!SR){callback({status:"音声入力が使えません。ボタンから選べます。"});return;}
    const recognition=new SR();
    recognition.lang="ja-JP";
    recognition.onstart=()=>callback({status:"聞いています"});
    recognition.onresult=e=>{
      const text=e.results[0][0].transcript;
      callback({text,status:`「${text}」と聞き取りました。候補を選んでください。`});
    };
    recognition.onerror=e=>callback({status:e.error==="not-allowed" ? "マイクが許可されていません。" : "聞き取れませんでした。"});
    recognition.onnomatch=()=>callback({status:"聞き取れませんでした。"});
    try{recognition.start();}catch(e){callback({status:"音声入力を開始できませんでした。"});}
  };
  HB.__partitionVoice = status=>{
    if (!SR){status("この環境では音声入力を使えません。上のボタンから選べます。");return;}
    const recognition=new SR();
    recognition.lang="ja-JP";
    recognition.maxAlternatives=3;
    let finished=false;
    recognition.onstart=()=>status("聞いています");
    recognition.onresult=event=>{
      const alternatives=Array.from(event.results[0],answer=>answer.transcript);
      const heard=alternatives.find(text=>partitionVoiceChoice(text));
      finished=true;
      if (heard) status(`「${heard}」と聞き取りました。候補を選んでください。`,partitionVoiceChoice(heard));
      else status(`「${alternatives[0] || ""}」と聞き取りました。片開き・片引きは「種類」から選べます。`);
    };
    recognition.onerror=event=>{
      finished=true;
      status(event.error==="not-allowed" ? "マイクが許可されていません。" : "聞き取れませんでした。上のボタンから選べます。");
    };
    recognition.onend=()=>{if (!finished) status("音声入力を終了しました。");};
    try {recognition.start();status("マイクを開始しています");}
    catch(e){status("音声入力を開始できませんでした。");}
  };
  HB.__voice459 = run;   /* テスト用：HB.__voice459(["浴槽"]) */
  function listen(){
    if (!SR){ toast("この端末では声の入力が使えません"); return; }
    var r = new SR(); r.lang = "ja-JP"; r.interimResults = false; r.maxAlternatives = 5;
    var mb = document.getElementById("mic459"); if (mb) mb.classList.add("on459");
    toast("🎤 やりたいことを言ってください（例：間仕切り・浴槽・窓・見積）");
    r.onresult = function(ev){ var alts = []; for (var i = 0; i < ev.results[0].length; i++) alts.push(ev.results[0][i].transcript);
      if (!run(alts)) toast("聞き取れたけど、分かりませんでした：「" + (alts[0] || "") + "」"); };
    r.onerror = function(){ toast("声の入力ができませんでした（マイクの許可を確認してください）"); };
    r.onend = function(){ if (mb) mb.classList.remove("on459"); };
    try { r.start(); } catch(e){ if (mb) mb.classList.remove("on459"); toast("声の入力を始められませんでした"); }
  }
  try {
    var st = document.createElement("style"); st.textContent = "#mic459{font-size:16px;padding:0 8px;flex:0 0 auto}#mic459.on459{background:#d23;color:#fff;border-color:#d23;animation:mic459 1s infinite}@keyframes mic459{50%{opacity:.6}}";
    document.head.appendChild(st);
    var host = document.getElementById("themeBtn227"); host = host && host.parentElement;
    if (host && !document.getElementById("mic459")){ var b = document.createElement("button"); b.type = "button"; b.id = "mic459"; b.textContent = "🎤"; b.title = "声で操作"; b.onclick = listen; host.insertBefore(b, host.firstChild); }
  } catch(e){}
})();
