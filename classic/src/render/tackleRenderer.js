export function drawTackle(c,w,h,f,t){
  const phase=f.phase,active=["PRE_BITE","BITE","REELING"].includes(phase);
  const fx=(f.float?.x??.68)*w;
  let fy=(f.float?.y??.62)*h;
  let drift=0;
  if(phase==="WAITING")fy+=Math.sin(t*2.2)*2.5;
  if(phase==="PRE_BITE")fy+=Math.sin((f.phaseTime||0)*18)*5+4;
  if(phase==="BITE"){fy+=Math.min(24,10+(1.8-(f.biteWindow||0))*18);drift=Math.sin(t*17)*9}
  if(phase==="REELING"&&f.surgeActive){fy+=Math.sin(t*24)*8;drift=Math.sin(t*20)*12}
  const x=w*.83,y=h*.98,baseX=w*.64,baseY=h*.57;
  const load=Math.max(0,(f.tension||0)/100);
  const tipX=baseX-load*w*.035+(f.surgeActive?-w*.012:0);
  const tipY=baseY-load*h*.08;
  c.lineCap="round";
  c.strokeStyle="#3d2b1d";c.lineWidth=23;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(w*.76,h*.76,tipX,tipY);c.stroke();
  c.strokeStyle="#a77b45";c.lineWidth=12;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(w*.76-load*w*.025,h*.76-load*h*.03,tipX,tipY);c.stroke();
  if(active||phase==="WAITING"){
    c.save();
    c.strokeStyle=phase==="REELING"?"#f4e7c8":"#eee4cf";c.lineWidth=phase==="REELING"?2.2:1.5;
    c.beginPath();c.moveTo(tipX,tipY);
    if(phase==="REELING"&&load<.12){c.quadraticCurveTo((tipX+fx)/2,(tipY+fy)/2+10,fx+drift,fy)}
    else if(phase==="WAITING"||phase==="PRE_BITE"){c.quadraticCurveTo((tipX+fx)/2,(tipY+fy)/2+18,fx+drift,fy)}
    else c.lineTo(fx+drift,fy);
    c.stroke();
    c.restore();
    c.fillStyle="#f4f0df";c.beginPath();c.ellipse(fx+drift,fy,7,17,0,0,Math.PI*2);c.fill();
    c.fillStyle="#c84d3e";c.fillRect(fx+drift-5,fy-16,10,9);
    const ripple=phase==="WAITING"||phase==="PRE_BITE"||phase==="BITE"||f.surgeActive;
    if(ripple){
      const pulse=(t*38)%42;
      c.strokeStyle=phase==="BITE"||f.surgeActive?"#f0e5c988":"#d5e7d077";c.lineWidth=2;
      for(let i=0;i<2;i++){c.beginPath();c.ellipse(fx+drift,fy+13,pulse+i*15,4+pulse*.08,0,0,Math.PI*2);c.stroke()}
    }
    if(phase==="BITE"||f.surgeActive){c.fillStyle="#ffffff55";c.beginPath();c.arc(fx+drift,fy-22,3+Math.sin(t*22)*2,0,Math.PI*2);c.fill()}
  }
}