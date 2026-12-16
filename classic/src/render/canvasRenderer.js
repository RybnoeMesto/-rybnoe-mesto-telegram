import {drawWaterScene} from "./waterSceneRenderer.js";
import {drawTackle} from "./tackleRenderer.js";
export function createCanvasRenderer(canvas,store){
  const c=canvas.getContext("2d");let time=0;
  return{render(dt){
    time+=dt;
    const f=store.getState().fishing;
    drawWaterScene(c,canvas.width,canvas.height,time);
    if(f.phase!=="IDLE"){
      const x=f.castPoint.x*canvas.width,y=f.castPoint.y*canvas.height;
      c.fillStyle="#f5f2d9aa";c.beginPath();c.arc(x,y,13+Math.sin(time*3)*3,0,Math.PI*2);c.fill();
      if(f.phase==="CASTING"){c.strokeStyle="#dce9dd88";c.lineWidth=3;c.beginPath();c.arc(x,y,(time*65)%45,0,Math.PI*2);c.stroke()}
    }
    drawTackle(c,canvas.width,canvas.height,f,time);
  }};
}