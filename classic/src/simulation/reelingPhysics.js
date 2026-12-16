import {BALANCE} from "../data/balance.js";
import {clamp} from "../utils/math.js";

export function stepReeling(f,dt,fish){
  const strength=clamp(fish.pullStrength??fish.resistance??.5,0,1);
  let surgeTimer=f.surgeTimer??(BALANCE.surgeIntervalMin+(1-strength)*BALANCE.surgeIntervalMax);
  let surgeRemaining=f.surgeRemaining??0;
  let surgeActive=surgeRemaining>0;
  if(surgeActive){
    surgeRemaining=Math.max(0,surgeRemaining-dt);
    if(surgeRemaining===0){
      surgeActive=false;
      surgeTimer=BALANCE.surgeIntervalMin+(1-strength)*(BALANCE.surgeIntervalMax-BALANCE.surgeIntervalMin);
    }
  }else{
    surgeTimer-=dt;
    if(surgeTimer<=0){
      surgeActive=true;
      surgeRemaining=BALANCE.surgeDuration*(.8+strength*.45);
    }
  }
  const pull=f.hold?BALANCE.progressRate*(1-strength*.24)*(surgeActive?BALANCE.surgeProgressMultiplier:1):-BALANCE.fishRecovery*(.6+strength*.8);
  const tensionRate=f.hold
    ? BALANCE.tensionRise*(.65+strength*.55)+(surgeActive?BALANCE.surgeTensionBonus*(.65+strength*.7):0)
    : -BALANCE.tensionFall;
  return {
    progress:clamp(f.progress+pull*dt,0,100),
    tension:clamp(f.tension+tensionRate*dt,0,100),
    surgeActive,surgeRemaining,surgeTimer
  };
}