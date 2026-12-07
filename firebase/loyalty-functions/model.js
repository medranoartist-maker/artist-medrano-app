'use strict';
const TZ='America/Argentina/Tucuman';
const intervals={'Corte':60,'Color':30,'Mechas':60,'Decoloración':30,'Tratamiento capilar':15,'Peinado':0,'Maquillaje':0,'Estética':15,'Otros':0};
const keys={'Corte':'cut','Color':'color','Mechas':'highlights','Decoloración':'bleach','Tratamiento capilar':'treatment','Peinado':'styling','Maquillaje':'makeup','Estética':'aesthetics','Otros':'other'};
function intervalFor(p,s){const k=keys[s],v=p.serviceIntervals?.[k];if(Number.isInteger(v)&&[0,15,30,45,60,75,90,120,180,365].includes(v))return v;if(p.serviceIntervals&&Object.hasOwn(p.serviceIntervals,k))return intervals[s]||0;return intervals[s]?(p.maintenanceDays??intervals[s]):0}
function maintenanceDue(p,rows,now){return Object.keys(intervals).some(s=>{const i=intervalFor(p,s);if(!i)return false;const svc=rows.filter(t=>(t.services||[]).includes(s));if(svc.some(t=>t.date>=now&&!['completed','absent'].includes(t.stage)))return false;const last=svc.filter(t=>t.stage==='completed'&&t.date<=now).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time))[0];return !!last&&days(now,last.date)>=i})}
function today(date=new Date()){const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day}
function days(a,b){return (Date.parse(a+'T12:00:00Z')-Date.parse(b+'T12:00:00Z'))/86400000}
function phone(s){let n=String(s||'').replace(/\D/g,'');if(n.startsWith('00'))n=n.slice(2);if(n.startsWith('0'))n=n.slice(1);if(/^38115\d{7}$/.test(n))n='549381'+n.slice(5);else if(/^381\d{7}$/.test(n))n='549'+n;else if(/^54381\d{7}$/.test(n))n='549'+n.slice(2);return /^549\d{10}$/.test(n)?n:null}
function candidate(client,p,visits,now){if(p?.consent!==true||!client?.name)return null;if(p.lastContact&&(!Number.isFinite(days(now,p.lastContact))||days(now,p.lastContact)<14))return null;
const rows=visits.filter(t=>t.status!=='cancelled');const last=rows.filter(t=>t.stage==='completed'&&t.date<=now).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time))[0];
const booked=rows.some(t=>t.date>=now&&!['completed','absent'].includes(t.stage));const to=phone(last?.phone||client.phone);if(!to)return null;
const birthday=now.slice(8,10)+'/'+now.slice(5,7);let type;
if(p.birthday===birthday)type='birthday';
else if(last&&!booked&&days(now,last.date)>=90)type='inactive';else if(maintenanceDue(p,rows,now))type='maintenance';
if(!type)return null;return {type,to,first:client.name.trim().split(/\s+/)[0]}}
function config(raw={}){const mode=raw.mode==='test'?'test':raw.mode==='live'&&raw.optOutReady===true&&raw.templatesApproved===true?'live':'dry-run';const max=Number.isInteger(raw.dailyLimit)?Math.max(1,Math.min(20,raw.dailyLimit)):5;return {...raw,mode,max,allowedNumbers:Array.isArray(raw.allowedNumbers)?raw.allowedNumbers:[]}}
module.exports={TZ,today,days,phone,candidate,config};
