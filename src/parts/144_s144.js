
/* CAD-239 説明の言い換え（文字だけ。計算・保存は変えない） */
(function(){
  var MAP={
    '壁のない辺（開放する辺・外壁・面材・柱・間柱・内壁・断熱から除き、既存との取り合いを出す）':'壁のない辺（既存の建物とつながる辺など）　選んだ辺は、壁の材料に数えません',
    '床の増し貼り下地（構造用合板の厚み）':'床に重ねる合板の厚み（増し貼りの下地）',
    'ラミテンの厚み':'ラミテン（天井の仕上げ板）の厚み',
    '間柱の断面（標準は45×105）':'間柱（壁の中の細い柱）の太さ　標準は45×105',
    '間柱の数え方':'間柱の本数の数え方',
    '床根太の断面（根太からやり替える時）':'床の根太の太さ（根太からやり替える時だけ）',
    '壁の下地補強の材料（部分工事の下地補強）':'壁の下地補強に使う材料（部分工事）',
    '全部 同じ太さ':'すべて同じ太さで数える',
    '柱間30厚間柱':'継ぎ目の位置は45・間は30で数える',
    '内装のボード':'ボード・合板の細かい設定',
    '整える（パテ・シーラー）':'整える',
    '整えない（そのまま塗る）':'整えない'
  };
  function tick(){try{
    document.querySelectorAll('.sub2,summary,h2,.chips button,#rfSakanBase button').forEach(function(e){
      if(e.children.length)return;var t=e.textContent.trim();
      if(MAP[t]&&e.textContent!==MAP[t])e.textContent=MAP[t]});
    // 壁・天井のボード見出し
    document.querySelectorAll('.sub2').forEach(function(e){var n=e.nextElementSibling;
      if(!n)return;var t=e.textContent.trim();
      if(t==='壁'&&n.id==='gbW')e.textContent='壁に張るボード（種類・厚み）';
      if(t==='天井'&&n.id==='gbC')e.textContent='天井に張るボード（厚み）'})
  }catch(e){}}
  setInterval(tick,500);
  /* CAD-241: 本体が仕様を作り直したら、定期処理を待たず即座に言い換える（表示の遅れ対策） */
  var lBusy=false,lQ=false;
  function lRun(){if(lBusy){lQ=true;return}lBusy=true;try{tick()}catch(e){}lBusy=false;if(lQ){lQ=false;setTimeout(lRun,0)}}
  var lSt4=document.getElementById('st4');
  if(lSt4&&window.MutationObserver)new MutationObserver(function(){lRun()}).observe(lSt4,{childList:true,subtree:true});
})();
