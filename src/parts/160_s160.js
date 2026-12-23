
/* house3d.js — 見積即答CAD用 3D表示（THREE グローバル前提）
   House3D.build(S, THREE, {mode:'out'|'in'|'doll'}) -> {scene, camera, ...}
   Sは単価表以外のアプリの状態（S.edges / S.parts2D / S.sashes / S.zones / S.tenken / S.tatami / S.roomRecs）。単位mm。 */
(function(){
const mm = v => v/1000;
const __gS307=()=>{try{return S}catch(e){return undefined}};/* CAD-307：本体の状態（全 script 共通の let S）への参照 */
function rng(seed){let s=seed;return()=>(s=(s*16807)%2147483647)/2147483647}
function ctex(T,w,h,fn,opt){opt=opt||{};const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h,rng(opt.seed||11));const t=new T.CanvasTexture(c);t.colorSpace=opt.lin?T.NoColorSpace:T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
function makeTex(T){
 const X={};
 X.siding=ctex(T,512,512,(g,w,h,r)=>{const n=8,ph=h/n;for(let i=0;i<n;i++){const y=i*ph;const gr=g.createLinearGradient(0,y,0,y+ph);gr.addColorStop(0,'#f4ead6');gr.addColorStop(.7,'#e4d6ba');gr.addColorStop(1,'#b9a781');g.fillStyle=gr;g.fillRect(0,y,w,ph);g.fillStyle='rgba(50,35,10,.4)';g.fillRect(0,y+ph-4,w,4);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(0,y,w,2);for(let k=0;k<260;k++){g.fillStyle=`rgba(110,80,40,${.02+r()*.06})`;g.fillRect(r()*w,y+r()*ph,20+r()*140,1)}}});
 X.sidingB=ctex(T,512,512,(g,w,h)=>{const n=8,ph=h/n;g.fillStyle='#808080';g.fillRect(0,0,w,h);for(let i=0;i<n;i++){g.fillStyle='#000';g.fillRect(0,i*ph+ph-6,w,6);g.fillStyle='#fff';g.fillRect(0,i*ph,w,3)}},{lin:1});
 X.tile=ctex(T,512,512,(g,w,h,r)=>{g.fillStyle='#4d5761';g.fillRect(0,0,w,h);const n=8,ph=h/n;for(let i=0;i<n;i++){const y=i*ph;for(let j=0;j<6;j++){const x=j*w/6+(i%2?w/12:0);const gr=g.createLinearGradient(0,y,0,y+ph);const b=.9+r()*.2;gr.addColorStop(0,`rgb(${110*b|0},${122*b|0},${134*b|0})`);gr.addColorStop(.75,`rgb(${78*b|0},${88*b|0},${98*b|0})`);gr.addColorStop(1,`rgb(${40*b|0},${46*b|0},${54*b|0})`);g.fillStyle=gr;g.fillRect(x+1,y,w/6-2,ph-3)}g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,y+ph-3,w,3)}});
 X.floor=ctex(T,1024,1024,(g,w,h,r)=>{const rows=8,rh=h/rows;for(let i=0;i<rows;i++){let x=-r()*w/2;while(x<w){const L=w/2+r()*w/4;const b=.88+r()*.2;g.fillStyle=`rgb(${200*b|0},${150*b|0},${96*b|0})`;g.fillRect(x,i*rh,L,rh);for(let k=0;k<26;k++){g.fillStyle=`rgba(${100+r()*40|0},${60+r()*30|0},20,${.04+r()*.1})`;g.fillRect(x+r()*L,i*rh+r()*rh,20+r()*140,1+r()*1.5)}g.fillStyle='rgba(60,35,12,.55)';g.fillRect(x,i*rh,2,rh);x+=L}g.fillStyle='rgba(50,30,10,.55)';g.fillRect(0,i*rh,w,2)}});
 X.tatami=ctex(T,1024,1024,(g,w,h,r)=>{const mw=w/2;for(let m=0;m<2;m++){const x0=m*mw;g.fillStyle='#bfb577';g.fillRect(x0,0,mw,h);for(let k=0;k<420;k++){const x=x0+r()*mw;g.fillStyle=`rgba(${120+r()*50|0},${110+r()*40|0},50,${.1+r()*.16})`;g.fillRect(x,0,1+r()*1.4,h)}g.fillStyle='#1d1a14';g.fillRect(x0,0,14,h);g.fillRect(x0+mw-14,0,14,h);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(x0+mw-16,0,2,h)}});
 X.tileW=ctex(T,256,256,(g,w,h)=>{g.fillStyle='#e9ecee';g.fillRect(0,0,w,h);g.strokeStyle='#9aa1a6';g.lineWidth=3;for(let i=0;i<=2;i++){g.beginPath();g.moveTo(i*w/2,0);g.lineTo(i*w/2,h);g.stroke();g.beginPath();g.moveTo(0,i*h/2);g.lineTo(w,i*h/2);g.stroke()}});
 X.tileB=ctex(T,256,256,(g,w,h,r)=>{g.fillStyle='#a9b4b8';g.fillRect(0,0,w,h);const n=4,ph=h/n,pw=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const b=.94+r()*.1;g.fillStyle=`rgb(${226*b|0},${233*b|0},${236*b|0})`;g.fillRect(j*pw+2,i*ph+2,pw-4,ph-4);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(j*pw+2,i*ph+2,pw-4,3)}}); /* CAD-312：浴室の床タイル（薄い青灰＋目地） */
 X.cloth=ctex(T,256,256,(g,w,h,r)=>{g.fillStyle='#f1eee8';g.fillRect(0,0,w,h);for(let k=0;k<6000;k++){g.fillStyle=`rgba(${r()>.5?255:150},${r()>.5?255:150},${r()>.5?250:140},.05)`;g.fillRect(r()*w,r()*h,1.5,1.5)}for(let i=0;i<w;i+=4){g.fillStyle='rgba(120,110,90,.05)';g.fillRect(i,0,1,h)}});
 X.conc=ctex(T,256,256,(g,w,h,r)=>{g.fillStyle='#b4b6b8';g.fillRect(0,0,w,h);for(let k=0;k<7000;k++){const v=70+r()*150|0;g.fillStyle=`rgba(${v},${v},${v},.1)`;g.fillRect(r()*w,r()*h,2,2)}});
 X.ground=ctex(T,512,512,(g,w,h,r)=>{g.fillStyle='#cfccc4';g.fillRect(0,0,w,h);for(let k=0;k<12000;k++){const v=90+r()*140|0;g.fillStyle=`rgba(${v},${v-4},${v-10},.14)`;g.fillRect(r()*w,r()*h,2,2)}});
 X.wood=ctex(T,256,512,(g,w,h,r)=>{const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'#a97c4e');gr.addColorStop(1,'#6c4826');g.fillStyle=gr;g.fillRect(0,0,w,h);for(let k=0;k<600;k++){g.fillStyle=`rgba(${40+r()*50|0},24,6,${.05+r()*.15})`;g.fillRect(r()*w,r()*h,1+r()*2,50+r()*300)}});
 X.panel=ctex(T,256,256,(g,w,h,r)=>{g.fillStyle='#eef0f1';g.fillRect(0,0,w,h);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,0,2,h);g.fillRect(0,0,w,2);for(let k=0;k<3000;k++){g.fillStyle='rgba(0,0,0,.025)';g.fillRect(r()*w,r()*h,2,2)}});
 return X;
}
function skyEnv(T,r){const sc=new T.Scene();const g=new T.SphereGeometry(50,32,16);const col=[];const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/50;const c=new T.Color().setRGB(.55+.45*Math.max(y,0)*0,.7,1);const top=new T.Color(0x9ec7ef),mid=new T.Color(0xf6f4ee),bot=new T.Color(0x9a9a90);const k=y>0?top.clone().lerp(mid,1-Math.pow(y,.6)):mid.clone().lerp(bot,Math.min(1,-y*2));col.push(k.r*1.6,k.g*1.6,k.b*1.6)}g.setAttribute('color',new T.Float32BufferAttribute(col,3));sc.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));const sun=new T.Mesh(new T.SphereGeometry(4,16,8),new T.MeshBasicMaterial({color:0xfff3d6}));sun.position.set(-30,35,25);sun.material.color.multiplyScalar(30);sc.add(sun);const pm=new T.PMREMGenerator(r);const t=pm.fromScene(sc,.02).texture;return t}

