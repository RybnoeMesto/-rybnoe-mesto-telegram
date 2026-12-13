export const FISH = [
 {id:"karas",name:"Карась",image:"karas.svg",min:.25,max:1.8,coins:75,rarity:"Обычная",chance:38},
 {id:"plotva",name:"Плотва",image:"plotva.svg",min:.15,max:.8,coins:55,rarity:"Обычная",chance:34},
 {id:"okun",name:"Окунь",image:"okun.svg",min:.3,max:1.4,coins:95,rarity:"Необычная",chance:20},
 {id:"leshch",name:"Лещ",image:"leshch.svg",min:.7,max:3.2,coins:115,rarity:"Редкая",chance:8}
];

export function chooseFish(random = Math.random) {
  const roll = Math.min(0.999999, Math.max(0, Number(random()) || 0)) * 100;
  let boundary = 0;
  for (const fish of FISH) {
    boundary += fish.chance;
    if (roll < boundary) return fish;
  }
  return FISH[FISH.length - 1];
}
