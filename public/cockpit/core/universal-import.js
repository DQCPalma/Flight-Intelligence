(function(){
"use strict";
const N=s=>String(s??"").trim(), K=s=>N(s).toLowerCase().replace(/[^a-z0-9]/g,""), U=s=>N(s).toUpperCase();
const aliases={
 date:["pilotlogdate","date","flightdate","flight date","datum","day"],
 dep:["afdep","from","departure","departureairport","departure airport","dep","origin","originicao","fromicao","airportfrom"],
 arr:["afarr","to","arrival","arrivalairport","arrival airport","arr","destination","destinationicao","toicao","airportto"],
 off:["timedep","off","offblock","off block","blockoff","out","outtime","departuretime","std"],
 on:["timearr","on","onblock","on block","blockon","in","intime","arrivaltime","sta"],
 block:["timetotal","block","blocktime","block time","totalflighttime","total time","flighttime","flight time"],
 model:["acmodel","aircrafttype","aircraft type","type","actype","aircraft","equipment"],
 registration:["acreg","registration","aircraftregistration","aircraft registration","reg","tail","tailnumber"],
 captain:["pilot1name","commander","captain","picname","pilotincommand","pilot in command"],
 flight:["flight","flightnumber","flight number","flightno","flight no","flt","fltno"],
 night:["timenight","night","nighttime","night time"],
 ifr:["timeifr","ifr","ifrtime","ifr time"],
 pic:["timepic","pic","pictime","pic time"],
 sic:["timesic","sic","sictime","sic time","copilot","co-pilot"],
 dual:["timedual","dual","dualtime","dual time"],
 instructor:["timeinstructor","instructor","instructortime","instructor time"],
 sim:["timetotalsim","sim","simulator","simtime","sim time","fstd","fstdtime","fstd time"],
 toDay:["today","takeoffsday","daytakeoffs","day takeoffs"],toNight:["tonight","takeoffsnight","nighttakeoffs","night takeoffs"],
 ldgDay:["ldgday","landingsday","daylandings","day landings"],ldgNight:["ldgnight","landingsnight","nightlandings","night landings"],
 role:["role","function","pilotfunction","pilot function","dutyfunction","duty function"],airline:["airline","operator","company"],notes:["notes","remarks","remark","comment","comments"]
};
const profiles=[
 {id:"flight-intelligence",name:"Flight Intelligence",test:h=>h.includes("pilotlogdate")&&h.includes("afdep")&&h.includes("afarr")},
 {id:"logten",name:"LogTen Pro",test:h=>h.some(x=>x.includes("logten"))||(h.includes("flightdate")&&h.some(x=>x.includes("totalflighttime")))},
 {id:"pilotlog",name:"PilotLog / CrewLounge",test:h=>h.some(x=>x.includes("pilotlog"))||(h.includes("date")&&h.some(x=>x.includes("aircraftregistration"))&&h.some(x=>x.includes("block")))},
 {id:"offblock",name:"OFF Block",test:h=>h.some(x=>x.includes("offblock"))||h.some(x=>x==="blockoff")},
 {id:"netline",name:"NetLine / Crew",test:h=>h.some(x=>x.includes("netline"))||(h.includes("flightdate")&&h.some(x=>x.includes("flightnumber"))&&h.some(x=>x.includes("origin")))},
 {id:"generic",name:"Generic Excel / CSV",test:()=>true}
];
function find(headers,names){const hs=headers.map(x=>({raw:x,k:K(x)}));for(const n of names){const k=K(n),hit=hs.find(x=>x.k===k);if(hit)return hit.raw}return null}
function schema(rows){const headers=Object.keys(rows[0]||{}).filter(x=>x!=="__cells"),normalized=headers.map(K),profile=profiles.find(p=>p.test(normalized))||profiles.at(-1),map={};for(const [field,names] of Object.entries(aliases))map[field]=find(headers,names);const required=["date","dep","arr"],missing=required.filter(x=>!map[x]);const confidence=Math.round(100*Object.values(map).filter(Boolean).length/Object.keys(map).length);return{profile,headers,map,missing,confidence}}
function value(r,key,map){const h=map[key];return h?r[h]:""}
function canonical(r,s,util){
 const m=s.map,cv=k=>util.durationCell(r.__cells?.[m[k]])||util.mins(value(r,k,m)),sim=cv("sim"),off=util.clock(value(r,"off",m)),on=util.clock(value(r,"on",m)),source=cv("block"),fallback=!sim?util.duration(off,on):0,total=sim?0:(source||fallback);
 const n=k=>{const x=Number(value(r,k,m));return Number.isFinite(x)?Math.max(0,Math.round(x)):0},td=n("toDay"),tn=n("toNight"),ld=n("ldgDay"),ln=n("ldgNight"),rawRole=U(value(r,"role",m));
 const role=sim?"SIM":(/\b(PF|PIC|P1|CAPTAIN|COMMANDER)\b/.test(rawRole)?"PF":(/\b(PM|PNF|SIC|P2|COPILOT|CO-PILOT)\b/.test(rawRole)?"PM":(td+tn+ld+ln>0?"PF":"PM")));
 return{date:util.date(value(r,"date",m)),dep:U(value(r,"dep",m)),arr:U(value(r,"arr",m)),off,on,takeoff:off,landing:on,model:U(value(r,"model",m)),registration:U(value(r,"registration",m)),captain:N(value(r,"captain",m))||null,flight:U(value(r,"flight",m)),airline:N(value(r,"airline",m))||(sim?"Training":"Imported logbook"),blockMin:total,flightMin:total,simMin:sim,nightMin:cv("night"),ifrMin:cv("ifr"),picMin:cv("pic"),sicMin:cv("sic"),dualMin:cv("dual"),instructorMin:cv("instructor"),role,toDay:td,toNight:tn,ldgDay:ld,ldgNight:ln,notes:N(value(r,"notes",m))||("Imported from "+s.profile.name),verified:s.profile.name+" universal import"};
}
function parse(rows,util){const s=schema(rows);if(s.missing.length)throw Error("Could not identify required columns automatically: "+s.missing.join(", ")+". Detected "+s.profile.name+" with "+s.confidence+"% field coverage.");const records=rows.map(r=>canonical(r,s,util)).filter(r=>r.date&&(r.dep||r.arr||r.simMin));return{records,schema:s}}
window.FI_UNIVERSAL_IMPORT={profiles,aliases,schema,parse};
})();