function build(S,T,opt){const doors546=[];/* CAD-546：近づくと開く扉の一覧（開き戸は蝶番の軸、引戸は横にすべる） */
 opt=opt||{};const mode=opt.mode||'out';const X=makeTex(T);const renderer=opt.renderer;
 const sc=new T.Scene();sc.background=new T.Color(mode==='in'?0xd6e6f5:0xe7eaee);
 if(renderer)sc.environment=skyEnv(T,renderer);
 const E=S.edges||[],B307=(()=>{try{return (S===__gS307()&&typeof bbox==="function")?bbox():null}catch(e){return null}})(),W=mm(B307&&B307.w>0?B307.w:E[0].v),D=mm(B307&&B307.h>0?B307.h:E[1].v),H0=mm(S.ch||2400),H=(mode==='doll'?1.15:H0),FLH=0.45;/* 基礎立ち上がり。CAD-307（Claude CAD-287メモの取り込み）：幅・奥行きは edges の並び順ではなく平面図と同じ bbox() の w/h から取る（最初に描いた辺が縦だと縦横が入れ替わり、部屋が外周から離れていた）。引数が本体の状態でない時・取れない時は従来どおり */
 const root=new T.Group();sc.add(root);const ceilG=new T.Group();root.add(ceilG);
 const ST=(m,rx,ry)=>{m.map&&m.map.repeat&&0;return m};
 const M=(o)=>new T.MeshStandardMaterial(o);
 const mat={
  siding:M({map:X.siding,bumpMap:X.sidingB,bumpScale:2.5,roughness:.82,envMapIntensity:.5}),
  cloth:M({map:X.cloth,color:0xfff6e8,roughness:.95,envMapIntensity:.35}),
  white:M({color:0xf3f1ec,roughness:.9}),
  conc:M({map:X.conc,roughness:.9}),
  floor:M({map:X.floor,roughness:.42,envMapIntensity:.7}),
  tatami:M({map:X.tatami,roughness:.95}),
  cf:M({color:0xd9d4c8,roughness:.5}),
  tileB:M({map:X.tileB,roughness:.3,envMapIntensity:.8}),
  wcF:M({color:0xb9beb9,roughness:.55}),
  tileF:M({color:0x8e9498,roughness:.35,metalness:.05}),
  panel:M({map:X.panel,roughness:.35}),
  roof:M({map:X.tile,roughness:.85,envMapIntensity:.3}),
  fascia:M({color:0xf1eee7,roughness:.5}),
  door:M({map:X.wood,roughness:.5}),
  doorIn:M({color:0xe9e3d6,roughness:.55}),
  frame:M({color:0xeae3d3,roughness:.6}),
  alu:M({color:0x8d9399,metalness:.7,roughness:.35}),
  gold:M({color:0xd7b45a,metalness:1,roughness:.25}),
  glass:new T.MeshPhysicalMaterial({color:0x6f93ad,metalness:.1,roughness:.02,clearcoat:1,envMapIntensity:2.2,transparent:true,opacity:.55}),
  ceil:M({color:0xf6f4ef,roughness:.95}),
  porc:M({color:0xfafafa,roughness:.12,envMapIntensity:1.2}),
  steel:M({color:0xc9ccd0,metalness:.9,roughness:.28,envMapIntensity:1.2}),
  cab:M({color:0xe8e4da,roughness:.5}),
  mirror:M({color:0xdfe7ee,metalness:1,roughness:.04,envMapIntensity:1.6}),
  black:M({color:0x1b1d20,roughness:.5}),
  wall2:M({map:X.panel,roughness:.3})
 };
 /* 世界座標UVのボックス（m） */
 function box(x0,y0,z0,x1,y1,z1,mats,cast){const g=new T.BoxGeometry(x1-x0,y1-y0,z1-z0);g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i));let u,v;if(ax>.5){u=p.getZ(i);v=p.getY(i)}else if(ay>.5){u=p.getX(i);v=p.getZ(i)}else{u=p.getX(i);v=p.getY(i)}uv.setXY(i,u,v)}const m=new T.Mesh(g,mats);m.castShadow=cast!==false;m.receiveShadow=true;return m}
 const add=(o,g)=>((g||root).add(o),o);
 const six=(def,over)=>{const a=[def,def,def,def,def,def];Object.keys(over||{}).forEach(k=>a[{px:0,nx:1,py:2,ny:3,pz:4,nz:5}[k]]=over[k]);return a};
 /* 床・地面 */
 const gnd=new T.Mesh(new T.PlaneGeometry(40,40),M({map:X.ground,roughness:1}));X.ground.repeat.set(10,10);gnd.rotation.x=-Math.PI/2;gnd.receiveShadow=true;gnd.position.set(W/2,0,D/2);gnd.userData.gnd538=1;add(gnd,sc);
 X.floor.repeat.set(1,1);
 const flat=(x0,z0,x1,z1,y,m,per)=>{const g=new T.PlaneGeometry(x1-x0,z1-z0);g.rotateX(-Math.PI/2);g.translate((x0+x1)/2,y,(z0+z1)/2);const uv=g.attributes.uv,p=g.attributes.position;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/per,p.getZ(i)/per);const o=new T.Mesh(g,m);o.receiveShadow=true;return o};
 /* CAD-654（公開しない・作業中）：畳の割り付けを立体図へ反映する。従来の立体図は汎用畳テクスチャ（1.82×0.91）の繰り返しで、間取りの割り付け計算 tatTile を読んでいなかった（翔伍の実機指摘 2026-11-26「畳の割り付け室内立体図に反映されてない」）。レコードごとに tatTile の結果をそのまま絵（キャンバス）にして貼る。2D（tatSvg）と同じ tatTile が唯一の出どころ */
 const tatTexCache654={};
 const tatTex654=(t,rr,r)=>{try{
  const Wmm=Math.abs(t.x1-t.x0),Hmm=Math.abs(t.y1-t.y0);if(!(Wmm>0)||!(Hmm>0))return null;
  const key=Wmm+"x"+Hmm;let ent=tatTexCache654[key];
  if(!ent){
   const mats=(typeof tatTile==="function")?tatTile(Wmm,Hmm):[];if(!mats.length)return null;
   let sc=256/910;if(Wmm*sc>1024)sc=1024/Wmm;if(Hmm*sc>1024)sc=Math.min(sc,1024/Hmm);
   const cw=Math.max(2,Math.round(Wmm*sc)),ch=Math.max(2,Math.round(Hmm*sc));
   const cv=document.createElement("canvas");cv.width=cw;cv.height=ch;const g=cv.getContext("2d");
   g.fillStyle="#8a8552";g.fillRect(0,0,cw,ch);
   let seed=1234567;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
   mats.forEach(m=>{
    const x=m.x*sc,y=m.y*sc,w=m.w*sc,h=m.h*sc;
    g.fillStyle="#bfb577";g.fillRect(x,y,w,h);
    const vert=h>=w,n=Math.max(8,((vert?w:h)/3)|0);
    for(let k=0;k<n;k++){const p=rnd();g.fillStyle="rgba("+(120+rnd()*50|0)+","+(110+rnd()*40|0)+",50,"+(.08+rnd()*.14)+")";if(vert)g.fillRect(x+p*w,y,1.3,h);else g.fillRect(x,y+p*h,w,1.3);}
    g.fillStyle="#1d1a14";const ew=Math.max(2,Math.min(w,h)*.055);
    if(vert){g.fillRect(x,y,ew,h);g.fillRect(x+w-ew,y,ew,h);}else{g.fillRect(x,y,w,ew);g.fillRect(x,y+h-ew,w,ew);}
    g.strokeStyle="rgba(29,26,20,.55)";g.lineWidth=1.5;g.strokeRect(x+.75,y+.75,w-1.5,h-1.5);
   });
   const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;tx.wrapS=tx.wrapT=T.ClampToEdgeWrapping;
   ent=tatTexCache654[key]={tx,mats:mats.length};
  }
  const rw=rr.x1-rr.x0,rd=rr.z1-rr.z0;if(!(rw>0)||!(rd>0))return null;
  const tx2=ent.tx.clone();tx2.needsUpdate=true;
  tx2.repeat.set((r.x1-r.x0)/rw,(r.z1-r.z0)/rd);
  tx2.offset.set((r.x0-rr.x0)/rw,(rr.z1-r.z1)/rd);
  tx2.userData={mats654:ent.mats};
  return new T.MeshStandardMaterial({map:tx2,roughness:.95});
 }catch(e){return null}};
 const flatUV654=(x0,z0,x1,z1,y,m)=>{const g=new T.PlaneGeometry(x1-x0,z1-z0);g.rotateX(-Math.PI/2);g.translate((x0+x1)/2,y,(z0+z1)/2);const o=new T.Mesh(g,m);o.receiveShadow=true;return o};
 /* 基礎 */
 /* CAD-477：外形が四角でなくても（L字・玄関の欠き込みなど）立体にする。外形を四角の集まりに分けて、基礎・床・外壁を作る。2階は2階の外形で */
 const OX477=B307?B307.x0:0,OY477=B307?B307.y0:0;
 const polyE477=(E2,po)=>{let x=po?+po[0]||0:0,y=po?+po[1]||0:0;const q=[[x,y]];(E2||[]).forEach(e=>{if(e.d==="R")x+=e.v;if(e.d==="L")x-=e.v;if(e.d==="D")y+=e.v;if(e.d==="U")y-=e.v;if(e.d==="A"){x+=+e.dx||0;y+=+e.dy||0}q.push([x,y])});q.pop();return q};
 const inPoly477=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],d=P[j];if(((a[1]>y)!==(d[1]>y))&&(x<(d[0]-a[0])*(y-a[1])/(d[1]-a[1])+a[0]))c=!c}return c};
 const rects477=P=>{const X2=[...new Set(P.map(q=>q[0]))].sort((a,c)=>a-c),Y2=[...new Set(P.map(q=>q[1]))].sort((a,c)=>a-c),out=[];for(let j=0;j<Y2.length-1;j++){let st=-1;for(let i=0;i<=X2.length-1;i++){const ins=i<X2.length-1&&inPoly477(P,(X2[i]+X2[i+1])/2,(Y2[j]+Y2[j+1])/2);if(ins&&st<0)st=i;if(!ins&&st>=0){out.push([X2[st],Y2[j],X2[i],Y2[j+1]]);st=-1}}}return out.map(r=>[mm(r[0]-OX477),mm(r[1]-OY477),mm(r[2]-OX477),mm(r[3]-OY477)])};
 const fi477=S.fi||0,sn477=k=>(S.fl&&S.fl[k]&&S.fl[k].snap)||null;
 const P1_477=(fi477===1&&sn477(0))?polyE477(sn477(0).edges,sn477(0).po):polyE477(S.edges,S.po);
 const P2_477=((S.floors||1)===2&&S.fl&&S.fl.length>1)?(fi477===1?polyE477(S.edges,S.po):(sn477(1)&&sn477(1).edges&&sn477(1).edges.length?polyE477(sn477(1).edges,sn477(1).po):P1_477)):null;
 const R1_477=rects477(P1_477);
 /* CAD-547：土間の段差。土間面は土台の天端（＝FL − dfl）までとし、室内の床（FL）との段差を見せる。
    段差の値は仕様の既存の設定「土台の上から床（FL）まで」S.dfl（既定40mm）で、矩計図の FL＝土台天端＋dfl と同じ関係。
    土間の範囲（ゾーン・床の決め直しが土間の範囲・名前や決め直しで土間になる部屋）は、基礎・下地の床・部屋の床から切り抜く。
    切り抜いた境目では、高い方の基礎の側面が段の面（立ち上がり）として見える */
 const STEP547=mm(Math.max(0,+(S.dfl ?? 40)));
 const DR547=[];
 (S.zones||[]).forEach(z=>{if(z.k!=='doma')return;const q={x0:Math.max(0,mm(Math.min(z.x0,z.x1))),x1:Math.min(W,mm(Math.max(z.x0,z.x1))),z0:Math.max(0,mm(Math.min(z.y0,z.y1))),z1:Math.min(D,mm(Math.max(z.y0,z.y1)))};if(q.x1-q.x0>1e-4&&q.z1-q.z0>1e-4)DR547.push([q.x0,q.z0,q.x1,q.z1])});
 (S.tatami||[]).forEach(t=>{if(t.fk!=='flDoma')return;const q={x0:Math.max(0,mm(Math.min(t.x0,t.x1))),x1:Math.min(W,mm(Math.max(t.x0,t.x1))),z0:Math.max(0,mm(Math.min(t.y0,t.y1))),z1:Math.min(D,mm(Math.max(t.y0,t.y1)))};if(q.x1-q.x0>1e-4&&q.z1-q.z0>1e-4)DR547.push([q.x0,q.z0,q.x1,q.z1])});
 try{if(S===__gS307()&&typeof roomsCalc==='function'&&HB.__effFk282&&((S.floors||1)===1||(S.fi||0)===0)){const RC=roomsCalc();
  (RC.rooms||[]).forEach(rm=>{let nm5='';try{nm5=roomNm(rm)||''}catch(e){}if(/UB|ユニットバス|バス|浴/i.test(nm5))return;if(HB.__effFk282(rm)!=='flDoma')return;
   rm.cells.forEach(k=>{const i=k%RC.NX,j=(k-i)/RC.NX;DR547.push([mm(RC.b.x0+i*RC.st-OX477),mm(RC.b.y0+j*RC.st-OY477),mm(RC.b.x0+(i+1)*RC.st-OX477),mm(RC.b.y0+(j+1)*RC.st-OY477)])})})}}catch(e){}
 const sub547=(r0,dr)=>{let out=[r0];dr.forEach(d=>{const nx=[];out.forEach(r=>{const ix0=Math.max(r[0],d[0]),iz0=Math.max(r[1],d[1]),ix1=Math.min(r[2],d[2]),iz1=Math.min(r[3],d[3]);if(ix1<=ix0||iz1<=iz0){nx.push(r);return}if(ix0>r[0])nx.push([r[0],r[1],ix0,r[3]]);if(ix1<r[2])nx.push([ix1,r[1],r[2],r[3]]);if(iz0>r[1])nx.push([ix0,r[1],ix1,iz0]);if(iz1<r[3])nx.push([ix0,iz1,ix1,r[3]])});out=nx});return out};
 const inDoma547=(x,z)=>DR547.some(d=>x>=d[0]&&x<=d[2]&&z>=d[1]&&z<=d[3]);
 R1_477.forEach(r=>{const rr=[r[0]-.02,r[1]-.02,r[2]+.02,r[3]+.02];sub547(rr,DR547).forEach(q=>add(box(q[0],0,q[1],q[2],FLH,q[3],six(mat.conc),true)));
  DR547.forEach(d=>{const ix0=Math.max(rr[0],d[0]),iz0=Math.max(rr[1],d[1]),ix1=Math.min(rr[2],d[2]),iz1=Math.min(rr[3],d[3]);if(ix1-ix0>1e-4&&iz1-iz0>1e-4)add(box(ix0,0,iz0,ix1,FLH-STEP547,iz1,six(mat.conc),true))})});
 const FL=FLH;/* 床高さ */
 const base525=[];R1_477.forEach(r=>base525.push(r));/* CAD-526：下地の床は、全体の床の絵で後から描く（部屋の境目のすき間も同じ床になる） */
 /* 外形の辺ごとの外壁：時計回り（画面の下が+y）なので、右へ行く辺の外は北(-z) */
 const OUT477={R:{nz:1},D:{px:1},L:{pz:1},U:{nx:1}};
 const edgeWalls477=(P,h)=>{const n=P.length;let ar=0;P.forEach((q,i)=>{const c=P[(i+1)%n];ar+=q[0]*c[1]-c[0]*q[1]});P.forEach((q,i)=>{const c=P[(i+1)%n],dx=c[0]-q[0],dy=c[1]-q[1];let d=dx>0?"R":dx<0?"L":dy>0?"D":"U";const o=ar>=0?OUT477[d]:OUT477[{R:"L",L:"R",U:"D",D:"U"}[d]];wall({x:mm(q[0]-OX477),z:mm(q[1]-OY477)},{x:mm(c[0]-OX477),z:mm(c[1]-OY477)},TH_O,h,{t:'e',i},o)})};
 const R=r=>({x0:mm(Math.min(r.x0,r.x1)),x1:mm(Math.max(r.x0,r.x1)),z0:mm(Math.min(r.y0,r.y1)),z1:mm(Math.max(r.y0,r.y1))});
 /* CAD-297（Claude CAD-285メモの取り込み2）：範囲は家の内側（0..W×0..D）に切り詰める。家と重ならない範囲は描かない */
 const clipR297=r=>{const q={x0:Math.max(0,r.x0),x1:Math.min(W,r.x1),z0:Math.max(0,r.z0),z1:Math.min(D,r.z1)};return (q.x1-q.x0>1e-4&&q.z1-q.z0>1e-4)?q:null};
 /* CAD-526：床を図面と同じ決め方（部屋の決め直し＞名前の標準：和室=畳・玄関=土間・洗面=CF＞全体の床）と、図面と同じ絵で描く */
 const TX525={flComp:[null,1.82,.303],flSheet:[null,1.82,.303],floorFin:['ftile',.6,.6],flCF:['cf',1.82,1],flMuku:['muku',1.8,.9],flMuku30:['muku',1.8,.9],flDoma:['doma',1,1],tatami:['tatami',1.82,.91],carpet:['carpet',1,1],flCarpet:['carpet',1,1]};
 const txC525={};
 const flTex525=(fk,vert)=>{try{const d=TX525[fk];if(!d)return null;const U=window.__flTex275||{};let k=d[0],px=d[1],pz=d[2];if(!k){const c=S.flColor==='dark'||S.flColor==='natural'?S.flColor:'light';k=c;if(c==='light'){px=3.64;pz=.91}}const uri=U[k];if(!uri)return null;
  const IC=window.__img525=window.__img525||{};let im=IC[uri];if(!im){im=new Image();im.onload=()=>{clearTimeout(window.__rd525);window.__rd525=setTimeout(()=>{try{window.__h3dRedraw525&&window.__h3dRedraw525()}catch(e){}},60)};im.src=uri;IC[uri]=im}
  if(!im.complete||!im.naturalWidth)return null;const ck=k+(vert?'V':'');if(!txC525[ck]){const t=new T.Texture(im);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.needsUpdate=true;txC525[ck]={m:M({map:t,roughness:fk==='tatami'||k==='carpet'?.95:fk==='flDoma'?.85:.45,envMapIntensity:.6}),px,pz,v:!!vert}}return txC525[ck]}catch(e){return null}};
 const flatT525=(x0,z0,x1,z1,y,tx,an)=>{const g=new T.PlaneGeometry(x1-x0,z1-z0);g.rotateX(-Math.PI/2);g.translate((x0+x1)/2,y,(z0+z1)/2);const uv=g.attributes.uv,p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Z=p.getZ(i);if(tx.v)uv.setXY(i,(Z-(an?z0:0))/tx.px,(X-(an?x0:0))/tx.pz);else uv.setXY(i,(X-(an?x0:0))/tx.px,(Z-(an?z0:0))/tx.pz)}const o=new T.Mesh(g,tx.m);o.receiveShadow=true;return o};
 /* CAD-297（同・取り込み1）：床の範囲は fk に応じた材料で描く（全部を畳にしない）。座上げは上の仕上げ（fin）で描く */
 const flMat297=t=>{const f=t.fk||'tatami';if(f==='tatami')return mat.tatami;if(f==='flCF')return mat.cf;if(f==='flDoma')return mat.conc;if(f==='floorFin')return mat.tileF;if(f==='flAge'){const g=t.fin||'tatami';return g==='flCF'?mat.cf:(g==='tatami'?mat.tatami:mat.floor)}return mat.floor};
 (S.zones||[]).forEach(z=>{const r=clipR297(R(z));if(!r)return;const m=z.k==='ub'?mat.tileB:z.k==='toilet'?mat.wcF:z.k==='doma'?mat.conc:mat.floor; /* CAD-312：浴室の床はタイル調、トイレの床は便器の白と区別できる色に */if(z.k==='closet'||z.k==='hall')return;add(flat(r.x0,r.z0,r.x1,r.z1,FL+(z.k==='doma'?-STEP547+.004:.004),m,z.k==='ub'?.6:1))});
 (S.tatami||[]).forEach(t=>{const r=clipR297(R(t));if(!r)return;const d547=t.fk==='flDoma',yT547=d547?FL-STEP547+.012:FL+.012,yB547=d547?FL-STEP547:FL;/* CAD-547：土間の仕上げの範囲は一段低く */{const fk582=t.fk==='flAge'?(t.fin||'tatami'):(t.fk||'tatami');let vt582=(r.z1-r.z0)>(r.x1-r.x0)*1.05;if(fk582==='flComp'||fk582==='flMuku'||fk582==='flMuku30'){const jv582=window.__dir295Vert?window.__dir295Vert(t):null;if(jv582!==null&&jv582!==undefined)vt582=!!jv582;else{const JJ582=window.__judge582&&window.__judge582();if(JJ582&&JJ582.mode582==='nashi')vt582=JJ582.houseVert582}}if(fk582==='tatami'){const lm654=tatTex654(t,R(t),r);if(lm654){add(flatUV654(r.x0,r.z0,r.x1,r.z1,yT547,lm654));add(box(r.x0,yB547,r.z0,r.x1,yT547,r.z1,six(mat.tatami)),0);return}}const tx=flTex525(fk582,vt582);if(tx){add(flatT525(r.x0,r.z0,r.x1,r.z1,yT547,tx,fk582==='tatami'));add(box(r.x0,yB547,r.z0,r.x1,yT547,r.z1,six(tx.m)),0);return}}/* CAD-526 */const m=flMat297(t);const o=flat(r.x0,r.z0,r.x1,r.z1,yT547,m,m===mat.tatami?1.82:1);add(o);add(box(r.x0,yB547,r.z0,r.x1,yT547,r.z1,six(m)),0)});
 /* 洗面所(2枚目のroomRecs)はCF */
 (S.roomRecs||[]).forEach(r0=>{const nm=(S.roomNames||[]).find(n=>n.p[0]>=Math.min(r0.x0,r0.x1)&&n.p[0]<=Math.max(r0.x0,r0.x1)&&n.p[1]>=Math.min(r0.y0,r0.y1)&&n.p[1]<=Math.max(r0.y0,r0.y1));if(nm&&(nm.name==='洗面所'||nm.name==='浴室'||nm.name==='トイレ')){const r=clipR297(R(r0));if(r)add(flat(r.x0,r.z0,r.x1,r.z1,FL+.004,nm.name==='浴室'?mat.tileB:(nm.name==='トイレ'?mat.wcF:mat.cf),nm.name==='浴室'?.6:1))} /* CAD-312：浴室・トイレの床も（従来は洗面所のCFだけ描いていた） */});
 {const ft=S.flType==='flSheet'?'flComp':(S.flType||'floorFin');base525.forEach(r=>{const tx=flTex525(ft,(()=>{try{const J582b=window.__judge582&&window.__judge582();return !!(J582b&&J582b.mode582==='nashi'&&J582b.houseVert582)}catch(e){return false}})());sub547(r,DR547).forEach(q=>add(tx?flatT525(q[0],q[1],q[2],q[3],FL+.002,tx):flat(q[0],q[1],q[2],q[3],FL+.002,mat.floor,1.0)))})}
 try{if(S===__gS307()&&typeof roomsCalc==='function'&&HB.__effFk282&&((S.floors||1)===1||(S.fi||0)===0)){const RC=roomsCalc();
  (RC.rooms||[]).forEach((rm,rmi582)=>{let nm5='';try{nm5=roomNm(rm)||''}catch(e){}if(/UB|ユニットバス|バス|浴/i.test(nm5))return;const fk=HB.__effFk282(rm);if(!fk)return;const xs=rm.cells.map(k=>k%RC.NX),ys=rm.cells.map(k=>(k-k%RC.NX)/RC.NX);
   let vert=(Math.max(...ys)-Math.min(...ys))>(Math.max(...xs)-Math.min(...xs))*1.05;if(fk==='flComp'||fk==='flMuku'||fk==='flMuku30'){const J582c=window.__judge582&&window.__judge582();if(J582c&&J582c.infos&&J582c.infos[rmi582])vert=!!J582c.infos[rmi582].vert}const tx=flTex525(fk,vert);if(!tx)return;
   const rows={};rm.cells.forEach(k=>{const i=k%RC.NX,j=(k-i)/RC.NX;(rows[j]=rows[j]||[]).push(i)});
   const runs=[];Object.keys(rows).map(Number).sort((a,b)=>a-b).forEach(j=>{const a=rows[j].sort((p,q)=>p-q);let s0=a[0],pv=a[0];for(let n=1;n<=a.length;n++){if(n<a.length&&a[n]===pv+1){pv=a[n];continue}runs.push([j,s0,pv]);if(n<a.length){s0=pv=a[n]}}});
   const open={};runs.forEach(r=>{const key=r[1]+','+r[2],o=open[key];if(o&&o.j1===r[0]-1)o.j1=r[0];else{open[key]={i0:r[1],i1:r[2],j0:r[0],j1:r[0]};(open.__l=open.__l||[]).push(open[key])}});
   (open.__l||[]).forEach(q=>{const qx0=mm(RC.b.x0+q.i0*RC.st-OX477),qz0=mm(RC.b.y0+q.j0*RC.st-OY477),qx1=mm(RC.b.x0+(q.i1+1)*RC.st-OX477),qz1=mm(RC.b.y0+(q.j1+1)*RC.st-OY477);
    if(fk==='flDoma')add(flatT525(qx0,qz0,qx1,qz1,FL+.005-STEP547,tx));   /* CAD-547：土間の部屋は一段低く描く */
    else sub547([qx0,qz0,qx1,qz1],DR547).forEach(p=>add(flatT525(p[0],p[1],p[2],p[3],FL+.005,tx)))});
  })}}catch(e){}
 /* 壁（開口つき） */
 const wallsOpenings=[];
 const SILL={'腰窓':900,'小窓':1200,'掃き出し':0,'FIX':900,'玄関':0,'室内ドア':0,'クローゼット':0,'勝手口':0};
 let BASE449=0,SRC449=null;/* CAD-449：2階の壁は BASE449 だけ上げて、2階の窓（SRC449）で作る */
 function openingsFor(host){return (SRC449||S.sashes||[]).filter(s=>s.host&&s.host.t===host.t&&s.host.i===host.i)}
 const TH_O=.16,TH_P=.105;const SK=M({color:0xf4f1ea,roughness:.55});
 function wall(a,b,th,h,host,outer,off){off=off||0;/* a,b: m。軸に平行 */
  const horiz=Math.abs(a.z-b.z)<1e-6;const len=horiz?Math.abs(b.x-a.x):Math.abs(b.z-a.z);const dir=horiz?Math.sign(b.x-a.x):Math.sign(b.z-a.z);
  const ops=openingsFor(host).map(s=>{const s0=mm(s.pos)-off,s1=mm(s.pos+s.w)-off;const sill=mm(MS966(s)!=null?MS966(s):(SILL[s.cat]||0)),top=Math.min(h,sill+mm(s.h));return {s0,s1,sill,top,s}}).sort((p,q)=>p.s0-q.s0);
  const pos=(s)=>horiz?{x:a.x+dir*s,z:a.z}:{x:a.x,z:a.z+dir*s};
  const seg=(s0,s1,y0,y1)=>{if(s1-s0<1e-4||y1-y0<1e-4)return;const p0=pos(s0),p1=pos(s1);let x0=Math.min(p0.x,p1.x),x1=Math.max(p0.x,p1.x),z0=Math.min(p0.z,p1.z),z1=Math.max(p0.z,p1.z);
   if(horiz){const c=a.z;if(outer){if(outer.nz){z0=c;z1=c+th}else{z0=c-th;z1=c}}else{z0=c-th/2;z1=c+th/2}}else{const c=a.x;if(outer){if(outer.nx){x0=c;x1=c+th}else{x0=c-th;x1=c}}else{x0=c-th/2;x1=c+th/2}}
   const over={};if(outer){if(outer.nz)over.nz=mat.siding;if(outer.pz)over.pz=mat.siding;if(outer.nx)over.nx=mat.siding;if(outer.px)over.px=mat.siding}
   add(box(x0,FL+BASE449+y0,z0,x1,FL+BASE449+y1,z1,six(mat.cloth,over)));if(y0===0&&mode!=='doll'&&!BASE449){const e=.008,sk=.07;const ov2=outer?(outer.nz||outer.pz?{x0:x0,x1:x1,z0:z0-(outer.nz?0:0),z1:z1}:null):null;add(box(x0-(horiz?0:e),FL,z0-(horiz?e:0),x1+(horiz?0:e),FL+sk,z1+(horiz?e:0),six(SK)),false)}};
  let cur=0;ops.forEach(o=>{let cs0=o.s0,cs1=o.s1,pkS=null;try{const k=(typeof kata308==="function")?kata308(o.s):null;if(k&&!k.out){const hf=(o.s1-o.s0)/2;if(k.pk){pkS=[o.s0,o.s0+hf];cs0=o.s0+hf}else{pkS=[o.s1-hf,o.s1];cs1=o.s1-hf}}}catch(e){}seg(cur,o.s0,0,h);if(o.sill>0)seg(cs0,cs1,0,o.sill);if(o.top<h){seg(cs0,cs1,o.top,h);if(pkS)seg(pkS[0],pkS[1],o.top,h)}cur=o.s1});seg(cur,len,0,h);/* CAD-626：戸袋あり片引きは開口を半分だけ抜き、戸袋の半分は上部を壁でふさぐ（kata308/opW308 と同じ幾何） */
  ops.forEach(o=>fitting(o,a,b,th,horiz,dir,outer,pos));
 }
 function fitting(o,a,b,th,horiz,dir,outer,pos){/* 建具 */
  const s=o.s,w=o.s1-o.s0,h=o.top-o.sill;const mid=pos((o.s0+o.s1)/2);const g=new T.Group();g.position.set(mid.x,FL+BASE449+o.sill,mid.z);if(!horiz)g.rotation.y=Math.PI/2;/* ローカルx=壁方向、z=壁厚方向 */
  let zc=0;if(outer){const c=horiz?a.z:a.x;const ns=horiz?(outer.nz?1:-1):(outer.nx?1:-1);zc=(horiz?(outer.nz?th/2:-th/2):(outer.nx?th/2:-th/2))}
  const fl=(x,y,z,w_,h_,d_,m)=>{const q=box(-w_/2,-h_/2,-d_/2,w_/2,h_/2,d_/2,six(m));q.geometry.translate(0,0,0);q.position.set(x,y,z);return q};
  const mk=(w_,h_,d_,m)=>{const g2=new T.BoxGeometry(w_,h_,d_);const q=new T.Mesh(g2,m);q.castShadow=q.receiveShadow=true;return q};
  const FR=.04;
  const frame=(w_,h_,m)=>{const lowB=(cat==='室内ドア'||cat==='クローゼット')&&o.sill===0;const pieces=[[0,h_/2-FR/2,w_,FR],lowB?[0,-h_/2+.006,w_,.012]:[0,-h_/2+FR/2,w_,FR],[-w_/2+FR/2,0,FR,h_],[w_/2-FR/2,0,FR,h_]];pieces.forEach(([x,y,ww,hh])=>{const q=mk(ww,hh,th,m);q.position.set(x,y+h_/2,zc);g.add(q)})};/* CAD-625：枠の奥行きを壁厚に合わせ面をそろえる（従来 th+.02 で片側10mm段違い）。室内ドア・クローゼット（敷居なし）は下枠を高さ12mmの低い見切りにし、床・畳の上に帯として乗らない様にする */
  const cat=s.cat;
  if(cat==='玄関'||cat==='勝手口'){frame(w,h,mat.frame);const leafW=/親子/.test(s.name)?w*.72:w-2*FR;const lh=h-2*FR;const q=mk(leafW,lh,.05,mat.door);q.position.set(-w/2+FR+leafW/2,FR+lh/2-0.0,zc+(outer?(outer.nz||outer.nx?0.06:-0.06):0.06));const pv5=new T.Group();pv5.position.set(-w/2+FR,0,q.position.z);g.add(pv5);q.position.set(leafW/2,FR+lh/2,0);pv5.add(q);doors546.push({k:'sw',o:pv5,g,a:0,sg:0});
   if(/親子/.test(s.name)){const q2=mk(w-2*FR-leafW-.02,lh,.05,mat.door);q2.position.set(w/2-FR-(w-2*FR-leafW-.02)/2,FR+lh/2,pv5.position.z);g.add(q2);const gl=mk(.18,.9,.055,mat.glass);gl.position.set(leafW/2,FR+lh*.62,.004);pv5.add(gl)}
   const hd=mk(.03,.26,.05,mat.gold);hd.position.set(leafW-.1,FR+lh*.48,(outer&&(outer.nz||outer.nx)?.05:-.05));pv5.add(hd)}
  else if(cat==='室内ドア'||cat==='クローゼット'){frame(w,h,mat.frame);const lw=w-2*FR,lh=h-FR;
   if(/引/.test(s.name)){let k308=null;try{k308=(typeof kata308==="function")?kata308(s):null}catch(e){}if(k308&&!k308.out){/* CAD-626：戸袋あり片引き。扉は開口の半分を覆い、戸袋側は薄壁2枚（戸は空洞へ滑る） */const leafW=w/2-FR,q=mk(leafW,lh,.035,mat.doorIn);q.position.set(-w/2+FR+leafW/2,lh/2,zc);g.add(q);const hd=mk(.02,.12,.02,mat.alu);hd.position.set(-w/2+FR+leafW-.03,lh*.48,zc+.03);g.add(hd);[-1,1].forEach(sd=>{const pn=mk(w/2,h,.015,mat.cloth);pn.position.set(w/4,h/2,zc+sd*(th/2-.0075));g.add(pn)});doors546.push({k:'sl',o:q,o2:hd,g,a:0,x0:q.position.x,x2:hd.position.x,dx:w/2})}else{const q=mk(lw*.55,lh,.035,mat.doorIn);q.position.set(-w/2+FR+lw*.3,lh/2,zc+.03);g.add(q);const hd=mk(.02,.12,.02,mat.alu);hd.position.set(-w/2+FR+lw*.52,lh*.48,zc+.055);g.add(hd);doors546.push({k:'sl',o:q,o2:hd,g,a:0,x0:q.position.x,x2:hd.position.x,dx:lw*.42})}}
   else if(/折れ/.test(s.name)){/* CAD-566：折れ戸は左右それぞれ2枚が蝶番でつながり、近づくと手前（部屋側）に折れて開く */const pw=lw/4-.006,fo=[];for(let i=0;i<2;i++){const sd=i?-1:1,P=new T.Group();P.position.set(-sd*lw/2,0,zc);const q1=mk(pw,lh,.03,mat.doorIn);q1.position.set(sd*pw/2,lh/2,0);P.add(q1);const Q=new T.Group();Q.position.set(sd*(pw+.004),0,0);const q2=mk(pw,lh,.03,mat.doorIn);q2.position.set(sd*pw/2,lh/2,0);Q.add(q2);const hd=mk(.02,.12,.02,mat.alu);hd.position.set(sd*(pw-.04),lh*.48,.025);Q.add(hd);P.add(Q);g.add(P);fo.push([P,Q,sd])}doors546.push({k:'fo',o:fo,g,a:0,sg:0})}
   else{const pv=new T.Group();pv.position.set(-lw/2,0,zc);const q=mk(lw,lh,.035,mat.doorIn);q.position.set(lw/2,lh/2,0);pv.add(q);const hd=mk(.12,.02,.04,mat.alu);hd.position.set(lw-.1,lh*.48,.03);pv.add(hd);g.add(pv);doors546.push({k:'sw',o:pv,g,a:0,sg:0})}}
  else{/* 窓 */
   frame(w,h,mat.alu);const gl=mk(w-2*FR,h-2*FR,.012,mat.glass);gl.castShadow=false;gl.position.set(0,h/2,zc);g.add(gl);const mu=mk(.04,h-2*FR,.04,mat.alu);mu.position.set(0,h/2,zc);g.add(mu);
   const sl=mk(w+.1,.03,th+.08,mat.frame);sl.position.set(0,-.015,zc);g.add(sl)}
  /* CAD-566：建具に番号を付ける（3Dでタップして種類・大きさ・向きを直す）。開く向き・吊元・戸袋の側を②間取りの図と同じにする */
  try{g.userData.sa565=SRC449?-1:(S.sashes||[]).indexOf(s);const d=doors546.filter(x=>x.g===g)[0];
   if(d&&d.k!=='fo'){const fl=s.flip||0,A=pos(o.s0),B=pos(o.s1),lx=P=>horiz?(P.x-mid.x):-(P.z-mid.z);
    if(d.k==='sw'){if(lx((fl&2)?B:A)>0)g.scale.x=-1;let nx=horiz?0:-dir,nz=horiz?dir:0;
     if(s.host&&s.host.t==='e'&&typeof inside==='function'&&typeof pts==='function'){if(!inside([mid.x*1000+OX477+nx*50,mid.z*1000+OY477+nz*50],pts())){nx=-nx;nz=-nz}}
     if(fl&1){nx=-nx;nz=-nz}d.fix=(horiz?nz:nx)>0?-1:1}
    else if(d.k==='sl'){if(lx((fl&2)?A:B)<0)g.scale.x=-1}}}catch(e){}
  root.add(g);
 }
 /* 外壁4辺 */
 const P={0:[{x:0,z:0},{x:W,z:0},{nz:1}],1:[{x:W,z:0},{x:W,z:D},{px:0,nx:0}],2:[{x:W,z:D},{x:0,z:D},{pz:0}],3:[{x:0,z:D},{x:0,z:0},{nx:1}]};
 /* outer: 外側面にsidingを張る。北:外=-z → 壁をz∈[0,th]に置き外面nz。 */
 try{if((S.floors||1)===2&&(S.fi||0)===1&&S.fl&&S.fl[0]&&S.fl[0].snap)SRC449=S.fl[0].snap.sashes||[]}catch(e){}/* CAD-449：2階を開いている時も、1階の壁には1階の窓 */
 edgeWalls477(P1_477,H);SRC449=null;
 /* CAD-449：2階建て（外から見る時）。1階の上に胴差の帯、2階の外壁と2階の窓を足し、屋根はその上に載せる */
 let LIFT=0;
 try{if(mode==='out'&&(S.floors||1)===2&&Array.isArray(S.fl)&&S.fl.length>1){const fi=S.fi||0,f2=fi===1?S.sashes:(S.fl[1].snap&&S.fl[1].snap.sashes)||[],f1=fi===1?((S.fl[0].snap&&S.fl[0].snap.sashes)||[]):null;
  const B=mm((+S.fuko||300)+(+S.dosa||240)+40),H2=mm(+S.ch2||2400);
  const R2_477=rects477(P2_477||P1_477);
  R2_477.forEach(r=>add(box(r[0],FL+H0,r[1],r[2],FL+H0+B,r[3],six(mat.siding))));
  const band=M({color:0xd9d2c3,roughness:.6});R2_477.forEach(r=>add(box(r[0]-.02,FL+H0+B*.35,r[1]-.02,r[2]+.02,FL+H0+B*.35+.06,r[3]+.02,six(band))));
  BASE449=H0+B;SRC449=f2;edgeWalls477(P2_477||P1_477,H2);BASE449=0;SRC449=null;
  LIFT=B+H2;}}catch(e){BASE449=0;SRC449=null;LIFT=0}
 const RISE=.3*D;/* CAD-450：外壁の上と屋根は、下の「屋根（選んだ形）」で作る。作れない時だけ従来の片流れ */
 let OLDROOF450=true;
 /* 間仕切り */
 (S.parts2D||[]).forEach((p,i)=>{const cl=(x,z)=>({x:x<=.001?TH_O:x>=W-.001?W-TH_O:x,z:z<=.001?TH_O:z>=D-.001?D-TH_O:z});
  let A=cl(mm(p.x1),mm(p.y1)),B=cl(mm(p.x2),mm(p.y2));const horiz=Math.abs(mm(p.y1)-mm(p.y2))<1e-6;if(horiz){A.z=B.z=mm(p.y1)}else{A.x=B.x=mm(p.x1)}
  /* CAD-303（同・取り込み3）：端と外壁の内面の隙間が50cm以内なら、立体図の中だけ壁の内面まで伸ばす（軸方向だけ。2D・見積・保存データは不変） */
  const ext303=(v,hi)=>{if(v>TH_O&&v-TH_O<=.5)return TH_O;if(v<hi-TH_O&&(hi-TH_O)-v<=.5)return hi-TH_O;return v};
  if(horiz){A.x=ext303(A.x,W);B.x=ext303(B.x,W)}else{A.z=ext303(A.z,D);B.z=ext303(B.z,D)}
  const P1={x:mm(p.x1),z:mm(p.y1)};const dirS=horiz?Math.sign(B.x-A.x):Math.sign(B.z-A.z);const off=horiz?(A.x-P1.x)*dirS:(A.z-P1.z)*dirS;
  wall(A,B,TH_P,H,{t:'p',i},null,off)});
 /* CAD-450：屋根（選んだ形どおり）。本体の roofPlanes413（見積・伏図と同じ面）から、面ごとに屋根板・軒天・鼻隠しを作り、
    外壁の上（桁まで）と妻の三角・棟違いの段差・入母屋の妻を外壁で埋める */
 try{(function(){
  if(typeof roofPlanes413!=="function"||typeof roof!=="function"||S!==__gS307())throw 0;
  const R=roof(),RP=roofPlanes413(),b=R.b,t=R.t;if(!RP.planes.length)throw 0;
  const FK=mm(Math.max(0,+S.fuko||300)),BY=FL+H0+LIFT+(mode==='out'?FK:0);
  if(mode!=='doll'&&mode==='out'&&FK>0)add(box(0,FL+H0+LIFT,0,W,BY,D,six(mat.siding)));
  const hOf=(P,x,y)=>{if(P.run==="y"){const w=Math.abs(P.eave-b.y0)<=Math.abs(P.eave-b.y1)?b.y0:b.y1;return (w===b.y0?y-b.y0:b.y1-y)*t}const w=Math.abs(P.eave-b.x0)<=Math.abs(P.eave-b.x1)?b.x0:b.x1;return (w===b.x0?x-b.x0:b.x1-x)*t};
  const inP=(poly,x,y)=>{let sg=0;for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],cr=(c[0]-a[0])*(y-a[1])-(c[1]-a[1])*(x-a[0]);if(Math.abs(cr)<1e-6)continue;const s1=cr>0?1:-1;if(!sg)sg=s1;else if(s1!==sg)return false}return true};
  const hAt=(x,y)=>{let best=null;RP.planes.forEach(P=>{if(inP(P.poly,x,y)){const v=hOf(P,x,y);if(best===null||v<best)best=v}});return best};
  const V=(x,y,hh)=>[mm(x-b.x0),BY+mm(hh),mm(y-b.y0)];
  const TK=.12;const RT=X.tile.clone();RT.wrapS=RT.wrapT=T.RepeatWrapping;RT.repeat.set(1,1);RT.needsUpdate=true;const RM=mat.roof.clone();RM.map=RT;RM.side=T.DoubleSide;
  RP.planes.forEach(P=>{const pts=P.poly.map(q=>V(q[0],q[1],hOf(P,q[0],q[1])));const n=pts.length;
   const top=[],bot=[],uvT=[];for(let i=1;i<n-1;i++){[0,i,i+1].forEach(k=>{const q=pts[k];top.push(q[0],q[1]+TK,q[2]);bot.push(q[0],q[1],q[2]);uvT.push((P.run==="y"?q[0]:q[2])/1.4,(P.run==="y"?q[2]:q[0])/1.1)})}
   const gT=new T.BufferGeometry();gT.setAttribute('position',new T.Float32BufferAttribute(top,3));gT.setAttribute('uv',new T.Float32BufferAttribute(uvT,2));gT.computeVertexNormals();
   const nT=gT.attributes.normal.array;if(nT[1]<0){for(let k=0;k<top.length;k+=9){const tmp=[top[k+3],top[k+4],top[k+5]];top[k+3]=top[k+6];top[k+4]=top[k+7];top[k+5]=top[k+8];top[k+6]=tmp[0];top[k+7]=tmp[1];top[k+8]=tmp[2]}gT.setAttribute('position',new T.Float32BufferAttribute(top,3));gT.computeVertexNormals()}
   const mT=new T.Mesh(gT,RM);mT.castShadow=mT.receiveShadow=true;ceilG.add(mT);
   const gB=new T.BufferGeometry();gB.setAttribute('position',new T.Float32BufferAttribute(bot,3));gB.computeVertexNormals();const mB=new T.Mesh(gB,M({color:0xf1eee7,roughness:.7,side:T.DoubleSide}));mB.receiveShadow=true;ceilG.add(mB);
   const sd=[];for(let i=0;i<n;i++){const a=pts[i],c=pts[(i+1)%n];sd.push(a[0],a[1],a[2],c[0],c[1],c[2],c[0],c[1]+TK,c[2],a[0],a[1],a[2],c[0],c[1]+TK,c[2],a[0],a[1]+TK,a[2])}
   const gS=new T.BufferGeometry();gS.setAttribute('position',new T.Float32BufferAttribute(sd,3));gS.computeVertexNormals();const mS=new T.Mesh(gS,M({color:0xf1eee7,roughness:.5,side:T.DoubleSide}));ceilG.add(mS)});
  if(mode==='doll')return;
  /* 外壁の上の三角など：壁の線に沿って、屋根の下までを外壁で埋める */
  const fillLine=(x0,y0,x1,y1,offx,offy)=>{const L=Math.hypot(x1-x0,y1-y0),N=Math.max(2,Math.ceil(L/150));const pr=[];let mx=0;for(let i=0;i<=N;i++){const u=i/N,x=x0+(x1-x0)*u,y=y0+(y1-y0)*u;let hh=hAt(x+offx,y+offy);if(hh===null)hh=0;hh=Math.max(0,hh);mx=Math.max(mx,hh);pr.push([u*L,hh])}
   if(mx<40)return;const ps=[[0,0]];pr.forEach(q=>{if(q[1]>1)ps.push(q);else if(q[0]>0&&q[0]<L)ps.push([q[0],0])});ps.push([L,0]);const pz=ps.filter((q,i)=>!i||Math.hypot(q[0]-ps[i-1][0],q[1]-ps[i-1][1])>1).filter((q,i,arr)=>{if(i===0||i===arr.length-1)return true;return !(q[1]===0&&arr[i-1][1]===0&&arr[i+1][1]===0)});const sh=new T.Shape(pz.map(q=>new T.Vector2(mm(q[0]),mm(q[1]))));
   const g=new T.ExtrudeGeometry(sh,{depth:TH_O,bevelEnabled:false});const ang=Math.atan2(y1-y0,x1-x0);g.translate(0,0,-TH_O/2);g.rotateY(-ang);g.translate(mm(x0-b.x0)+Math.sign(offx)*TH_O/2,BY,mm(y0-b.y0)+Math.sign(offy)*TH_O/2);const m=new T.Mesh(g,mat.siding);m.castShadow=m.receiveShadow=true;add(m)};
  const e=8;fillLine(b.x0,b.y0,b.x1,b.y0,0,e);fillLine(b.x1,b.y0,b.x1,b.y1,-e,0);fillLine(b.x1,b.y1,b.x0,b.y1,0,-e);fillLine(b.x0,b.y1,b.x0,b.y0,e,0);
  /* 入母屋の妻（壁の線から ia 内側の三角） */
  if(R.iri){if(R.spanY){[b.x0+R.ia,b.x1-R.ia].forEach((x,k)=>fillLine(x,b.y0,x,b.y1,k?-e:e,0))}else{[b.y0+R.ia,b.y1-R.ia].forEach((y,k)=>fillLine(b.x0,y,b.x1,y,0,k?-e:e))}}
  /* 棟違い（招き屋根）の段差の壁 */
  if(R.mune){const rc=(R.spanY?b.y0:b.x0)+R.mp,hA=R.mp*t,hB=(R.W-R.mp)*t,lo=Math.min(hA,hB),hi=Math.max(hA,hB);
   if(R.spanY)add(box(0,BY+mm(lo),mm(rc-b.y0)-TH_O/2,W,BY+mm(hi),mm(rc-b.y0)+TH_O/2,six(mat.siding)));else add(box(mm(rc-b.x0)-TH_O/2,BY+mm(lo),0,mm(rc-b.x0)+TH_O/2,BY+mm(hi),D,six(mat.siding)))}
  OLDROOF450=false;
 })()}catch(e){if(e)console.error('roof450',e&&e.message)}
 if(OLDROOF450){
 if(mode!=='doll')add(box(0,FL+H+LIFT,0,W,FL+H0+LIFT+RISE,TH_O,six(mat.cloth,{nz:mat.siding})));
 if(mode!=='doll'){ const sh=new T.Shape();sh.moveTo(0,0);sh.lineTo(D,0);sh.lineTo(D,RISE);sh.closePath();
   [[0,'nx'],[W-TH_O,'px']].forEach(([x])=>{const g=new T.ExtrudeGeometry(sh,{depth:TH_O,bevelEnabled:false});g.rotateY(Math.PI/2);g.translate(x,FL+H0+LIFT,D);const m=new T.Mesh(g,mat.siding);m.castShadow=m.receiveShadow=true;add(m)}) }
 /* 屋根（片流れ・北が高い） */
 const OV=.55,run=D+2*OV,sl=Math.atan2(RISE,D);const len=Math.hypot(run,RISE*(run/D)-0)/1;const Lr=run/Math.cos(sl);
 const rg=new T.Group();rg.position.set(W/2,FL+H0+LIFT+RISE/2,D/2);
 X.tile.repeat.set((W+2*OV)/1.4,Lr/1.1);
 const rb=new T.Mesh(new T.BoxGeometry(W+2*OV,.14,Lr),[mat.fascia,mat.fascia,mat.roof,mat.fascia,mat.fascia,mat.fascia]);rb.rotation.x=sl;rb.castShadow=rb.receiveShadow=true;rg.add(rb);ceilG.add(rg);
 }
 /* 破風・鼻隠し */
 /* 天井 */
 const ceil=flat(0,0,W,D,FL+H-.002,mat.ceil,1);ceil.rotation.x=Math.PI;ceil.position.y=0;{const g=new T.PlaneGeometry(W,D);g.rotateX(Math.PI/2);g.translate(W/2,FL+H0-.01,D/2);const c=new T.Mesh(g,mat.ceil);c.receiveShadow=true;ceilG.add(c)}
 /* 器具 */
 const rbox=(w,h,d,m,r_)=>{const g=new T.BoxGeometry(w,h,d);const q=new T.Mesh(g,m);q.castShadow=q.receiveShadow=true;return q};
 const at=(o,x,y,z)=>{o.position.set(x,y,z);add(o);return o};
 /* ---- 器具（丸み・細部つき） ---- */
 const rrShape=(w,d,r)=>{const sh=new T.Shape(),x=-w/2,y=-d/2;r=Math.min(r,w/2-.001,d/2-.001);sh.moveTo(x+r,y);sh.lineTo(x+w-r,y);sh.quadraticCurveTo(x+w,y,x+w,y+r);sh.lineTo(x+w,y+d-r);sh.quadraticCurveTo(x+w,y+d,x+w-r,y+d);sh.lineTo(x+r,y+d);sh.quadraticCurveTo(x,y+d,x,y+d-r);sh.lineTo(x,y+r);sh.quadraticCurveTo(x,y,x+r,y);return sh};
 const ovalShape=(a,b)=>{const sh=new T.Shape();sh.absellipse(0,0,a,b,0,Math.PI*2,false,0);return sh};
 const slab=(shape,h,m,bev)=>{const g=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:!!bev,bevelSize:bev||0,bevelThickness:bev||0,bevelSegments:3,curveSegments:24});g.rotateX(-Math.PI/2);const q=new T.Mesh(g,m);q.castShadow=q.receiveShadow=true;return q};
 const rrb=(w,h,d,r,m,bev)=>slab(rrShape(w,d,r),h,m,bev);
 const cyl=(r,h,m,seg)=>{const q=new T.Mesh(new T.CylinderGeometry(r,r,h,seg||24),m);q.castShadow=q.receiveShadow=true;return q};
 const PP=(o,x,y,z,g)=>{o.position.set(x,y,z);(g||root).add(o);return o};
 const faucet=(g,x,y,z,dirz)=>{const base=cyl(.018,.05,mat.steel);PP(base,x,y+.025,z,g);const neck=cyl(.01,.2,mat.steel);PP(neck,x,y+.15,z,g);const sp=cyl(.009,.14,mat.steel);sp.rotation.x=Math.PI/2;PP(sp,x,y+.25,z+dirz*.07,g);const hd=cyl(.012,.02,mat.steel);PP(hd,x,y+.25,z+dirz*.14,g)};
 const water=new T.MeshPhysicalMaterial({color:0x9fd0e6,roughness:.02,transparent:true,opacity:.55,envMapIntensity:1.5});
 (S.tenken||[]).forEach(t=>{const cx=mm(t.x),w=mm(t.w),d=mm(t.d);let cz=mm(t.y);
  if(t.k==='bath'){/* 浴槽：長手(w)=z方向。洗い場側の面は低く、奥に水栓・シャワー */
    const g=new T.Group();const Lz=w,Wx=d;
    const shell=rrb(Wx,.58,Lz,.12,mat.porc,.012);PP(shell,0,0,0,g);
    const rim=rrb(Wx+.03,.035,Lz+.03,.13,M({color:0xd3dde1,roughness:.35}),.008);PP(rim,0,.545,0,g); /* CAD-312：浴槽の上縁に薄い灰青の帯を付け、白い壁・床から輪郭が読めるように */
    const inner=rrb(Wx-.14,.50,Lz-.14,.1,M({color:0xeef3f5,roughness:.2}),.01);inner.position.set(0,.09,0);inner.scale.set(1,1,1);g.add(inner);
    const wt=new T.Mesh(new T.PlaneGeometry(Wx-.17,Lz-.17),water);wt.rotation.x=-Math.PI/2;wt.position.y=.46;g.add(wt);
    const ap=rrb(Wx+.02,.52,.025,.01,M({color:0xe6ecee,roughness:.3}));PP(ap,0,0,-Lz/2-.014,g); /* CAD-312：エプロンは本体より僅かに濃く */
    /* 壁側(+x)にシャワーバーと水栓 */
    const bar=cyl(.012,.9,mat.steel,12);PP(bar,Wx/2+.04,1.35,0,g);const bk=rrb(.05,.015,.05,.005,mat.steel);
    const head=cyl(.06,.025,mat.steel,24);head.rotation.z=Math.PI/2;PP(head,Wx/2+.1,1.55,0,g);
    const tapB=cyl(.02,.18,mat.steel,12);tapB.rotation.z=Math.PI/2;PP(tapB,Wx/2+.0,.95,Lz/2-.35,g);
    g.rotation.y=({n:-Math.PI/2,e:Math.PI,s:Math.PI/2,w:0})[t.dir||"n"]||0;   /* CAD-285：平面図の向き（dir）と蛇口端をそろえる */
    g.position.set(cx,FL,cz);add(g)}
  else if(t.k==='wc'){const Lx=d,Wz=w;const g=new T.Group();
    const bowl=slab(ovalShape(.255,.18),.4,mat.porc,.02);PP(bowl,.05,0,0,g);
    const hole=slab(ovalShape(.17,.11),.01,M({color:0x6e8793,roughness:.05}),0);PP(hole,.05,.40,0,g);
    const seat=slab((()=>{const s=ovalShape(.255,.185);const h=new T.Path();h.absellipse(0,0,.165,.105,0,Math.PI*2,true,0);s.holes.push(h);return s})(),.028,M({color:0xe9e5da,roughness:.4}),.006);PP(seat,.05,.405,0,g); /* CAD-312：便座は本体の白より僅かに濃く */
    const lid=slab(ovalShape(.245,.175),.022,M({color:0xe9e5da,roughness:.4}),.006); /* CAD-312：蓋も便座と同色 */lid.rotation.z=-.0;PP(lid,.05,.455,0,g);
    const tank=rrb(.2,.36,.4,.04,mat.porc,.01);PP(tank,-Lx/2+.14,.4,0,g);
    const lidT=rrb(.21,.025,.41,.04,mat.porc);PP(lidT,-Lx/2+.14,.76,0,g);
    const bt=cyl(.022,.014,mat.steel,20);PP(bt,-Lx/2+.14,.785,0,g);
    const hinge=cyl(.015,.2,M({color:0xe6e6e6,roughness:.5}),12);hinge.rotation.x=Math.PI/2;PP(hinge,-Lx/2+.1,.40,0,g);
    g.rotation.y=({n:-Math.PI/2,e:Math.PI,s:Math.PI/2,w:0})[t.dir||"n"]||0;   /* CAD-544：平面図の向き（dir）とタンクの側をそろえる。便器はローカル -x が背面（タンク・ヒンジ）、+x が正面（便座・ボウルの先）で、2Dのタンク位置は n=奥（-y）・e=右（+x）・s=手前（+y）・w=左（-x）。洗面（CAD-543）・浴槽（CAD-285）とはローカルの基準が違うため対応表も別 */
    g.position.set(cx+0.0,FL,cz);add(g)}
  else if(t.k==='tearai'){const g=new T.Group();
    const bs=rrb(w,.12,d,.06,mat.porc,.008);PP(bs,0,0,0,g);
    const hole=slab(ovalShape(w*.32,d*.28),.01,M({color:0x6e8793,roughness:.05}),0);PP(hole,0,.121,d*.05,g);
    const bk=rrb(w,.16,.025,.01,mat.porc);PP(bk,0,0,-d/2-.012,g);
    faucet(g,0,.12,-d/2+.06,1);
    const pipe=cyl(.02,.5,mat.steel,12);PP(pipe,0,-.25,-d/2+.05,g);
    g.position.set(cx,FL+.8,cz);add(g)}
  else if(t.k==='senmen'){const g=new T.Group();
    const cab=rrb(w,.74,d,.02,mat.cab,.004);PP(cab,0,0,0,g);
    for(let i=0;i<2;i++){const dr=rrb(w/2-.02,.62,.014,.005,M({color:0xf3efe6,roughness:.4}));PP(dr,(i?1:-1)*(w/4),.06,d/2+.003,g);const hd=rrb(.12,.014,.016,.004,mat.steel);PP(hd,(i?1:-1)*(w/4),.62,d/2+.012,g)}
    const top=rrb(w+.02,.03,d+.02,.02,mat.porc,.004);PP(top,0,.74,0,g);
    const bowl=slab(ovalShape(w*.28,d*.3),.012,M({color:0xdfe9ee,roughness:.08}),0);PP(bowl,0,.772,d*.04,g);
    faucet(g,0,.77,-d/2+.08,1);
    const mir=rrb(w*.92,.78,.012,.01,mat.mirror);PP(mir,0,1.6-.0,-d/2+.012,g);mir.position.y=1.0;
    const fr=rrb(w*.92+.03,.81,.01,.01,mat.alu);PP(fr,0,.985,-d/2+.004,g);
    const lt=rrb(w*.5,.04,.05,.01,M({color:0xffffff,emissive:0xfff3d6,emissiveIntensity:1.2}));PP(lt,0,1.82,-d/2+.04,g);
    g.rotation.y=({n:0,e:-Math.PI/2,s:Math.PI,w:Math.PI/2})[t.dir||"n"]||0;   /* CAD-543：平面図の向き（dir）と鏡・水栓の側をそろえる。洗面はローカル -z が背面（鏡・水栓）で、2Dの水栓位置は n=奥（-y）・e=右（+x）・s=手前（+y）・w=左（-x）。浴槽（CAD-285）とはローカルの基準が違うため対応表も別 */
    g.position.set(cx,FL,cz);add(g)}
  else if(t.k==='kitchen'){cz=Math.min(cz,D-TH_O-d/2);const g=new T.Group();
    const n=Math.max(3,Math.round(w/.5));
    const base=rrb(w,.12,d-.03,.01,M({color:0x3a3d40,roughness:.7}));PP(base,0,0,0,g);
    const cab=rrb(w,.7,d,.01,mat.cab,.003);PP(cab,0,.12,0,g);
    for(let i=0;i<n;i++){const x=-w/2+w*(i+.5)/n;const dr=rrb(w/n-.014,.62,.016,.004,M({color:0xf1eee6,roughness:.38}));PP(dr,x,.16,d/2+.004,g);const hd=rrb(.14,.014,.018,.004,mat.steel);PP(hd,x,.7,d/2+.016,g)}
    const top=rrb(w+.02,.035,d+.02,.01,mat.steel,.003);PP(top,0,.82,0,g);
    const sink=rrb(.62,.2,.42,.03,M({color:0x969ca2,metalness:.9,roughness:.3}));PP(sink,-w*.22,.66,-.02,g);const sh=rrb(.6,.002,.4,.03,M({color:0x5d6368,metalness:.8,roughness:.35}));PP(sh,-w*.22,.858,-.02,g);
    faucet(g,-w*.22,.855,-d/2+.1,1);
    const hob=rrb(.6,.008,.5,.02,M({color:0x15171a,roughness:.12,metalness:.3,envMapIntensity:1.5}));PP(hob,w*.2,.855,0,g);
    [[-.14,-.1],[.14,-.1],[-.14,.12],[.14,.12]].forEach(([a,b])=>{const r=new T.Mesh(new T.TorusGeometry(.07,.006,8,32),M({color:0x555a60,metalness:.8,roughness:.3}));r.rotation.x=Math.PI/2;r.position.set(w*.2+a,.866,b);g.add(r)});
    const back=rrb(w,.55,.012,.002,M({color:0xf5f3ee,roughness:.35}));PP(back,0,.855,-d/2+.006,g);
    const hood=rrb(.9,.1,.5,.02,mat.steel);PP(hood,w*.2,1.78,-d/2+.26,g);const duct=rrb(.28,.55,.26,.01,mat.steel);PP(duct,w*.2,1.88,-d/2+.15,g);
    const up=rrb(w*.5,.7,.35,.01,mat.cab,.003);PP(up,-w*.22,1.62,-d/2+.185,g);
    for(let i=0;i<2;i++){const dr=rrb(w*.25-.014,.66,.014,.004,M({color:0xf1eee6,roughness:.38}));PP(dr,-w*.22+(i?1:-1)*w*.125,1.64,-d/2+.36,g)}
    if(t.fb)g.scale.z=-1; if(t.lr)g.scale.x=-1;   /* CAD-554：反転を3Dにも反映（fb＝立つ側が反対／lr＝シンクとコンロが入替。ローカルは前面+z・シンク-x側） */
    g.position.set(cx,FL,cz);add(g)}
  else if(t.k==='geta'){/* CAD-545：下駄箱は形と標準の高さで描く。下の箱900（LIXILラシッサS ローカウンター型H08=898が根拠）・背の高い部分2140（Panasonicコンポリア据置の全プラン共通2140が根拠）・上の箱は下端1500〜2140。ローカルは前面=+z、洗面（CAD-543）と同じ向き対応表 */
    const g=new T.Group();const sh545=t.gs==="2"?"2":t.gs==="K"?"K":"I";
    const tw545=sh545==="K"?Math.min(.455,w/2):0;
    const drM545=M({color:0xf1eee6,roughness:.38});
    const doors545=(x0,x1,y0,y1)=>{const wd=x1-x0;if(wd<.06)return;const nd=Math.max(1,Math.ceil(wd*1000/600)),dw=wd/nd,hy=Math.max(y0+.12,Math.min(y1-.09,1.02));for(let i2=0;i2<nd;i2++){const dr=rrb(dw-.014,y1-y0-.04,.016,.004,drM545);PP(dr,x0+dw*(i2+.5),y0+.02,d/2+.004,g);const hd=rrb(.1,.014,.018,.004,mat.steel);PP(hd,x0+dw*(i2+.5),hy-.007,d/2+.016,g)}};
    const box545=(x0,x1,y0,y1)=>{const b=rrb(x1-x0,y1-y0,d,.01,mat.cab,.003);PP(b,(x0+x1)/2,y0,0,g);doors545(x0,x1,y0,y1)};
    if(sh545==="I")box545(-w/2,w/2,0,.9);
    else if(sh545==="2"){box545(-w/2,w/2,0,.9);box545(-w/2,w/2,1.5,2.14)}
    else{box545(-w/2,-w/2+tw545,0,2.14);box545(-w/2+tw545,w/2,0,.9);box545(-w/2+tw545,w/2,1.5,2.14)}
    const tp545=rrb((sh545==="K"?w-tw545:w)+.02,.03,d+.02,.01,mat.cab,.003);PP(tp545,(sh545==="K"?(-w/2+tw545+w/2):0),.9,0,g);
    g.rotation.y=({n:0,e:-Math.PI/2,s:Math.PI,w:Math.PI/2})[t.dir||"n"]||0;
    g.position.set(cx,inDoma547(cx,cz)?FL-STEP547:FL,cz);add(g)}   /* CAD-547：下駄箱は土間の面に置く */
  else{const b=rbox(w,.5,d,mat.cab);at(b,cx,FL+.25,cz)}
 });

 function roomList(){const L=[],names=S.roomNames||[];const inRect=(p,r)=>p[0]>=Math.min(r.x0,r.x1)&&p[0]<=Math.max(r.x0,r.x1)&&p[1]>=Math.min(r.y0,r.y1)&&p[1]<=Math.max(r.y0,r.y1);
  const rects=(S.roomRecs||[]).concat((S.zones||[]).filter(z=>z.k==='ub'||z.k==='toilet').map(z=>({x0:z.x0,y0:z.y0,x1:z.x1,y1:z.y1,nm:z.k==='ub'?'浴室':'トイレ'})));
  const seen={};
  names.forEach(n=>{const r=rects.find(q=>inRect(n.p,q));if(r){const q=R(r);const north=(q.z0+q.z1)/2<D/2;const sx=(q.x0+q.x1)/2<W/2?1:-1;
    /* 小さな部屋：器具があれば器具を、遠い隅から広角で見る */
    const fx=(S.tenken||[]).find(t=>inRect([t.x,t.y],r)&&/bath|wc|senmen|tearai|kitchen/.test(t.k));const IN2=TH_O+.3;
    const cs=[[q.x0+.3,q.z0+.3],[q.x1-.3,q.z0+.3],[q.x0+.3,q.z1-.3],[q.x1-.3,q.z1-.3]].map(c=>[Math.min(W-IN2,Math.max(IN2,c[0])),Math.min(D-IN2,Math.max(IN2,c[1]))]);
    const tg=fx?[mm(fx.x),mm(fx.y)]:[(q.x0+q.x1)/2,(q.z0+q.z1)/2];
    const c=cs.sort((a,b)=>Math.hypot(b[0]-tg[0],b[1]-tg[1])-Math.hypot(a[0]-tg[0],a[1]-tg[1]))[0];
    L.push({name:n.name,at:tg,cam:c,fov:88,ctr:[(q.x0+q.x1)/2,(q.z0+q.z1)/2]})}
   else{const cx=mm(n.p[0]),cz=mm(n.p[1]);L.push({name:n.name,at:[cx+(cx<W/2?1.8:-1.8),cz-1.1],cam:[cx<W/2?.6:W-.6,Math.min(D-.7,cz+1.3)],fov:72,ctr:[cx,cz]})}});
  (S.zones||[]).forEach(z=>{if(z.k==='ub'&&!L.some(l=>l.name==='浴室')){const q=R(z);{const fx=(S.tenken||[]).find(t=>t.k==='bath');const q2=q;const IN2=TH_O+.3;const cs=[[q2.x0+.3,q2.z0+.3],[q2.x1-.3,q2.z0+.3],[q2.x0+.3,q2.z1-.3],[q2.x1-.3,q2.z1-.3]].map(c=>[Math.min(W-IN2,Math.max(IN2,c[0])),Math.min(D-IN2,Math.max(IN2,c[1]))]);const tg=fx?[mm(fx.x),mm(fx.y)]:[(q2.x0+q2.x1)/2,(q2.z0+q2.z1)/2];const c=cs.sort((a,b)=>Math.hypot(b[0]-tg[0],b[1]-tg[1])-Math.hypot(a[0]-tg[0],a[1]-tg[1]))[0];L.push({name:'浴室',at:tg,cam:c,fov:88,ctr:[(q2.x0+q2.x1)/2,(q2.z0+q2.z1)/2]})}}
   if(z.k==='toilet'&&!L.some(l=>l.name==='トイレ')){const q=R(z);{const fx=(S.tenken||[]).find(t=>t.k==='wc');const q2=q;const IN2=TH_O+.3;const cs=[[q2.x0+.3,q2.z0+.3],[q2.x1-.3,q2.z0+.3],[q2.x0+.3,q2.z1-.3],[q2.x1-.3,q2.z1-.3]].map(c=>[Math.min(W-IN2,Math.max(IN2,c[0])),Math.min(D-IN2,Math.max(IN2,c[1]))]);const tg=fx?[mm(fx.x),mm(fx.y)]:[(q2.x0+q2.x1)/2,(q2.z0+q2.z1)/2];const c=cs.sort((a,b)=>Math.hypot(b[0]-tg[0],b[1]-tg[1])-Math.hypot(a[0]-tg[0],a[1]-tg[1]))[0];L.push({name:'トイレ',at:tg,cam:c,fov:88,ctr:[(q2.x0+q2.x1)/2,(q2.z0+q2.z1)/2]})}}});
  /* CAD-303（Claude CAD-286メモの取り込み1）：名前の無い部屋（A・B・C…）も一覧に入れる。
     roomsCalc の全部屋のうち、名前付きの部屋（名前の点がその部屋に入る物）と、
     浴室・トイレのゾーンに重なる物（ゾーン側に入口がある）は除く */
  try{const RC=(typeof roomsCalc==='function')?roomsCalc():null;
   if(RC&&RC.rooms&&RC.comp){const inRC=(rm,x,y)=>{const i=Math.floor((x-RC.b.x0)/RC.st),j=Math.floor((y-RC.b.y0)/RC.st);return i>=0&&j>=0&&i<RC.NX&&j<RC.NY&&RC.comp[j*RC.NX+i]===rm.cid};
    const zRects=(S.zones||[]).filter(z=>z.k==='ub'||z.k==='toilet');
    RC.rooms.forEach(rm=>{
     if(!rm.label||L.some(l=>l.name===rm.label))return;
     if(names.some(n=>inRC(rm,n.p[0],n.p[1])))return;
     let ov=0;rm.cells.forEach(c=>{const i=c%RC.NX,j=(c-i)/RC.NX,x=RC.b.x0+(i+.5)*RC.st,y=RC.b.y0+(j+.5)*RC.st;if(zRects.some(z=>x>=Math.min(z.x0,z.x1)&&x<=Math.max(z.x0,z.x1)&&y>=Math.min(z.y0,z.y1)&&y<=Math.max(z.y0,z.y1)))ov++});
     if(rm.cells.length&&ov/rm.cells.length>.3)return;
     let mnI=1e9,mxI=-1,mnJ=1e9,mxJ=-1;rm.cells.forEach(c=>{const i=c%RC.NX,j=(c-i)/RC.NX;if(i<mnI)mnI=i;if(i>mxI)mxI=i;if(j<mnJ)mnJ=j;if(j>mxJ)mxJ=j});
     const q={x0:mm(RC.b.x0+mnI*RC.st),x1:mm(RC.b.x0+(mxI+1)*RC.st),z0:mm(RC.b.y0+mnJ*RC.st),z1:mm(RC.b.y0+(mxJ+1)*RC.st)};
     const fx=(S.tenken||[]).find(t=>/bath|wc|senmen|tearai|kitchen/.test(t.k)&&inRC(rm,t.x,t.y));const IN2=TH_O+.3;
     const cs=[[q.x0+.3,q.z0+.3],[q.x1-.3,q.z0+.3],[q.x0+.3,q.z1-.3],[q.x1-.3,q.z1-.3]].map(c=>[Math.min(W-IN2,Math.max(IN2,c[0])),Math.min(D-IN2,Math.max(IN2,c[1]))]);
     const tg=fx?[mm(fx.x),mm(fx.y)]:[(q.x0+q.x1)/2,(q.z0+q.z1)/2];
     const c=cs.sort((a,b)=>Math.hypot(b[0]-tg[0],b[1]-tg[1])-Math.hypot(a[0]-tg[0],a[1]-tg[1]))[0];
     L.push({name:rm.label,at:tg,cam:c,fov:88,ctr:[(q.x0+q.x1)/2,(q.z0+q.z1)/2]});
    });}
  }catch(e){}
  if(!L.length)L.push({name:'室内',at:[W*.6,D*.3],cam:[1.0,D-1.0],fov:66,ctr:[W/2,D/2]});const IN=TH_O+.3;L.forEach(l=>{l.cam=[Math.min(W-IN,Math.max(IN,l.cam[0])),Math.min(D-IN,Math.max(IN,l.cam[1]))];l.at=[Math.min(W-.2,Math.max(.2,l.at[0])),Math.min(D-.2,Math.max(.2,l.at[1]))]});return L}

 /* ---- 電気・造作（S.fx）：壁にくっつく物 ---- */
 function fxBuild(){
  const F=S.fx||[];if(!F.length||mode!=='in')return;
  const outl=[[0,0],[W,0],[W,D],[0,D]];
  const inward=[[0,1],[-1,0],[0,-1],[1,0]];
  const lit=M({color:0xffffff,emissive:0xfff0cf,emissiveIntensity:1.4});
  const plate=M({color:0xf5f3ee,roughness:.4}),dark=M({color:0x2a2c2f,roughness:.6}),wood=M({map:X.wood,roughness:.5}),pale=M({color:0xe9dcc4,roughness:.5});
  F.forEach(f=>{
   let a,c,n,off;
   if(f.w>=100){const q=(S.parts2D||[])[f.w-100];if(!q)return;a=[mm(q.x1),mm(q.y1)];c=[mm(q.x2),mm(q.y2)];const ux=c[0]-a[0],uy=c[1]-a[1];const L=Math.hypot(ux,uy)||1;const sd=(f.sd||1)>=0?1:-1;n=Math.abs(uy)<1e-6?[0,sd]:[sd,0];off=TH_P/2}
   else{const i=f.w;a=outl[i].map((v,k)=>v);c=outl[(i+1)%4];n=inward[i];off=TH_O}
   const ux=c[0]-a[0],uy=c[1]-a[1],L=Math.hypot(ux,uy)||1,u0=[ux/L,uy/L];
   /* 壁の端の補正：外壁に当たる端は壁の厚み分だけ内へ（仕上げ面の位置） */
   const at=(u)=>[a[0]+u0[0]*mm(u)+n[0]*off,a[1]+u0[1]*mm(u)+n[1]*off];
   const grp=new T.Group();const th=Math.atan2(n[0],n[1]);grp.rotation.y=th;/* ローカル+z=部屋側。ローカルx=壁に沿った向き */
   const along=Math.sign(u0[0]*Math.cos(th)+u0[1]*(-Math.sin(th)))||1;/* ローカルx軸が壁の進行方向と同じ向きか */
   const lx=(u)=>mm(u)*along; /* 壁の端からの距離→ローカルx（基準=壁の始点の位置） */
   const base=at(0);grp.position.set(base[0],FL,base[1]);
   const kind=f.k;const z=mm(f.z||0),len=mm(f.len||0),hg=mm(f.hgt||0);
   const add2=(o,x,y,zz)=>{o.position.set(x,y,zz);grp.add(o);o.castShadow=true;o.receiveShadow=true;return o};
   const bx=(w_,h_,d_,m,x,y,zz)=>add2(new T.Mesh(new T.BoxGeometry(w_,h_,d_),m),x,y,zz);
   if(kind==='outlet'){const x=lx(f.u);bx(.07,.115,.008,plate,x,z,.004);bx(.012,.03,.003,dark,x-.012,z+.014,.009);bx(.012,.03,.003,dark,x+.012,z+.014,.009);bx(.012,.03,.003,dark,x-.012,z-.014,.009);bx(.012,.03,.003,dark,x+.012,z-.014,.009)}
   else if(kind==='switch'){const x=lx(f.u);bx(.07,.115,.008,plate,x,z,.004);bx(.032,.07,.006,M({color:0xe9e6df,roughness:.35}),x,z,.011)}
   else if(kind==='alarm'){const x=lx(f.u);const d=new T.Mesh(new T.CylinderGeometry(.05,.05,.025,28),plate);d.rotation.x=Math.PI/2;add2(d,x,z,.0125)}
   else if(kind==='sconce'){const x=lx(f.u);bx(.05,.05,.02,plate,x,z,.01);const g=new T.Mesh(new T.SphereGeometry(.07,24,12,0,Math.PI*2,0,Math.PI/2),M({color:0xfff6e0,emissive:0xfff0cf,emissiveIntensity:.9}));g.rotation.x=Math.PI/2;add2(g,x,z,.02)}
   else if(kind==='hanger'){const x=lx(f.u);bx(.3,.012,.012,M({color:0xb8bcc0,metalness:.8,roughness:.3}),x,z,.06);bx(.03,.03,.06,plate,x-.15,z,.03);bx(.03,.03,.06,plate,x+.15,z,.03)}
   else if(kind==='rail'){const m=pale;if(f.v){const x=lx(f.u);const r=new T.Mesh(new T.CylinderGeometry(.017,.017,len,16),m);add2(r,x,z+len/2,.055);[0.08,1-.08].forEach(k=>bx(.03,.03,.055,plate,x,z+len*k,.0275))}
    else{const x0=lx(f.u),x1=lx(f.u+f.len);const cx=(x0+x1)/2;const r=new T.Mesh(new T.CylinderGeometry(.017,.017,len,16),m);r.rotation.z=Math.PI/2;add2(r,cx,z,.055);[.1,.9].forEach(k=>bx(.03,.03,.055,plate,x0+(x1-x0)*k,z,.0275))}}
   else if(kind==='rod'){const x0=lx(f.u),x1=lx(f.u+f.len);const cx=(x0+x1)/2;const r=new T.Mesh(new T.CylinderGeometry(.01,.01,Math.abs(x1-x0),12),mat.steel);r.rotation.z=Math.PI/2;add2(r,cx,z,.09);[x0,x1].forEach(x=>{const e=new T.Mesh(new T.SphereGeometry(.018,12,8),mat.steel);add2(e,x,z,.09)});bx(.02,.02,.09,mat.steel,x0+(x1-x0)*.08,z,.045);bx(.02,.02,.09,mat.steel,x0+(x1-x0)*.92,z,.045)}
   else if(kind==='indirect'){const x0=lx(f.u),x1=lx(f.u+f.len);const cx=(x0+x1)/2;bx(Math.abs(x1-x0),.07,.1,mat.white,cx,z,.05);bx(Math.abs(x1-x0)-.04,.012,.02,lit,cx,z+.036,.09)}
   else if(AREA_K.includes(kind)){const x0=lx(f.u),x1=lx(f.u+f.len);const cx=(x0+x1)/2,w_=Math.abs(x1-x0),cy=z+hg/2;
    if(kind==='niche'){/* へこみ風：枠＋奥の暗い面＋棚板 */const fr=.035;bx(w_,hg,.004,M({color:0x8d8a82,roughness:.9}),cx,cy,.002);bx(w_-2*fr,hg-2*fr,.003,M({color:0xb9b5aa,roughness:.9}),cx,cy,.006);bx(w_+.03,.03,.04,wood,cx,z-.01,.02);bx(w_+.03,.03,.04,wood,cx,z+hg+.01,.02);bx(.03,hg,.04,wood,cx-w_/2-.0,cy,.02);bx(.03,hg,.04,wood,cx+w_/2,cy,.02);bx(w_-.04,.014,.06,wood,cx,z+hg*.45,.03)}
    else if(kind==='board'){bx(w_,hg,.014,wood,cx,cy,.007)}
    else if(kind==='tile'){const t=M({map:X.tileW,roughness:.2,envMapIntensity:.9});X.tileW.repeat.set(w_/.3,hg/.3);bx(w_,hg,.012,t,cx,cy,.006)}
    else if(kind==='waist'){bx(w_,hg,.018,wood,cx,cy,.009);bx(w_,.025,.03,wood,cx,z+hg,.015)}
    else if(kind==='accent'){bx(w_,hg||(H0-z),.004,M({color:0x7b8794,map:X.cloth,roughness:.95}),cx,z+(hg||(H0-z))/2,.002)}
    else if(kind==='shikkui'){bx(w_,hg,.006,M({color:0xf3efe6,roughness:.98}),cx,cy,.003)}
    else if(kind==='counter'||kind==='cshelf'){const dep=kind==='counter'?.35:.25;bx(w_,.035,dep,wood,cx,z+hg-.018,dep/2);bx(.03,hg-.03,.03,pale,cx-w_/2+.1,z+(hg-.03)/2,.03);bx(.03,hg-.03,.03,pale,cx+w_/2-.1,z+(hg-.03)/2,.03)}
    else if(kind==='curtbox'){bx(w_,hg,.14,mat.white,cx,H0-hg/2,.07)}
    else return}
   else if(kind==='shelf'){const x0=lx(f.u),x1=lx(f.u+(f.len||900)),cx=(x0+x1)/2;const nb=f.n||3;for(let i=0;i<nb;i++)bx(Math.abs(x1-x0),.02,.3,wood,cx,z+i*.3,.15)}
   root.add(grp);
  });
  /* 造作の棚（収納の枕棚・中段） */
  (S.tenken||[]).forEach(t=>{if(t.k!=='makura'&&t.k!=='chudan')return;const w=mm(t.w),d=mm(t.d);const y=t.k==='makura'?1.85:.85;const b=new T.Mesh(new T.BoxGeometry(w,.025,d),M({map:X.wood,roughness:.5}));b.position.set(mm(t.x),FL+y,mm(t.y));b.castShadow=b.receiveShadow=true;root.add(b)});
 }
 const AREA_K=['demo','under','board','tile','niche','curtbox','shikkui','waist','counter','cshelf','accent'];
 fxBuild();
 /* 灯り・光 */
 const sun=new T.DirectionalLight(0xfff0dc,mode==='in'?2.6:3.4);sun.position.set(W*.5-9,10,D*.5+8);sun.target.position.set(W/2,0,D/2);sun.castShadow=true;sun.shadow.mapSize.set(opt.shadow||2048,opt.shadow||2048);sun.shadow.radius=5;sun.shadow.bias=-.0003;sun.shadow.normalBias=.02;Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:1,far:50});add(sun,sc);add(sun.target,sc);
 add(new T.HemisphereLight(0xdfe9f5,0x9a9588,mode==='in'?.5:.55),sc);
 if(mode==='in'){roomList().forEach(rm=>{const c=rm.ctr;if(!c)return;const d=new T.Mesh(new T.CylinderGeometry(.26,.26,.045,40),M({color:0xffffff,emissive:0xfff3d6,emissiveIntensity:1.6}));d.position.set(c[0],FL+H0-.03,c[1]);add(d);const ring=new T.Mesh(new T.CylinderGeometry(.285,.285,.02,40),M({color:0xe8e4da,roughness:.6}));ring.position.set(c[0],FL+H0-.012,c[1]);add(ring)})}
 if(mode!=='out'){[[W*.3,D*.72],[W*.7,D*.3],[W*.9,D*.2]].forEach(([x,z],k)=>{const l=new T.PointLight(0xfff0d8,k?2.2:5,12,1.8);l.position.set(x,FL+H-.3,z);add(l,sc)})}
 /* カメラ */
 const cam=new T.PerspectiveCamera(32,(opt.w||840)/(opt.h||450),.05,200);
 /* CAD-537：階段を段の形で描く（図面の階段と同じ形・段数。1段の高さ＝階高÷段数） */
 try{if(mode!=='out'&&S===__gS307()&&HB.__stairs537){const sm=M({color:0xb58a5c,roughness:.55});HB.__stairs537().forEach(sg=>{sg.boxes().forEach(q=>{const x0=mm(q.x0-OX477),x1=mm(q.x1-OX477),z0=mm(q.y0-OY477),z1=mm(q.y1-OY477);if(x1-x0<.005||z1-z0<.005)return;const o=box(x0,FL,z0,x1,FL+mm(q.top),z1,six(sm));add(o)})})}}catch(e){}
 /* CAD-529：③室内図・3Dで置いた物（コンセント・スイッチ・手すり・カウンターなど）を、壁の面に形で出す */
 try{if(mode!=='out'&&S===__gS307()&&(S.fx||[]).length&&typeof fxProj==='function'&&typeof FK!=='undefined'){const g5=fxProj(),rcs=new T.Raycaster(),hm=[];root.traverse(o=>{if(o.isMesh)hm.push(o)});
  const LT=/sconce|indirect|spot|pendant/;
  (S.fx||[]).forEach((f,ix565)=>{if(f.k==='accent'||!FK[f.k]||f.k==='demo')return;let w=null;try{w=fxWall(g5,f.w)}catch(e){}if(!w||!w.a)return;
   const kind=FK[f.k][1],isA=AREA.includes(f.k),uc=kind==='pt'?f.u:(f.v?f.u:f.u+(f.len||0)/2),zc=kind==='pt'?f.z:(isA?f.z+(f.hgt||0)/2:(f.v?f.z+(f.len||0)/2:f.z));
   const Px=w.a[0]+w.ux*uc,Py=w.a[1]+w.uy*uc;let nx=-w.uy,ny=w.ux;
   if(f.w>=100){if(f.sd===-1){nx=-nx;ny=-ny}}else{let ok=false;try{ok=!!roomAt(Px+nx*300,Py+ny*300)}catch(e){}if(!ok){nx=-nx;ny=-ny}}
   const X=mm(Px-OX477),Z=mm(Py-OY477),Y=FL+mm(zc);rcs.set(new T.Vector3(X+nx*.6,Y,Z+ny*.6),new T.Vector3(-nx,0,-ny));rcs.far=1.3;const h=rcs.intersectObjects(hm,false)[0];
   const sx=h?h.point.x:X,sz=h?h.point.z:Z;let gw,gh,col=0xffffff,dp=.012;
   if(kind==='pt'){gw=.072;gh=.118}else if(isA){gw=mm(f.len||600);gh=mm(f.hgt||600);col=f.k==='counter'||f.k==='cshelf'?0xb08a5a:f.k==='tile'?0xe8e4dc:f.k==='niche'?0xd8d2c4:0xcfc3a8;dp=f.k==='counter'||f.k==='cshelf'?.03:.008}else{gw=f.v?.035:mm(f.len||900);gh=f.v?mm(f.len||900):.035;col=f.k==='rod'?0x8f8f8f:0x9a7b55;dp=.04}
   if(LT.test(f.k))col=0xfff1b8;
   const o=new T.Mesh(new T.BoxGeometry(gw,gh,dp),M({color:col,roughness:.5,emissive:LT.test(f.k)?0x6b5a20:0x000000}));o.position.set(sx+nx*(dp/2+.003),Y,sz+ny*(dp/2+.003));o.rotation.y=Math.atan2(nx,ny);o.userData.fx565=ix565;add(o);
   if(kind==='pt'&&!LT.test(f.k)){const ins=new T.Mesh(new T.BoxGeometry(f.k==='switch'?.03:.022,f.k==='switch'?.05:.012,.004),M({color:0x555555,roughness:.6}));ins.position.set(sx+nx*(dp+.004),Y+(f.k==='outlet'?.02:0),sz+ny*(dp+.004));ins.rotation.y=o.rotation.y;ins.userData.fx565=ix565;add(ins);
    if(f.k==='outlet'){const i2=ins.clone();i2.position.y=Y-.02;add(i2)}}
  })}}catch(e){}
 let tgt=[W/2,FL+H*.5,D*.52];if(mode==='out'){cam.position.set(W*1.30,D*.95+1.4,D*2.45)}   /* CAD-558：初期の向きを妻（三角の壁）が見える側へ寄せる（回す操作・rotの意味は従来通り） */
 else if(mode==='in'){const RL=roomList();const rm=RL[Math.min(opt.room||0,RL.length-1)];cam.fov=rm.fov||66;cam.position.set(rm.cam[0],FL+1.5,rm.cam[1]);tgt=[rm.at[0],FL+1.05,rm.at[1]];
  /* CAD-297（同・取り込み3）：室内でも「回す」を効かせる。部屋の中心のまわりにカメラと注視点を90°ずつ回し、回した後は家の中へ寄せる */
  if(opt.rot){const a=opt.rot*Math.PI/2,cx=rm.ctr[0],cz=rm.ctr[1],rp=(x,z)=>{const dx=x-cx,dz=z-cz;return[cx+dx*Math.cos(a)-dz*Math.sin(a),cz+dx*Math.sin(a)+dz*Math.cos(a)]};const cp=rp(cam.position.x,cam.position.z),tp=rp(tgt[0],tgt[2]),IN=TH_O+.3;cam.position.x=Math.min(W-IN,Math.max(IN,cp[0]));cam.position.z=Math.min(D-IN,Math.max(IN,cp[1]));tgt=[Math.min(W-.2,Math.max(.2,tp[0])),tgt[1],Math.min(D-.2,Math.max(.2,tp[1]))]}}
 else{cam.fov=30;cam.position.set(W*.5,15.5,D*.5+9.0);tgt=[W/2,0,D*.5];root.remove(ceilG)}
 if(mode!=='in'&&opt.rot){const a=opt.rot*Math.PI/2,cx=W/2,cz=D/2,dx=cam.position.x-cx,dz=cam.position.z-cz;cam.position.x=cx+dx*Math.cos(a)-dz*Math.sin(a);cam.position.z=cz+dx*Math.sin(a)+dz*Math.cos(a)}
 cam.lookAt(...tgt);
 /* CAD-271 B1: 縦画面（canvas の縦横比が小さい）でも家全体が入るよう、家の外接球と
    実効画角（縦・横の小さい方）から必要な距離を求め、足りなければ視線方向のまま引く。
    横画面で今まで通り入っている時は位置を変えない。室内（in）は対象外。 */
 if(mode!=='in'&&!opt.cam){try{const bb=new T.Box3().setFromObject(root),ctr=bb.getCenter(new T.Vector3()),sz=bb.getSize(new T.Vector3()),R=.5*Math.hypot(sz.x,sz.y,sz.z)+Math.hypot(ctr.x-tgt[0],ctr.y-tgt[1],ctr.z-tgt[2]),vf=cam.fov*Math.PI/180,hf=2*Math.atan(Math.tan(vf/2)*cam.aspect),need=R/Math.sin(Math.min(vf,hf)/2)*1.03,dx=cam.position.x-tgt[0],dy=cam.position.y-tgt[1],dz=cam.position.z-tgt[2],cur=Math.hypot(dx,dy,dz);if(cur<need&&cur>0){const k=need/cur;cam.position.set(tgt[0]+dx*k,tgt[1]+dy*k,tgt[2]+dz*k);cam.lookAt(tgt[0],tgt[1],tgt[2]);}}catch(e){}}
 if(opt.cam){cam.fov=opt.cam.fov||50;cam.position.set(...opt.cam.p);cam.lookAt(...opt.cam.t)}
 cam.updateProjectionMatrix();
 /* CAD-303（同・取り込み2）：外壁の外面（+8cm）で全ての物を切る。屋根（ceilG）と地面（sc直下）は除く */
 try{const pl303=[new T.Plane(new T.Vector3(1,0,0),.08),new T.Plane(new T.Vector3(-1,0,0),W+.08),new T.Plane(new T.Vector3(0,0,1),.08),new T.Plane(new T.Vector3(0,0,-1),D+.08)];
  root.traverse(o=>{if(!o.isMesh)return;let p=o,ex=false;while(p){if(p===ceilG){ex=true;break}p=p.parent}if(ex)return;[].concat(o.material).forEach(m=>{if(m){m.clippingPlanes=pl303;m.clipShadows=true}})})}catch(e){}
 return {scene:sc,camera:cam,ceilG,root,rooms:roomList().map(r=>r.name),doors:doors546};
}
 function supported(S){try{const E=S.edges||[];return E.length>=4&&E.every(e=>/^[RLUD]$/.test(e.d)&&e.v>0)&&((S.floors||1)===1||((S.floors||1)===2&&Array.isArray(S.fl)&&S.fl.length>1))&&S.mode!=='rf'&&E[0].v>0&&E[1].v>0}catch(e){return false}}
 /* render: canvasに描く。ハンドル {rotate(n), view(v), dispose(), ms} を返す。静止画（動かす時だけ再描画）なので軽い。 */
 function render(canvas,S,o){o=o||{};const T=o.THREE||window.THREE;if(!T||!supported(S))return null;
  const w=canvas.clientWidth||canvas.width,h=canvas.clientHeight||canvas.height;
  const r=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});r.localClippingEnabled=true;/* CAD-303：取り込み2の clippingPlanes を効かせる */r.setPixelRatio(Math.min(window.devicePixelRatio||1,o.maxDpr||2));r.setSize(w,h,false);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.95;r.outputColorSpace=T.SRGBColorSpace;
  const st={view:o.view||'out',rot:o.rot||0,room:o.room||0,obj:null,ms:0,fp:o.fp||null,fl:(o.fl!=null?o.fl:null)};if(st.view==='in'&&!st.fp)restore541();/* CAD-529：置いた物で描き直す時も、立っている所と向きを引き継ぐ */
  /* CAD-526：始めの立ち位置は、部屋の角から部屋の反対の角を向く（いちばん広く見える向き）。狭い部屋は真ん中から、長い方を向いて広角 */
  function startFp525(){
   if(S!==__gS307()||typeof roomsCalc!=='function'||typeof bbox!=='function')return null;const nm=(st.obj.rooms||[])[st.room];if(!nm)return null;
   const RC=roomsCalc(),B=bbox(),rm=(RC.rooms||[]).find(q=>{let n='';try{n=roomNm(q)||''}catch(e){}const n2=String(nm).replace(/（[^）]*）\s*$/,'').trim();return n===nm||q.label===nm||n===n2||q.label===n2});if(!rm||!rm.cells.length)return null;/* CAD-549：「LDK（15帖）」のように帖数が付いた名前でも部屋を見つける */
   const sts=(st.stUp||[]).concat(st.stDn||[]),onSt=k=>{if(!sts.length)return false;const i=k%RC.NX,j=(k-i)/RC.NX,X=RC.b.x0+(i+.5)*RC.st,Y=RC.b.y0+(j+.5)*RC.st;return sts.some(g=>[[0,0],[-450,0],[450,0],[0,-450],[0,450]].some(d=>g.heightAt(X+d[0],Y+d[1])!=null))};/* CAD-549：始めの立ち位置は階段の上・すぐ横を避ける */
   const ok548=rm.cells.filter(k=>{try{return !onSt(k)}catch(e){return true}}),xs=ok548.map(k=>k%RC.NX),ys=ok548.map(k=>(k-k%RC.NX)/RC.NX),cs=new Set(ok548);if(!cs.size)return null;
   const X0=Math.min(...xs),X1=Math.max(...xs),Y0=Math.min(...ys),Y1=Math.max(...ys),toM=(i,j)=>[(RC.b.x0+(i+.5)*RC.st-B.x0)/1000,(RC.b.y0+(j+.5)*RC.st-B.y0)/1000];
   const cx=(RC.b.x0+(X0+X1+1)/2*RC.st-B.x0)/1000,cz=(RC.b.y0+(Y0+Y1+1)/2*RC.st-B.y0)/1000,wM=(X1-X0+1)*RC.st/1000,dM=(Y1-Y0+1)*RC.st/1000,y=st.obj.camera.position.y;
   if(Math.min(wM,dM)<1.8){const yaw=wM>=dM?Math.PI/2:0;return{x:cx-(wM>=dM?wM*.3:0),y,z:cz+(wM>=dM?0:dM*.3),yaw,p:-.12,fov:100,own:1}}
   const ins=Math.max(1,Math.round(350/RC.st));let best=null;
   [[X0,Y0,1,1],[X1,Y0,-1,1],[X0,Y1,1,-1],[X1,Y1,-1,-1]].forEach(c=>{let i=c[0]+c[2]*ins,j=c[1]+c[3]*ins;for(let n=0;n<60&&!cs.has(j*RC.NX+i);n++){i+=c[2];j+=c[3]}if(!cs.has(j*RC.NX+i))return;const p=toM(i,j),dd=Math.hypot(p[0]-cx,p[1]-cz);if(!best||dd>best.d)best={p,d:dd}});
   if(!best)return null;const dx=cx-best.p[0],dz=cz-best.p[1];return{x:best.p[0],y,z:best.p[1],yaw:Math.atan2(dx,-dz),p:-.08,fov:90,own:1}}
  /* CAD-526：室内は「その場に立って見回す・歩く」カメラ（st.fp）。見回す・歩くは作り直さず、カメラだけ動かして描き直す */
  /* CAD-541：室内の最後にいた所（階・部屋・図面の位置・向き）を覚えて、画面を変えても・開き直してもそこから始める */
  function sig541(){try{return (S.edges||[]).map(e=>e.d+e.v).join(',')+'|'+((S.fl||[]).length)}catch(e){return ''}}
  let sv541=0;function save541(){const f=st.fp;if(!f||st.view!=='in'||!st.org)return;const now=Date.now();if(now-sv541<400)return;sv541=now;try{localStorage.setItem('h3dpos541',JSON.stringify({sig:sig541(),view:'in',fl:st.vf||0,room:st.room,X:f.x*1000+st.org[0],Y:f.z*1000+st.org[1],yaw:f.yaw,p:f.p,fov:f.fov}))}catch(e){}}
  function restore541(){try{const v=JSON.parse(localStorage.getItem('h3dpos541')||'null');if(!v||v.sig!==sig541()||!isFinite(v.X))return false;const multi=Array.isArray(S.fl)&&S.fl.length>1;st.fl=multi?(v.fl||0):null;st.room=v.room||0;st.fp=null;st.fpNext={X:v.X,Y:v.Y,yaw:v.yaw||0,p:v.p||0,fov:v.fov||90};return true}catch(e){return false}}
  function camFp(){const c=st.obj&&st.obj.camera,f=st.fp;if(!c||!f)return;c.position.set(f.x,f.y,f.z);const cp=Math.cos(f.p);c.lookAt(f.x+Math.sin(f.yaw)*cp,f.y+Math.sin(f.p),f.z-Math.cos(f.yaw)*cp);c.fov=f.fov;c.updateProjectionMatrix();r.render(st.obj.scene,c);save541();kick546()}
  /* CAD-546（Opus）：扉は近づくと自然に開き、離れると閉まる（開き戸は向こう側へ押して開く、引戸は横にすべる）。動いている間だけ描き直す */
  let raf546=0,dead546=false;
  function anim546(){raf546=0;if(dead546||st.view!=='in'||!st.obj||!st.fp)return;const ds=st.obj.doors||[];if(!ds.length)return;
   const cp=new T.Vector3(st.fp.x,st.fp.y,st.fp.z),wp=new T.Vector3();let ch=false,mv=false;
   ds.forEach(d=>{try{d.g.getWorldPosition(wp);const tgt=Math.hypot(wp.x-cp.x,wp.z-cp.z)<1.4?1:0;
    if((d.k==='sw'||d.k==='fo')&&tgt&&d.a<.01){const lc=d.g.worldToLocal(cp.clone());d.sg=lc.z>=0?1:-1}
    let na=d.a+(tgt-d.a)*.12;if(Math.abs(tgt-na)<.006)na=tgt;if(na!==d.a){d.a=na;ch=true;if(na!==tgt)mv=true}
    if(d.k==='sw')d.o.rotation.y=(d.fix||d.sg||1)*d.a*1.45;else if(d.k==='fo'){const th=d.a*1.3;d.o.forEach(([P,Q,sd])=>{P.rotation.y=-(d.sg||1)*sd*th;Q.rotation.y=2*(d.sg||1)*sd*th})}else{d.o.position.x=d.x0+d.dx*d.a;if(d.o2)d.o2.position.x=d.x2+d.dx*d.a}}catch(e){}});
   if(ch)r.render(st.obj.scene,st.obj.camera);if(mv)raf546=requestAnimationFrame(anim546)}
  function kick546(){if(!raf546&&!dead546)raf546=requestAnimationFrame(anim546)}
  /* CAD-535（Opus）：室内で今開いていない階（2階など）を見る時は、その階のデータを一時的に今の場所へ入れ、平屋として組み立ててすぐ戻す（保存・画面は触らない） */
  function org538(){try{const b=bbox();return[b.x0,b.y0]}catch(e){return[0,0]}}
  /* CAD-541（Opus）：室内は、2階建てなら今開いている階も含めて必ず「その階だけ」を平屋として組み立てる（1階を見ているのに2階の高さ＝屋根の上から始まる不具合の修正）。
     階段は「その階から上がる階段」（stUp）と「下の階から上がってくる階段」（stDn）を、どの階を開いていても各階のデータから取る */
  function stairsOf541(i){try{const ts=i===(S.fi||0)?(S.tenken||[]):((S.fl[i]&&S.fl[i].snap&&S.fl[i].snap.tenken)||[]);return ts.filter(o=>o&&o.k==='stair').map(o=>HB.__stairGeo537(o)).filter(Boolean)}catch(e){return[]}}
  function buildFl(){const multi=Array.isArray(S.fl)&&S.fl.length>1,fi=S.fi||0,k=(st.fl!=null&&multi)?st.fl:fi;st.vf=k;st.start525=null;st.swapped=false;
   st.stUp=st.view==='in'?stairsOf541(k):[];st.stDn=(st.view==='in'&&k>0)?stairsOf541(k-1):[];
   if(st.view!=='in'||!multi||(k!==fi&&!(S.fl[k]&&S.fl[k].snap))||typeof flSnap!=='function'||typeof flLoad!=='function'){st.org=org538();return build(S,T,{mode:st.view,renderer:r,w,h,rot:st.rot,room:st.room,shadow:o.shadow})}
   const cur=flSnap(),kfi=S.fi,kfl=S.fl,kfs=S.floors,tg=JSON.parse(JSON.stringify(k===fi?cur:S.fl[k].snap));let ob=null;
   try{flLoad(tg);S.fl=[{name:'',snap:null}];S.fi=0;S.floors=1;st.org=org538();ob=build(S,T,{mode:'in',renderer:r,w,h,rot:st.rot,room:st.room,shadow:o.shadow});st.swapped=true;
    const keep=st.obj;st.obj=ob;try{st.start525=startFp525()}catch(e){}st.obj=keep}finally{flLoad(cur);S.fl=kfl;S.fi=kfi;S.floors=kfs}
   /* CAD-539：上の階は、下の階の階段の所に吹き抜け（暗い四角）を描き、地面を階の高さぶん下げる（窓の外が2階の高さに見える） */
   try{const up=k;if(up>0&&ob){const dh=up*(typeof kaidaka1208==="function"?kaidaka1208():((S.ch||2400)+(S.dosa||240)))/1000;ob.scene.traverse(x=>{if(x.userData&&x.userData.gnd538)x.position.y=-dh});
     (st.stDn||[]).forEach(g=>{const xs=g.corners.map(p=>(p[0]-st.org[0])/1000),zs=g.corners.map(p=>(p[1]-st.org[1])/1000),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
      const pl=new T.Mesh(new T.PlaneGeometry(x1-x0,z1-z0),new T.MeshBasicMaterial({color:0x2a2620}));pl.rotation.x=-Math.PI/2;pl.position.set((x0+x1)/2,.45+.025,(z0+z1)/2);ob.root.add(pl);
      try{const sm=new T.MeshStandardMaterial({color:0xb58a5c,roughness:.55});g.boxes().forEach(q=>{const bx0=(q.x0-st.org[0])/1000,bx1=(q.x1-st.org[0])/1000,bz0=(q.y0-st.org[1])/1000,bz1=(q.y1-st.org[1])/1000,y0=.45-g.kh/1000,y1=y0+q.top/1000;if(bx1-bx0<.005||bz1-bz0<.005)return;const bg=new T.BoxGeometry(bx1-bx0,y1-y0,bz1-bz0);const mb=new T.Mesh(bg,sm);mb.position.set((bx0+bx1)/2,(y0+y1)/2,(bz0+bz1)/2);ob.root.add(mb)})}catch(e){}
      const rm=new T.MeshStandardMaterial({color:0x8a6a48,roughness:.5});[[x0,z0,x1,z0],[x1,z0,x1,z1],[x0,z1,x1,z1],[x0,z0,x0,z1]].forEach(e=>{const L=Math.hypot(e[2]-e[0],e[3]-e[1]);if(L<.05)return;const bar=new T.Mesh(new T.BoxGeometry(e[0]===e[2]?.04:L,.04,e[0]===e[2]?L:.04),rm);bar.position.set((e[0]+e[2])/2,.45+.85,(e[1]+e[3])/2);ob.root.add(bar)})})}}catch(e){}
   return ob}
  /* CAD-539（Opus）：階段の上では目の高さを段に合わせる。上りきったら上の階へ、上の階で階段を2段下りたら下の階へ切り替える */
  function follow538(noSw){const f=st.fp;if(!f||st.view!=='in'||!st.org)return false;const vf=st.vf||0,X=f.x*1000+st.org[0],Y=f.z*1000+st.org[1];
   const hitOf=a=>{let r0=null;(a||[]).some(g=>{const hh=g.heightAt(X,Y);if(hh!=null){r0={g,h:hh};return true}return false});return r0};
   const up=hitOf(st.stUp),dn=up?null:hitOf(st.stDn),e0=st.eye0||f.y,th=(S.ch||2400)-1500-120;   /* 目が下の階の天井に届く段の高さ（mm）で階を切り替える */
   const go=(k2)=>{st.fl=k2;st.fpNext={X,Y,yaw:f.yaw,p:f.p,fov:f.fov};draw();try{window.__h3dFloorChanged538&&window.__h3dFloorChanged538()}catch(e){}return true};
   const has=(k2)=>Array.isArray(S.fl)&&S.fl[k2]&&(S.fl[k2].snap||k2===(S.fi||0));
   if(up){if(!noSw&&up.h>th&&has(vf+1))return go(vf+1);f.y=Math.min(e0+up.h/1000,e0+(th+60)/1000)}/* CAD-549：天井より上（屋根の上）には出さない */
   else if(dn){if(!noSw&&dn.h<th-dn.g.rise&&has(vf-1))return go(vf-1);f.y=e0+(dn.h-dn.g.kh)/1000}
   else f.y=e0;
   save541();return false}
  function draw(){const t0=performance.now();if(st.obj)disposeScene(st.obj.scene);st.obj=buildFl();
   if(st.view==='in'){try{const c=st.obj.camera;st.eye0=c.position.y;if(st.fpNext){const n=st.fpNext;st.fpNext=null;st.fpFromSw548=true;st.fp={x:(n.X-st.org[0])/1000,y:st.eye0,z:(n.Y-st.org[1])/1000,yaw:n.yaw,p:n.p,fov:n.fov,own:1}}if(!st.fp){const d=new T.Vector3();c.getWorldDirection(d);st.fp={x:c.position.x,y:c.position.y,z:c.position.z,yaw:Math.atan2(d.x,-d.z),p:Math.asin(Math.max(-1,Math.min(1,d.y))),fov:Math.max(c.fov,90)};if(!st.fp.own){try{st.fp=(st.swapped?st.start525:startFp525())||st.fp}catch(e){}}
    /* CAD-549：始めの立ち位置が階段の上なら、階段の外へ出してから始める（屋根の上・段の途中から始まらない） */
    if(st.fp&&!st.fpFromSw548){try{const f=st.fp,O=st.org,sts=(st.stUp||[]).concat(st.stDn||[]);const on=(x,z)=>sts.find(g=>g.heightAt(x*1000+O[0],z*1000+O[1])!=null);let g0=on(f.x,f.z);
     if(g0){const cx=(g0.corners[0][0]+g0.corners[2][0])/2,cy=(g0.corners[0][1]+g0.corners[2][1])/2;let dx=f.x*1000+O[0]-cx,dy=f.z*1000+O[1]-cy,L=Math.hypot(dx,dy);if(L<1){dx=1;dy=0;L=1}dx/=L;dy/=L;
      for(let n=1;n<=30&&on(f.x,f.z);n++){f.x+=dx*.15;f.z+=dy*.15}f.yaw=Math.atan2(-dx,dy);}}catch(e){}}st.fpFromSw548=false;}const bb=new T.Box3();st.obj.root.traverse(o=>{if(o.isMesh&&!under557(o,st.obj.ceilG))bb.expandByObject(o)});if(bb.isEmpty())bb.setFromObject(st.obj.root);st.bb=[bb.min.x+.25,bb.max.x-.25,bb.min.z+.25,bb.max.z-.25];follow538(true);camFp()}catch(e){r.render(st.obj.scene,st.obj.camera)}}
   else r.render(st.obj.scene,st.obj.camera);st.ms=performance.now()-t0}
  window.__h3dRedraw525=()=>{try{draw()}catch(e){}};
  function disposeScene(sc){sc.traverse(x=>{if(x.geometry)x.geometry.dispose();if(x.material){[].concat(x.material).forEach(m=>{m.map&&m.map.dispose();m.dispose()})}})}
  draw();
  /* CAD-566：室内で歩く時、壁・窓・家具を通り抜けない（外に突き出さない）。扉（開く物）は通れる。壁から30cmは離れて立つ */
  function under557(o,p){while(o){if(o===p)return true;o=o.parent}return false}
  function sol557(){const ob=st.obj;if(!ob)return[];if(st.solFor===ob)return st.sol;const ex=new Set();(ob.doors||[]).forEach(d=>d.g.traverse(o=>ex.add(o)));const a=[];ob.root.traverse(o=>{if(o.isMesh&&!ex.has(o)&&!under557(o,ob.ceilG))a.push(o)});st.sol=a;st.solFor=ob;return a}
  const R557=.3;
  function free557(q,dx,dz){const L=Math.hypot(dx,dz);if(L<1e-6)return true;const rc=new T.Raycaster(),dir=new T.Vector3(dx/L,0,dz/L),a=sol557();rc.far=L+R557;for(const hy of[q.y,q.y-.7]){rc.set(new T.Vector3(q.x,hy,q.z),dir);if(rc.intersectObjects(a,false).length)return false}return true}
  function push557(q){const a=sol557(),rc=new T.Raycaster();rc.far=R557;[[1,0],[-1,0],[0,1],[0,-1]].forEach(([ux,uz])=>{for(const hy of[q.y,q.y-.7]){rc.set(new T.Vector3(q.x,hy,q.z),new T.Vector3(ux,0,uz));const h=rc.intersectObjects(a,false)[0];if(h){const k=R557-h.distance;q.x-=ux*k;q.z-=uz*k;break}}})}
  function go557(q,x1,z1){try{const dx=x1-q.x,dz=z1-q.z;if(free557(q,dx,dz)){q.x=x1;q.z=z1}else if(free557(q,dx,0))q.x=x1;else if(free557(q,0,dz))q.z=z1;push557(q)}catch(e){q.x=x1;q.z=z1}}
  return {get ms(){return st.ms},rotate(n){if(st.view==='in'&&st.fp){st.fp.yaw+=(n||1)*Math.PI/2;camFp();return}st.rot=((st.rot+(n||1))%4+4)%4;draw()},view(v){st.view=v;st.fp=null;if(v==='in')restore541();draw()},rooms(){return st.obj?st.obj.rooms:[]},room(i){st.room=i;st.view='in';st.fp=null;draw()},
   look(dy,dp){if(!st.fp)return;st.fp.yaw+=dy;st.fp.p=Math.max(-1.2,Math.min(1.2,st.fp.p+dp));camFp()},
   move(f,sd){const q=st.fp;if(!q)return;go557(q,q.x+f*Math.sin(q.yaw)+sd*Math.cos(q.yaw),q.z-f*Math.cos(q.yaw)+sd*Math.sin(q.yaw));if(st.bb){q.x=Math.max(st.bb[0],Math.min(st.bb[1],q.x));q.z=Math.max(st.bb[2],Math.min(st.bb[3],q.z))}if(follow538())return;camFp()},
   zoom(k){if(!st.fp)return;st.fp.fov=Math.max(40,Math.min(110,st.fp.fov*k));camFp()},
   obj565(nx,ny){if(!st.fp||!st.obj)return null;const c=st.obj.camera,rc=new T.Raycaster(),hm=[];st.obj.root.traverse(o=>{if(o.isMesh)hm.push(o)});rc.setFromCamera(new T.Vector2(nx,ny),c);const h=rc.intersectObjects(hm,false)[0];if(!h)return null;let o=h.object,r=null;while(o){if(o.userData&&o.userData.fx565!=null){r={t:'fx',i:o.userData.fx565};break}if(o.userData&&o.userData.sa565!=null){r=o.userData.sa565>=0?{t:'sa',i:o.userData.sa565}:{other:1};break}o=o.parent}if(r&&st.vf!=null&&st.vf!==(S.fi||0))r={other:1};return r},
   hit(nx,ny){if(!st.fp||!st.obj)return null;const c=st.obj.camera,rc=new T.Raycaster(),hm=[];st.obj.root.traverse(o=>{if(o.isMesh)hm.push(o)});rc.setFromCamera(new T.Vector2(nx,ny),c);const h=rc.intersectObjects(hm,false)[0];return h?{p:[h.point.x,h.point.y,h.point.z],fy:st.fp.y-1.5}:null},
   pick(nx,ny){if(!st.fp||!st.obj)return null;const c=st.obj.camera,rc=new T.Raycaster();rc.setFromCamera(new T.Vector2(nx,ny),c);const o=rc.ray.origin,d=rc.ray.direction;if(d.y>-.03)return null;const t=(st.fp.y-1.5-o.y)/d.y;return[o.x+d.x*t,o.z+d.z*t]},
   setPos(x,z){const q=st.fp;if(!q)return;go557(q,x,z);if(st.bb){q.x=Math.max(st.bb[0],Math.min(st.bb[1],q.x));q.z=Math.max(st.bb[2],Math.min(st.bb[3],q.z))}if(follow538())return;camFp()},
   floor(k){st.fl=k;st.room=0;st.fp=null;st.view='in';draw()},get floorIdx(){return st.fl!=null?st.fl:(S.fi||0)},get org(){return st.org},doors(){const v=new T.Vector3();return(st.obj&&st.obj.doors||[]).map(d=>{d.g.getWorldPosition(v);const n=d.g.localToWorld(new T.Vector3(0,0,1)).sub(v);return[d.k,+v.x.toFixed(2),+v.z.toFixed(2),+d.a.toFixed(2),+n.x.toFixed(2),+n.z.toFixed(2)]})},floors(){return Array.isArray(S.fl)?S.fl.map(f=>f.name):[]},
   get fp(){return st.fp},dispose(){dead546=true;if(window.__h3dRedraw525)window.__h3dRedraw525=null;if(st.obj)disposeScene(st.obj.scene);r.dispose()}};}
 window.House3D={build,render,supported};
})();

