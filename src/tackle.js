export const FLOAT_TACKLE=Object.freeze({
 reels:[{id:"reel01",name:"Катушка Старт",price:0,power:.85,description:"Простая катушка для первых выходов."},{id:"reel02",name:"Речной ход",price:650,power:1.05,description:"Ровная подмотка и уверенный фрикцион."},{id:"reel03",name:"Карповый механизм",price:1450,power:1.3,description:"Запас тяги для тяжёлой рыбы."}],
 lines:[{id:"line01",name:"Леска 0,18 мм",price:0,strength:.8,description:"Тонкая стартовая леска."},{id:"line02",name:"Леска 0,24 мм",price:420,strength:1.05,description:"Универсальный баланс."},{id:"line03",name:"Леска 0,32 мм",price:980,strength:1.4,description:"Усиленная леска."}],
 hooks:[{id:"hook01",name:"Крючок №12",price:0,strength:.8,description:"Небольшой стартовый крючок."},{id:"hook02",name:"Крючок №8",price:300,strength:1.05,description:"Универсальный крепкий крючок."},{id:"hook03",name:"Крючок усиленный",price:760,strength:1.4,description:"Для крупной добычи."}]
});
export function normalizeTackle(value={}) {
 const clean=(key,ids)=>Array.isArray(value[key])?[...new Set([ids[0],...value[key].filter(id=>ids.includes(id))])]:[ids[0]];
 const reels=FLOAT_TACKLE.reels.map(x=>x.id),lines=FLOAT_TACKLE.lines.map(x=>x.id),hooks=FLOAT_TACKLE.hooks.map(x=>x.id);
 const ownedReels=clean("ownedReels",reels),ownedLines=clean("ownedLines",lines),ownedHooks=clean("ownedHooks",hooks);
 return {ownedReels,ownedLines,ownedHooks,reel:ownedReels.includes(value.reel)?value.reel:"reel01",line:ownedLines.includes(value.line)?value.line:"line01",hook:ownedHooks.includes(value.hook)?value.hook:"hook01"};
}
export function getEquippedFloatTackle(equipment={},rodConfig={}) {
 const state=normalizeTackle(equipment),reel=FLOAT_TACKLE.reels.find(x=>x.id===state.reel),line=FLOAT_TACKLE.lines.find(x=>x.id===state.line),hook=FLOAT_TACKLE.hooks.find(x=>x.id===state.hook);
 return {rod:{family:"float",power:rodConfig.rodPower||1,rodPower:rodConfig.rodPower||1},reel:{...reel,reelPower:reel.power,power:reel.power},line:{...line},hook:{...hook},bait:{id:equipment.selectedBait||"worms"}};
}
export function buyTackleItem(equipment,category,id,coins) {
 const list=FLOAT_TACKLE[category],item=list?.find(x=>x.id===id),keys={reels:["ownedReels","reel"],lines:["ownedLines","line"],hooks:["ownedHooks","hook"]},pair=keys[category];
 if(!item||!pair)return {ok:false,reason:"Предмет не найден."};
 const owned=equipment[pair[0]]||[list[0].id];if(owned.includes(id))return {ok:false,reason:"Предмет уже есть."};
 if(coins<item.price)return {ok:false,reason:"Недостаточно монет."};
 equipment[pair[0]]=[...owned,id];equipment[pair[1]]=id;return {ok:true,item,cost:item.price};
}
