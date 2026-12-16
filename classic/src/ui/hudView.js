import {formatMoney} from "../utils/format.js";
export function createHudView(store){
  const $=id=>document.getElementById(id),names={IDLE:"Ожидание",CASTING:"Заброс",WAITING:"Ожидание поклёвки",PRE_BITE:"Предварительный сигнал",BITE:"Подсекай!",REELING:"Вываживание",CAUGHT:"Улов!"};
  function draw(s){
    const f=s.fishing;
    $("status").textContent=names[f.phase]||f.phase;
    $("money").textContent=formatMoney(s.player.money);$("xp").textContent=s.player.experience+" XP";$("count").textContent="Улов: "+s.catches.length;
    $("pval").textContent=Math.round(f.progress)+"%";$("tval").textContent=Math.round(f.tension)+"%";
    $("pbar").style.width=f.progress+"%";$("tbar").style.width=f.tension+"%";
    $("bite").hidden=!["PRE_BITE","BITE"].includes(f.phase);
    $("bite").textContent=f.phase==="PRE_BITE"?"Поплавок шевелится… приготовьтесь":"ПОПЛАВОК УШЁЛ ПОД ВОДУ — ПОДСЕКАЙ!";
    $("hint").textContent=f.phase==="IDLE"?"Нажмите на воду, чтобы забросить":f.phase==="PRE_BITE"?"Пока не подсекайте":f.phase==="BITE"?"Сейчас нажмите «Подсечь»":f.phase==="REELING"?(f.surgeActive?"Рывок рыбы! Отпустите кнопку":"Удерживайте, чтобы тянуть; отпускайте при рывке"):"";
    const b=$("action");
    b.textContent=f.phase==="IDLE"?"Забросить":f.phase==="PRE_BITE"?"Ждите…":f.phase==="BITE"?"Подсечь":f.phase==="REELING"?"Удерживать: ТЯНУТЬ":"Ожидайте";
    b.disabled=!["IDLE","PRE_BITE","BITE","REELING"].includes(f.phase);
    b.classList.toggle("surge",!!f.surgeActive);
  }
  store.subscribe(draw);draw(store.getState());
}