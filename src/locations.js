export const LOCATIONS = [
 {id:"kamysh",name:"Камышовое озеро",subtitle:"Тихая заводь среди камышей",asset:"kamyshovoe-lake.svg",mobileAsset:"locations/kamysh-portrait.svg",level:1,price:0,fish:["karas","plotva","okun","leshch","shchuka","karp","lin","krasnoperka"],water:"Пресная вода · спокойная ловля"},
 {id:"forest",name:"Лесная река",subtitle:"Течение, коряги и тень елей",asset:"forest-river.svg",mobileAsset:"locations/forest-portrait.svg",level:2,price:500,fish:["plotva","okun","leshch","shchuka","krasnoperka","trout","grayling"],water:"Речная вода · форель и хариус"},
 {id:"mountain",name:"Горное озеро",subtitle:"Холодная прозрачная вода у скал",asset:"mountain-lake.svg",mobileAsset:"locations/mountain-portrait.svg",level:4,price:1800,fish:["okun","leshch","shchuka","lin","trout","grayling"],water:"Холодная вода · горная форель и хариус"},
 {id:"amazon",name:"Амазонка",subtitle:"Тропическая река под зелёным пологом",asset:"amazon-river.svg",mobileAsset:"locations/amazon-portrait.svg",level:7,price:4000,fish:["karp","shchuka","karas","lin","piranha","arapaima"],water:"Тёплая вода · пиранья и гигантская арапайма"},
 {id:"ocean",name:"Открытый океан",subtitle:"Морской горизонт и глубокая вода",asset:"open-ocean.svg",mobileAsset:"locations/ocean-portrait.svg",level:10,price:8000,fish:["tuna","marlin","barracuda","okun"],water:"Солёная вода · тунец, марлин и барракуда"}
];
export const getLocation = id => LOCATIONS.find(item => item.id === id) || LOCATIONS[0];
