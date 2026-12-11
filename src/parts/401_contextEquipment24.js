
HB.__contextEquip24=(key,at)=>{
  HB.__setStep399("put");
  HB.__partDrawOff?.(true);
  HB.__put=null;
  HB.__putAt=at;
  const count=(S.tenken || []).length;
  try { addTenken(key); } finally { HB.__putAt=null; }
  if ((S.tenken || []).length>count){
    const item=S.tenken[S.tenken.length-1];
    item.meetingPending=true;
    save();
    drawPlan();
  }
};
document.addEventListener("click",event=>{
  if(event.target.closest(".steps,#oak556,#planBar")) closePlaceActions24();
},true);
