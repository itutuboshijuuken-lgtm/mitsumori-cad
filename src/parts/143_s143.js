
/* CAD-238 壁・天井：「何をする→何で仕上げる」の順にして、材料の二重質問をなくす。計算・保存は変えない */
(function(){
  function vis(e){return e&&e.getClientRects().length>0}
  function h2(rf,t){return [].slice.call(rf.children).filter(function(e){return e.tagName==='H2'&&(e.getAttribute('data-uxk')||e.firstChild.textContent.trim())===t})[0]}
  function unit(h){var u=[h],e=h.nextElementSibling;while(e&&e.tagName!=='H2'&&!e.classList.contains('ux-n')){u.push(e);e=e.nextElementSibling}return u}
  function mv(rf,mt,wt,label){
    var m=h2(rf,mt),w=h2(rf,wt);if(!m||!w)return;
    if(m.getAttribute('data-uxm'))return;
    if(!(m.compareDocumentPosition(w)&Node.DOCUMENT_POSITION_FOLLOWING))return;
    var mu=unit(m),wu=unit(w),ref=wu[wu.length-1];
    m.setAttribute('data-uxm',mt);m.classList.remove('ux-h','ux-o');m.removeAttribute('data-uxk');m.classList.add('ux-sub');m.textContent=label;
    var after=ref.nextSibling;mu.forEach(function(n){rf.insertBefore(n,after)});
    mu.forEach(function(n){n.setAttribute('data-uxmu',mt)})}
  function tick(){try{
    var rf=document.querySelector('#st4 .rf');if(!rf)return;
    mv(rf,'壁の仕上げ材','壁','何で仕上げる？（壁）');
    mv(rf,'天井の仕上げ材','天井','何で仕上げる？（天井）');
    // 左官の下地：塗り壁（珪藻土・漆喰・聚楽）を選んだときだけ、壁の中に入れる
    var sk=h2(rf,'左官の下地調整'),mh=rf.querySelector('h2[data-uxm="壁の仕上げ材"]');
    if(sk&&mh&&!sk.getAttribute('data-uxm')){
      var su=unit(sk),mu2=unit(mh),r2=mu2[mu2.length-1];
      sk.setAttribute('data-uxm','左官');sk.classList.remove('ux-h','ux-o');sk.removeAttribute('data-uxk');sk.classList.add('ux-sub');sk.textContent='塗り壁の下地は？';
      var af=r2.nextSibling;su.forEach(function(n){rf.insertBefore(n,af);n.setAttribute('data-uxmu','左官')});
      var seg=document.getElementById('rfSakanBase');
      if(seg&&!document.getElementById('uxSakHint')){var p=document.createElement('p');p.id='uxSakHint';p.className='hint';p.style.cssText='margin:4px 4px 0;font-size:12px;opacity:.8';p.textContent='塗り壁の前に、パテ・シーラーで下地を整める工程です。ふつうは入れます。';seg.parentNode.insertBefore(p,seg.nextSibling);p.setAttribute('data-uxmu','左官')}}
    var wmOk=(typeof S!=='undefined')&&S&&(S.rfWall||'none')!=='none'&&/^(diato|shikkui|juraku)$/.test(S.rfWallMat||'');
    [].forEach.call(rf.querySelectorAll('[data-uxmu="左官"]'),function(n){n.classList.toggle('ux-w',!wmOk)});
    var b1=rf.querySelector('[data-rfsb="1"]'),b0=rf.querySelector('[data-rfsb="0"]');
    if(b1&&b1.textContent!=='整える')b1.textContent='整える';
    if(b0&&b0.textContent!=='整えない')b0.textContent='整えない';
    // 材料は「仕上げを替える」を選んだときだけ
    [['壁の仕上げ材','w'],['天井の仕上げ材','c']].forEach(function(p){
      var on=(typeof S!=='undefined')&&S&&((p[1]==='w'?S.rfWall:S.rfCeil)||'none')!=='none';
      [].forEach.call(rf.querySelectorAll('[data-uxmu="'+p[0]+'"]'),function(n){n.classList.toggle('ux-w',!on)})});
    // ボタンの名前：材料の名前を繰り返さない
    [].forEach.call(rf.querySelectorAll('#rfWall [data-tree],#rfCeil [data-tree]'),function(b){
      var t=b.getAttribute('data-tree');
      if(/:cloth$/.test(t)&&b.textContent!=='仕上げを替える')b.textContent='仕上げを替える';
      if(/:reform$/.test(t)&&b.textContent!=='下地から直す')b.textContent='下地から直す'})
  }catch(e){}}
  setInterval(tick,400);
  /* CAD-241: 本体が壁・天井を作り直したら、定期処理を待たず即座に反映する（表示の遅れ対策） */
  var wBusy=false,wQ=false;
  function wRun(){if(wBusy){wQ=true;return}wBusy=true;try{tick()}catch(e){}wBusy=false;if(wQ){wQ=false;setTimeout(wRun,0)}}
  var wRf=document.querySelector('#st4 .rf');
  if(wRf&&window.MutationObserver)new MutationObserver(function(){wRun()}).observe(wRf,{childList:true,subtree:true});
})();
