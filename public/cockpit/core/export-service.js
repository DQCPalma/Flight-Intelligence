(function(){
  "use strict";
  const $=id=>document.getElementById(id),esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const hm=value=>{const n=Math.max(0,Math.round(Number(value)||0));return `${String(Math.floor(n/60)).padStart(2,"0")}:${String(n%60).padStart(2,"0")}`},dmy=iso=>iso?iso.split("-").reverse().join("/"):"";
  // Flight Intelligence v18.49 · exact PilotLog grid and readable EASA typography
  const templates=[{id:"easa",name:"EASA flight crew logbook",active:true,description:"FCL.050-aligned columns, page totals and signature area."},{id:"professional",name:"Flight Intelligence Professional",active:true,description:"Modern compact landscape report."},{id:"faa",name:"FAA",description:"Adapter prepared for a later release."},{id:"caa-uk",name:"CAA UK",description:"Adapter prepared for a later release."},{id:"casa",name:"CASA",description:"Adapter prepared for a later release."},{id:"transport-canada",name:"Transport Canada",description:"Adapter prepared for a later release."}];
  const columns=[["Date",r=>dmy(r.date)],["Flight / Callsign",r=>r.flight],["Departure",r=>r.dep],["Off blocks",r=>r.off],["Arrival",r=>r.arr],["On blocks",r=>r.on],["Aircraft type",r=>r.model],["Registration",r=>r.registration],["Airline",r=>r.airline],["Commander",r=>r.captain],["Role",r=>r.role],["Block time",r=>hm(r.blockMin)],["Flight time",r=>hm(r.flightMin)],["Night",r=>hm(r.nightMin)],["IFR",r=>hm(r.ifrMin)],["SIC",r=>hm(r.sicMin)],["Simulator",r=>hm(r.simMin)],["TO Day",r=>r.toDay],["TO Night",r=>r.toNight],["LDG Day",r=>r.ldgDay],["LDG Night",r=>r.ldgNight],["Notes",r=>r.notes],["Source / verification",r=>r.verified]];
  function rows(){return window.FI_APP?.filteredRecords?.()||window.FI_STORE.getState().records}
  function pilot(){return window.FI_PROFILE?.get?.()||{name:"Diogo Palma",licence:"",licenceNumber:"",address:"",authority:"EASA"}}
  function download(blob,name){const a=document.createElement("a"),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
  function csv(){const matrix=[columns.map(c=>c[0]),...rows().map(r=>columns.map(c=>c[1](r)))],value=matrix.map(row=>row.map(x=>`"${String(x??"").replaceAll('"','""')}"`).join(",")).join("\r\n");download(new Blob(["\ufeff",value],{type:"text/csv;charset=utf-8"}),"Flight-Intelligence-Logbook.csv")}
  function xlsx(){if(!window.XLSX)throw new Error("XLSX engine unavailable");const data=[columns.map(c=>c[0]),...rows().map(r=>columns.map(c=>c[1](r)))],ws=XLSX.utils.aoa_to_sheet(data);ws["!freeze"]={xSplit:0,ySplit:1};ws["!autofilter"]={ref:`A1:W${data.length}`};ws["!cols"]=columns.map(([name])=>({wch:Math.min(38,Math.max(11,name.length+3))}));const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"Flight records");const rs=rows(),p=pilot(),summary=XLSX.utils.aoa_to_sheet([["FLIGHT INTELLIGENCE","PROFESSIONAL LOGBOOK"],["Pilot",p.name],["Licence",p.licence],["Authority",p.authority],["Records",rs.length],["Block time",hm(rs.reduce((a,r)=>a+r.blockMin,0))],["Night time",hm(rs.reduce((a,r)=>a+r.nightMin,0))],["IFR time",hm(rs.reduce((a,r)=>a+r.ifrMin,0))],["SIC time",hm(rs.reduce((a,r)=>a+r.sicMin,0))],["Simulator",hm(rs.reduce((a,r)=>a+r.simMin,0))],[],["Generated",new Date().toISOString()]]);summary["!cols"]=[{wch:24},{wch:34}];XLSX.utils.book_append_sheet(wb,summary,"Summary");XLSX.writeFile(wb,"Flight-Intelligence-Logbook.xlsx",{compression:true})}
  function sums(rs){return{block:rs.reduce((a,r)=>a+r.blockMin,0),night:rs.reduce((a,r)=>a+r.nightMin,0),ifr:rs.reduce((a,r)=>a+r.ifrMin,0),sic:rs.reduce((a,r)=>a+r.sicMin,0),sim:rs.reduce((a,r)=>a+r.simMin,0),toD:rs.reduce((a,r)=>a+r.toDay,0),toN:rs.reduce((a,r)=>a+r.toNight,0),ldgD:rs.reduce((a,r)=>a+r.ldgDay,0),ldgN:rs.reduce((a,r)=>a+r.ldgNight,0)}}
  function pdf(){if(!window.jspdf?.jsPDF)throw new Error("PDF engine unavailable");const type=document.querySelector('input[name="pdfTemplate"]:checked')?.value||"easa";return type==="professional"?professionalPdf():easaPdf()}
  function baseHeader(doc,page,title){const p=pilot();doc.setFillColor(5,11,20);doc.rect(0,0,297,23,"F");doc.setTextColor(93,230,255);doc.setFont("helvetica","bold");doc.setFontSize(13);doc.text("FLIGHT INTELLIGENCE",8,9);doc.setTextColor(226,239,248);doc.setFontSize(7);doc.text(title,8,15);doc.setTextColor(144,164,180);doc.setFont("helvetica","normal");doc.text(`${p.name} · ${p.licence||p.authority||"Pilot"}`,289,9,{align:"right"});doc.text(`Page ${page}`,289,15,{align:"right"})}
  function easaPdf(){
    if(!window.jspdf?.jsPDF)throw new Error("PDF engine unavailable");
    const data=rows(),p=pilot(),doc=new jspdf.jsPDF({orientation:"landscape",unit:"mm",format:"a4"});
    const W=297,H=210,X=18,Y=11,TW=261,ROWS=20,RH=5.72,HEAD=18.4,ink=[15,22,28],muted=[72,82,90],blue=[29,111,164],pale=[238,244,248];
    const num=v=>Math.max(0,Number(v)||0), tm=v=>num(v)?hm(v):"", ct=v=>num(v)?String(Math.round(num(v))):"", date=v=>v?String(v).split("-").reverse().join("-"):"";
    const isSim=r=>String(r.role||"").toUpperCase()==="SIM"||num(r.simMin)>0;
    const val=(r,...ks)=>{for(const k of ks)if(r?.[k]!==undefined&&r?.[k]!==null&&r?.[k]!=="")return r[k];return""};
    const pic=r=>num(val(r,"picMin","pic"))||(String(r.role||"").toUpperCase()==="PIC"?num(r.blockMin):0);
    const sic=r=>num(val(r,"sicMin","copilotMin","coPilotMin"))||(String(r.role||"").toUpperCase()==="PIC"||isSim(r)?0:num(r.blockMin));
    const dual=r=>num(val(r,"dualMin","dual")),instr=r=>num(val(r,"instructorMin","instrMin"));
    const single=r=>num(val(r,"singlePilotMin","singleMin"));
    const multi=r=>isSim(r)?0:(num(val(r,"multiPilotMin","multiMin"))||(!single(r)?num(r.blockMin):0));
    const total=rs=>({single:rs.reduce((a,r)=>a+single(r),0),multi:rs.reduce((a,r)=>a+multi(r),0),flight:rs.reduce((a,r)=>a+(isSim(r)?0:num(r.blockMin||r.flightMin)),0),night:rs.reduce((a,r)=>a+num(r.nightMin),0),ifr:rs.reduce((a,r)=>a+num(r.ifrMin),0),pic:rs.reduce((a,r)=>a+pic(r),0),sic:rs.reduce((a,r)=>a+sic(r),0),dual:rs.reduce((a,r)=>a+dual(r),0),instr:rs.reduce((a,r)=>a+instr(r),0),sim:rs.reduce((a,r)=>a+num(r.simMin),0),toD:rs.reduce((a,r)=>a+num(r.toDay),0),toN:rs.reduce((a,r)=>a+num(r.toNight),0),ldgD:rs.reduce((a,r)=>a+num(r.ldgDay),0),ldgN:rs.reduce((a,r)=>a+num(r.ldgNight),0)});
    const zero=()=>total([]),add=(a,b)=>Object.fromEntries(Object.keys(a).map(k=>[k,num(a[k])+num(b[k])]));
    const text=(v,x,y,size=4,style="normal",align="center",mw)=>{doc.setTextColor(...ink);doc.setFont("helvetica",style);doc.setFontSize(size);doc.text(String(v??""),x,y,{align,maxWidth:mw});};
    const sub=(v,x,y,size=2.65,align="center")=>{doc.setTextColor(...muted);doc.setFont("helvetica","normal");doc.setFontSize(size);doc.text(String(v??""),x,y,{align});};
    const box=(x,y,w,h,lw=.18)=>{doc.setDrawColor(20,20,20);doc.setLineWidth(lw);doc.rect(x,y,w,h)};
    const fit=(v,x,y,w,size=3.7,style="normal")=>{let z=size;doc.setFont("helvetica",style);while(z>2.5&&doc.getTextWidth(String(v??""))>w-1.2){z-=.15;doc.setFontSize(z)}text(v,x,y,z,style,"center",w-1)};
    function intro(){
      doc.setFillColor(255,255,255);doc.rect(0,0,W,H,"F");
      doc.setDrawColor(230,237,242);doc.setLineWidth(1);doc.circle(149,78,39);
      doc.setDrawColor(238,243,247);doc.setLineWidth(7);doc.line(119,91,178,68);
      doc.setTextColor(...blue);doc.setFont("helvetica","normal");doc.setFontSize(27);doc.text("FLIGHT INTELLIGENCE",149,73,{align:"center"});
      doc.setTextColor(35,48,61);doc.setFont("helvetica","bold");doc.setFontSize(14);doc.text("EASA FLIGHT CREW LOGBOOK",149,86,{align:"center"});
      doc.setFillColor(...blue);doc.roundedRect(34,123,229,55,1.5,1.5,"F");
      doc.setTextColor(255,255,255);doc.setFontSize(14);doc.text(p.name||"Pilot",149,151,{align:"center"});
      doc.setFont("helvetica","normal");doc.setFontSize(6.5);doc.text("Generated by Flight Intelligence",149,162,{align:"center"});
      doc.addPage();
      doc.setFillColor(29,43,66);doc.rect(34,25,52,160,"F");
      const fields=[["Name",p.name||""],["Date of Birth",p.dob||p.dateOfBirth||""],["Career Started",p.careerStarted||""],["City, Country",p.cityCountry||""],["Address",p.address||""],["Licence",p.licence||""],["Licence number",p.licenceNumber||""],["Authority",p.authority||"EASA"],["Contact",p.email||p.contact||""]];
      let yy=44;fields.forEach(([k,v],i)=>{doc.setTextColor(255,255,255);doc.setFont("helvetica","normal");doc.setFontSize(7);doc.text(k,81,yy,{align:"right"});doc.setTextColor(40,54,75);doc.setFont("helvetica","bold");doc.text(String(v||""),89,yy,{maxWidth:155});yy+=i===5?20:12});
      doc.setTextColor(...blue);doc.setFontSize(15);doc.text("FLIGHT INTELLIGENCE",252,31,{align:"right"});
      doc.setTextColor(...muted);doc.setFont("helvetica","normal");doc.setFontSize(6);doc.text("Pilot profile",252,37,{align:"right"});
      doc.addPage();
      doc.setTextColor(...blue);doc.setFont("helvetica","bold");doc.setFontSize(18);doc.text("FLIGHT INTELLIGENCE",42,56);
      doc.setTextColor(38,51,71);doc.setFontSize(10);doc.text("EASA Flight Crew Logbook",42,67);
      doc.setFillColor(...blue);doc.rect(34,123,229,55,"F");
      doc.setTextColor(255,255,255);doc.setFont("helvetica","normal");doc.setFontSize(7);doc.text("Professional export prepared for pilot record keeping",252,163,{align:"right"});
      doc.setFontSize(6);doc.text("Generated "+new Date().toLocaleDateString("en-GB"),252,170,{align:"right"});
    }
    const headerTitle=(n,pt,en,x,w)=>{text(n,x+w/2,Y+2.6,4.8,"bold");text(pt,x+w/2,Y+6.3,3.65,"bold");sub(en,x+w/2,Y+8.8,2.85)};
    function sumBands(y,cells,pageT,prevT,allT){
      const bands=[["TOTAL DA PÁGINA","Total this page",pageT],["TRANSPORTE DAS PÁGINAS ANTERIORES","Total from previous page",prevT],["TOTAIS GERAIS","Totals",allT]];
      bands.forEach((b,j)=>{const yy=y+j*5.2;doc.line(X,yy,X+TW,yy);text(b[0],132,yy+2.15,2.9,"normal","right");sub(b[1],132,yy+4.0,2.2,"right");cells.forEach(c=>{if(!c.key)return;const v=b[2][c.key];text(c.count?ct(v):tm(v),c.x+c.w/2,yy+3.25,j===2?3.8:3.45,j===2?"bold":"normal")})});doc.line(X,y+15.6,X+TW,y+15.6);
    }
    function left(rs,prevT,pageT,allT){
      const widths=[16,32,32,39,36,18,18,40,15,15],names=[["1","DATA","DATE"],["2","PARTIDA","Departure"],["3","CHEGADA","Arrival"],["4","AERONAVE","Aircraft"],["5","TEMPO EM MONOPILOTO","Single pilot time"],["6","TEMPO EM MULTIPILOTO","Multi-pilot time"],["7","TEMPO TOTAL DE VOO","Total time of flight"],["8","NOME DO PILOTO COMANDANTE","Name of pilot in command"],["","DESCOLAGENS","Take-offs"],["","ATERRAGENS","Landings"]];
      let x=X,c=[];widths.forEach((w,i)=>{c.push({x,w});headerTitle(...names[i],x,w);x+=w});
      const hy=Y+9.7;box(X,Y,TW,HEAD+ROWS*RH+15.6,.3);c.forEach((q,i)=>{if(i)doc.line(q.x, Y, q.x,hy+HEAD-9.7+ROWS*RH+15.6);box(q.x,hy,q.w,HEAD-9.7)});
      const halves=[1,2,3,8,9];halves.forEach(i=>doc.line(c[i].x+c[i].w/2,hy+7,c[i].x+c[i].w/2,hy+HEAD-9.7+ROWS*RH+15.6));
      sub("LOCAL / Place",c[1].x+c[1].w*.25,hy+5);sub("HORA / Time",c[1].x+c[1].w*.75,hy+5);sub("LOCAL / Place",c[2].x+c[2].w*.25,hy+5);sub("HORA / Time",c[2].x+c[2].w*.75,hy+5);
      sub("MARCA, MODELO / Model",c[3].x+c[3].w*.25,hy+5);sub("MATRÍCULA / Registration",c[3].x+c[3].w*.75,hy+5);sub("SE",c[4].x+c[4].w*.25,hy+5);sub("ME",c[4].x+c[4].w*.75,hy+5);sub("D",c[8].x+c[8].w*.25,hy+5);sub("N",c[8].x+c[8].w*.75,hy+5);sub("D",c[9].x+c[9].w*.25,hy+5);sub("N",c[9].x+c[9].w*.75,hy+5);
      let y=Y+HEAD;for(let i=0;i<ROWS;i++,y+=RH){doc.line(X,y,X+TW,y);const r=rs[i];if(!r)continue;fit(date(r.date),c[0].x+c[0].w/2,y+3.75,c[0].w,4.25,"bold");fit(r.dep,c[1].x+c[1].w*.25,y+3.75,c[1].w/2,4.55,"bold");fit(r.off||"",c[1].x+c[1].w*.75,y+3.75,c[1].w/2,4.35,"bold");fit(r.arr,c[2].x+c[2].w*.25,y+3.75,c[2].w/2,4.55,"bold");fit(r.on||"",c[2].x+c[2].w*.75,y+3.75,c[2].w/2,4.35,"bold");fit(r.model||"",c[3].x+c[3].w*.25,y+3.75,c[3].w/2,4.25,"bold");fit(r.registration||"",c[3].x+c[3].w*.75,y+3.75,c[3].w/2,4.25,"bold");text(tm(single(r)),c[4].x+c[4].w*.75,y+3.75,4.25,"bold");text(tm(multi(r)),c[5].x+c[5].w/2,y+3.75,4.25,"bold");text(isSim(r)?"":tm(r.blockMin||r.flightMin),c[6].x+c[6].w/2,y+3.75,4.25,"bold");fit(r.captain||"",c[7].x+c[7].w/2,y+3.75,c[7].w,3.75,"bold");text(ct(r.toDay),c[8].x+c[8].w*.25,y+3.75,4.25,"bold");text(ct(r.toNight),c[8].x+c[8].w*.75,y+3.75,4.25,"bold");text(ct(r.ldgDay),c[9].x+c[9].w*.25,y+3.75,4.25,"bold");text(ct(r.ldgNight),c[9].x+c[9].w*.75,y+3.75,4.25,"bold")}
      const cells=[{x:c[4].x+c[4].w/2,w:c[4].w/2,key:"single"},{x:c[5].x,w:c[5].w,key:"multi"},{x:c[6].x,w:c[6].w,key:"flight"},{x:c[8].x,w:c[8].w/2,key:"toD",count:true},{x:c[8].x+c[8].w/2,w:c[8].w/2,key:"toN",count:true},{x:c[9].x,w:c[9].w/2,key:"ldgD",count:true},{x:c[9].x+c[9].w/2,w:c[9].w/2,key:"ldgN",count:true}];sumBands(y,cells,pageT,prevT,allT);
    }
    function right(rs,prevT,pageT,allT){
      const widths=[36,74,56,95],names=[["9","CONDIÇÕES OPERACIONAIS","Operational conditions time"],["10","FUNÇÕES COMO PILOTO","Pilot function time"],["11","SESSÕES EM DISPOSITIVOS DE TREINO ARTIFICIAIS","Synthetic training devices session"],["12","OBSERVAÇÕES E AVERBAMENTOS","Remarks and endorsements"]];
      let x=X,c=[];widths.forEach((w,i)=>{c.push({x,w});headerTitle(...names[i],x,w);x+=w});
      const hy=Y+9.7;box(X,Y,TW,HEAD+ROWS*RH+15.6,.3);c.forEach((q,i)=>{if(i)doc.line(q.x,Y,q.x,Y+HEAD+ROWS*RH+15.6);box(q.x,hy,q.w,HEAD-9.7)});
      const groups=[[c[0],2],[c[1],4],[c[2],3]];groups.forEach(([q,n])=>{for(let i=1;i<n;i++)doc.line(q.x+q.w*i/n,hy,q.x+q.w*i/n,Y+HEAD+ROWS*RH+15.6)});
      const labs=[[["NOITE","Night"],["IFR","IFR"]],[["PILOTO COMANDANTE","Pilot in command"],["COPILOTO","Copilot"],["DUPLO COMANDO","Dual"],["INSTRUTOR","Instructor"]],[["DATA / DATE",""],["TIPO","Type"],["DURAÇÃO TOTAL","Total session time"]]];
      labs.forEach((arr,g)=>{const q=c[g],sw=q.w/arr.length;arr.forEach((a,i)=>{text(a[0],q.x+(i+.5)*sw,hy+4.2,2.55,"normal");sub(a[1],q.x+(i+.5)*sw,hy+7.2,2.15)})});
      let y=Y+HEAD;for(let i=0;i<ROWS;i++,y+=RH){doc.line(X,y,X+TW,y);const r=rs[i];if(!r)continue;const put=(q,vals)=>{const sw=q.w/vals.length;vals.forEach((v,j)=>fit(v,q.x+(j+.5)*sw,y+3.75,sw,4.2,"bold"))};put(c[0],[tm(r.nightMin),tm(r.ifrMin)]);put(c[1],[tm(pic(r)),tm(sic(r)),tm(dual(r)),tm(instr(r))]);put(c[2],[isSim(r)?date(r.date):"",isSim(r)?(r.model||r.flight||"SIM"):"",isSim(r)?tm(r.simMin):""]);doc.setFontSize(3.7);doc.setFont("helvetica","normal");doc.setTextColor(...ink);doc.text(String(r.notes||""),c[3].x+2,y+3.72,{maxWidth:c[3].w-4})}
      const cells=[{x:c[0].x,w:c[0].w/2,key:"night"},{x:c[0].x+c[0].w/2,w:c[0].w/2,key:"ifr"},{x:c[1].x,w:c[1].w/4,key:"pic"},{x:c[1].x+c[1].w/4,w:c[1].w/4,key:"sic"},{x:c[1].x+c[1].w/2,w:c[1].w/4,key:"dual"},{x:c[1].x+c[1].w*.75,w:c[1].w/4,key:"instr"},{x:c[2].x+c[2].w*2/3,w:c[2].w/3,key:"sim"}];sumBands(y,cells,pageT,prevT,allT);
      const sy=y+2.1;doc.setFillColor(255,255,255);doc.rect(c[3].x+1,sy-1,c[3].w-2,13.8,"F");sub("Atesto por minha honra que todos os registos nesta caderneta são verdadeiros",c[3].x+c[3].w/2,sy+2.0,2.05);sub("I certify that the entries in this log are true",c[3].x+c[3].w/2,sy+4.3,2.05);doc.setDrawColor(30,30,30);doc.line(c[3].x+15,sy+9.2,c[3].x+c[3].w-5,sy+9.2);text("ASSINATURA DO PILOTO",c[3].x+c[3].w/2,sy+11.5,2.25);sub("Pilot's signature",c[3].x+c[3].w/2,sy+13.4,1.95);
    }
    intro();
    let carried=zero();const groups=Math.max(1,Math.ceil(data.length/ROWS));
    for(let g=0;g<groups;g++){const rs=data.slice(g*ROWS,(g+1)*ROWS),pt=total(rs),all=add(carried,pt);doc.addPage();left(rs,carried,pt,all);doc.addPage();right(rs,carried,pt,all);carried=all}
    doc.setProperties({title:"Flight Intelligence - EASA Flight Crew Logbook",subject:"EASA Flight Crew Logbook",author:p.name||"Pilot",creator:"Flight Intelligence"});
    doc.save("Flight-Intelligence-EASA-Logbook.pdf")
  }
  function professionalPdf(){const data=rows(),doc=new jspdf.jsPDF({orientation:"landscape",unit:"mm",format:"a4"}),widths=[20,18,14,14,15,15,20,22,56,12,17,17,17],headers=["Date","Flight","From","To","Off","On","Type","Registration","Commander","Role","Block","Night","IFR"];let page=1,y=31;baseHeader(doc,page,"PROFESSIONAL LOGBOOK EXPORT");function tableHead(){let x=8;doc.setFillColor(18,34,52);doc.rect(8,y-5,281,7,"F");doc.setTextColor(220,235,245);doc.setFontSize(6);headers.forEach((h,i)=>{doc.text(h,x+1,y);x+=widths[i]});y+=6}tableHead();data.forEach((r,index)=>{if(y>195){doc.addPage();page++;y=31;baseHeader(doc,page,"PROFESSIONAL LOGBOOK EXPORT");tableHead()}if(index%2===0){doc.setFillColor(244,248,251);doc.rect(8,y-4,281,6,"F")}const values=[dmy(r.date),r.flight,r.dep,r.arr,r.off||"",r.on||"",r.model,r.registration,r.captain||"",r.role,hm(r.blockMin||r.simMin),hm(r.nightMin),hm(r.ifrMin)];let x=8;doc.setTextColor(28,48,65);values.forEach((v,i)=>{doc.text(String(v).slice(0,i===8?30:15),x+1,y);x+=widths[i]});y+=6});const t=sums(data);doc.setFillColor(5,11,20);doc.rect(8,202,281,5,"F");doc.setTextColor(230,242,250);doc.setFontSize(7);doc.text(`${data.length} records · Block ${hm(t.block)} · Night ${hm(t.night)} · IFR ${hm(t.ifr)} · Simulator ${hm(t.sim)}`,10,205.5);doc.save("Flight-Intelligence-Professional-Logbook.pdf")}
  function open(){const d=$("exportDialog");$("exportSelectionCount").textContent=`${rows().length} records selected`;d.showModal?.()||d.setAttribute("open","")}
  function init(){$("exportTemplateList").innerHTML=templates.map((t,i)=>`<label class="template-option ${t.active?"active":"disabled"}"><input type="radio" name="pdfTemplate" value="${t.id}" ${t.active&&i===0?"checked":""} ${t.active?"":"disabled"}><span><strong>${esc(t.name)}</strong><small>${esc(t.description)}</small></span><i>${t.active?"READY":"PREPARED"}</i></label>`).join("");$("exportButton").onclick=open;$("exportCloseButton").onclick=()=>$("exportDialog").close?.();document.querySelectorAll("[data-export-format]").forEach(button=>button.onclick=()=>{try{({csv,xlsx,pdf})[button.dataset.exportFormat]();window.FI_APP?.toast(`${button.dataset.exportFormat.toUpperCase()} exported.`)}catch(e){window.FI_APP?.toast(e.message)}})}
  window.FI_EXPORT={init,templates,csv,xlsx,pdf,open};
})();
