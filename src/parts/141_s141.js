
/* CAD-237 工事を追加：分類つきの一覧（置く、と同じ形）。選ぶ処理はアプリ本来のまま */
(function(){
  var CATS=[['外装',/外壁|屋根|軒天|雨樋|庇|ベランダ|コーキング|足場/],['内装',/漆喰|和室|建材|階段|内窓/],['水まわり・設備',/浴室|ユニットバス|トイレ|ウォシュレット|キッチン|レンジフード|洗面|手洗い|設備|エコキュート|エアコン|電気/],['構造',/土台|柱|土間打ち|新築の費用/],['外構',/外構|玄関ポーチ|ウッドデッキ|フェンス/],['その他',/./]];
  var cat=0;
  function catOf(t){for(var i=0;i<CATS.length;i++)if(CATS[i][1].test(t))return i;return CATS.length-1}
  function close(){var d=document.getElementById('uxDim'),s=document.getElementById('uxSheet');if(d)d.style.display='none';if(s)s.style.display='none'}
  function render(sel){var s=document.getElementById('uxSheet');
    var opts=[].slice.call(sel.options).filter(function(o,i){return i>0&&o.value!==''});
    var tabs=CATS.map(function(c,i){return '<button type="button" data-c="'+i+'" class="'+(i===cat?'on':'')+'">'+c[0]+'</button>'}).join('');
    var items=opts.filter(function(o){return catOf(o.textContent)===cat});
    s.innerHTML='<button type="button" id="uxFree" style="width:100%;min-height:52px;border:2px solid #d98a00;background:#fff6e0;color:#8a5200;border-radius:12px;font-weight:800;font-size:15px;margin-bottom:8px">✏️ 自分で名前と金額を入れる（アプリにない工事）</button><div class="hd"><span>追加する工事を選ぶ</span><button type="button" id="uxClose">閉じる</button></div><div class="tabs">'+tabs+'</div><div class="grid">'+items.map(function(o){return '<button type="button" data-v="'+o.value.replace(/"/g,'&quot;')+'">'+o.textContent.trim()+'</button>'}).join('')+'</div>';
    s.querySelector('#uxClose').onclick=close;
    s.querySelector('#uxFree').onclick=function(){sel.value='free';close();sel.dispatchEvent(new Event('change',{bubbles:true}));setTimeout(function(){var all=document.querySelectorAll('#exList input.nm');var n=all[all.length-1];if(n){n.scrollIntoView({block:'center',behavior:'smooth'});n.focus()}},350)};
    [].forEach.call(s.querySelectorAll('.tabs button'),function(b){b.onclick=function(){cat=+b.dataset.c;render(sel)}});
    [].forEach.call(s.querySelectorAll('.grid button'),function(b){b.onclick=function(){sel.value=b.dataset.v;close();sel.dispatchEvent(new Event('change',{bubbles:true}))}})}
  function open(sel){var d=document.getElementById('uxDim'),s=document.getElementById('uxSheet');
    if(!d){d=document.createElement('div');d.id='uxDim';d.onclick=close;document.body.appendChild(d)}
    if(!s){s=document.createElement('div');s.id='uxSheet';document.body.appendChild(s)}
    render(sel);d.style.display='block';s.style.display='block'}
  function tick(){try{
    var sel=document.getElementById('exAdd');if(!sel)return;
    sel.classList.add('ux-hid');
    if(!document.getElementById('uxAddBtn')){var b=document.createElement('button');b.type='button';b.id='uxAddBtn';b.textContent='＋ 工事を追加';b.onclick=function(){open(sel)};sel.parentElement.insertBefore(b,sel)}
  }catch(e){}}
  var UNITS=['式','㎡','m','個','台','箇所','人工'];
  function fmtN(n){return Math.round(n).toLocaleString('ja-JP')}
  function freeCards(){try{
    document.querySelectorAll('#exList input.nm[data-xn]').forEach(function(inp){
      var i=+inp.getAttribute('data-xn'),e=S.extras[i];if(!e||e.k!=='free')return;var card=inp.closest('.ex');if(!card)return;
      var u=card.querySelector('.ux-u');
      if(!u){u=document.createElement('div');u.className='seg ux-u';u.style.marginTop='6px';
        u.innerHTML=UNITS.map(function(x){return '<button type="button" data-u="'+x+'">'+x+'</button>'}).join('');
        [].forEach.call(u.querySelectorAll('button'),function(b){b.onclick=function(){e=S.extras[i];e.unit=b.dataset.u;save();drawExtras()}});
        var fs=card.querySelector('.fs');fs.parentElement.insertBefore(u,fs.nextSibling);
        var t=document.createElement('div');t.className='ux-t';t.style.cssText='margin:6px 2px 2px;font-size:13px;font-weight:700;color:#234;display:flex;justify-content:space-between';
        u.parentElement.insertBefore(t,u.nextSibling);
        var h=document.createElement('p');h.className='hint ux-h2';h.style.margin='2px 2px 0';h.textContent='金額は原価（税抜）です。利益は見積で自動で足されます。';t.parentElement.insertBefore(h,t.nextSibling)}
      e=S.extras[i];
      [].forEach.call(u.querySelectorAll('button'),function(b){b.setAttribute('aria-pressed',String((e.unit||'式')===b.dataset.u))});
      var t2=card.querySelector('.ux-t');var txt='<span>小計（原価）</span><span>'+fmtN((e.q||0)*(e.p||0))+'円</span>';if(t2.innerHTML!==txt)t2.innerHTML=txt;
    })}catch(x){}}
  setInterval(function(){tick();freeCards()},500);
})();
