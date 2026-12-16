import {baitAttraction} from "./fishing-systems.js?v=float-fight-rebuild-20261216-1";

export const FIXED_FISHING_DEPTH_METERS = 2.0;
export const FISH_DEPTH_RANGES = Object.freeze({
  karas: [0.5, 2.5], plotva: [0.5, 2.5], okun: [0.5, 3.0],
  leshch: [1.5, 4.0], shchuka: [1.0, 4.0], karp: [1.5, 4.0],
  lin: [1.0, 3.0], krasnoperka: [0.5, 2.5]
});


// Весовые диапазоны можно уточнять отдельно для каждой локации и вида.
export const LOCATION_FISH_WEIGHT_RANGES = Object.freeze({
  kamysh: Object.freeze({
    karas: { min: .25, max: 1.8 }, plotva: { min: .15, max: .8 },
    okun: { min: .3, max: 1.4 }, leshch: { min: .7, max: 3.2 },
    shchuka: { min: 1.2, max: 8.5 }, karp: { min: .8, max: 7.5 }
  })
});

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
 {id:"barracuda",name:"Барракуда",image:"barracuda.svg",min:3,max:32,coins:760,rarity:"Редкая",chance:2},
 {id:"catfish",name:"Обыкновенный сом",min:0.8,max:45,coins:210,rarity:"Редкая",chance:5},
 {id:"albino_catfish",name:"Сом-альбинос",min:1,max:55,coins:430,rarity:"Легендарная",chance:1},
 {id:"lake_sturgeon",name:"Озёрный осётр",min:2,max:35,coins:560,rarity:"Легендарная",chance:1},
 {id:"russian_sturgeon",name:"Русский осётр",min:2,max:45,coins:620,rarity:"Легендарная",chance:1},
 {id:"black_buffalo",name:"Чёрный буффало",min:1,max:22,coins:250,rarity:"Очень редкая",chance:3},
 {id:"taimen",name:"Таймень",min:2,max:55,coins:780,rarity:"Легендарная",chance:1},
 {id:"stellate_sturgeon",name:"Севрюга",min:2,max:32,coins:590,rarity:"Легендарная",chance:1},
 {id:"silver_carp",name:"Толстолобик",min:1,max:35,coins:320,rarity:"Очень редкая",chance:3},
 {id:"persian_sturgeon",name:"Персидский осётр",min:2,max:40,coins:680,rarity:"Легендарная",chance:1},
 {id:"white_amur",name:"Белый амур",min:1,max:28,coins:280,rarity:"Редкая",chance:4},
 {id:"zander",name:"Судак",min:0.5,max:12,coins:190,rarity:"Редкая",chance:5},
 {id:"manta",name:"Скат манта",min:15,max:900,coins:2800,rarity:"Легендарная",chance:1},
 {id:"angel_shark",name:"Ангел-хвостокол",min:3,max:35,coins:950,rarity:"Очень редкая",chance:2},
 {id:"herring_shark",name:"Сельдевая акула",min:30,max:250,coins:3500,rarity:"Легендарная",chance:1},
 {id:"halibut",name:"Палтус",min:2,max:180,coins:1600,rarity:"Очень редкая",chance:2},
 {id:"spiny_dogfish",name:"Колючая акула",min:2,max:12,coins:780,rarity:"Очень редкая",chance:3},
 {id:"wrasse",name:"Губан",min:0.2,max:8,coins:180,rarity:"Редкая",chance:5},
 {id:"alfonsino",name:"Альфонсино",min:0.5,max:8,coins:360,rarity:"Очень редкая",chance:3},
 {id:"atlantic_wolffish",name:"Атлантический зубатка",min:1,max:18,coins:520,rarity:"Очень редкая",chance:3},
 {id:"herring",name:"Сельдь",min:0.1,max:1.2,coins:55,rarity:"Обычная",chance:12},
 {id:"flounder",name:"Камбала",min:0.2,max:8,coins:150,rarity:"Редкая",chance:5},
 {id:"haddock",name:"Пикша",min:0.3,max:5,coins:170,rarity:"Редкая",chance:5},
 {id:"ling",name:"Мольва",min:1,max:25,coins:440,rarity:"Очень редкая",chance:3},
 {id:"mackerel",name:"Скумбрия",min:0.2,max:4,coins:140,rarity:"Необычная",chance:7},
 {id:"pollock",name:"Сайда",min:0.3,max:12,coins:230,rarity:"Редкая",chance:5},
 {id:"cod",name:"Треска",min:0.5,max:25,coins:330,rarity:"Редкая",chance:5},
 {id:"seabass",name:"Морской окунь",min:0.3,max:15,coins:390,rarity:"Очень редкая",chance:4},
 {id:"salmon",name:"Лосось",min:1,max:22,coins:580,rarity:"Очень редкая",chance:3},
 {id:"crayfish",name:"Речной рак",min:0.03,max:0.4,coins:35,rarity:"Обычная",chance:8},
 {id:"megalopiranha",name:"Мегапиранья",min:8,max:35,coins:1700,rarity:"Легендарная",chance:2},
 {id:"dunkleosteus",name:"Дунклеостей",min:100,max:1000,coins:9000,rarity:"Легендарная",chance:1},
 {id:"tylosaurus",name:"Тилозавр",min:80,max:1200,coins:9500,rarity:"Легендарная",chance:1},
 {id:"gooloogongia",name:"Гулугонгия",min:1,max:12,coins:1300,rarity:"Легендарная",chance:2},
 {id:"ventastega",name:"Вентастега",min:0.5,max:5,coins:1100,rarity:"Легендарная",chance:2},
 {id:"ptychodus",name:"Птиходус",min:20,max:300,coins:4800,rarity:"Легендарная",chance:1},
 {id:"liopleurodon",name:"Лиоплевродон",min:100,max:1500,coins:12000,rarity:"Легендарная",chance:1},
 {id:"hyneria",name:"Гинерия",min:15,max:120,coins:3300,rarity:"Легендарная",chance:1},
 {id:"styxosaurus",name:"Стиксозавр",min:60,max:700,coins:7800,rarity:"Легендарная",chance:1},
 {id:"xiphactinus",name:"Ксифактин",min:10,max:80,coins:2800,rarity:"Легендарная",chance:2},
 {id:"black_pacu",name:"Чёрный паку",min:1,max:25,coins:430,rarity:"Очень редкая",chance:4},
 {id:"spectacled_caiman",name:"Очковый кайман",min:5,max:50,coins:1300,rarity:"Легендарная",chance:1},
 {id:"red_bellied_pacu",name:"Краснобрюхий паку",min:0.5,max:15,coins:330,rarity:"Редкая",chance:5},
 {id:"lungfish",name:"Южноамериканская двоякодышащая рыба",min:1,max:20,coins:650,rarity:"Очень редкая",chance:2},
 {id:"tambaqui",name:"Тамбаки",min:2,max:35,coins:700,rarity:"Очень редкая",chance:2},
 {id:"river_stingray",name:"Оцеллятный речной скат",min:1,max:25,coins:620,rarity:"Очень редкая",chance:2},
 {id:"green_anaconda",name:"Зелёная анаконда",min:5,max:120,coins:1900,rarity:"Легендарная",chance:1},
 {id:"american_alligator",name:"Американский аллигатор",min:20,max:400,coins:4000,rarity:"Легендарная",chance:1},
 {id:"white_sturgeon",name:"Белый осётр",min:5,max:250,coins:2600,rarity:"Легендарная",chance:1},
 {id:"bull_shark",name:"Бычья акула",min:20,max:300,coins:3200,rarity:"Легендарная",chance:1},
 {id:"electric_eel",name:"Электрический угорь",min:1,max:25,coins:800,rarity:"Очень редкая",chance:2},
 {id:"atlantic_sturgeon",name:"Атлантический осётр",min:5,max:200,coins:2400,rarity:"Легендарная",chance:1},
 {id:"nile_perch",name:"Нильский окунь",min:2,max:180,coins:1700,rarity:"Легендарная",chance:2},
 {id:"goliath_tigerfish",name:"Голиафская тигровая рыба",min:2,max:50,coins:1400,rarity:"Легендарная",chance:2},
 {id:"clarias",name:"Африканский клариевый сом",min:0.5,max:60,coins:650,rarity:"Очень редкая",chance:3},
 {id:"nile_tilapia",name:"Нильская тиляпия",min:0.1,max:5,coins:120,rarity:"Необычная",chance:7},
 {id:"grouper",name:"Групер",min:2,max:250,coins:1800,rarity:"Легендарная",chance:2},
 {id:"moray",name:"Мурена",min:1,max:35,coins:900,rarity:"Очень редкая",chance:2},
 {id:"tiger_shark",name:"Тигровая акула",min:40,max:600,coins:5200,rarity:"Легендарная",chance:1},
 {id:"blue_shark",name:"Синяя акула",min:20,max:250,coins:3400,rarity:"Легендарная",chance:1},
 {id:"sand_tiger_shark",name:"Песчаная тигровая акула",min:20,max:250,coins:3600,rarity:"Легендарная",chance:1},
 {id:"barramundi",name:"Баррамунди",min:1,max:35,coins:720,rarity:"Очень редкая",chance:3},
 {id:"blacktip_shark",name:"Чернопёрая акула",min:10,max:120,coins:2300,rarity:"Легендарная",chance:2},
 {id:"eel",name:"Речной угорь",min:0.2,max:8,coins:240,rarity:"Редкая",chance:5},
 {id:"barbel",name:"Усач",min:0.3,max:8,coins:180,rarity:"Редкая",chance:5},
 {id:"largemouth_bass",name:"Большеротый окунь",min:0.3,max:10,coins:260,rarity:"Редкая",chance:5},
 {id:"giant_mekong_catfish",name:"Гигантский сом Меконга",min:20,max:300,coins:4800,rarity:"Легендарная",chance:1},
 {id:"chinese_paddlefish",name:"Китайский веслонос",min:10,max:200,coins:3400,rarity:"Легендарная",chance:1},
 {id:"siamese_carp",name:"Сиамский карп",min:5,max:100,coins:1900,rarity:"Легендарная",chance:2},
 {id:"giant_freshwater_stingray",name:"Гигантский пресноводный скат",min:20,max:500,coins:5200,rarity:"Легендарная",chance:1},
 {id:"chinese_sturgeon",name:"Китайский осётр",min:5,max:150,coins:2600,rarity:"Легендарная",chance:1},
 {id:"rainbow_shark",name:"Радужная акула",min:0.3,max:2,coins:550,rarity:"Очень редкая",chance:3},
 {id:"gunch",name:"Гунч",min:2,max:120,coins:1800,rarity:"Легендарная",chance:2},
 {id:"black_carp",name:"Чёрный карп",min:2,max:55,coins:850,rarity:"Очень редкая",chance:2},
 {id:"siamese_crocodile",name:"Сиамский крокодил",min:10,max:250,coins:3900,rarity:"Легендарная",chance:1},
 {id:"notosaurus",name:"Нотозавр",min:30,max:350,coins:5200,rarity:"Легендарная",chance:1},
 {id:"basilosaurus",name:"Базилозавр",min:100,max:1500,coins:12000,rarity:"Легендарная",chance:1},
 {id:"plesiosaur",name:"Плезиозавр",min:60,max:900,coins:9500,rarity:"Легендарная",chance:1},
 {id:"platecarpus",name:"Платекарп",min:10,max:100,coins:3600,rarity:"Легендарная",chance:1},
 {id:"temnodontosaurus",name:"Темнодонтозавр",min:100,max:1200,coins:11000,rarity:"Легендарная",chance:1},
 {id:"elasmosaurus",name:"Эласмозавр",min:80,max:1000,coins:9800,rarity:"Легендарная",chance:1},
 {id:"cryptoclidus",name:"Криптоклид",min:20,max:250,coins:4800,rarity:"Легендарная",chance:1},
 {id:"leptocleidus",name:"Лептоклид",min:10,max:120,coins:3800,rarity:"Легендарная",chance:1},
 {id:"kronosaurus",name:"Кронозавр",min:100,max:1500,coins:14000,rarity:"Легендарная",chance:1},
 {id:"genodus",name:"Генодус",min:2,max:20,coins:1700,rarity:"Легендарная",chance:2},
 {id:"titanichthys",name:"Титанихтис",min:100,max:1800,coins:13000,rarity:"Легендарная",chance:1},
 {id:"sterlet",name:"Стерлядь",min:1,max:12,coins:480,rarity:"Очень редкая",chance:3},
 {id:"beluga",name:"Белуга",min:10,max:800,coins:7000,rarity:"Легендарная",chance:1},
 {id:"siberian_sturgeon",name:"Сибирский осётр",min:3,max:120,coins:1800,rarity:"Легендарная",chance:2},
 {id:"false_paddlefish",name:"Лжелопатонос",min:1,max:25,coins:900,rarity:"Очень редкая",chance:2},
];

