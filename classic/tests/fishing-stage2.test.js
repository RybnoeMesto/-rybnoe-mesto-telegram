import test from "node:test";
import assert from "node:assert/strict";
import {stepReeling} from "../src/simulation/reelingPhysics.js";
import {createFishingMachine} from "../src/simulation/fishingStateMachine.js";

function harness(){
  let state={player:{money:100,experience:0},baitId:"worm",depth:1.2,catches:[],fishing:{phase:"IDLE",progress:0,tension:0,float:{x:.68,y:.62},castPoint:{x:.68,y:.62},biteTimer:0,biteWindow:0,fish:null,hold:false}};
  const events=[];
  const store={getState:()=>state,setState:update=>{state=typeof update==="function"?update(state):update}};
  const bus={emit:(name,value)=>events.push({name,value})};
  return{store,bus,events,get state(){return state}};
}

test("surge raises tension faster and reduces reeling progress",()=>{
  const fish={resistance:.8,pullStrength:.95};
  const calm=stepReeling({progress:10,tension:10,hold:true,surgeTimer:2},.1,fish);
  const surge=stepReeling({progress:10,tension:10,hold:true,surgeTimer:.01},.1,fish);
  assert.equal(surge.surgeActive,true);
  assert.ok(surge.tension>calm.tension);
  assert.ok(surge.progress<calm.progress);
});

test("releasing the button lowers line tension",()=>{
  const next=stepReeling({progress:20,tension:65,hold:false,surgeTimer:1},.25,{resistance:.7});
  assert.ok(next.tension<65);
});

test("a strike during the warning phase produces an early-hook result",()=>{
  const h=harness(),machine=createFishingMachine(h.store,h.bus);
  machine.cast({x:.68,y:.62});
  machine.update(1);
  h.store.setState(s=>({...s,fishing:{...s.fishing,biteTimer:.01}}));
  machine.update(.02);
  assert.equal(h.state.fishing.phase,"PRE_BITE");
  machine.hook();
  assert.equal(h.state.fishing.phase,"IDLE");
  assert.match(h.events.at(-1).value.message,/Рано подсёк/);
});

test("missing the active bite window produces a clear miss result",()=>{
  const h=harness(),machine=createFishingMachine(h.store,h.bus);
  machine.cast({x:.68,y:.62});
  machine.update(1);
  h.store.setState(s=>({...s,fishing:{...s.fishing,biteTimer:.01}}));
  machine.update(.02);
  h.store.setState(s=>({...s,fishing:{...s.fishing,preBiteTimer:.01}}));
  machine.update(.02);
  assert.equal(h.state.fishing.phase,"BITE");
  h.store.setState(s=>({...s,fishing:{...s.fishing,biteWindow:.01}}));
  machine.update(.02);
  assert.equal(h.state.fishing.phase,"IDLE");
  assert.match(h.events.at(-1).value.message,/Упустил поклёвку/);
});

test("a strike inside the active window enters reeling",()=>{
  const h=harness(),machine=createFishingMachine(h.store,h.bus);
  machine.cast({x:.68,y:.62});
  machine.update(1);
  h.store.setState(s=>({...s,fishing:{...s.fishing,biteTimer:.01}}));
  machine.update(.02);
  h.store.setState(s=>({...s,fishing:{...s.fishing,preBiteTimer:.01}}));
  machine.update(.02);
  machine.hook();
  assert.equal(h.state.fishing.phase,"REELING");
});