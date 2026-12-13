export class FishingScene {
  constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext("2d");this.width=0;this.height=0;this.dpr=1;this.time=0;this.state="idle";this.bend=0;this.lineVisible=false;this.floatVisible=false;this.floatDip=0;this.resize();window.addEventListener("resize",()=>this.resize());}
  resize(){this.width=window.innerWidth;this.height=window.innerHeight;this.dpr=Math.min(window.devicePixelRatio||1,2);this.canvas.width=Math.round(this.width*this.dpr);this.canvas.height=Math.round(this.height*this.dpr);this.canvas.style.width=this.width+"px";this.canvas.style.height=this.height+"px";this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0);}
  setState(state){this.state=state;this.lineVisible=["waiting","bite","reeling"].includes(state);this.floatVisible=["waiting","bite"].includes(state);}
  update(dt,time){this.time=time;const target=this.state==="reeling"?.95:this.state==="bite"?.55:0;this.bend+=(target-this.bend)*Math.min(1,dt*3.2);this.floatDip=this.state==="bite"?(Math.sin(time/82)*.5+.5):0;}
  draw(){const c=this.ctx,w=this.width,h=this.height;c.clearRect(0,0,w,h);this.drawWaterLight();this.drawRod();if(this.floatVisible)this.drawFloat();}
  drawWaterLight(){const c=this.ctx,w=this.width,h=this.height;c.save();c.globalAlpha=.12;for(let i=0;i<9;i++){const x=(i*137+this.time*.018)%(w+100)-50;const y=h*(.58+(i%5)*.055);c.strokeStyle="#e5e2bd";c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+18,y-2,x+45,y);c.stroke();}c.restore();}
  drawRod(){const c=this.ctx,w=this.width,h=this.height;const sx=w*.105,sy=h*.93,gripX=sx+w*.045,gripY=sy-h*.12,tipX=w*.46,tipY=h*(.54+this.bend*.105);c.save();c.lineCap="round";c.lineJoin="round";
    // Handle and cork grip
    c.strokeStyle="#352b20";c.lineWidth=Math.max(7,w*.012);c.beginPath();c.moveTo(sx,sy);c.lineTo(gripX,gripY);c.stroke();
    c.strokeStyle="#a57a4c";c.lineWidth=Math.max(4,w*.007);c.beginPath();c.moveTo(sx+w*.012,sy-h*.035);c.lineTo(gripX-w*.002,gripY+h*.012);c.stroke();
    // Reel seat and spool
    const rx=gripX+w*.018,ry=gripY-h*.014;c.strokeStyle="#b08b53";c.lineWidth=3;c.beginPath();c.moveTo(rx,ry);c.lineTo(rx+w*.018,ry+h*.032);c.stroke();c.fillStyle="#b38c51";c.beginPath();c.ellipse(rx+w*.018,ry+h*.037,w*.019,h*.014,-.25,0,Math.PI*2);c.fill();c.fillStyle="#243a35";c.beginPath();c.ellipse(rx+w*.018,ry+h*.037,w*.011,h*.008,-.25,0,Math.PI*2);c.fill();c.strokeStyle="#d6bd8c";c.lineWidth=1.4;c.beginPath();c.moveTo(rx+w*.018,ry+h*.037);c.lineTo(rx+w*.035,ry+h*.052);c.stroke();
    // Tapered blank, gently curved when a fish is on
    const grad=c.createLinearGradient(sx,sy,tipX,tipY);grad.addColorStop(0,"#65452e");grad.addColorStop(.45,"#b78d58");grad.addColorStop(1,"#ead2a0");c.strokeStyle=grad;c.lineWidth=Math.max(2,w*.0035);c.beginPath();c.moveTo(gripX,gripY);c.bezierCurveTo(w*.22,h*.78,w*.31,h*(.65+this.bend*.06),tipX,tipY);c.stroke();
    // Fine line, connected from the tip to the float
    if(this.lineVisible){const fx=w*.68,fy=h*(.585+this.floatDip*.035);c.strokeStyle="rgba(247,239,207,.9)";c.lineWidth=1;c.beginPath();c.moveTo(tipX,tipY);c.bezierCurveTo(w*.53,h*(.49+this.bend*.045),w*.61,h*(.54+this.bend*.035),fx,fy);c.stroke();}
    c.restore();}
  drawFloat(){const c=this.ctx,x=this.width*.68,y=this.height*(.585+this.floatDip*.035);c.save();
    const pulse=(Math.sin(this.time/360)+1)/2;
    c.globalAlpha=.12+.12*pulse;c.strokeStyle="#e8e4c9";c.lineWidth=1;c.beginPath();c.ellipse(x,y+7,8+pulse*5,2+pulse,0,0,Math.PI*2);c.stroke();c.globalAlpha=1;
    c.shadowColor="#071a18";c.shadowBlur=6;c.fillStyle="#e8dfc6";c.beginPath();c.moveTo(x,y-8);c.quadraticCurveTo(x+3.5,y-3,x+3,y+5);c.quadraticCurveTo(x+2,y+11,x,y+12);c.quadraticCurveTo(x-2,y+11,x-3,y+5);c.quadraticCurveTo(x-3.5,y-3,x,y-8);c.fill();
    c.shadowBlur=0;c.fillStyle="#c84c3b";c.beginPath();c.moveTo(x,y-10);c.quadraticCurveTo(x+2.4,y-7,x+2,y-3);c.lineTo(x-2,y-3);c.quadraticCurveTo(x-2.4,y-7,x,y-10);c.fill();
    c.strokeStyle="#f4e7c9";c.lineWidth=1;c.beginPath();c.moveTo(x,y+11);c.lineTo(x,y+15);c.stroke();c.restore();}
}