const GROUNDBAIT_FISH_PROFILES=Object.freeze({
  universal:{karas:1.08,plotva:1.08,okun:1.08,leshch:1.08,shchuka:1.08,karp:1.08,lin:1.08,krasnoperka:1.08},
  peaceful:{karas:1.55,plotva:1.45,leshch:1.35,karp:1.3,lin:1.4,krasnoperka:1.3},
  predator:{okun:1.45,shchuka:1.6,zander:1.45,piranha:1.35,barracuda:1.35,catfish:1.2,largemouth_bass:1.4}
});

export function chooseFish(random = Math.random, baitUsed = false, fishPool = FISH, depthMeters = null, groundbaitId = null) {
  const sourcePool = Array.isArray(fishPool) && fishPool.length ? fishPool : FISH;
  const baitId = typeof baitUsed === "string" ? baitUsed : null;
  // Omitted depth preserves legacy callers; the live game passes its fixed depth explicitly.
  const depth = depthMeters !== null && depthMeters !== undefined && Number.isFinite(Number(depthMeters)) ? Number(depthMeters) : null;
  const depthPool = depth === null ? sourcePool : sourcePool.filter(fish => {
    const range = FISH_DEPTH_RANGES[fish.id];
    return !range || (depth >= range[0] && depth <= range[1]);
  });
  const baitPool = baitId ? depthPool.filter(fish => baitAttraction(fish.id, baitId) > 0.35) : depthPool;
  const pool = baitPool.length ? baitPool : depthPool.length ? depthPool : sourcePool;
  const groundbaitProfile=GROUNDBAIT_FISH_PROFILES[groundbaitId]||{};
  const weights = pool.map(fish => fish.chance * (baitId ? baitAttraction(fish.id, baitId) : baitUsed && fish.chance <= 10 ? 1.6 : 1) * (groundbaitProfile[fish.id]||1));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const roll = Math.min(0.999999, Math.max(0, Number(random()) || 0)) * total;
  let boundary = 0;
  for (let index = 0; index < pool.length; index++) {
    boundary += weights[index];
    if (roll < boundary) return pool[index];
  }
  return pool[pool.length - 1];
}
