export function bindInput(canvas,store,m){
  const $=id=>document.getElementById(id),button=$("action");
  let pointerDown=false;
  canvas.addEventListener("pointerdown",e=>{
    if(e.pointerType==="mouse"&&e.button!==0)return;
    if(store.getState().fishing.phase!=="IDLE")return;
    const r=canvas.getBoundingClientRect();
    m.cast({x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height});
  });
  button.addEventListener("pointerdown",e=>{
    const phase=store.getState().fishing.phase;
    if(phase==="IDLE"){
      e.preventDefault();m.cast({x:.68,y:.62});
    }else if(phase==="REELING"){
      e.preventDefault();pointerDown=true;
      try{button.setPointerCapture(e.pointerId)}catch{}
      m.setHold(true);
    }else if(phase==="PRE_BITE"||phase==="BITE"){
      e.preventDefault();m.hook();
    }
  });
  const release=()=>{if(pointerDown){pointerDown=false;m.setHold(false)}};
  ["pointerup","pointercancel","lostpointercapture"].forEach(type=>button.addEventListener(type,release));
  window.addEventListener("blur",release);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)release()});
  window.addEventListener("keydown",e=>{
    if(e.code==="Space"&&!e.repeat){e.preventDefault();m.hook();if(store.getState().fishing.phase==="REELING")m.setHold(true)}
  });
  window.addEventListener("keyup",e=>{if(e.code==="Space")m.setHold(false)});
  $("depth").addEventListener("change",e=>{if(store.getState().fishing.phase==="IDLE")store.setState(s=>({...s,depth:Number(e.target.value)}))});
  $("bait").addEventListener("change",e=>{if(store.getState().fishing.phase==="IDLE")store.setState(s=>({...s,baitId:e.target.value}))});
}