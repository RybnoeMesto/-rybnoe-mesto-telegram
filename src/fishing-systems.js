// Core float-fishing simulation. This is an original implementation inspired by
// the timing-and-control principles of classic fishing games.
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const rand=(random)=>clamp(Number(random())||0,0,0.999999);

export const FLOAT_FIGHT_DEFAULTS=Object.freeze({
  targetCenter:50,targetHalfWidth:9,
  markerMin:3,markerMax:97,
  baseMarkerSpeed:24,weightSpeedFactor:1.15,
  calmRetreatPerSecond:0.22,
  struggleRetreatPerSecond:1.05,
  goodPullMin:2.8,goodPullMax:4.6,
  nearPullMin:0.8,nearPullMax:1.8,
  poorPullStress:3.8,
  dangerStressPerSecond:0.32,
  stressRecoveryPerSecond:2.4,
  breakThreshold:100
});

export const FLOAT_BAIT_PROFILES=Object.freeze({
  worms:{karas:1.35,plotva:1.2,okun:1.1,leshch:1.05,lin:1.2},
  maggots:{plotva:1.4,karas:1.15,krasnoperka:1.25,leshch:1.1},
  bloodworms:{plotva:1.35,okun:1.15,leshch:1.2},
  corn:{karp:1.55,karas:1.2,krasnoperka:1.05},
  dough:{karas:1.35,karp:1.2,plotva:1.1},
  livebait:{shchuka:1.6,okun:1.15,zander:1.45}
});

export function baitAttraction(fishId,baitId){
  return FLOAT_BAIT_PROFILES[baitId]?.[fishId]??0.35;
}

export function validateFloatRig(rig={}){
  const required=["rod","reel","line","hook","bait"];
  const missing=required.filter(key=>!rig[key]);
  if(missing.length)return {valid:false,missing,reason:"Не собрана полная поплавочная оснастка."};
  if(rig.rod.family!=="float")return {valid:false,missing:[],reason:"Для этой оснастки нужна поплавочная удочка."};
  if(rig.reel.family&&rig.reel.family!=="float")return {valid:false,missing:[],reason:"Катушка не подходит к поплавочной удочке."};
  const weakest=Math.min(
    Number(rig.rod.power)||0,
    Number(rig.reel.power)||0,
    Number(rig.line.strength)||0,
    Number(rig.hook.strength)||0
  );
  return {valid:true,missing:[],weakestComponentPower:weakest};
}

