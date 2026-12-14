/* Calendar-based, optional seasonal touches. Decorations never intercept input. */
import {state,$,icon} from './core.js?v=20261214-1';
function easter(year) {
  const a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),month=Math.floor((h+l-7*m+114)/31),day=(h+l-7*m+114)%31+1;
  return new Date(year,month-1,day);
}
function orthodoxEaster(year) {
  const a=year%4,b=year%7,c=year%19,d=(19*c+15)%30,e=(2*a+4*b-d+34)%7;
  const month=Math.floor((d+e+114)/31),day=(d+e+114)%31+1;
  // Julian Easter falls after February, so this offset also handles century changes.
  const offset=Math.floor(year/100)-Math.floor(year/400)-2;
  return new Date(year,month-1,day+offset);
}
function isEasterSeason(today,holiday) {
  const start=new Date(holiday),end=new Date(holiday);
  start.setDate(start.getDate()-14); end.setDate(end.getDate()+2);
  return today>=start&&today<=end;
}
function currentSeason(date=new Date()) {
  const month=date.getMonth()+1,day=date.getDate();
  const nationalDays={
    french:[7,14,'bastille'],english:[4,23,'st-george'],
    german:[10,3,'german-unity'],italian:[6,2,'italian-republic'],
    spanish:[10,12,'spanish-national'],ukrainian:[8,24,'ukrainian-independence']
  };
  const national=nationalDays[state.tradition];
  if(national&&month===national[0]&&day===national[1]) return national[2];
  if((month===12&&day>=27)||(month===1&&day<=5)) return 'newyear';
  const previousYear=date.getFullYear()-1;
  const julianOffset=Math.floor(previousYear/100)-Math.floor(previousYear/400)-2;
  const oldChristmas=new Date(previousYear,11,25+julianOffset),oldChristmasEve=new Date(oldChristmas);
  oldChristmasEve.setDate(oldChristmasEve.getDate()-1);
  const today=new Date(date.getFullYear(),date.getMonth(),date.getDate());
  if((month===12&&day<=26)||(state.tradition==='ukrainian'&&today>=oldChristmasEve&&today<=oldChristmas)) return 'christmas';
  if(month===2&&day>=7&&day<=14) return 'valentine';
  if(month===10&&day>=20) return 'halloween';
  if(isEasterSeason(today,easter(date.getFullYear()))||
    (state.tradition==='ukrainian'&&isEasterSeason(today,orthodoxEaster(date.getFullYear())))) return 'easter';
  if(month>=3&&month<=5) return 'spring';
  if(month>=6&&month<=8) return 'summer';
  if(month>=9&&month<=11) return 'autumn';
  return 'winter';
}
function render() {
  const target=$('#seasonal-decorations'); if(!target)return;
  const season=currentSeason(); if(!state.seasonal||!season) {target.innerHTML='';delete target.dataset.season;return;}
  const icons={christmas:['snowflake','sparkles','snowflake'],valentine:['heart','sparkles','heart'],easter:['flower','leaf','flower'],halloween:['pumpkin','leaf','sparkles'],newyear:['sparkles','star','sparkles'],spring:['flower','leaf','flower'],summer:['sun','flower','sparkles'],autumn:['leaf','leaf','sparkles'],winter:['snowflake','sparkles','snowflake'],bastille:['star','star','star'],'german-unity':['star','star','star'],'st-george':['flower','star','flower'],'italian-republic':['leaf','star','leaf'],'spanish-national':['sun','star','sun'],'ukrainian-independence':['sun','leaf','sun']}[season];
  target.innerHTML=icons.map((name,i)=>icon(name,`seasonal-decoration s${i+1}`)).join(''); target.dataset.season=season;
}
export function initSeasonal() {
  if(!$('#seasonal-decorations')) return;
  let timer;
  function update() {
    clearTimeout(timer);
    render();
    const now=new Date(),midnight=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
    timer=setTimeout(update,Math.min(midnight-now+25,60*60*1000));
  }
  update();
  document.addEventListener('nameora:seasonal',update);
  document.addEventListener('nameora:tradition',update);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) update();});
  window.addEventListener('focus',update);
}
