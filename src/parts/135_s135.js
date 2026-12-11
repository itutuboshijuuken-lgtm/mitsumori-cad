
/* CAD-234 UX: トースト・バックアップ帯・「仮」注記・ボタン拡大（機能は変えない）。指の案内は入れていない（後で作り直す） */
(function(){
  function vis(e){return e&&e.getClientRects().length>0}
  function tick(){try{
    var bb=document.getElementById('bkBan');
    if(bb){var on=false;document.querySelectorAll('button').forEach(function(x){if(/お客様へ送る/.test(x.textContent)&&x.getClientRects().length)on=true});bb.style.display=on?'flex':'none';document.body.style.paddingBottom=on?'64px':''}else document.body.style.paddingBottom='';
    document.querySelectorAll('div').forEach(function(x){if(x.children.length===0&&/^※「仮」の付いた金額/.test(x.textContent)){x.style.color='rgba(255,255,255,.95)';x.style.fontSize='12.5px';x.style.fontWeight='600'}});
    var m=document.getElementById('gkM208'),n=document.getElementById('gkN208');
    if(m)m.title='今ある物を描く';if(n)n.title='新しく作る物を描く';
    document.querySelectorAll('#undoBtn').forEach(function(x){x.title='ひとつ戻る'});document.querySelectorAll('#redoBtn').forEach(function(x){x.title='やり直す'});
  }catch(e){}}
  setInterval(tick,400);
})();
