export const LOCATIONS = [
 {id:"kamysh",name:"Камышовое озеро",subtitle:"Тихая заводь среди камышей",asset:"kamyshovoe-lake.svg",level:1,price:0,fish:["karas","plotva","okun","leshch","shchuka","karp","lin","krasnoperka"],water:"Пресная вода · спокойная ловля"},
 {id:"forest",name:"Лесная река",subtitle:"Течение, коряги и тень елей",asset:"forest-river.svg",level:2,price:500,fish:["plotva","okun","leshch","shchuka","krasnoperka"],water:"Речная вода · осторожная рыба"},
 {id:"mountain",name:"Горное озеро",subtitle:"Холодная прозрачная вода у скал",asset:"mountain-lake.svg",level:4,price:1800,fish:["okun","leshch","shchuka","lin"],water:"Холодная вода · крупные трофеи"},
 {id:"amazon",name:"Амазонка",subtitle:"Тропическая река под зелёным пологом",asset:"amazon-river.svg",level:7,price:4000,fish:["karp","shchuka","karas","lin"],water:"Тёплая вода · экзотическая рыбалка"},
 {id:"ocean",name:"Открытый океан",subtitle:"Морской горизонт и глубокая вода",asset:"open-ocean.svg",level:10,price:8000,fish:["karp","shchuka","okun","leshch"],water:"Солёная вода · морская снасть желательна"}
];
export const getLocation = id => LOCATIONS.find(item => item.id === id) || LOCATIONS[0];
