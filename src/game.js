import {FishingScene} from "./scene.js?v=background-native-1to1-20261216-1";
import {loadSave, SAVE_KEY} from "./save.js?v=groundbait-system-20261216-1";
import {FISH, chooseFish, LOCATION_FISH_WEIGHT_RANGES, FIXED_FISHING_DEPTH_METERS} from "./fish.js?v=groundbait-system-20261216-1";
import {getFishGuide} from "./fish-guide.js";
import { getBiteDelay, calculateCatch, partitionFishForSale, sortFishInventory, ROD_FIGHT_CONFIG, REEL_FIGHT_CONFIG } from "./mechanics.js?v=groundbait-system-20261216-1";
import { FloatFightSimulation, validateFloatRig } from "./fishing-systems.js?v=fixed-depth-bait-selection-20261216-1";
import { FLOAT_TACKLE, getEquippedFloatTackle, buyTackleItem, normalizeTackle } from "./tackle.js?v=float-tackle-20261216-1";
import { getFishFightProfile } from "./fish-fight-profiles.js?v=species-fight-profiles-20261216-1";
import { getTelegramPlayerName, escapeHtml } from "./identity.js";
import { REGIONS, LOCATIONS, getLocation } from "./locations.js";
const $=id=>document.getElementById(id);
const REELING_UI_CONFIG = Object.freeze({ markerSmoothing: 9, fillSmoothing: 7 });
const BITE_WINDOW_MS = 2000;
const CATCH_RECORDS_CONFIG = Object.freeze({
 storageKey: "rybnoe_mesto_catch_records_v1",
 locationRecordsKey: "rybnoe_mesto_location_records_v1"
});
function loadCatchRecords() {
 try {
  const parsed=JSON.parse(localStorage.getItem(CATCH_RECORDS_CONFIG.storageKey)||"{}");
  return { counts: parsed.counts&&typeof parsed.counts==="object"?parsed.counts:{}, bestBySpecies: parsed.bestBySpecies&&typeof parsed.bestBySpecies==="object"?parsed.bestBySpecies:{} };
 } catch { return {counts:{},bestBySpecies:{}}; }
}
function loadLocationRecords() {
 try { const value=JSON.parse(localStorage.getItem(CATCH_RECORDS_CONFIG.locationRecordsKey)||"{}"); return value&&typeof value==="object"?value:{}; }
 catch { return {}; }
}
const artMarkup=(art)=>{
 const symbols={"🎣":"rod","🎒":"bag","🏪":"shop","🐟":"fish","👤":"angler","📅":"calendar","🗺️":"map","🏆":"trophy","🧑‍🌾":"market","📖":"book","🌿":"leaf","🥇":"trophy","🧺":"bag"};
 const symbol=symbols[art];
 return symbol?'<svg class="menu-art-image" viewBox="0 0 64 64" role="img" aria-label="Иллюстрация"><use href="./assets/ui/illustrations.svg#'+symbol+'"></use></svg>':art;
};
const fishImage=(fish,extra="")=>fish.image?'<img class="fish-thumb '+extra+'" src="./assets/fish/'+fish.image+'" alt="'+fish.name+'" loading="lazy">':'<span class="unknown-fish" aria-label="'+fish.name+'">🐟</span>';
const gearIcon=(id)=>{
 const rodNames=["Лёгкая тростинка","Рыбацкая классика","Тихая заводь","Карбоновый старт","Речной охотник","Стальной характер","Мощь глубин","Чёрная акула","Золотой трофей","Железный гигант","Титановый шторм","Легенда глубин"];
 const catalog={
  bait:["worms","Черви"],reel:["reel","Безынерционная катушка"],baitcast:["baitcast","Мультипликаторная катушка"],
  line:["line","Леска"],float:["float","Поплавок"],floatSlim:["floatSlim","Скользящий поплавок"],
  hooks:["hooks","Крючки"],sinkers:["sinkers","Грузила"],swivels:["swivels","Вертлюги"],net:["net","Подсак"],
  maggots:["maggots","Опарыш"],bloodworms:["bloodworms","Мотыль"],corn:["corn","Кукуруза"]
 };
 const rodMatch=id.match(/^rod(\d{2})$/);
 const item=rodMatch?["rod-"+rodMatch[1],rodNames[Number(rodMatch[1])-1]]:catalog[id]||catalog.bait;
 const prefix=rodMatch?"./assets/rods/":"./assets/gear/";
 return '<img class="gear-photo" src="'+prefix+(rodMatch?"rod-"+rodMatch[1]+".png":item[0]+".svg")+'" alt="'+item[1]+'" loading="lazy">';
};

const BAITS=[
 {id:"worms",name:"Черви",description:"Универсальная наживка для карася, леща и другой мирной рыбы.",price:90},
 {id:"maggots",name:"Опарыш",description:"Хорошо привлекает плотву и краснопёрку.",price:120},
 {id:"bloodworms",name:"Мотыль",description:"Для осторожной рыбы и холодной воды.",price:150},
 {id:"corn",name:"Кукуруза",description:"Сладкая насадка для карпа и карася.",price:110}
];

const GROUNDBAITS=[
 {id:"universal",name:"Универсальная смесь",description:"Немного ускоряет клёв и привлекает разную рыбу.",price:140,bonus:1.12},
 {id:"peaceful",name:"Мирная прикормка",description:"Привлекает карася, плотву, леща, карпа и линя.",price:180,bonus:1.2},
 {id:"predator",name:"Хищная прикормка",description:"Повышает шанс встречи с окунем, щукой и другими хищниками.",price:210,bonus:1.16}
];

const RODS=[
 {id:"rod01",name:"Лёгкая тростинка",price:0,speed:0.30,description:"Самая лёгкая и хрупкая удочка для первых уловов."},
 {id:"rod02",name:"Рыбацкая классика",price:450,speed:0.33,description:"Простая универсальная удочка для спокойной рыбалки."},
 {id:"rod03",name:"Тихая заводь",price:900,speed:0.36,description:"Послушная удочка для аккуратной ловли."},
 {id:"rod04",name:"Карбоновый старт",price:1500,speed:0.39,description:"Лёгкий карбоновый бланк с хорошим запасом прочности."},
 {id:"rod05",name:"Речной охотник",price:2300,speed:0.42,description:"Уверенная снасть для рыбалки на реке."},
 {id:"rod06",name:"Стальной характер",price:3300,speed:0.45,description:"Усиленная конструкция для серьёзного улова."},
 {id:"rod07",name:"Мощь глубин",price:4600,speed:0.48,description:"Мощная удочка для тяжёлой оснастки."},
 {id:"rod08",name:"Чёрная акула",price:6200,speed:0.51,description:"Крепкая снасть для сильной рыбы."},
 {id:"rod09",name:"Золотой трофей",price:8200,speed:0.54,description:"Профессиональная удочка с высоким запасом прочности."},
 {id:"rod10",name:"Железный гигант",price:10500,speed:0.57,description:"Тяжёлая и надёжная удочка для крупной добычи."},
 {id:"rod11",name:"Титановый шторм",price:13200,speed:0.60,description:"Почти не уступает по прочности самым мощным моделям."},
 {id:"rod12",name:"Легенда глубин",price:16500,speed:0.64,description:"Самая крепкая удочка в первой коллекции."}
];

