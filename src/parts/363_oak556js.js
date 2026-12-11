(() => {
  const section = document.getElementById('stM');
  const tray = document.createElement('nav');
  tray.id = 'oak556';
  tray.setAttribute('aria-label','間取りの道具');
  const row = document.createElement('div');
  row.className = 'oakRow';
  tray.append(row);
  const groups = [
    ['door','建具','ds'], ['win','サッシ','ds'],
    ['mizu','設備','put'], ['light','電気','put']
  ];
  const hint=document.createElement('div');
  hint.className='shelfHint';
  const choices=document.createElement('div');
  choices.className='shelfChoices';
  tray.prepend(hint,choices);
  let entered=false, editing=false, openGroup=null, elec=false;
  const elecStyle=document.createElement('style');
  elecStyle.id='cad612elec';
  elecStyle.textContent='body.elecOff612 #plan g[data-lt2]{opacity:.14}body.elecOff612 #plan g[data-sno="ac"]{opacity:.13}';
  document.head.append(elecStyle);
  function disarm(){
    try { toolOpen = null; } catch(e){}
    try { ltTool = null; } catch(e){}
    window.grp136 = null;
    HB.__put = null;
  }
  function neutral(){
    elec = false;
    document.body.classList.remove('elecOn612');
    document.body.classList.add('elecOff612');
    openGroup = null;
    disarm();
    HB.__setStep399('all');
    try { if (!window.__flEdit612 && !HB.__floorArm && HB.__partDrawOn && !HB.__partDraw) HB.__partDrawOn(); } catch(e){}
    schedule();
  }
  function leaf(key, step){
    if (sel && (sel.t==='k' || sel.t==='o')){ sel=null; HB.__grab476=null; HB.__put=null; drawPlan(); }
    HB.__setStep399(step);
    document.body.classList.remove('ux-sheet-off');
    window.__rad381.activate(key);
    schedule();
  }
  function pickGroup(key){
    if (key === 'light'){
      if (elec){ neutral(); return; }
      elec = true; openGroup = 'light';
      document.body.classList.add('elecOn612');
      document.body.classList.remove('elecOff612');
      leaf('light','put');
      return;
    }
    if (key === 'door'){ openGroup = 'door'; leaf('door','ds'); return; }
    openGroup = key;
    if (key === 'win') leaf('win','ds');
    else if (key === 'mizu') leaf('mizu','put');
    schedule();
  }
  for (const [key,label] of groups){
    const button=document.createElement('button');
    button.type='button'; button.dataset.k=key;
    button.append(document.createElement('i'),document.createTextNode(label));
    button.onclick=()=>pickGroup(key);
    row.append(button);
  }
  const choiceDefs=[
    ['win','win','窓','ds'],['win','gen','玄関','ds'],
    ['mizu','etc','造作','put'],['mizu','furn','家具','put']
  ];
  for (const [grp,key,label,step] of choiceDefs){
    const button=document.createElement('button');
    button.type='button'; button.dataset.grp=grp; button.dataset.key=key; button.textContent=label;
    button.onclick=()=>{ if(key==='furn'){ section.querySelector('#chips434 [data-w="furn"]')?.click(); } else leaf(key,step); };
    choices.append(button);
  }
  const closeBtn=document.createElement('button');
  closeBtn.type='button'; closeBtn.dataset.close='1'; closeBtn.textContent='閉じる';
  closeBtn.onclick=()=>neutral();
  choices.append(closeBtn);
  section.append(tray);
  /* CAD-444の自動チェックは②表示中だけ止める（チェックボタンからは開ける） */
  if (HB.__autoCheck444 && !HB.__autoCheck444.__w612){
    const origCheck = HB.__autoCheck444;
    HB.__autoCheck444 = function(){ if (section && !section.hidden) return; return origCheck.apply(this, arguments); };
    HB.__autoCheck444.__w612 = true;
  }
  /* 電気が閉じている間は、②の平面で照明をタップしても選べない */
  if (typeof window.ltNear === 'function' && !window.ltNear.__w612){
    const origLt = window.ltNear;
    const wrapped = function(mm){ if (HB.__pageM && !elec) return -1; return origLt.apply(this, arguments); };
    wrapped.__w612 = true;
    window.ltNear = wrapped;
  }
  /* 部屋タップの橋渡し：候補も部分床も無い素のタップは部屋バーを開く */
  const planWrap = document.getElementById('planWrap');
  if (planWrap){
    let dn = null;
    const toMM = e => { const T = HB.__planT, r = document.getElementById('plan').getBoundingClientRect();
      return [(e.clientX - r.left - T.ox) / T.s, (e.clientY - r.top - T.oy) / T.s]; };
    planWrap.addEventListener('pointerdown', e => { dn = { x: e.clientX, y: e.clientY, t: Date.now() }; }, true);
    planWrap.addEventListener('pointermove', e => { if (dn && Math.hypot(e.clientX - dn.x, e.clientY - dn.y) > 12) dn = null; }, true);
    planWrap.addEventListener('pointerup', e => {
      if (!dn) return;
      const rec = dn; dn = null;
      try {
        if (Date.now() - rec.t > 600) return;
        if (section.hidden || HB.__step399() !== 'all') return;
        if ((typeof toolOpen !== 'undefined' && toolOpen) || HB.__put || (typeof ltTool !== 'undefined' && ltTool)) return;
        if (!e.target.closest || !e.target.closest('#plan')) return;
        const mm = toMM(e);
        if (elec && (S.lights || []).some(l => Math.hypot(l.x - mm[0], l.y - mm[1]) < 300)) return;
        const cands = (typeof pickCands === 'function') ? (pickCands(mm) || []) : [];
        if (cands.length) return;
        const rr = (typeof roomRectAt === 'function') ? roomRectAt(mm[0], mm[1]) : null;
        if (!rr || rr.bad) return;
        const partial = (S.tatami || []).some(r => mm[0] >= r.x0 && mm[0] <= r.x1 && mm[1] >= r.y0 && mm[1] <= r.y1 && !r.rm &&
          !(Math.abs(r.x0-rr.x0)<200 && Math.abs(r.y0-rr.y0)<200 && Math.abs(r.x1-rr.x1)<200 && Math.abs(r.y1-rr.y1)<200));
        if (partial) return;
        if (HB.__openRoomContext24){ HB.__openRoomContext24(mm); e.stopPropagation(); }
      } catch(err){}
    }, true);
  }
  const panels=['toolCh','toolCh2','toolCh3','selBar','roomBar176','enclBar'].map(id=>document.getElementById(id)).filter(Boolean);
  function refresh(){
    if(section.hidden || document.body.classList.contains('nbtutRun')){entered=false; return;}
    if (HB.__floorArm && HB.__partDraw){ try { HB.__partDrawOff(true); } catch(e){} }
    const selected=!!sel || ['selBar','roomBar176','enclBar'].some(id=>{
      const panel=document.getElementById(id);
      return panel && !panel.hidden && panel.offsetHeight>0 && panel.childElementCount>0;
    });
    const armedNow = (typeof toolOpen !== 'undefined' && !!toolOpen) || !!HB.__put || (typeof ltTool !== 'undefined' && !!ltTool) || !!openGroup;
    if(!entered){ entered=true; if(!selected && !armedNow) neutral(); }
    if(editing && !selected && !armedNow && HB.__step399() !== 'all') neutral();
    else if(editing && !selected && !armedNow && !HB.__partDraw && !window.__flEdit612) neutral();
    editing=selected;
    const placed=selected && sel && (sel.t==='k' || sel.t==='o');
    tray.hidden=selected && !placed;
    tray.classList.toggle("quickNext",Boolean(placed));
    const step=HB.__step399();
    section.dataset.shelfStep=step;
    for(const button of row.children){
      const k=button.dataset.k;
      const on = k==='light' ? elec : k==='door' ? (step==='ds' && toolOpen==='door')
        : k==='win' ? (step==='ds' && (toolOpen==='win' || toolOpen==='gen'))
        : (step==='put' && (toolOpen==='mizu' || toolOpen==='etc'));
      button.setAttribute('aria-pressed',String(on));
    }
    const showChoices=!selected && !!openGroup && (openGroup==='win' || openGroup==='mizu');
    choices.hidden=!showChoices;
    if (showChoices) for(const b of choices.children){
      if (b.dataset.close){ b.hidden=false; continue; }
      b.hidden=b.dataset.grp!==openGroup;
      b.setAttribute('aria-pressed',String(b.dataset.key===toolOpen));
    }
    hint.textContent=placed ? '' : openGroup ? '' : 'なぞって間仕切りを描く　｜　タップで選ぶ';
    hint.hidden=!hint.textContent;
  }
  let pending = false;
  function schedule(){
    if (pending) return;
    pending = true;
    requestAnimationFrame(()=>{pending=false;refresh();});
  }
  const observer = new MutationObserver(schedule);
  for (const el of [document.body,section,...panels]) {
    observer.observe(el,{attributes:true,attributeFilter:['class','style','hidden'],childList:panels.includes(el)});
  }
  document.addEventListener('click',schedule,true);
  window.addEventListener('resize',schedule);
  refresh();
})();