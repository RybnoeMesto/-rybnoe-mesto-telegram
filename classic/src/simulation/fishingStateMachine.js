import {BALANCE} from "../data/balance.js";
import {chooseFish,biteDelay,fishWeight} from "./biteCalculator.js";
import {stepReeling} from "./reelingPhysics.js";

export function createFishingMachine(store,bus){
  let cast=0;
  const patch=p=>store.setState(s=>({...s,fishing:{...s.fishing,...p}}));
  function reset(result=null){
    patch({phase:"IDLE",progress:0,tension:0,biteTimer:0,biteWindow:0,preBiteTimer:0,fish:null,hold:false,surgeActive:false,surgeRemaining:0,surgeTimer:0});
    store.setState(s=>({...s,lastResult:result}));
  }
  function finish(kind,message){
    const result={kind,message};
    reset(result);
    bus.emit("result",result);
  }
  function castLine(point){
    if(store.getState().fishing.phase!=="IDLE")return;
    cast=0;
    patch({phase:"CASTING",castPoint:point,float:point,progress:0,tension:0,preBiteTimer:0,biteWindow:0,fish:null,hold:false});
    bus.emit("phase","CASTING");
  }
  function hook(){
    const phase=store.getState().fishing.phase;
    if(phase==="PRE_BITE"){
      finish("early","Рано подсёк: поплавок только шевельнулся. Дождитесь уверенного ухода под воду.");
      return;
    }
    if(phase==="BITE"){
      patch({phase:"REELING",biteWindow:0,hold:false,surgeActive:false,surgeTimer:BALANCE.surgeIntervalMin});
      bus.emit("phase","REELING");
    }
  }
  function setHold(v){
    if(store.getState().fishing.phase==="REELING")patch({hold:v});
  }
  function confirm(){
    if(["CAUGHT","IDLE"].includes(store.getState().fishing.phase))reset();
  }
  function update(dt){
    const f=store.getState().fishing;
    if(f.phase==="CASTING"){
      cast+=dt;
      if(cast>=BALANCE.castTime){
        patch({phase:"WAITING",biteTimer:biteDelay()});
        bus.emit("phase","WAITING");
      }
      return;
    }
    if(f.phase==="WAITING"){
      if(f.biteTimer-dt<=0){
        const fish=chooseFish(store.getState().baitId,store.getState().depth);
        patch({phase:"PRE_BITE",fish,preBiteTimer:BALANCE.preBiteDuration,phaseTime:0});
        bus.emit("phase","PRE_BITE");
      }else patch({biteTimer:f.biteTimer-dt});
      return;
    }
    if(f.phase==="PRE_BITE"){
      if(f.preBiteTimer-dt<=0){
        patch({phase:"BITE",biteWindow:BALANCE.biteWindow,phaseTime:0});
        bus.emit("bite",f.fish);
        bus.emit("phase","BITE");
      }else patch({preBiteTimer:f.preBiteTimer-dt,phaseTime:(f.phaseTime||0)+dt});
      return;
    }
    if(f.phase==="BITE"){
      if(f.biteWindow-dt<=0){
        finish("miss","Упустил поклёвку: активное окно подсечки закончилось.");
      }else patch({biteWindow:f.biteWindow-dt,phaseTime:(f.phaseTime||0)+dt});
      return;
    }
    if(f.phase==="REELING"){
      const v=stepReeling(f,dt,f.fish);
      patch(v);
      if(v.tension>=100){
        finish("escape",v.surgeActive?"Обрыв лески при рывке рыбы.":"Обрыв лески: натяжение превысило допустимое.");
      }else if(v.progress>=100){
        const w=fishWeight(f.fish),reward=Math.round(w*f.fish.price);
        const caught={name:f.fish.name,weight:w,reward};
        const result={kind:"caught",caught,message:f.fish.name+" — "+w.toFixed(2)+" кг. Награда: "+reward+" ₽"};
        store.setState(s=>({...s,player:{money:s.player.money+reward,experience:s.player.experience+Math.round(w*20)},catches:[caught,...s.catches],lastResult:result}));
        patch({phase:"CAUGHT",progress:100,hold:false,surgeActive:false});
        bus.emit("result",result);
      }
    }
  }
  return{cast:castLine,hook,setHold,confirm,update};
}