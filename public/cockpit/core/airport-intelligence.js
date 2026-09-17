(function(){
"use strict";
var SOURCE="https://raw.githubusercontent.com/davidmegginson/ourairports-data/main/airports.csv";
var byCode=new Map(),ready=false,loading=null,listeners=[];
function norm(v){return String(v||"").trim().toUpperCase();}
function put(a){[a.icao,a.iata,a.ident,a.local].filter(Boolean).forEach(function(k){byCode.set(norm(k),a);});}
function seed(){var s=window.FI_AIRPORTS_SEED||{};Object.keys(s).forEach(function(k){var x=s[k];put({icao:k,iata:x.iata||"",ident:k,local:"",name:x.city||k,city:x.city||"",country:x.country||"",lat:x.lat,lon:x.lon,source:"seed"});});}
function csv(text){var rows=[],row=[],cell="",quoted=false,i,ch;for(i=0;i<text.length;i++){ch=text[i];if(quoted){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(ch==='"')quoted=false;else cell+=ch;}else if(ch==='"')quoted=true;else if(ch===","){row.push(cell);cell="";}else if(ch==="\n"){row.push(cell);rows.push(row);row=[];cell="";}else if(ch!=="\r")cell+=ch;}if(cell||row.length){row.push(cell);rows.push(row);}return rows;}
function load(force){if(ready&&!force)return Promise.resolve(byCode.size);if(loading&&!force)return loading;loading=fetch(SOURCE,{cache:"force-cache"}).then(function(r){if(!r.ok)throw new Error("airport dataset "+r.status);return r.text();}).then(function(text){var rows=csv(text),h=rows.shift()||[],ix={};h.forEach(function(x,i){ix[x]=i;});rows.forEach(function(r){var ident=norm(r[ix.ident]),icao=norm(r[ix.icao_code]),iata=norm(r[ix.iata_code]),local=norm(r[ix.local_code]);if(!ident&&!icao&&!iata)return;put({icao:icao,iata:iata,ident:ident,local:local,name:r[ix.name]||"",city:r[ix.municipality]||"",country:r[ix.iso_country]||"",region:r[ix.iso_region]||"",lat:Number(r[ix.latitude_deg]),lon:Number(r[ix.longitude_deg]),type:r[ix.type]||"",source:"OurAirports"});});ready=true;listeners.forEach(function(fn){try{fn(byCode.size);}catch(e){}});return byCode.size;}).catch(function(){return byCode.size;}).finally(function(){loading=null;});return loading;}
function get(code){return byCode.get(norm(code))||null;}
function label(code){var a=get(code),c=norm(code);if(!a)return c;var p=a.iata||a.icao||a.ident||c;return a.city?p+" · "+a.city:(a.name?p+" · "+a.name:p);}
function resolveCodes(codes){return load(false).then(function(){var unresolved=[];(codes||[]).forEach(function(c){if(c&&!get(c))unresolved.push(norm(c));});return{resolved:(codes||[]).length-unresolved.length,unresolved:unresolved};});}
window.FI_AIRPORT={get:get,label:label,load:load,resolveCodes:resolveCodes,register:function(code,a){put({icao:norm(code),iata:a.iata||"",ident:norm(code),local:"",name:a.city||code,city:a.city||"",country:a.country||"",lat:a.lat,lon:a.lon,source:"seed"});},onReady:function(fn){listeners.push(fn);},source:"OurAirports Public Domain"};
seed();
})();