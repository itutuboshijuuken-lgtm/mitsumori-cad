
/* CAD-235 仕様を1項目ずつ開く（内装・新築増築・部分工事で同じ操作）。機能・数値は変えない */
(function(){
  var cur=null,lastMode=null;
  function vis(e){return e.getClientRects().length>0}
  function key(h){var k=h.getAttribute('data-uxk');if(!k){k=h.firstChild?h.firstChild.textContent.trim():h.textContent.trim();h.setAttribute('data-uxk',k)}return k}
  var TREE='#rfWall,#rfCeil,#rfFloor,#rfCur,#rfWallMat,#rfCeilMat,#rfSakanBase,#rfMawari,#rfRooms';
  function isHdr(h){return !h.closest('details')&&!h.closest(TREE)}
  function collect(){var st=document.getElementById('st4');if(!st||!vis(st))return[];
    var hs=[].slice.call(st.querySelectorAll('h2')).filter(function(h){return isHdr(h)&&getComputedStyle(h).display!=='none'&&vis(h)});
    return hs.filter(function(h){return !h.classList.contains('ux-sub')}).map(function(h){var items=[],el=h.nextElementSibling;
      while(el&&(el.tagName!=='H2'||el.classList.contains('ux-sub'))&&el.tagName!=='DETAILS'&&!el.classList.contains('ux-n')&&![].some.call(el.querySelectorAll('h2'),isHdr)){items.push(el);el=el.nextElementSibling}
      return{h:h,items:items}})}
  function summ(g){var t=[];
    g.items.forEach(function(el){
      el.querySelectorAll&&el.querySelectorAll('button[aria-pressed="true"]').forEach(function(b){var s=b.textContent.trim().replace(/\s+/g,' ');
        if(el.classList.contains('sprow')){var lab=el.textContent.trim().slice(0,2);s=lab+':'+s}t.push(s)});
      if(el.tagName==='BUTTON'&&el.getAttribute('aria-pressed')==='true')t.push(el.textContent.trim());
      el.querySelectorAll&&el.querySelectorAll('select').forEach(function(s){if(s.id!=='exAdd'&&s.selectedIndex>0&&s.selectedOptions[0])t.push(s.selectedOptions[0].textContent.trim())});
      el.querySelectorAll&&el.querySelectorAll('input[type=number],input[type=text]').forEach(function(i){if(i.value)t.push(i.value)})});
    return t.join(' / ')}
  function go(h){window.scrollTo({top:h.getBoundingClientRect().top+window.scrollY-175,behavior:'smooth'})}
  function tick(){try{
    var gs=collect();if(!gs.length)return;
    var md=(typeof S!=='undefined'&&S)?S.mode:'';if(md!==lastMode){lastMode=md;cur=null}
    var keep=[];
    var keys=gs.map(function(g){return key(g.h)});
    if(cur===null||(cur!==''&&keys.indexOf(cur)<0))cur=keys[0];
    gs.forEach(function(g,i){var h=g.h,k=keys[i];h.classList.add('ux-h');
      var isO=(k===cur);h.classList.toggle('ux-o',isO);
      var sp=h.querySelector('.ux-s');if(!sp){sp=document.createElement('span');sp.className='ux-s';h.appendChild(sp)}
      var sm=isO?'':summ(g);if(sp.textContent!==sm)sp.textContent=sm;
      g.items.forEach(function(el){el.classList.toggle('ux-c',!isO)});
      var last=g.items.length?g.items[g.items.length-1]:h;var nx=last.nextElementSibling;var has=nx&&nx.classList.contains('ux-n');
      if(isO&&!has){var nxt=gs[i+1];var d=document.createElement('div');d.className='ux-n';
        d.innerHTML='<button type="button">'+(nxt?'次へ：'+keys[i+1]:'これで決まり')+'</button>';
        d.firstChild.onclick=function(){cur=nxt?keys[i+1]:'';tick();go(nxt?nxt.h:h)};
        last.parentElement.insertBefore(d,last.nextSibling)}
      if(!isO&&has)nx.remove();
      if(isO){var cn=last.nextElementSibling;if(cn&&cn.classList.contains('ux-n'))keep.push(cn)}
      if(isO&&has){var b=nx.firstChild,nt=nxt0(gs,i,keys);if(b.textContent!==nt)b.textContent=nt}
    });
    document.querySelectorAll('#st4 .ux-n').forEach(function(n){if(keep.indexOf(n)<0)n.remove()})}catch(e){}}
  function nxt0(gs,i,keys){return gs[i+1]?'次へ：'+keys[i+1]:'これで決まり'}
  document.addEventListener('click',function(e){var h=e.target.closest&&e.target.closest('#st4 h2.ux-h');if(!h)return;var k=key(h);cur=(cur===k)?'':k;tick();if(cur)go(h)},true);
  setInterval(tick,500);
  /* CAD-241: 本体が仕様を作り直したら、定期処理を待たず即座に反映する（表示の遅れ対策） */
  var uxBusy=false,uxQ=false;
  function uxRun(){if(uxBusy){uxQ=true;return}uxBusy=true;try{tick()}catch(e){}uxBusy=false;if(uxQ){uxQ=false;setTimeout(uxRun,0)}}
  var uxSt4=document.getElementById('st4');
  if(uxSt4&&window.MutationObserver)new MutationObserver(function(){uxRun()}).observe(uxSt4,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
})();
