export const FISH = [
 {id:"karas",name:"Карась",image:"karas.svg",min:.25,max:1.8,coins:75,rarity:"Обычная",chance:23},
 {id:"plotva",name:"Плотва",image:"plotva.svg",min:.15,max:.8,coins:55,rarity:"Обычная",chance:22},
 {id:"okun",name:"Окунь",image:"okun.svg",min:.3,max:1.4,coins:95,rarity:"Необычная",chance:15},
 {id:"leshch",name:"Лещ",image:"leshch.svg",min:.7,max:3.2,coins:115,rarity:"Редкая",chance:9},
 {id:"shchuka",name:"Щука",image:"shchuka.svg",min:1.2,max:8.5,coins:180,rarity:"Очень редкая",chance:6},
 {id:"karp",name:"Карп",image:"karp.svg",min:.8,max:7.5,coins:145,rarity:"Редкая",chance:5},
 {id:"lin",name:"Линь",image:"lin.svg",min:.35,max:2.8,coins:130,rarity:"Редкая",chance:3},
 {id:"krasnoperka",name:"Краснопёрка",image:"krasnoperka.svg",min:.12,max:.95,coins:65,rarity:"Необычная",chance:3},
 {id:"trout",name:"Ручьевая форель",image:"trout.svg",min:.45,max:4.8,coins:240,rarity:"Редкая",chance:3},
 {id:"grayling",name:"Хариус",image:"grayling.svg",min:.35,max:2.6,coins:280,rarity:"Очень редкая",chance:2},
 {id:"piranha",name:"Красная пиранья",image:"piranha.svg",min:.4,max:3.5,coins:320,rarity:"Очень редкая",chance:3},
 {id:"arapaima",name:"Арапайма",image:"arapaima.svg",min:8,max:85,coins:1250,rarity:"Легендарная",chance:1},
 {id:"tuna",name:"Жёлтопёрый тунец",image:"tuna.svg",min:5,max:65,coins:980,rarity:"Очень редкая",chance:2},
 {id:"marlin",name:"Синий марлин",image:"marlin.svg",min:12,max:160,coins:2400,rarity:"Легендарная",chance:1},
 {id:"barracuda",name:"Барракуда",image:"barracuda.svg",min:3,max:32,coins:760,rarity:"Редкая",chance:2}
];

export function chooseFish(random = Math.random, baitUsed = false, fishPool = FISH) {
  const pool = Array.isArray(fishPool) && fishPool.length ? fishPool : FISH;
  const weights = pool.map(fish => fish.chance * (baitUsed && fish.chance <= 10 ? 1.6 : 1));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const roll = Math.min(0.999999, Math.max(0, Number(random()) || 0)) * total;
  let boundary = 0;
  for (let index = 0; index < pool.length; index++) {
    boundary += weights[index];
    if (roll < boundary) return pool[index];
  }
  return pool[pool.length - 1];
}