class Game{
 constructor(){this.locationView="regions";this.locationRegion=null;this.inventorySort="newest";this.fishFilter="local";this.backpackCategory="gear";this.backpackTab="gear";this.shopCategory="gear";this.shopTab="rods";this.data=loadSave();this.catchRecords=loadCatchRecords();this.locationRecords=loadLocationRecords();this.resetDaily();this.resetMarketOrder();this.playerName=getTelegramPlayerName(window.Telegram?.WebApp?.initDataUnsafe?.user);this.scene=new FishingScene($("fx"));this.scene.setRod(this.data.equipment.rod);this.applyLocation();this.state="idle";this.biteTimer=null;this.castTimer=null;this.progress=0;this.holding=false;this.markerPosition=75;this.last=0;this.activeCatch=null;this.pendingCatch=null;this.reelingMechanic=null;this.castUsedBait=false;this.castBaitId=null;this.castGroundbaitId=null;this.castGroundbaitBonus=1;this.lastEnvironmentUpdate=0;this.bind();window.addEventListener("blur",()=>{this.holding=false;});document.addEventListener("visibilitychange",()=>{if(document.hidden)this.holding=false;});this.updateWallet();this.updateIdentity();this.persist();this.say("Добро пожаловать, "+this.playerName+"! Ты на "+this.currentLocation().name+". Забрасывай удочку — удачного клёва!");this.loop=this.loop.bind(this);requestAnimationFrame(this.loop);}
 bind(){const fullBtn=$("fullscreen");const syncFullscreen=()=>{const tg=window.Telegram?.WebApp;const active=!!(tg?.isFullscreen||document.fullscreenElement);fullBtn.textContent=active?"⤢":"⛶";fullBtn.setAttribute("aria-label",active?"Выйти из полноэкранного режима":"На весь экран");fullBtn.title=active?"Выйти из полноэкранного режима":"На весь экран";};fullBtn.addEventListener("click",async()=>{const tg=window.Telegram?.WebApp;try{if(tg?.isFullscreen&&typeof tg.exitFullscreen==="function"){await tg.exitFullscreen();}else if(typeof tg?.requestFullscreen==="function"){await tg.requestFullscreen();}else if(document.fullscreenElement){await document.exitFullscreen?.();}else if(document.documentElement.requestFullscreen){await document.documentElement.requestFullscreen();}else{this.say("Полноэкранный режим не поддерживается этим окном. Открой игру в браузере.");}}catch{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();}catch{this.say("Это окно не разрешает включить полный экран. Открой игру в браузере.");}}syncFullscreen();});document.addEventListener("fullscreenchange",syncFullscreen);window.addEventListener("resize",syncFullscreen);const tg=window.Telegram?.WebApp;if(tg?.onEvent){tg.onEvent("fullscreenChanged",syncFullscreen);tg.onEvent("fullscreenFailed",()=>this.say("Telegram не разрешил полноэкранный режим."));}syncFullscreen();$("action").addEventListener("click",e=>{if(e.detail===0&&this.state==="reeling"){this.holding=true;this.reelingMechanic?.press();setTimeout(()=>this.holding=false,320);}else this.action();});$("action").addEventListener("pointerdown",e=>{if(this.state==="bite"){this.haptic("medium");this.startReel();this.holding=true;e.preventDefault();}else if(this.state==="reeling"){this.holding=true;this.reelingMechanic?.press();this.haptic("light");e.preventDefault();}if(this.holding&&$("action").setPointerCapture){try{$("action").setPointerCapture(e.pointerId);}catch{}}});["pointerup","pointercancel","lostpointercapture"].forEach(type=>window.addEventListener(type,()=>this.holding=false));$("keep").addEventListener("click",()=>{$("catch").classList.remove("open");this.activeCatch=null;this.setState("idle");$("action").textContent="Забросить удочку";$("action").setAttribute("aria-label","Забросить удочку");this.say("Улов отправлен в садок. Можно забрасывать снова.");});$("sellCatch").addEventListener("click",()=>this.sellFish(this.data.inventory.length-1,true));$("panelGrid").addEventListener("click",e=>{if(e.target.closest("[data-invite-friend]")){this.inviteFriend();return;}const jump=e.target.closest("[data-open-panel]");if(jump){this.openPanel(jump.dataset.openPanel);return;}if(e.target.closest("[data-claim-daily]"))this.claimDaily();if(e.target.closest("[data-sell-all]"))this.sellAllFish();const backpackCategory=e.target.closest("[data-backpack-category]");if(backpackCategory){this.backpackCategory=backpackCategory.dataset.backpackCategory;this.backpackTab=this.backpackCategory==="gear"?"gear":this.backpackCategory==="food"?"bait":"all";this.openPanel("Рюкзак");return;}const backpackTab=e.target.closest("[data-backpack-tab]");if(backpackTab){this.backpackTab=backpackTab.dataset.backpackTab;this.openPanel("Рюкзак");return;}const shopCategory=e.target.closest("[data-shop-category]");if(shopCategory){this.shopCategory=shopCategory.dataset.shopCategory;this.shopTab="";this.openPanel("Магазин");return;}const shopTab=e.target.closest("[data-shop-tab]");if(shopTab){this.shopTab=shopTab.dataset.shopTab;this.openPanel("Магазин");return;}const sort=e.target.closest("[data-inventory-sort]");if(sort){this.inventorySort=sort.dataset.inventorySort;this.openPanel("Рюкзак");return;}const fishFilter=e.target.closest("[data-fish-filter]");if(fishFilter){this.fishFilter=fishFilter.dataset.fishFilter;this.openPanel("Рыбы");return;}const fishDetail=e.target.closest("[data-fish-detail]");if(fishDetail){this.selectedFishId=fishDetail.dataset.fishDetail;this.openPanel("Рыбы");return;}if(e.target.closest("[data-fish-back]")){this.selectedFishId=null;this.openPanel("Рыбы");return;}if(e.target.closest("[data-fish-search]")){this.fishSearch=($("fishSearch")?.value||"").trim().toLocaleLowerCase("ru-RU");this.selectedFishId=null;this.openPanel("Рыбы");return;}const order=e.target.closest("[data-order-index]");if(order){this.fulfillMarketOrder(Number(order.dataset.orderIndex));return;}const sell=e.target.closest("[data-sell-index]");if(sell){this.sellFish(Number(sell.dataset.sellIndex));return;}const shop=e.target.closest("[data-shop]");if(shop){const fromBackpack=$("modal").classList.contains("backpack-open");this.shopAction(shop.dataset.shop,shop.dataset.id);if(fromBackpack)this.openPanel("Рюкзак");}const region=e.target.closest("[data-location-region]");if(region){this.locationRegion=region.dataset.locationRegion;this.locationView="waters";this.openPanel("Локации");return;}if(e.target.closest("[data-location-back]")){this.locationView="regions";this.locationRegion=null;this.openPanel("Локации");return;}const location=e.target.closest("[data-location]");if(location)this.locationAction(location.dataset.location);});$("menu").addEventListener("click",()=>this.openPanel("Меню"));$("anglerChip").addEventListener("click",()=>this.openPanel("Профиль"));document.querySelectorAll("[data-panel]").forEach(b=>b.addEventListener("click",()=>this.openPanel(b.dataset.panel)));$("close").addEventListener("click",()=>this.closePanel());$("modal").addEventListener("click",e=>{if(e.target===$("modal"))this.closePanel();});}
 setState(state){this.state=state;this.scene.setState(state);$("tools").classList.toggle("hidden",state!=="idle");$("gaugeWrap").classList.toggle("show",state==="reeling");$("action").disabled=state==="casting"||state==="waiting"||state==="result";$("action").setAttribute("aria-disabled",String($("action").disabled));}
 say(message){
  if(message===undefined||message===null||message==="")return;
  let toast=$("gameToast");
  if(!toast){
   toast=document.createElement("div");
   toast.id="gameToast";
   toast.className="game-toast";
   toast.setAttribute("role","status");
   toast.setAttribute("aria-live","polite");
   toast.setAttribute("aria-atomic","true");
   document.body.appendChild(toast);
  }
  toast.textContent=String(message);
  toast.classList.add("show");
  clearTimeout(this.toastTimer);
  this.toastTimer=setTimeout(()=>toast.classList.remove("show"),2800);
 }
 haptic(kind="light"){
  const feedback=window.Telegram?.WebApp?.HapticFeedback;
  if(!feedback)return;
  try{
   if(kind==="success"||kind==="error"||kind==="warning")feedback.notificationOccurred(kind);
   else feedback.impactOccurred(kind);
  }catch{}
 }
 updateWallet(){$("coins").textContent="◈ "+this.data.coins.toLocaleString("ru-RU");}
 levelInfo(){const caught=this.data.caught;const level=1+Math.floor(Math.sqrt(caught/3));const start=Math.pow(level-1,2)*3;const next=Math.pow(level,2)*3;return {level,next,progress:Math.min(100,Math.max(0,(caught-start)/Math.max(1,next-start)*100)),rank:level<3?"Новичок":level<6?"Любитель":level<10?"Опытный рыбак":level<16?"Мастер":"Легенда озера"};}
 updateIdentity(){const name=this.playerName||"Рыбак";const initials=name.split(/[\s_]+/).filter(Boolean).slice(0,2).map(part=>Array.from(part)[0]).join("").toUpperCase()||"Р";const level=this.levelInfo();$("anglerName").textContent=name;$("anglerAvatar").textContent=initials;$("anglerRank").textContent=level.rank+" · "+level.level+" уровень";$("anglerLevel").textContent=level.level;}
 persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(this.data));}catch{}}
 dailyDate(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
 resetDaily(){const today=this.dailyDate();if(!this.data.daily||this.data.daily.date!==today)this.data.daily={date:today,caught:0,claimed:false};}
 resetMarketOrder(){const today=this.dailyDate();if(!this.data.marketOrder||this.data.marketOrder.date!==today){const seed=Number(today.replace(/-/g,""))||1;const pool=this.locationFish();const fish=pool[(seed+Math.floor(seed/7))%pool.length]||FISH[0];this.data.marketOrder={date:today,fishId:fish.id,location:this.currentLocation().id,claimed:false};this.persist();}}
 currentLocation(){return getLocation(this.data.location);}
 locationFish(){const ids=this.currentLocation().fish;return FISH.filter(f=>ids.includes(f.id));}
 applyLocation(){const location=getLocation(this.data.location);this.data.location=location.id;const backgroundUrl=new URL("./assets/"+location.asset,document.baseURI).href;document.body.dataset.location=location.id;document.body.style.backgroundColor="#163b39";document.body.style.backgroundSize="auto";document.body.style.backgroundPosition="center center";document.body.style.backgroundRepeat="no-repeat";document.body.style.backgroundAttachment="fixed";document.body.style.backgroundImage='url("'+backgroundUrl+'")';this.scene.setLocation(location.id);this.persist();this.updateEnvironmentLabel();}
 marketFish(){return FISH.find(f=>f.id===this.data.marketOrder?.fishId)||this.locationFish()[0]||FISH[0];}
 fulfillMarketOrder(index){this.resetMarketOrder();const item=this.data.inventory[index];const target=this.marketFish();const orderLocation=getLocation(this.data.marketOrder.location);if(!item||item.sold||item.name!==target.name||item.location!==orderLocation.id||this.data.marketOrder.claimed){this.say("Для заказа нужна "+target.name+" из локации «"+orderLocation.name+"».");return;}const bonus=Math.round(item.reward*.75);const payout=item.reward+bonus;item.sold=true;this.data.marketOrder.claimed=true;this.data.coins+=payout;this.persist();this.updateWallet();this.openPanel("Рыбный рынок");this.say("Заказ выполнен! Покупатель заплатил "+payout+" монет, включая бонус "+bonus+".");}
 sellAllFish(){this.resetMarketOrder();const target=this.marketFish();const order=this.data.marketOrder;const {available,reserved}=partitionFishForSale(this.data.inventory,{fishId:target.id,fishName:target.name,location:order.location,claimed:order.claimed});if(!available.length){this.say(reserved.length?"Подходящая рыба сохранена для заказа дня. Сначала сдай её на рыбном рынке.":"В садке нет рыбы для продажи.");return;}const total=available.reduce((sum,fish)=>sum+fish.reward,0);const note=reserved.length?" "+reserved.length+" рыб для заказа дня будут сохранены.":"";if(!window.confirm("Продать "+available.length+" рыб за "+total+" монет?"+note))return;available.forEach(fish=>fish.sold=true);this.data.coins+=total;this.persist();this.updateWallet();this.openPanel("Рюкзак");this.say("Продано: "+available.length+" рыб. Получено "+total+" монет."+(reserved.length?" Для заказа дня сохранено: "+reserved.length+"." :""));}
 sellFish(index,fromCatch=false){const fish=this.data.inventory[index];if(!fish||fish.sold){this.say("Эта рыба уже продана или отсутствует.");return;}this.resetMarketOrder();const target=this.marketFish();const order=this.data.marketOrder;if(!order.claimed&&fish.location===order.location&&(fish.fishId===target.id||fish.name===target.name)){this.say("Эта рыба нужна для заказа дня. Сдай её на рыбном рынке, чтобы получить бонус +75%.");return;}fish.sold=true;this.data.coins+=fish.reward;this.persist();this.updateWallet();if(fromCatch){$("catch").classList.remove("open");this.activeCatch=null;this.setState("idle");$("action").textContent="Забросить удочку";}else this.openPanel("Рюкзак");this.say("Продано: "+fish.name+" за "+fish.reward+" монет. Деньги зачислены!");}
  locationAction(id){const location=getLocation(id);if(!location)return;const level=this.levelInfo().level;if(level<location.level){this.say("Эта локация откроется на "+location.level+" уровне. Твой уровень: "+level+".");return;}if(this.biteTimer)clearTimeout(this.biteTimer);if(this.castTimer)clearTimeout(this.castTimer);this.biteTimer=null;this.castTimer=null;this.holding=false;this.progress=0;this.pendingCatch=null;this.activeCatch=null;this.reelingMechanic=null;this.castUsedBait=false;this.state="idle";this.scene.resetForLocation?.();this.data.location=id;this.applyLocation();this.locationRegion=location.region;this.locationView="waters";this.persist();this.updateWallet();this.setState("idle");$("action").textContent="Забросить удочку";$("action").setAttribute("aria-label","Забросить удочку");$("catch").classList.remove("open");this.openPanel("Локации");this.say("Ты отправился на локацию: "+location.name+".");}
 shopAction(action,id){const gear=this.data.equipment;Object.assign(gear,normalizeTackle(gear));const purchase={"buy-reel":"reels","buy-line":"lines","buy-hook":"hooks"}[action];if(purchase){const result=buyTackleItem(gear,purchase,id,this.data.coins);if(!result.ok)this.say(result.reason);else{this.data.coins-=result.cost;this.say("Куплено и установлено: "+result.item.name+".");}}const rod=RODS.find(item=>item.id===id);if(action==="buy-rod"&&rod&&!gear.ownedRods.includes(id)){if(this.data.coins<rod.price){this.say("Недостаточно монет для покупки.");return;}this.data.coins-=rod.price;gear.ownedRods.push(id);gear.rod=id;this.say("Куплено: "+rod.name+". Снасть уже выбрана.");}else if(action==="equip-rod"&&rod&&gear.ownedRods.includes(id)){gear.rod=id;this.say("Выбрано удилище: "+rod.name+".");}else if(action==="equip-reel"&&gear.ownedReels?.includes(id)){gear.reel=id;this.say("Установлена катушка: "+(FLOAT_TACKLE.reels.find(x=>x.id===id)?.name||id)+".");}else if(action==="equip-line"&&gear.ownedLines?.includes(id)){gear.line=id;this.say("Установлена леска: "+(FLOAT_TACKLE.lines.find(x=>x.id===id)?.name||id)+".");}else if(action==="equip-hook"&&gear.ownedHooks?.includes(id)){gear.hook=id;this.say("Установлен крючок: "+(FLOAT_TACKLE.hooks.find(x=>x.id===id)?.name||id)+".");}else if(action==="buy-bait"){if(gear.bait>=99){this.say("Запас червей уже полный.");return;}if(this.data.coins<90){this.say("Недостаточно монет для наживки.");return;}this.data.coins-=90;const added=Math.min(3,99-gear.bait);gear.bait+=added;this.say("Куплено порций червей: "+added+".");}else if(action==="buy-bait-type"){const bait=BAITS.find(item=>item.id===id&&item.id!=="worms");if(!bait)return;gear.baitStock=gear.baitStock||{maggots:0,bloodworms:0,corn:0};const stock=gear.baitStock[id]||0;if(stock>=99){this.say("Запас наживки уже полный.");return;}if(this.data.coins<bait.price){this.say("Недостаточно монет для покупки.");return;}this.data.coins-=bait.price;const added=Math.min(3,99-stock);gear.baitStock[id]=stock+added;this.say("Куплено порций: "+added+" · "+bait.name+".");}else if(action==="equip-bait"){const bait=BAITS.find(item=>item.id===id);const stock=id==="worms"?gear.bait:(gear.baitStock?.[id]||0);if(!bait||stock<=0){this.say("Этой наживки нет в запасе.");return;}gear.selectedBait=id;this.say("Выбрана наживка: "+bait.name+".");}else if(action==="buy-groundbait"){const mix=GROUNDBAITS.find(item=>item.id===id);if(!mix)return;gear.groundbaitStock=gear.groundbaitStock||{universal:0,peaceful:0,predator:0};const stock=gear.groundbaitStock[id]||0;if(stock>=99){this.say("Запас прикормки уже полный.");return;}if(this.data.coins<mix.price){this.say("Недостаточно монет для покупки.");return;}this.data.coins-=mix.price;const added=Math.min(3,99-stock);gear.groundbaitStock[id]=stock+added;gear.selectedGroundbait=id;this.say("Куплено порций прикормки: "+added+" · "+mix.name+". Она выбрана.");}else if(action==="equip-groundbait"){const mix=GROUNDBAITS.find(item=>item.id===id);if(!mix||(gear.groundbaitStock?.[id]||0)<=0){this.say("Этой прикормки нет в запасе.");return;}gear.selectedGroundbait=id;this.say("Выбрана прикормка: "+mix.name+".");}this.scene.setRod(gear.rod);this.persist();this.updateWallet();this.openPanel("Магазин");}
 claimDaily(){this.resetDaily();if(this.data.daily.caught<3||this.data.daily.claimed)return;this.data.daily.claimed=true;this.data.coins+=150;this.persist();this.updateWallet();this.openPanel("Задания");this.say("Ежедневная награда получена: 150 монет!");}
 action(){if(this.state==="idle")this.cast();else if(this.state==="bite")this.startReel();}
 cast(){this.data.stats.casts++;this.persist();clearTimeout(this.biteTimer);clearTimeout(this.castTimer);clearTimeout(this.biteExpiryTimer);const selectedBait=this.data.equipment.selectedBait||"worms";const baitStock=selectedBait==="worms"?this.data.equipment.bait:(this.data.equipment.baitStock?.[selectedBait]||0);this.castBaitId=baitStock>0?selectedBait:null;this.castUsedBait=!!this.castBaitId;if(this.castBaitId){if(selectedBait==="worms")this.data.equipment.bait--;else this.data.equipment.baitStock[selectedBait]--;this.persist();}const selectedGroundbait=this.data.equipment.selectedGroundbait||"universal";const groundbaitStock=this.data.equipment.groundbaitStock?.[selectedGroundbait]||0;const selectedMix=GROUNDBAITS.find(item=>item.id===selectedGroundbait);this.castGroundbaitId=groundbaitStock>0&&selectedMix?selectedGroundbait:null;this.castGroundbaitBonus=this.castGroundbaitId?selectedMix.bonus:1;if(this.castGroundbaitId){this.data.equipment.groundbaitStock[selectedGroundbait]--;this.persist();}this.setState("casting");$("action").textContent="Заброс удочки…";this.say(this.data.equipment.rod==="spinning"?"Замах… блесна летит к камышам.":this.data.equipment.rod==="sea"?"Мощный заброс… оснастка уходит на глубину.":"Замах… леска летит к камышам.");this.castTimer=setTimeout(()=>{if(this.state!=="casting")return;this.setState("waiting");$("action").textContent="Ожидание поклёвки";this.say(this.data.equipment.rod==="spinning"?"Блесна в воде. Начинай проводку.":this.data.equipment.rod==="sea"?"Оснастка достигла глубины. Ждём поклёвку…":"Поплавок лёг на воду. Вокруг тихо…");this.biteTimer=setTimeout(()=>{if(this.state!=="waiting")return;this.setState("bite");$("action").textContent="Подсечь";$("action").setAttribute("aria-label","Подсечь рыбу");this.haptic("medium");this.say("Поклёвка! Подсекай — у тебя 2 секунды.");this.biteExpiryTimer=setTimeout(()=>{if(this.state!=="bite")return;this.castUsedBait=false;this.castBaitId=null;this.castGroundbaitId=null;this.castGroundbaitBonus=1;this.setState("idle");$("action").textContent="Забросить удочку";$("action").setAttribute("aria-label","Забросить удочку");this.say("Не успел! Рыба сорвалась.");},BITE_WINDOW_MS);},getBiteDelay(baitUsed,Math.random,this.castGroundbaitBonus));},900);}
 startReel(){if(this.state!=="bite")return;clearTimeout(this.biteExpiryTimer);const fish=chooseFish(Math.random,this.castBaitId||this.castUsedBait,this.locationFish(),FIXED_FISHING_DEPTH_METERS,this.castGroundbaitId);this.castGroundbaitId=null;this.castGroundbaitBonus=1;const locationRange=this.currentLocation().weightRanges?.[fish.id]||LOCATION_FISH_WEIGHT_RANGES[this.currentLocation().id]?.[fish.id]||{};const caught=calculateCatch({...fish,...locationRange});this.pendingCatch={...fish,weight:caught.weight,reward:caught.reward};this.castUsedBait=false;this.castBaitId=null;const rodId=this.data.equipment.rod||"rod01";const rodFight=ROD_FIGHT_CONFIG[rodId]||ROD_FIGHT_CONFIG.rod01;const fightProfile=getFishFightProfile(fish,caught.weight);const tackle=getEquippedFloatTackle(this.data.equipment,rodFight);const rigCheck=validateFloatRig(tackle);if(!rigCheck.valid){this.say(rigCheck.reason);this.setState("idle");return;}this.reelingMechanic=new FloatFightSimulation({id:fish.id,name:fish.name,weightKg:caught.weight,...fightProfile},{rod:rodFight,reel:tackle.reel,line:tackle.line,hook:tackle.hook});this.reelingMechanic.start();this.progress=0;this.holding=false;this.markerPosition=8;this.gaugeFillPosition=8;this.scene.reelProgress=0;$("marker").style.left="8%";$("marker").classList.remove("fish-struggling","over-tension");$("gaugeWrap").classList.remove("fish-struggling","over-tension");if($("gaugeFill"))$("gaugeFill").style.width="8%";this.setState("hookset");$("action").textContent="Тянуть";setTimeout(()=>{if(this.state==="hookset"){this.setState("reeling");}},190);$("action").setAttribute("aria-label","Нажимайте «Тянуть», чтобы подтягивать рыбу к берегу");this.say("Поклёвка! Нажимай «Тянуть» в нужный момент: тяжёлая рыба будет оттягивать прогресс назад.");}
 updateEnvironmentLabel(){const date=new Date();const hour=date.getHours();const phase=hour<6?"НОЧЬ":hour<11?"УТРО":hour<17?"ДЕНЬ":hour<21?"ВЕЧЕР":"НОЧЬ";const weather=["ЯСНО","ОБЛАЧНО","ДОЖДЬ"][(date.getDate()+date.getMonth())%3];const label=$("location");if(label)label.textContent=this.currentLocation().name.toLocaleUpperCase("ru-RU")+" · "+phase+" · "+weather;}
 loop(time){if(time-this.lastEnvironmentUpdate>10000){this.updateEnvironmentLabel();this.lastEnvironmentUpdate=time;}const dt=this.last?Math.min((time-this.last)/1000,.05):0;this.last=time;if(this.state==="reeling"&&this.reelingMechanic){this.reelingMechanic.setPulling(this.holding);const reel=this.reelingMechanic.update(dt);this.progress=reel.distanceToShore/100;const smooth=1-Math.exp(-REELING_UI_CONFIG.markerSmoothing*dt);const fillSmooth=1-Math.exp(-REELING_UI_CONFIG.fillSmoothing*dt);const tensionTarget=reel.fishMarkerX;const dangerTarget=reel.dangerMeter;this.markerPosition+=(tensionTarget-this.markerPosition)*smooth;this.gaugeFillPosition=(this.gaugeFillPosition??8)+(dangerTarget-(this.gaugeFillPosition??8))*fillSmooth;$("marker").style.left=this.markerPosition+"%";const gaugeFill=$("gaugeFill");if(gaugeFill){gaugeFill.style.width=this.gaugeFillPosition+"%";gaugeFill.parentElement?.setAttribute("aria-valuenow",String(Math.round(reel.dangerMeter)));}$("marker").classList.toggle("over-tension",reel.overTension);$("gaugeWrap").classList.toggle("over-tension",reel.overTension);$("marker").classList.toggle("fish-struggling",reel.isStruggling);$("gaugeWrap").classList.toggle("fish-struggling",reel.isStruggling);$("marker").style.setProperty("--surge-start",(reel.struggleDirection*-1.5)+"px");$("marker").style.setProperty("--surge-end",(reel.struggleDirection*1.5)+"px");// Drive rod bend and line tautness from actual simulated line stress, not the gauge marker position.
this.scene.externalTension=Math.max(0,Math.min(1,reel.lineStress/100));this.scene.reelProgress=reel.distanceToShore/100;if(reel.state==="caught")this.landFish();else if(reel.state==="escaped")this.loseFish(false);}this.scene.update(dt,time,this.progress,this.holding);this.scene.draw();requestAnimationFrame(this.loop);}
 loseFish(lineBroken=false){if(this.state!=="reeling")return;this.haptic("error");this.holding=false;this.pendingCatch=null;this.reelingMechanic=null;this.scene.externalTension=null;$("marker").classList.remove("over-tension");$("gaugeWrap").classList.remove("over-tension");this.setState("idle");$("marker").classList.remove("fish-struggling","over-tension");$("gaugeWrap").classList.remove("fish-struggling","over-tension");this.scene.externalTension=null;$("action").textContent="Забросить удочку";$("action").setAttribute("aria-label","Забросить удочку");this.say(lineBroken?"Леска не выдержала перегрузки и оборвалась. Во время рывка ослабляй натяжение.":"Рыба сорвалась с крючка. Попробуй ещё раз, не перетягивай леску и делай паузы.");}
 landFish(){if(this.state!=="reeling")return;this.haptic("success");this.holding=false;const splashPoint=this.scene.getFloatPosition();this.scene.triggerCatchSplash(splashPoint);const fish=this.pendingCatch||(()=>{const f=chooseFish(Math.random,this.castUsedBait,this.locationFish());const c=calculateCatch(f);return {...f,weight:c.weight,reward:c.reward};})();this.pendingCatch=null;this.reelingMechanic=null;this.scene.externalTension=null;$("marker").classList.remove("fish-struggling","over-tension");$("gaugeWrap").classList.remove("fish-struggling","over-tension");this.activeCatch=fish;const {weight,reward}=fish;this.data.caught++;this.resetDaily();this.data.daily.caught++;this.data.stats.bestWeight=Math.max(this.data.stats.bestWeight,weight);
  const locationId=this.currentLocation().id;
  const previousSpeciesBest=Number(this.catchRecords.bestBySpecies[fish.id])||0;
  const previousLocationBest=Number(this.locationRecords[locationId])||0;
  const isNewRecord=weight>previousSpeciesBest||weight>previousLocationBest;
  this.catchRecords.counts[fish.id]=(Number(this.catchRecords.counts[fish.id])||0)+1;
  this.catchRecords.bestBySpecies[fish.id]=Math.max(previousSpeciesBest,weight);
  this.locationRecords[locationId]=Math.max(previousLocationBest,weight);
  try{localStorage.setItem(CATCH_RECORDS_CONFIG.storageKey,JSON.stringify(this.catchRecords));localStorage.setItem(CATCH_RECORDS_CONFIG.locationRecordsKey,JSON.stringify(this.locationRecords));}catch{}
  this.data.inventory.push({name:fish.name,fishId:fish.id,location:locationId,weight,reward,at:Date.now(),sold:false,newRecord:isNewRecord});this.persist();this.updateWallet();this.updateIdentity();this.setState("result");$("action").textContent="Забросить удочку";$("fishName").textContent=fish.name;$("fishArt").innerHTML=fishImage(fish,"fish-result-image");$("fishInfo").textContent="Вес: "+weight.toFixed(2)+" кг · Цена продажи: "+reward+" монет"+(isNewRecord?" · Новый рекорд!":"");
  $("fishInfo").classList.toggle("new-record",isNewRecord);$("sellCatch").textContent="Продать за "+reward+" ◈";$("catch").classList.add("open");this.say("Отличный улов!");}
 inviteFriend(){const botUrl="https://t.me/Rybnoe_mestoo_bot?start=friend";const text="Пойдём рыбачить вместе в «Рыбное место»! Заходи, выбирай снасти и попробуй поймать свой первый трофей.";const shareUrl="https://t.me/share/url?url="+encodeURIComponent(botUrl)+"&text="+encodeURIComponent(text);const tg=window.Telegram?.WebApp;if(typeof tg?.openTelegramLink==="function"){tg.openTelegramLink(shareUrl);return;}if(typeof navigator.share==="function"){navigator.share({title:"Рыбное место",text,url:botUrl}).catch(()=>{});return;}if(navigator.clipboard?.writeText){navigator.clipboard.writeText(botUrl).then(()=>this.say("Ссылка на игру скопирована. Отправь её другу!")).catch(()=>this.say("Ссылка для друга: "+botUrl));return;}this.say("Ссылка для друга: "+botUrl);}
 openPanel(title){const content=this.panelContent(title);$("panelTitle").textContent=title;$("panelGrid").innerHTML=content;$("modal").classList.toggle("backpack-open",title==="Рюкзак");$("panel").classList.toggle("backpack-panel",title==="Рюкзак");$("modal").classList.toggle("shop-open",title==="Магазин");$("panel").classList.toggle("shop-panel",title==="Магазин");$("modal").classList.toggle("duel-open",title==="Дуэли");$("panel").classList.toggle("duel-panel",title==="Дуэли");this.prepareRodThumbnails();$("modal").classList.add("open");}
 prepareRodThumbnails(){document.querySelectorAll("#panelGrid img.gear-photo[src*='assets/rods/']").forEach(element=>{if(element.dataset.cutout==="1")return;element.dataset.cutout="1";const image=new Image();image.onload=()=>{const silhouette=this.scene.prepareRodArtwork(image,false);if(silhouette)element.src=silhouette.toDataURL("image/png");};image.src=element.src;});}
 closePanel(){$("modal").classList.remove("open","backpack-open","shop-open","duel-open");$("panel").classList.remove("backpack-panel","shop-panel","duel-panel");}
 panelContent(title){
  const tile=(art,name,desc)=>'<div class="tile menu-link" data-open-panel="'+name+'"><div class="art">'+artMarkup(art)+'</div><b>'+name+'</b><small>'+desc+'</small></div>';
  const records=this.data.inventory;
  const totalWeight=records.reduce((sum,item)=>sum+item.weight,0);
  const counts=Object.fromEntries(FISH.map(f=>[f.name,records.filter(item=>item.name===f.name)]));
  if(title==="Локации"){
   const level=this.levelInfo().level;
   if(this.locationView!=="waters"||!this.locationRegion){
    const cards=REGIONS.map(region=>{
     const count=LOCATIONS.filter(location=>location.region===region.name).length;
     const current=LOCATIONS.some(location=>location.id===this.data.location&&location.region===region.name);
     const preview=LOCATIONS.find(location=>location.region===region.name);
     return '<button class="tile region-card '+(current?"region-current":"")+'" data-location-region="'+escapeHtml(region.name)+'"><div class="location-preview" style="background-image:url(./assets/'+(preview?.asset||"kamyshovoe-lake.svg")+')" role="img" aria-label="'+escapeHtml(region.name)+'"></div><b>'+escapeHtml(region.name)+'</b><small>'+escapeHtml(region.description)+'<br>Водоёмов: '+count+'</small><span class="fish-open-label">Открыть регион →</span></button>';
    }).join("");
    return '<div class="region-intro"><b>Выбор региона</b><small>Сначала выбери часть мира, затем открой один из её водоёмов.</small></div>'+cards;
   }
   const region=REGIONS.find(item=>item.name===this.locationRegion);
   const locations=LOCATIONS.filter(location=>location.region===this.locationRegion);
   const cards=locations.map(location=>{
    const selected=this.data.location===location.id,unlocked=level>=location.level,disabled=selected||!unlocked;
    return '<div class="tile location-card '+(selected?"location-selected":"")+'"><div class="location-preview" style="background-image:url(./assets/'+location.asset+')" role="img" aria-label="Пейзаж: '+escapeHtml(location.name)+'"></div><b>'+escapeHtml(location.name)+'</b><small>'+escapeHtml(location.subtitle)+'<br>'+escapeHtml(location.water)+'<br>Сложность: '+escapeHtml(location.difficulty||"Обычная")+'<br>Открытие на '+location.level+' уровне</small><button class="task-claim" data-location="'+location.id+'" '+(disabled?"disabled":"")+'>'+(selected?"Текущий водоём":unlocked?"Выбрать водоём":"Откроется на "+location.level+" уровне")+'</button></div>';
   }).join("");
   return '<button class="fish-back location-back" data-location-back>← Все регионы</button><div class="region-intro"><b>'+escapeHtml(region?.name||this.locationRegion)+'</b><small>Выбери водоём в этом регионе. Текущий фон, рыбы и параметры ловли применяются после выбора.</small></div>'+(cards||'<div class="tile"><small>В этом регионе пока нет водоёмов.</small></div>');
  }
  if(title==="Задания"){
   this.resetDaily();const done=this.data.daily.caught>=3,claimed=this.data.daily.claimed;
   return '<div class="tile daily-task"><div class="art">'+artMarkup("🎣")+'</div><b>Удачный клёв</b><small>Поймайте 3 рыбы за день.<br>Прогресс: '+Math.min(3,this.data.daily.caught)+' / 3</small><div class="task-progress"><i style="width:'+Math.min(100,this.data.daily.caught/3*100)+'%"></i></div><button class="task-claim" data-claim-daily '+(!done||claimed?'disabled':'')+'>'+(claimed?'Награда получена':done?'Забрать 150 ◈':'Награда: 150 ◈')+'</button></div><div class="tile"><div class="art">'+artMarkup("📅")+'</div><b>Ежедневное задание</b><small>Задание обновляется каждый новый день.</small></div>';
  }
  if(title==="Дуэли"){
   return '<div class="duel-hero"><div class="duel-emblem">⚔</div><div><span class="duel-kicker">ЗОЛОТЫЕ ПОЕДИНКИ</span><h3>Рыбацкая дуэль</h3><p>Испытай удачу и мастерство в честном состязании с другим игроком.</p></div></div><div class="duel-wallet"><span>Твой золотой баланс</span><b>✦ '+Math.max(0,Number(this.data.gold)||0).toLocaleString("ru-RU")+'</b></div><div class="duel-actions"><div class="duel-option"><span class="duel-option-icon">＋</span><b>Создать дуэль</b><small>Выбрать соперника и размер ставки</small><em>Скоро</em></div><div class="duel-option"><span class="duel-option-icon">⚔</span><b>Найти соперника</b><small>Посмотреть открытые вызовы игроков</small><em>Скоро</em></div><div class="duel-option"><span class="duel-option-icon">◷</span><b>Мои дуэли</b><small>Ожидающие, активные и завершённые</small><em>Скоро</em></div><div class="duel-option"><span class="duel-option-icon">♜</span><b>История поединков</b><small>Результаты и выигранное золото</small><em>Скоро</em></div></div><div class="duel-rules"><b>Правила честной игры</b><ul><li>Оба игрока подтверждают сумму ставки.</li><li>Золото резервируется только после согласия обоих.</li><li>Победитель получает общий банк.</li><li>При отмене ставки возвращаются владельцам.</li><li>Сумма ставки ограничивается правилами игры.</li></ul></div><div class="duel-notice">Онлайн-дуэли появятся после подключения серверной системы. Сейчас ставки не принимаются и золото не списывается.</div>';
  }
  if(title==="Рыбный рынок"){
   this.resetMarketOrder();const target=this.marketFish();const orderLocation=getLocation(this.data.marketOrder.location);const orderDone=this.data.marketOrder.claimed;const matching=this.data.inventory.filter(item=>!item.sold&&item.name===target.name&&item.location===orderLocation.id).length;
   const rewardHint=orderDone?"Сегодняшний заказ уже выполнен.":("Сдай "+target.name+" и получи +75% к обычной цене. Подходящих рыб в садке: "+matching+".");
   return '<div class="market-order"><div class="market-kicker">ЗАКАЗ ДНЯ · '+this.data.marketOrder.date.split("-").reverse().join(".")+'</div><div class="market-art">'+fishImage(target,"market-fish")+'</div><h3>'+target.name+'</h3><p>'+rewardHint+'</p><div class="market-bonus">'+(orderDone?"✓ ЗАКАЗ ВЫПОЛНЕН":"+75% к цене продажи")+'</div></div><div class="market-note">Место заказа: '+orderLocation.name+'. Для сдачи нужна рыба, пойманная именно здесь. Заказ обновится завтра.</div>';
  }
  if(title==="Рюкзак"){
   const category=this.backpackCategory||"gear";
   const tab=this.backpackTab||"gear";
   const categories=[["gear","♧","Снасти"],["spinning","🎣","Спиннинг"],["trolling","⚓","Троллинг"],["nets","網","Сачки"],["fish","🐟","Рыба"],["food","🍓","Еда"],["passes","▣","Пропуска"]];
   const tabs=category==="gear"?[["gear","Снасти"],["bait","Наживка"],["feed","Подкормка"],["sets","Наборы"]]:category==="food"?[["bait","Еда"],["feed","Подкормка"]]:category==="fish"?[["all","Весь улов"],["fresh","Не продана"],["sold","Продана"]]:[];
   const sidebar='<aside class="backpack-sidebar">'+categories.map(([id,icon,label])=>'<button class="backpack-category '+(category===id?'active':'')+'" data-backpack-category="'+id+'"><span>'+icon+'</span><b>'+label+'</b></button>').join("")+'</aside>';
   const tabbar=tabs.length?'<div class="backpack-tabs">'+tabs.map(([id,label])=>'<button data-backpack-tab="'+id+'" class="'+(tab===id?'active':'')+'">'+label+'</button>').join("")+'</div>':'';
   const equippedRod=RODS.find(rod=>rod.id===this.data.equipment.rod)||RODS[0];
   const ownedRods=RODS.filter(rod=>this.data.equipment.ownedRods.includes(rod.id));
   const rodCards=ownedRods.map(rod=>'<button class="backpack-item '+(rod.id===equippedRod.id?'selected':'')+'" data-shop="equip-rod" data-id="'+rod.id+'"><span class="backpack-item-art">'+gearIcon(rod.id)+'</span><b>'+escapeHtml(rod.name)+'</b><small>'+Math.round(rod.speed/0.34*100)+'% · прочность снасти</small><em>'+(rod.id===equippedRod.id?'Установлена':'В наличии')+'</em></button>').join("");
   const baitCards=BAITS.map(bait=>{const stock=bait.id==="worms"?this.data.equipment.bait:(this.data.equipment.baitStock?.[bait.id]||0);return '<button class="backpack-item '+(this.data.equipment.selectedBait===bait.id?"selected":"")+'" data-shop="equip-bait" data-id="'+bait.id+'"><span class="backpack-item-art">'+gearIcon(bait.id==="worms"?"bait":bait.id)+'</span><b>'+bait.name+'</b><small>'+bait.description+'</small><em>'+(this.data.equipment.selectedBait===bait.id?"Выбрана · ":"")+(stock?"В запасе: "+stock+" порц.":"Нет в запасе")+"</em></button>";}).join("");
   const empty=(heading,description,action)=>'<div class="backpack-empty"><div class="backpack-empty-icon">🎒</div><b>'+heading+'</b><p>'+description+'</p>'+(action?'<button data-open-panel="Магазин">Перейти в магазин</button>':'')+'</div>';
   let body="";
   if(category==="gear"&&tab==="gear"){
    body='<div class="backpack-section-title">Удочки · '+ownedRods.length+' в рюкзаке</div><div class="backpack-items">'+rodCards+'</div>';
   }else if(category==="gear"&&tab==="bait"){
    body='<div class="backpack-section-title">Наживка и насадки</div><div class="backpack-items">'+baitCards+'</div>';
   }else if(category==="gear"&&tab==="feed"){
    body=empty("Подкормки пока нет","Здесь будут храниться прикормочные смеси и добавки.",true);
   }else if(category==="gear"&&tab==="sets"){
    body=empty("Наборов пока нет","Готовые комплекты снастей появятся здесь.",true);
   }else if(category==="food"){
    body=empty("Провизия пока не добавлена","Еда и напитки будут отдельной системой расходуемых предметов.",true);
   }else if(category==="fish"){
    const list=records.map((f,index)=>({...f,index})).filter(f=>tab==="fresh"?!f.sold:tab==="sold"?f.sold:true).sort((a,b)=>b.at-a.at);
    const fishCards=list.map(f=>{const species=FISH.find(item=>item.name===f.name);const orderMatch=this.data.marketOrder?.claimed!==true&&f.name===this.marketFish().name&&f.location===this.data.marketOrder.location;return '<div class="backpack-fish-item"><div class="backpack-fish-art">'+(species?fishImage(species):'🐟')+'</div><div class="backpack-fish-copy"><b>'+escapeHtml(f.name)+'</b><small>'+f.weight.toFixed(2)+' кг · '+getLocation(f.location).name+'</small><small>'+new Date(f.at).toLocaleDateString("ru-RU")+'</small></div>'+(f.sold?'<span class="sold-label">Продана</span>':orderMatch?'<button class="order-button" data-order-index="'+f.index+'">Сдать</button>':'<button class="sell-button" data-sell-index="'+f.index+'">Продать · '+f.reward+' ◈</button>')+'</div>';}).join("");
    body='<div class="backpack-section-title">Улов · '+list.length+' рыб</div><div class="backpack-fish-list">'+(fishCards||empty("Пока нет улова","Поймай первую рыбу — она появится здесь.",false))+'</div>';
   }else if(category==="spinning"){
    body=empty("Спиннингов пока нет","Этот раздел подготовлен для отдельной коллекции спиннингов. Сейчас в рюкзаке только поплавочные удочки.",false);
   }else if(category==="trolling"){
    body=empty("Снасти для троллинга появятся позже","Здесь будут храниться удилища и оснастка для троллинговой ловли.",false);
   }else if(category==="nets"){
    body=empty("Подсаков пока нет","Когда подсак появится в снаряжении, он будет отображаться здесь.",true);
   }else if(category==="passes"){
    body=empty("Пропусков пока нет","Лицензии и специальные пропуска будут отображаться в этом разделе.",false);
   }else{
    body=empty("Пока пусто","Предметы этого раздела появятся здесь.",false);
   }
   const totalBaits=this.data.equipment.bait+Object.values(this.data.equipment.baitStock||{}).reduce((sum,count)=>sum+count,0);const stats='<div class="backpack-summary"><span><b>'+ownedRods.length+'</b><small>удочек</small></span><span><b>'+totalBaits+'</b><small>наживок</small></span><span><b>'+records.length+'</b><small>рыб поймано</small></span></div>';
   const content='<section class="backpack-content">'+tabbar+stats+body+'</section>';
   return '<div class="backpack-layout">'+sidebar+content+'</div>';
  }
  if(title==="Магазин"){
   const categories=[
    ["gear","Снасти","Удочки, крючки, лески, наживки и подкормки","🎣"],
    ["spinning","Спиннинги","Спиннинги, катушки и блёсны","🌀"],
    ["trolling","Троллинг","Троллинговые снасти, катушки и блёсны","⚓"],
    ["landing","Сачки","Разные виды сачков — каталог будет дополнен","🪝"],
    ["nets","Сети","Сети с разной грузоподъёмностью","🕸️"],
    ["food","Еда","Супы, закуски и напитки","🍲"],
    ["extra","Дома и машины","Лодки, машины, дома и пропуска","🏠"]
   ];
   const category=this.shopCategory||"gear";
   const selected=categories.find(item=>item[0]===category)||categories[0];
   const subcats={
    gear:[["rods","Удочки"],["reels","Катушки"],["hooks","Крючки"],["lines","Лески"],["baits","Наживки"],["groundbait","Подкормки"]],
    spinning:[["spinning-rods","Спиннинг"],["spinning-reels","Катушки"],["lures","Блёсны"]],
    trolling:[["trolling-rods","Троллинг"],["trolling-reels","Катушки"],["trolling-lures","Блёсны"]],
    landing:[["landing-nets","Виды сачков"]],
    nets:[["net-50","Сеть · 50 кг"],["net-100","Сеть · 100 кг"],["net-250","Сеть · 250 кг"]],
    food:[["soups","Супы"],["snacks","Закуски"],["drinks","Напитки"]],
    extra:[["boats","Лодки"],["cars","Машины"],["homes","Дома"],["passes","Пропуска"]]
   };
   const tabs=subcats[category]||[];
   const tab=this.shopTab||tabs[0]?.[0]||"";
   const sidebar='<aside class="shop-sidebar">'+categories.map(([id,name,desc,art])=>'<button class="shop-side-category '+(id===category?'active':'')+'" data-shop-category="'+id+'"><span class="shop-side-icon">'+art+'</span><span>'+name+'</span></button>').join("")+'</aside>';
   const tabBar='<div class="shop-layout">'+sidebar+'<section class="shop-main"><div class="shop-subtabs">'+tabs.map(([id,label])=>'<button data-shop-tab="'+id+'" class="'+(tab===id?'active':'')+'">'+label+'</button>').join("")+'</div>';
   if(category==="gear"&&tab==="rods"){
    const rods=RODS.map(rod=>{const owned=this.data.equipment.ownedRods.includes(rod.id),chosen=this.data.equipment.rod===rod.id;const action=owned?"equip-rod":"buy-rod",label=chosen?"Выбрано":owned?"Выбрать":"Купить · "+rod.price+" ◈";return '<div class="tile shop-item"><div class="art gear-art">'+gearIcon(rod.id)+'</div><b>'+rod.name+'</b><small>'+rod.description+'<br>Скорость вываживания: '+Math.round(rod.speed/0.34*100)+'% от базовой</small><button class="task-claim" data-shop="'+action+'" data-id="'+rod.id+'" '+(chosen?'disabled':'')+'>'+label+'</button></div>';}).join("");
    return tabBar+'<div class="shop-products"><div class="shop-section-caption">Удочки · 12 моделей</div>'+rods+'</div></section></div>';
   }
   if(category==="gear"&&tab==="baits"){
    const products=BAITS.map(bait=>{const stock=bait.id==="worms"?this.data.equipment.bait:(this.data.equipment.baitStock?.[bait.id]||0);const action=bait.id==="worms"?"buy-bait":"buy-bait-type";return '<div class="tile shop-item"><div class="art gear-art">'+gearIcon(bait.id==="worms"?"bait":bait.id)+'</div><b>'+bait.name+'</b><small>'+bait.description+'<br>В запасе: '+stock+' из 99 порций.</small><button class="task-claim" data-shop="'+action+'" data-id="'+bait.id+'" '+(stock>=99?"disabled":"")+'>Купить 3 · '+bait.price+' ◈</button></div>';}).join("");
    return tabBar+'<div class="shop-products">'+products+'</div></section></div>';
   }
   if(category==="gear"&&tab==="groundbait"){
    const products=GROUNDBAITS.map(mix=>{const stock=this.data.equipment.groundbaitStock?.[mix.id]||0;const selected=this.data.equipment.selectedGroundbait===mix.id&&stock>0;return '<div class="tile shop-item"><div class="art gear-art">🥣</div><b>'+mix.name+'</b><small>'+mix.description+'<br>Ускорение ожидания: '+Math.round((mix.bonus-1)*100)+'% · В запасе: '+stock+' из 99 порций.</small><button class="task-claim" data-shop="buy-groundbait" data-id="'+mix.id+'" '+(stock>=99?"disabled":"")+'>Купить 3 · '+mix.price+' ◈</button><button class="task-claim secondary" data-shop="equip-groundbait" data-id="'+mix.id+'" '+(!stock||selected?"disabled":"")+'>'+(selected?"Выбрана":"Использовать") +'</button></div>';}).join("");
    return tabBar+'<div class="shop-products">'+products+'</div></section></div>';
   }
   const catalog={
    "hooks":[["hooks","Крючки","Подбор крючка под размер и вид рыбы."]],
    "lines":[["line","Лески","Лески разной толщины и прочности."]],
    "groundbait":[["groundbait","Подкормки","Смеси для привлечения рыбы к месту ловли."]],
    "spinning-rods":[["spinning","Спиннинги","Отдельная линейка спиннингов будет добавлена следующим этапом."]],
    "spinning-reels":[["reel","Катушки","Катушки для спиннинговой ловли."]],
    "lures":[["lures","Блёсны","Вращающиеся и колеблющиеся блёсны."]],
    "trolling-rods":[["trolling","Троллинговые снасти","Снасти для троллинговой ловли."]],
    "trolling-reels":[["baitcast","Катушки","Катушки для троллинга."]],
    "trolling-lures":[["lures","Блёсны","Блёсны для троллинговой ловли."]],
    "landing-nets":[["net","Сачки","Разные модели и размеры сачков добавим отдельно."]],
    "soups":[["soup","Супы","Еда для восстановления сил рыбака."]],
    "snacks":[["snack","Закуски","Перекусы для рыбалки."]],
    "drinks":[["drink","Напитки","Напитки для рыбака."]],
    "boats":[["boat","Лодки","Лодки для выхода на отдельные водоёмы."]],
    "cars":[["car","Машины","Транспорт для поездок к водоёмам."]],
    "homes":[["home","Дома","Дома и места отдыха рыбака."]],
    "passes":[["pass","Пропуска","Пропуска и разрешения на доступ к водоёмам."]]
   };
   if(category==="nets"){
    const capacities=[50,100,250];
    return tabBar+'<div class="shop-products">'+capacities.map((kg)=>'<div class="tile gear-catalog-item"><div class="art gear-art">🕸️</div><b>Сеть на '+kg+' кг</b><small>Допустимый вес одной рыбы — до '+kg+' кг. Вместимость сети — до 20 рыб.</small></div>').join("")+'</div></section></div>';
   }
   if(category==="gear"&&["hooks","lines","reels"].includes(tab)){
    const group=tab==="hooks"?"hooks":tab==="lines"?"lines":"reels";
    const ownedKey={hooks:"ownedHooks",lines:"ownedLines",reels:"ownedReels"}[group],equippedKey={hooks:"hook",lines:"line",reels:"reel"}[group];
    const items=FLOAT_TACKLE[group].map(item=>{const owned=(this.data.equipment[ownedKey]||[]).includes(item.id),chosen=this.data.equipment[equippedKey]===item.id;const action=owned?"equip-"+(group==="hooks"?"hook":group==="lines"?"line":"reel"):"buy-"+(group==="hooks"?"hook":group==="lines"?"line":"reel");const stat=group==="reels"?"Мощность подмотки: "+item.power:"Прочность: "+item.strength;return '<div class="tile shop-item"><div class="art gear-art">'+gearIcon(group==="hooks"?"hooks":group==="lines"?"line":"reel")+'</div><b>'+item.name+'</b><small>'+item.description+'<br>'+stat+'</small><button class="task-claim" data-shop="'+action+'" data-id="'+item.id+'" '+(chosen?'disabled':'')+'>'+(chosen?"Установлено":owned?"Установить":"Купить · "+item.price+" ◈")+'</button></div>';}).join("");
    return tabBar+'<div class="shop-products">'+items+'</div></section></div>';
   }
   const item=(catalog[tab]||[])[0];
   if(item){
    const [id,name,desc]=item;
    return tabBar+'<div class="shop-products"><div class="tile gear-catalog-item"><div class="art gear-art">'+(category==="gear"?gearIcon(id):artMarkup("🎣"))+'</div><b>'+name+'</b><small>'+desc+'</small><span class="fish-open-label">Каталог будет пополняться</span></div></div></section></div>';
   }
   return tabBar+'<div class="shop-products"><div class="tile daily-task"><b>'+selected[1]+'</b><small>Этот подраздел подготовлен. Наполнение добавим отдельным этапом.</small></div></div></section></div>';
  }
  if(title==="Рыбы"){
   const discovered=FISH.filter(f=>counts[f.name].length).length;
   const localIds=this.currentLocation().fish;
   const filter=this.fishFilter||"local";
   const query=this.fishSearch||"";
   const selected=this.selectedFishId?FISH.find(f=>f.id===this.selectedFishId):null;
   if(selected){
    const guide=getFishGuide(selected);
    const caught=counts[selected.name]||[];
    const best=caught.reduce((max,item)=>Math.max(max,item.weight),0);
    const places=LOCATIONS.filter(location=>location.fish.includes(selected.id));
    const bait=guide.bait.map(item=>'<span class="fish-tag">'+item+'</span>').join("");
    const habitats=places.length?places.map(location=>'<span class="fish-tag">'+location.name+'</span>').join(""):'<span class="fish-muted">Локации ещё уточняются</span>';
    return '<button class="fish-back" data-fish-back>← К списку рыб</button><div class="fish-detail-card"><div class="fish-detail-art">'+fishImage(selected,"fish-detail-image")+'</div><h3>'+escapeHtml(selected.name)+'</h3><div class="fish-rarity">'+escapeHtml(selected.rarity)+'</div><div class="fish-facts"><div><small>Максимальный вес в игре</small><b>'+Number(guide.maxWeight).toLocaleString("ru-RU")+' кг</b></div><div><small>Мой рекорд</small><b>'+(best?best.toFixed(2)+" кг":"Пока нет")+'</b></div><div><small>Поймано</small><b>'+caught.length+' раз</b></div></div><section class="fish-guide-section"><b>На что клюёт</b><div class="fish-tags">'+bait+'</div></section><section class="fish-guide-section"><b>Где клюёт</b><div class="fish-tags">'+habitats+'</div></section><section class="fish-guide-section"><b>Глубина ловли</b><p>'+escapeHtml(guide.depth)+'</p></section><section class="fish-guide-section"><b>Лучшее время</b><p>'+escapeHtml(guide.time)+'</p></section><section class="fish-guide-section"><b>Тип водоёма</b><p>'+escapeHtml(guide.water)+'</p></section><p class="fish-guide-note">'+escapeHtml(guide.note)+'</p></div>';
   }
   const visible=FISH.filter(f=>{
    if(filter==="caught"&&!counts[f.name].length)return false;
    if(filter==="local"&&!localIds.includes(f.id))return false;
    return !query||f.name.toLocaleLowerCase("ru-RU").includes(query);
   });
   const cards=visible.map(f=>{
    const caught=counts[f.name]||[];
    const best=caught.reduce((max,item)=>Math.max(max,item.weight),0);
    const places=LOCATIONS.filter(location=>location.fish.includes(f.id));
    const detail=caught.length?("Мой рекорд: "+best.toFixed(2)+" кг · поймано: "+caught.length):(localIds.includes(f.id)?"Встречается на этой локации":"Вид доступен в других водоёмах");
    return '<button class="tile fish-entry fish-entry-button" data-fish-detail="'+f.id+'"><div class="art">'+fishImage(f)+'</div><b>'+escapeHtml(f.name)+'</b><small>'+escapeHtml(f.rarity)+'<br>До '+Number(f.max).toLocaleString("ru-RU")+' кг<br>'+detail+'</small><span class="fish-open-label">Открыть описание · '+places.length+' локаций</span></button>';
   }).join("");
   const filters=[["local","Эта локация"],["caught","Мой улов"],["all","Все виды"]];
   const controls='<div class="inventory-controls collection-controls">'+filters.map(([id,label])=>'<button data-fish-filter="'+id+'" class="'+(filter===id?'active':'')+'">'+label+'</button>').join("")+'</div>';
   const search='<div class="fish-search"><input id="fishSearch" type="search" placeholder="Найти рыбу по названию…" value="'+escapeHtml(this.fishSearch||"")+'"><button data-fish-search>Найти</button></div>';
   return '<div class="tile daily-task"><div class="art">'+artMarkup("📖")+'</div><b>Энциклопедия рыб</b><small>Открыто видов: '+discovered+' / '+FISH.length+' · найдено: '+visible.length+'</small><div class="task-progress"><i style="width:'+(discovered/FISH.length*100)+'%"></i></div></div>'+search+controls+(cards||'<div class="tile daily-task"><small>По этому запросу рыбы не найдены.</small></div>');
  }
  if(title==="Профиль"){const level=this.levelInfo();const initials=this.playerName.split(/[\\s_]+/).filter(Boolean).slice(0,2).map(p=>Array.from(p)[0]).join("").toUpperCase()||"Р";return '<div class="profile-hero daily-task"><div class="profile-avatar">'+escapeHtml(initials)+'</div><div class="profile-name">'+escapeHtml(this.playerName)+'</div><div class="profile-rank">'+level.rank+' · уровень '+level.level+'</div><div class="profile-progress"><div><span>Опыт рыбака</span><b>'+this.data.caught+' / '+level.next+' уловов</b></div><div class="task-progress"><i style="width:'+level.progress+'%"></i></div></div></div>'+tile("🎣",RODS.find(r=>r.id===this.data.equipment.rod)?.name||RODS[0].name,"Текущая снасть")+tile("🏆",this.data.caught,"Всего поймано")+tile("⚖️",this.data.stats.bestWeight.toFixed(2)+" кг","Самый крупный улов")+tile("🪝",this.data.stats.casts,"Забросов сделано")+tile("📚",FISH.filter(f=>counts[f.name].length).length+" / "+FISH.length,"Открыто видов рыб")+tile("📅",this.data.daily.caught+" / 3","Ежедневное задание")+tile("◈",this.data.coins.toLocaleString("ru-RU"),"Монеты");}

  if(title==="Рекорды"){
   const best=[...records].sort((a,b)=>b.weight-a.weight);
   const totalReward=records.reduce((sum,item)=>sum+item.reward,0);
   const speciesCount=Object.entries(counts).map(([name,list])=>({name,count:list.length})).sort((a,b)=>b.count-a.count);
   const favorite=speciesCount[0]?.count?speciesCount[0]:null;
   const days={};
   records.forEach(item=>{const key=new Date(item.at).toLocaleDateString("ru-RU");days[key]=(days[key]||0)+1;});
   const bestDay=Object.entries(days).sort((a,b)=>b[1]-a[1])[0];
   const top=best.slice(0,5).map((item,index)=>{const species=FISH.find(f=>f.name===item.name);return '<div class="record-entry"><span class="record-place">'+(index+1)+'</span><span class="record-fish">'+(species?fishImage(species):"🐟")+'</span><span class="record-detail"><b>'+item.name+'</b><small>'+new Date(item.at).toLocaleDateString("ru-RU")+' · награда '+item.reward+' ◈</small></span><strong>'+item.weight.toFixed(2)+' кг</strong></div>';}).join("");
   return '<div class="record-summary"><div><small>Самый крупный улов</small><b>'+(best[0]?best[0].weight.toFixed(2)+' кг':'—')+'</b></div><div><small>Заработано за рыбалку</small><b>'+totalReward.toLocaleString("ru-RU")+' ◈</b></div></div>'+tile("🐟",favorite?favorite.name:"Пока нет любимца",favorite?("Поймано "+favorite.count+" раз"):"Поймай первую рыбу")+tile("📅",bestDay?bestDay[0]:"—",bestDay?("Самый удачный день · "+bestDay[1]+" улова"):"Лучший день появится после улова")+tile("⚖️",totalWeight.toFixed(2)+" кг","Общий вес всех рыб")+ '<div class="record-heading">Пять лучших трофеев</div>'+(top||'<div class="tile daily-task"><small>Пока нет рекордов. Первый улов откроет эту страницу.</small></div>');
  }
  if(title==="Достижения"){
   const species=FISH.filter(f=>counts[f.name].length).length;
   const earned=records.reduce((sum,item)=>sum+item.reward,0);
   const milestones=[
    {icon:"🌱",name:"Первый улов",desc:"Поймать первую рыбу",value:this.data.caught,target:1},
    {icon:"🎣",name:"Вхожу во вкус",desc:"Поймать 10 рыб",value:this.data.caught,target:10},
    {icon:"🧺",name:"Полный рюкзак",desc:"Поймать 25 рыб",value:this.data.caught,target:25},
    {icon:"🏆",name:"Ветеран рыбалки",desc:"Поймать 100 рыб",value:this.data.caught,target:100},
    {icon:"📖",name:"Знаток озера",desc:"Открыть все виды рыб",value:species,target:FISH.length},
    {icon:"🐟",name:"Первая коллекция",desc:"Открыть 5 видов рыб",value:species,target:5},
    {icon:"🔎",name:"Ихтиолог",desc:"Открыть 10 видов рыб",value:species,target:10},
    {icon:"⚖️",name:"Тяжёлый трофей",desc:"Поймать рыбу тяжелее 2 кг",value:this.data.stats.bestWeight>=2?1:0,target:1},
    {icon:"🏅",name:"Большой рекорд",desc:"Поймать рыбу тяжелее 3 кг",value:this.data.stats.bestWeight>=3?1:0,target:1},
    {icon:"👑",name:"Легендарный трофей",desc:"Поймать рыбу тяжелее 5 кг",value:this.data.stats.bestWeight>=5?1:0,target:1},
    {icon:"🪝",name:"Терпеливый рыбак",desc:"Сделать 50 забросов",value:this.data.stats.casts,target:50},
    {icon:"🎯",name:"Мастер заброса",desc:"Сделать 200 забросов",value:this.data.stats.casts,target:200},
    {icon:"🗺️",name:"Путешественник",desc:"Открыть 3 локации",value:LOCATIONS.filter(location=>location.level<=this.levelInfo().level).length,target:3},
    {icon:"💰",name:"Первый капитал",desc:"Заработать на уловах 5 000 монет",value:earned,target:5000}
   ];
   const unlocked=milestones.filter(a=>a.value>=a.target).length;
   const cards=milestones.map(a=>{const done=a.value>=a.target;const pct=Math.min(100,a.value/a.target*100);return '<div class="achievement-card '+(done?'unlocked':'')+'"><div class="achievement-icon">'+a.icon+'</div><div class="achievement-copy"><b>'+a.name+'</b><small>'+a.desc+'</small><div class="task-progress"><i style="width:'+pct+'%"></i></div></div><span class="achievement-status">'+(done?'✓':'🔒')+'</span></div>';}).join("");
   return '<div class="tile daily-task"><div class="art">'+artMarkup("🏆")+'</div><b>Коллекция достижений</b><small>Открыто: '+unlocked+' из '+milestones.length+'</small><div class="task-progress"><i style="width:'+unlocked/milestones.length*100+'%"></i></div></div>'+cards;
  }
  if(title==="Меню"){const level=this.levelInfo();const daily=Math.min(3,this.data.daily.caught);return '<div class="welcome-card daily-task"><div class="welcome-kicker">СНОВА ЗДРАВСТВУЙ, РЫБАК</div><b>'+escapeHtml(this.playerName)+'</b><p>Твоё место у воды уже ждёт. Сегодня хороший день для нового рекорда.</p><div class="welcome-stats"><span><b>'+this.data.caught+'</b><small>уловов</small></span><span><b>'+this.data.stats.bestWeight.toFixed(2)+' кг</b><small>рекорд</small></span><span><b>'+this.data.coins+'</b><small>монет</small></span></div><div class="profile-rank">'+level.rank+' · '+level.level+' уровень</div><div class="task-progress"><i style="width:'+level.progress+'%"></i></div></div><div class="tile daily-task"><div class="art">'+artMarkup("🌿")+'</div><b>Задание на сегодня</b><small>Поймай 3 рыбы · прогресс '+daily+'/3</small><div class="task-progress"><i style="width:'+(daily/3*100)+'%"></i></div><button class="task-claim" data-open-panel="Задания">'+(this.data.daily.claimed?'Награда получена':daily>=3?'Забрать 150 монет':'Посмотреть задание')+'</button></div>'+tile("🎒","Рюкзак","Твои уловы и история")+tile("🏪","Магазин","Снасти и наживка")+tile("🐟","Рыбы","Энциклопедия озера")+tile("👤","Профиль","Уровень и достижения")+'<div class="tile menu-link duel-menu-link" data-open-panel="Дуэли"><div class="art">⚔️</div><b>Дуэли на золото</b><small>Соревнования один на один · ставки золотом</small></div>'+'<div class="tile menu-link" data-open-panel="Локации"><div class="art">'+artMarkup("🗺️")+'</div><b>Локации</b><small>Выбери новое место для рыбалки</small></div><div class="tile menu-link" data-open-panel="Достижения"><div class="art">'+artMarkup("🏆")+'</div><b>Достижения</b><small>Награды и личные цели</small></div>'+'<div class="tile menu-link" data-open-panel="Рекорды"><div class="art">'+artMarkup("🥇")+'</div><b>Мои рекорды</b><small>Лучшие трофеи и статистика</small></div>'+'<div class="tile menu-link market-menu-link" data-open-panel="Рыбный рынок"><div class="art">'+artMarkup("🧑‍🌾")+'</div><b>Рыбный рынок</b><small>Особый заказ дня · бонус за нужную рыбу</small></div>'+'<div class="tile daily-task friend-invite-tile"><div class="art">👥</div><b>Позови друзей на рыбалку</b><small>Отправь приглашение в Telegram — пусть друзья тоже попробуют поймать трофей.</small><button class="task-claim" data-invite-friend>Пригласить друга</button></div>';}
  return tile("🎒","Рюкзак","История и вес улова")+tile("🏪","Магазин","Снасти и наживка")+tile("🐟","Рыбы","Энциклопедия и рекорды")+tile("👤","Профиль","Статистика");
 }
}
new Game();
