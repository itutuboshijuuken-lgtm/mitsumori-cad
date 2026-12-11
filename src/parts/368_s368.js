(()=>{
 const section=document.getElementById('st6'),bar=document.getElementById('h3dBar254'),rooms=document.getElementById('h3dRooms255'),views=document.getElementById('h3dView254');
 const dock=document.createElement('div');dock.id='modelDock';dock.hidden=true;
 dock.innerHTML='<nav aria-label="立体図の見方"></nav><div class="modelFoot"><button type="button" data-panel="quality">表示設定</button><button type="button" data-panel="docs">材料・図面集</button></div>';
 const row=dock.querySelector('nav');section.append(dock);
 let request=0;
 for(const [k,label] of [['out','外観'],['doll','断面'],['in','室内']]){
   const b=document.createElement('button');b.type='button';b.dataset.model=k;b.textContent=label;row.append(b);
   b.onclick=async()=>{
     const ticket=++request;
     if(!window.__h3d254 && k==='out')return;
     if(!window.__h3d254)bar.querySelector('[data-h3d="fine"]').click();
     for(let i=0;i<30&&!window.__h3d254;i++){await new Promise(resolve=>setTimeout(resolve,100));if(ticket!==request||dock.hidden)return}
     if(!window.__h3d254){toast('この案件では軽い立体図を表示します');return}
     views.querySelector('[data-h3dv="'+k+'"]').click();sync();
   };
 }
 for(const b of dock.querySelectorAll('[data-panel]'))b.onclick=()=>{
   const key=b.dataset.panel;dock.dataset.open=dock.dataset.open===key?'':key;sync();
 };
 const location=document.createElement('select');location.id='modelLocation';location.setAttribute('aria-label','階・部屋を選ぶ');bar.append(location);
 location.onchange=()=>rooms.querySelector('['+location.value.split(':')[0]+'="'+location.value.split(':')[1]+'"]')?.click();
 function sync(){
   const active=!section.hidden && bar.style.display!=='none' && !section.classList.contains('pvOn') && !document.body.classList.contains('nbtutRun');
   dock.hidden=!active;section.classList.toggle('modelActive',active);
   if(!active){dock.dataset.open='';request++}
   section.classList.toggle('modelQuality',active&&dock.dataset.open==='quality');
   section.classList.toggle('modelDocs',active&&dock.dataset.open==='docs');
   for(const b of row.children)b.setAttribute('aria-pressed',String(window.__h3d254?views.querySelector('[data-h3dv="'+b.dataset.model+'"]').getAttribute('aria-pressed')==='true':b.dataset.model==='out'));
   const buttons=[...rooms.querySelectorAll('[data-h3df],[data-h3dr]')];
   location.hidden=!active||rooms.style.display==='none'||!buttons.length;
   if(!location.hidden){
     const options=buttons.map(b=>{const attr=b.hasAttribute('data-h3df')?'data-h3df':'data-h3dr';return [attr+':'+b.getAttribute(attr),b.textContent, b.getAttribute('aria-pressed')==='true']});
     const sig=JSON.stringify(options);
     if(location.dataset.sig!==sig){location.dataset.sig=sig;location.replaceChildren();for(const [v,t,on] of options)location.add(new Option(t,v,false,on));const floor=options.find(o=>o[0].startsWith('data-h3df')&&o[2]);if(floor)for(const o of location.options)if(o.value.startsWith('data-h3dr'))o.textContent=floor[1]+'　'+o.textContent}
   }
 }
 let queued=false;function schedule(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;sync()})}}
 const ob=new MutationObserver(schedule);for(const el of [bar,section,views,rooms])ob.observe(el,{attributes:true,attributeFilter:['hidden','style','aria-pressed'],subtree:el===views||el===rooms,childList:el===rooms});sync();
})();