export class FloatFightSimulation{
  constructor(fish={},tackle={},options={}){
    this.config={...FLOAT_FIGHT_DEFAULTS,...options};
    this.random=typeof options.random==="function"?options.random:Math.random;
    this.fish={id:fish.id||"",name:fish.name||"Рыба",weightKg:Math.max(.05,Number(fish.weightKg)||.6),
      fightPower:Math.max(.5,Number(fish.fightPower)||1),resistance:Math.max(.5,Number(fish.resistance)||1),
      struggleChance:clamp(Number(fish.struggleChance??.22),0,1)};
    this.rodPower=Math.max(.5,Number(tackle.rod?.rodPower??tackle.rodPower)||1);
    this.reelPower=Math.max(.5,Number(tackle.reel?.reelPower??tackle.reelPower)||1);
    this.lineStrength=Math.max(.5,Number(tackle.line?.strength??tackle.lineStrength)||1);
    this.hookStrength=Math.max(.5,Number(tackle.hook?.strength??tackle.hookStrength)||1);
    this.breakThreshold=this.config.breakThreshold*clamp(Math.min(this.lineStrength,this.hookStrength),.45,1.8);
    this.weightFactor=clamp(Math.sqrt(this.fish.weightKg),.45,9);
    this.state="idle";this.isPulling=false;this.isStruggling=false;
    this.fightTime=0;this.distanceToShore=0;this.displayDistance=0;
    this.fishMarkerX=this.config.targetCenter;this.markerVelocity=this.config.baseMarkerSpeed;
    this.markerDirection=1;this.struggleDirection=1;this.dangerMeter=this.fishMarkerX;this.lineStress=0;
    this.struggleTimer=0;this.struggleCooldown=1.8;this.lastPullQuality=0;this.tapImpulse=0;
    this.lastPressTime=-Infinity;this.tapRhythm=1;this.spamPressure=0;
    this.targetCenter=this.config.targetCenter;this.targetHalfWidth=this.config.targetHalfWidth;
  }
  start(){
    this.state="reeling";this.isPulling=false;this.isStruggling=false;this.fightTime=0;
    this.distanceToShore=0;this.displayDistance=0;this.fishMarkerX=12;
    this.markerVelocity=this.config.baseMarkerSpeed*(.85+rand(this.random)*.3);
    this.markerDirection=1;this.struggleDirection=1;this.dangerMeter=this.fishMarkerX;this.lineStress=0;
    this.struggleTimer=0;this.struggleCooldown=1.1+rand(this.random)*1.2;
    this.lastPullQuality=0;this.tapImpulse=0;this.lastPressTime=-Infinity;this.tapRhythm=1;this.spamPressure=0;return this.getSnapshot();
  }
  setPulling(active){this.isPulling=Boolean(active)&&this.state==="reeling";}
  press(){
    if(this.state!=="reeling")return this.getSnapshot();
    // A tap queues a brief pull impulse; progress changes only during update(),
    // so the motion is animated instead of jumping on pointerdown.
    const distance=Math.abs(this.fishMarkerX-this.targetCenter);
    const normalized=clamp(1-distance/this.targetHalfWidth,0,1);
    const interval=this.fightTime-this.lastPressTime;
    // Reward deliberate, well-spaced inputs. Button mashing loses efficiency
    // and adds pressure to the line instead of producing free progress.
    const rhythm=interval===Infinity?1:interval<.18?.28:interval<.28?.62:interval<=.78?1:interval<=1.15?.82:.58;
    this.tapRhythm+= (rhythm-this.tapRhythm)*.45;
    this.spamPressure=interval<.18?clamp(this.spamPressure+.22,0,1):Math.max(0,this.spamPressure-.12);
    this.lastPressTime=this.fightTime;
    const timing=normalized>0?(1+normalized*.6):distance<this.targetHalfWidth*2.3?.65:.3;
    this.tapImpulse=clamp(this.tapImpulse+timing*this.tapRhythm,0,1.55);
    this.lastPullQuality=normalized*this.tapRhythm;
    return this.getSnapshot();
  }
  resolveOutcome(){
    if(this.distanceToShore>=100)this.state="caught";
    else if(this.lineStress>=this.breakThreshold)this.state="escaped";
  }
  update(dt){
    if(this.state!=="reeling")return this.getSnapshot();
    const total=clamp(Number(dt)||0,0,.1);if(!total)return this.getSnapshot();
    // Fixed-size substeps make the fight stable at different phone frame rates.
    const count=Math.max(1,Math.ceil(total/(1/120))),step=total/count;
    for(let i=0;i<count&&this.state==="reeling";i++)this.step(step);
    return this.getSnapshot();
  }
  step(dt){
    this.fightTime+=dt;
    if(this.isStruggling){
      this.struggleTimer-=dt;
      if(this.struggleTimer<=0){this.isStruggling=false;this.struggleCooldown=1.35+rand(this.random)*1.5;}
    }else{
      this.struggleCooldown-=dt;
      if(this.struggleCooldown<=0&&rand(this.random)<this.fish.struggleChance){
        this.isStruggling=true;this.struggleTimer=.55+rand(this.random)*.85*this.weightFactor**.12;
        this.markerVelocity+=this.markerDirection*(8+this.weightFactor*1.8);
      }else if(this.struggleCooldown<=0)this.struggleCooldown=.7+rand(this.random)*1.1;
    }
    const powerFactor=clamp(Math.sqrt(this.fish.fightPower),.72,1.8);
    const speed=(this.config.baseMarkerSpeed+this.weightFactor*this.config.weightSpeedFactor)*powerFactor*(this.isPulling?0.62:1);
    const surge=this.isStruggling?(1.55+this.weightFactor*.025)*powerFactor:1;
    const acceleration=(speed*surge-this.markerVelocity)*2.1;
    this.markerVelocity+=acceleration*dt;
    this.fishMarkerX+=this.markerDirection*this.markerVelocity*dt;
    if(this.fishMarkerX>=this.config.markerMax){this.fishMarkerX=this.config.markerMax;this.markerDirection=-1;this.struggleDirection=-1;this.markerVelocity*=.72;}
    else if(this.fishMarkerX<=this.config.markerMin){this.fishMarkerX=this.config.markerMin;this.markerDirection=1;this.struggleDirection=1;this.markerVelocity*=.72;}
    // A held pull gently controls the run, but does not replace well-timed pulls.
    if(this.isPulling)this.markerVelocity=Math.max(7,this.markerVelocity-dt*8*this.rodPower);
    this.dangerMeter=this.fishMarkerX;
    const retreat=this.isStruggling
      ? 5.5+this.fish.resistance*1.7+this.fish.fightPower*.45
      : (this.isPulling ? .65+this.fish.resistance*.35 : 2+this.fish.resistance*.9);
    const retrieve=this.isPulling?(5.4*this.rodPower*this.reelPower/Math.sqrt(this.weightFactor)):0;
    const tapForce=this.tapImpulse*22*this.tapRhythm;
    this.tapImpulse*=Math.exp(-dt/.12);
    this.tapRhythm+=(1-this.tapRhythm)*(1-Math.exp(-1.8*dt));
    this.spamPressure=Math.max(0,this.spamPressure-dt*.16);
    this.distanceToShore=clamp(this.distanceToShore+(retrieve+tapForce-retreat)*dt,0,100);
    if(this.fishMarkerX>76)this.lineStress+=(this.fishMarkerX-76)*this.config.dangerStressPerSecond*dt/this.lineStrength;
    else this.lineStress=Math.max(0,this.lineStress-this.config.stressRecoveryPerSecond*dt*this.rodPower);
    this.lineStress+=this.spamPressure*2.2*dt/this.lineStrength;
    const smoothing=1-Math.exp(-7.5*dt);
    this.displayDistance+=(this.distanceToShore-this.displayDistance)*smoothing;
    this.lineStress=clamp(this.lineStress,0,100);
    this.resolveOutcome();
  }
  getSnapshot(){
    return {state:this.state,isPulling:this.isPulling,isStruggling:this.isStruggling,struggleDirection:this.struggleDirection,
      distanceToShore:this.displayDistance,dangerMeter:this.dangerMeter,fishMarkerX:this.fishMarkerX,
      lineStress:this.lineStress,overTension:this.fishMarkerX>=82||this.lineStress>=75,
      targetCenter:this.targetCenter,targetHalfWidth:this.targetHalfWidth,lastPullQuality:this.lastPullQuality,tapRhythm:this.tapRhythm,spamPressure:this.spamPressure,
      fish:this.fish,forces:{rodPower:this.rodPower,reelPower:this.reelPower,lineStrength:this.lineStrength,hookStrength:this.hookStrength,weightFactor:this.weightFactor}};
  }
}
