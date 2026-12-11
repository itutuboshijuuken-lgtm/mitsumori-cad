
/* CAD-236 下の一覧の高さを合わせ、置く物を選んだら閉じる */
(function(){
  function vis(e){return e&&e.getClientRects().length>0}
  function tick(){try{
    var tt=document.getElementById('toolTabs'),gs=document.getElementById('grpSub'),ch=document.getElementById('toolCh');
    if(!tt||!vis(tt))return;
    var bh=tt.offsetHeight;document.body.style.setProperty('--ux-bot',bh+'px');
    if(ch&&vis(ch)){ch.style.bottom=bh+'px'}
    /* CAD-272: grpSub の bottom はここでは書かない。sheet260 側が3シート（toolCh/toolCh2/toolCh3）の
       最大高さで出す値に一本化する。両方で書くと toolCh2/toolCh3 表示時に値が食い違い、
       カテゴリ行が上下に跳ね続けて、実機でシートが点滅して見えた。 */
  }catch(e){}}
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(!b)return;
    if(b.closest('#toolCh'))setTimeout(function(){document.body.classList.add('ux-sheet-off')},60);
    else if(b.closest('#toolTabs')||b.closest('#grpSub'))document.body.classList.remove('ux-sheet-off')},true);
  setInterval(tick,300);
})();
