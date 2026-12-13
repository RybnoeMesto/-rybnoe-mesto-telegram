import {FishingScene} from "./scene.js";
import {loadSave, SAVE_KEY} from "./save.js";
import {FISH} from "./fish.js";
import { getBiteDelay, advanceReelProgress, calculateCatch } from "./mechanics.js";
import { getTelegramPlayerName, escapeHtml } from "./identity.js";
const $=id=>document.getElementById(id);
const fishImage=(fish,extra="")=>'<img class="fish-thumb '+extra+'" src="./assets/fish/'+fish.image+'" alt="'+fish.name+'" loading="lazy">';
const RODS=[{id:"starter",name:"Поплавочное удилище",price:0,speed:0.34,description:"Надёжная снасть для первых уловов."},{id:"carbon",name:"Лёгкое карбоновое",price:600,speed:0.42,description:"Лёгкое и отзывчивое удилище."},{id:"master",name:"Мастерское удилище",price:1400,speed:0.5,description:"Премиальная снасть для опытного рыбака."}];

class Game{
 constructor(){this.data=loadSave();this.resetDaily();this.playerName=getTelegramPlayerName(window.Telegram?.WebApp?.initDataUnsafe?.user);this.scene=new FishingScene($("fx"));this.state="idle";this.biteTimer=null;this.progress=0;this.holding=false;this.last=0;this.activeCatch=null;this.bind();this.updateWallet();this.persist();this.say("Добро пожаловать, "+this.playerName+"! Ты на Камышовом озере. Забрасывай удочку — удачного клёва!");this.loop=this.loop.bind(this);requestAnimationFrame(this.loop);}
 bind(){$("action").addEventListener("click",e=>{if(e.detail===0&&this.state==="reeling"){this.holding=true;setTimeout(()=>this.holding=false,320);}else this.action();});$("action").addEventListener("pointerdown",e=>{if(this.state==="bite"){this.startReel();this.holding=true;e.preventDefault();}else if(this.state==="reeling"){this.holding=true;e.preventDefault();}if(this.holding&&$("action").setPointerCapture){try{$("action").setPointerCapture(e.pointerId);}catch{}}});["pointerup","pointercancel","lostpointercapture"].forEach(type=>window.addEventListener(type,()=>this.holding=false));$("keep").addEventListener("click",()=>{$("catch").classList.remove("open");this.activeCatch=null;this.setState("idle");$("action").textContent="Забросить удочку";this.say("Улов сохранён. Можно забрасывать снова.");});$("panelGrid").addEventListener("click",e=>{if(e.target.closest("[data-claim-daily]"))this.claimDaily();const shop=e.target.closest("[data-shop]");if(shop)this.shopAction(shop.dataset.shop,shop.dataset.id);});$("menu").addEventListener("click",()=>this.openPanel("Меню"));document.querySelectorAll("[data-panel]").forEach(b=>b.addEventListener("click",()=>this.openPanel(b.dataset.panel)));$("close").addEventListener("click",()=>this.closePanel());$("modal").addEventListener("click",e=>{if(e.target===$("modal"))this.closePanel();});}
 setState(state){this.state=state;this.scene.setState(state);$("tools").classList.toggle("hidden",state!=="idle");$("gaugeWrap").classList.toggle("show",state==="reeling");$("action").disabled=state==="waiting"||state==="result";$("action").setAttribute("aria-disabled",String($("action").disabled));}
 say(message){$("hint").textContent=message;}
 updateWallet(){$("coins").textContent="◈ "+this.data.coins.toLocaleString("ru-RU");}
 persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(this.data));}catch{}}
 dailyDate(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
 resetDaily(){const today=this.dailyDate();if(!this.data.daily||this.data.daily.date!==today)this.data.daily={date:today,caught:0,claimed:false};}
 shopAction(action,id){const gear=this.data.equipment;const rod=RODS.find(item=>item.id===id);if(action==="buy-rod"&&rod&&!gear.ownedRods.includes(id)){if(this.data.coins<rod.price){this.say("Недостаточно монет для покупки.");return;}this.data.coins-=rod.price;gear.ownedRods.push(id);gear.rod=id;this.say("Куплено: "+rod.name+". Снасть уже выбрана.");}else if(action==="equip-rod"&&rod&&gear.ownedRods.includes(id)){gear.rod=id;this.say("Выбрано удилище: "+rod.name+".");}else if(action==="buy-bait"){if(gear.bait>=99){this.say("Запас наживки уже полный.");return;}if(this.data.coins<90){this.say("Недостаточно монет для наживки.");return;}this.data.coins-=90;const added=Math.min(3,99-gear.bait);gear.bait+=added;this.say("Куплено порций наживки: "+added+".");}this.persist();this.updateWallet();this.openPanel("Магазин");}
 claimDaily(){this.resetDaily();if(this.data.daily.caught<3||this.data.daily.claimed)return;this.data.daily.claimed=true;this.data.coins+=150;this.persist();this.updateWallet();this.openPanel("Задания");this.say("Ежедневная награда получена: 150 монет!");}
 action(){if(this.state==="idle")this.cast();else if(this.state==="bite")this.startReel();}
 cast(){this.data.stats.casts++;this.persist();this.setState("waiting");$("action").textContent="Ожидание поклёвки";this.say("Поплавок лёг на воду. Вокруг тихо…");clearTimeout(this.biteTimer);const baitUsed=this.data.equipment.bait>0;if(baitUsed){this.data.equipment.bait--;this.persist();}this.biteTimer=setTimeout(()=>{if(this.state!=="waiting")return;this.setState("bite");$("action").textContent="Подсечь и тянуть";this.say("Поклёвка! Нажмите кнопку, чтобы начать вытягивать улов.");},getBiteDelay(baitUsed));}
 startReel(){this.progress=1;this.holding=false;$("marker").style.left="100%";this.setState("reeling");$("action").textContent="Удерживайте, чтобы тянуть";this.say("Удерживайте кнопку — удочка плавно сгибается, улов приближается.");}
 loop(time){const dt=this.last?Math.min((time-this.last)/1000,.05):0;this.last=time;if(this.state==="reeling"&&this.holding){const rod=RODS.find(item=>item.id===this.data.equipment.rod)||RODS[0];this.progress=advanceReelProgress(this.progress,dt,rod.speed,this.holding);$("marker").style.left=(this.progress*100)+"%";if(this.progress<=0)this.landFish();}this.scene.update(dt,time,this.progress,this.holding);this.scene.draw();requestAnimationFrame(this.loop);}
 landFish(){if(this.state!=="reeling")return;this.holding=false;const fish=FISH[Math.floor(Math.random()*FISH.length)];const {weight,reward}=calculateCatch(fish);this.activeCatch={...fish,weight,reward};this.data.caught++;this.resetDaily();this.data.daily.caught++;this.data.coins+=reward;this.data.stats.bestWeight=Math.max(this.data.stats.bestWeight,weight);this.data.inventory.push({name:fish.name,weight,reward,at:Date.now()});this.persist();this.updateWallet();this.setState("result");$("action").textContent="Забросить удочку";$("fishName").textContent=fish.name;$("fishArt").innerHTML=fishImage(fish,"fish-result-image");$("fishInfo").textContent="Вес: "+weight.toFixed(2)+" кг · Награда: "+reward+" монет";$("catch").classList.add("open");this.say("Отличный улов!");}
 openPanel(title){const content=this.panelContent(title);$("panelTitle").textContent=title;$("panelGrid").innerHTML=content;$("modal").classList.add("open");}
 closePanel(){$("modal").classList.remove("open");}
 panelContent(title){
  const tile=(art,name,desc)=>'<div class="tile"><div class="art">'+art+'</div><b>'+name+'</b><small>'+desc+'</small></div>';
  const records=this.data.inventory;
  const totalWeight=records.reduce((sum,item)=>sum+item.weight,0);
  const counts=Object.fromEntries(FISH.map(f=>[f.name,records.filter(item=>item.name===f.name)]));
  if(title==="Задания"){
   this.resetDaily();const done=this.data.daily.caught>=3,claimed=this.data.daily.claimed;
   return '<div class="tile daily-task"><div class="art">🎣</div><b>Удачный клёв</b><small>Поймайте 3 рыбы за день.<br>Прогресс: '+Math.min(3,this.data.daily.caught)+' / 3</small><div class="task-progress"><i style="width:'+Math.min(100,this.data.daily.caught/3*100)+'%"></i></div><button class="task-claim" data-claim-daily '+(!done||claimed?'disabled':'')+'>'+(claimed?'Награда получена':done?'Забрать 150 ◈':'Награда: 150 ◈')+'</button></div><div class="tile"><div class="art">📅</div><b>Ежедневное задание</b><small>Задание обновляется каждый новый день.</small></div>';
  }
  if(title==="Рюкзак"){
   const recent=records.slice(-20).reverse();
   const summary='<div class="tile daily-task"><div class="art">🎒</div><b>Ваш улов</b><small>Поймано: '+records.length+' рыб<br>Общий вес: '+totalWeight.toFixed(2)+' кг<br>Наживка: '+this.data.equipment.bait+' порц.</small></div>';
   const history=recent.length?recent.map(f=>{const species=FISH.find(item=>item.name===f.name);return tile(species?fishImage(species):"🐟",f.name,f.weight.toFixed(2)+" кг · "+f.reward+" монет · "+new Date(f.at).toLocaleDateString("ru-RU"));}).join(""):tile("🎣","Пока пусто","Здесь появится история ваших уловов.");
   return summary+history;
  }
  if(title==="Магазин"){
   const rods=RODS.map(rod=>{const owned=this.data.equipment.ownedRods.includes(rod.id),selected=this.data.equipment.rod===rod.id;const action=owned?"equip-rod":"buy-rod",label=selected?"Выбрано":owned?"Выбрать":"Купить · "+rod.price+" ◈";return '<div class="tile shop-item"><div class="art">🎣</div><b>'+rod.name+'</b><small>'+rod.description+'<br>Скорость вываживания: '+Math.round(rod.speed/0.34*100)+'% от базовой</small><button class="task-claim" data-shop="'+action+'" data-id="'+rod.id+'" '+(selected?'disabled':'')+'>'+label+'</button></div>';}).join("");
   const baitFull=this.data.equipment.bait>=99;
   return rods+'<div class="tile shop-item"><div class="art">🪱</div><b>Наживка</b><small>В запасе: '+this.data.equipment.bait+' из 99 порций. Ускоряет ожидание поклёвки.</small><button class="task-claim" data-shop="buy-bait" '+(baitFull?'disabled':'')+'>Купить 3 · 90 ◈</button></div>';
  }
  if(title==="Рыбы"){
   const discovered=FISH.filter(f=>counts[f.name].length).length;
   const cards=FISH.map(f=>{const caught=counts[f.name],best=caught.reduce((max,item)=>Math.max(max,item.weight),0),sum=caught.reduce((n,item)=>n+item.weight,0);const detail=caught.length?('Поймано: '+caught.length+' · рекорд: '+best.toFixed(2)+' кг · общий вес: '+sum.toFixed(2)+' кг'):('Пока не встречалась · возможный вес '+f.min.toFixed(2)+'–'+f.max.toFixed(2)+' кг');return '<div class="tile fish-entry"><div class="art">'+(caught.length?fishImage(f):'<span class="unknown-fish">?</span>')+'</div><b>'+(caught.length?f.name:'Неизвестная рыба')+'</b><small>'+f.rarity+'<br>'+detail+'</small></div>';}).join("");
   return '<div class="tile daily-task"><div class="art">📖</div><b>Энциклопедия рыб</b><small>Открыто видов: '+discovered+' / '+FISH.length+'</small><div class="task-progress"><i style="width:'+(discovered/FISH.length*100)+'%"></i></div></div>'+cards;
  }
  if(title==="Профиль")return '<div class="tile daily-task"><div class="art">👤</div><b>'+escapeHtml(this.playerName)+'</b><small>Имя из Telegram · Камышовое озеро</small></div>'+tile("🎣",RODS.find(r=>r.id===this.data.equipment.rod)?.name||RODS[0].name,"Текущая снасть")+tile("🏆",this.data.caught,"Всего поймано")+tile("⚖️",this.data.stats.bestWeight.toFixed(2)+" кг","Самый крупный улов")+tile("🪝",this.data.stats.casts,"Забросов сделано")+tile("📚",FISH.filter(f=>counts[f.name].length).length+" / "+FISH.length,"Открыто видов рыб")+tile("📅",this.data.daily.caught+" / 3","Ежедневное задание")+tile("◈",this.data.coins.toLocaleString("ru-RU"),"Монеты");
  return tile("🎒","Рюкзак","История и вес улова")+tile("🏪","Магазин","Снасти и наживка")+tile("🐟","Рыбы","Энциклопедия и рекорды")+tile("👤","Профиль","Статистика");
 }
}
new Game();
