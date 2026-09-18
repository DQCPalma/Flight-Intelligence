(function(){
  "use strict";
  const $=id=>document.getElementById(id),esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const hm=value=>{const n=Math.max(0,Math.round(Number(value)||0));return `${String(Math.floor(n/60)).padStart(2,"0")}:${String(n%60).padStart(2,"0")}`},dmy=iso=>iso?iso.split("-").reverse().join("/"):"";
  // Flight Intelligence v18.47 · PilotLog-compatible EASA PDF layout
  const templates=[{id:"easa",name:"EASA flight crew logbook",active:true,description:"FCL.050-aligned columns, page totals and signature area."},{id:"professional",name:"Flight Intelligence Professional",active:true,description:"Modern compact landscape report."},{id:"faa",name:"FAA",description:"Adapter prepared for a later release."},{id:"caa-uk",name:"CAA UK",description:"Adapter prepared for a later release."},{id:"casa",name:"CASA",description:"Adapter prepared for a later release."},{id:"transport-canada",name:"Transport Canada",description:"Adapter prepared for a later release."}];
  const columns=[["Date",r=>dmy(r.date)],["Flight / Callsign",r=>r.flight],["Departure",r=>r.dep],["Off blocks",r=>r.off],["Arrival",r=>r.arr],["On blocks",r=>r.on],["Aircraft type",r=>r.model],["Registration",r=>r.registration],["Airline",r=>r.airline],["Commander",r=>r.captain],["Role",r=>r.role],["Block time",r=>hm(r.blockMin)],["Flight time",r=>hm(r.flightMin)],["Night",r=>hm(r.nightMin)],["IFR",r=>hm(r.ifrMin)],["SIC",r=>hm(r.sicMin)],["Simulator",r=>hm(r.simMin)],["TO Day",r=>r.toDay],["TO Night",r=>r.toNight],["LDG Day",r=>r.ldgDay],["LDG Night",r=>r.ldgNight],["Notes",r=>r.notes],["Source / verification",r=>r.verified]];
  function rows(){return window.FI_APP?.filteredRecords?.()||window.FI_STORE.getState().records}
  function pilot(){return window.FI_PROFILE?.get?.()||{name:"Diogo Palma",licence:"",authority:"EASA"}}
  function download(blob,name){const a=document.createElement("a"),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
  function csv(){const matrix=[columns.map(c=>c[0]),...rows().map(r=>columns.map(c=>c[1](r)))],value=matrix.map(row=>row.map(x=>`"${String(x??"").replaceAll('"','""')}"`).join(",")).join("\r\n");download(new Blob(["\ufeff",value],{type:"text/csv;charset=utf-8"}),"Flight-Intelligence-Logbook.csv")}
  function xlsx(){if(!window.XLSX)throw new Error("XLSX engine unavailable");const data=[columns.map(c=>c[0]),...rows().map(r=>columns.map(c=>c[1](r)))],ws=XLSX.utils.aoa_to_sheet(data);ws["!freeze"]={xSplit:0,ySplit:1};ws["!autofilter"]={ref:`A1:W${data.length}`};ws["!cols"]=columns.map(([name])=>({wch:Math.min(38,Math.max(11,name.length+3))}));const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"Flight records");const rs=rows(),p=pilot(),summary=XLSX.utils.aoa_to_sheet([["FLIGHT INTELLIGENCE","PROFESSIONAL LOGBOOK"],["Pilot",p.name],["Licence",p.licence],["Authority",p.authority],["Records",rs.length],["Block time",hm(rs.reduce((a,r)=>a+r.blockMin,0))],["Night time",hm(rs.reduce((a,r)=>a+r.nightMin,0))],["IFR time",hm(rs.reduce((a,r)=>a+r.ifrMin,0))],["SIC time",hm(rs.reduce((a,r)=>a+r.sicMin,0))],["Simulator",hm(rs.reduce((a,r)=>a+r.simMin,0))],[],["Generated",new Date().toISOString()]]);summary["!cols"]=[{wch:24},{wch:34}];XLSX.utils.book_append_sheet(wb,summary,"Summary");XLSX.writeFile(wb,"Flight-Intelligence-Logbook.xlsx",{compression:true})}
  function sums(rs){return{block:rs.reduce((a,r)=>a+r.blockMin,0),night:rs.reduce((a,r)=>a+r.nightMin,0),ifr:rs.reduce((a,r)=>a+r.ifrMin,0),sic:rs.reduce((a,r)=>a+r.sicMin,0),sim:rs.reduce((a,r)=>a+r.simMin,0),toD:rs.reduce((a,r)=>a+r.toDay,0),toN:rs.reduce((a,r)=>a+r.toNight,0),ldgD:rs.reduce((a,r)=>a+r.ldgDay,0),ldgN:rs.reduce((a,r)=>a+r.ldgNight,0)}}
  function pdf(){if(!window.jspdf?.jsPDF)throw new Error("PDF engine unavailable");const type=document.querySelector('input[name="pdfTemplate"]:checked')?.value||"easa";return type==="professional"?professionalPdf():easaPdf()}
  function baseHeader(doc,page,title){const p=pilot();doc.setFillColor(5,11,20);doc.rect(0,0,297,23,"F");doc.setTextColor(93,230,255);doc.setFont("helvetica","bold");doc.setFontSize(13);doc.text("FLIGHT INTELLIGENCE",8,9);doc.setTextColor(226,239,248);doc.setFontSize(7);doc.text(title,8,15);doc.setTextColor(144,164,180);doc.setFont("helvetica","normal");doc.text(`${p.name} · ${p.licence||p.authority||"Pilot"}`,289,9,{align:"right"});doc.text(`Page ${page}`,289,15,{align:"right"})}
  function easaPdf(){
    const data=rows(), p=pilot(), doc=new jspdf.jsPDF({orientation:"landscape",unit:"mm",format:"a4"});
    const PAGE_W=297,PAGE_H=210,M=4.5,TOP=7,BOTTOM=6,ROW_H=6.55,ROWS=20;
    const line="#1b1b1b", ink=[15,15,15], faint=[85,85,85];
    const val=(r,k,...alts)=>{for(const x of [k,...alts])if(r?.[x]!==undefined&&r?.[x]!==null&&r?.[x]!=="")return r[x];return""};
    const n=v=>Math.max(0,Number(v)||0), t=v=>n(v)?hm(v):"", cnt=v=>n(v)?String(Math.round(n(v))):"";
    const isSim=r=>r.role==="SIM"||n(r.simMin)>0;
    const picMin=r=>n(val(r,"picMin","pic"))||(String(r.role||"").toUpperCase()==="PIC"?n(r.blockMin):0);
    const sicMin=r=>n(val(r,"sicMin","copilotMin","coPilotMin"))||(String(r.role||"").toUpperCase()==="PIC"||isSim(r)?0:n(r.blockMin));
    const dualMin=r=>n(val(r,"dualMin","dual"));
    const instrMin=r=>n(val(r,"instructorMin","instrMin"));
    const singleMin=r=>n(val(r,"singlePilotMin","singleMin"));
    const multiMin=r=>isSim(r)?0:(n(val(r,"multiPilotMin","multiMin"))||(!singleMin(r)?n(r.blockMin):0));
    const totals=rs=>({single:rs.reduce((a,r)=>a+singleMin(r),0),multi:rs.reduce((a,r)=>a+multiMin(r),0),flight:rs.reduce((a,r)=>a+(isSim(r)?0:n(r.blockMin||r.flightMin)),0),night:rs.reduce((a,r)=>a+n(r.nightMin),0),ifr:rs.reduce((a,r)=>a+n(r.ifrMin),0),pic:rs.reduce((a,r)=>a+picMin(r),0),sic:rs.reduce((a,r)=>a+sicMin(r),0),dual:rs.reduce((a,r)=>a+dualMin(r),0),instr:rs.reduce((a,r)=>a+instrMin(r),0),sim:rs.reduce((a,r)=>a+n(r.simMin),0),toD:rs.reduce((a,r)=>a+n(r.toDay),0),toN:rs.reduce((a,r)=>a+n(r.toNight),0),ldgD:rs.reduce((a,r)=>a+n(r.ldgDay),0),ldgN:rs.reduce((a,r)=>a+n(r.ldgNight),0)});
    const add=(a,b)=>Object.fromEntries(Object.keys(a).map(k=>[k,n(a[k])+n(b[k])]));
    const blank=()=>totals([]);
    const txt=(s,x,y,size=4.6,style="normal",align="center",max)=>{doc.setTextColor(...ink);doc.setFont("helvetica",style);doc.setFontSize(size);doc.text(String(s??""),x,y,{align,maxWidth:max});};
    const small=(s,x,y,align="center")=>{doc.setTextColor(...faint);doc.setFont("helvetica","normal");doc.setFontSize(3.15);doc.text(String(s??""),x,y,{align});};
    const cell=(x,y,w,h)=>{doc.setDrawColor(line);doc.setLineWidth(.18);doc.rect(x,y,w,h);};
    const split=(x,y,w,h,parts)=>{cell(x,y,w,h);let q=x;parts.slice(0,-1).forEach(fr=>{q+=w*fr;doc.line(q,y,q,y+h)});};
    const title=(num,pt,en,x,w)=>{txt(String(num),x+w/2,TOP+2.4,4.2,"bold");txt(pt,x+w/2,TOP+6.1,3.6,"bold");small(en,x+w/2,TOP+9.1);};
    const summaryRows=(y,defs,pageT,prevT,allT)=>{
      const labels=[["TOTAL DA PÁGINA","Total this page",pageT],["TRANSPORTE DAS PÁGINAS ANTERIORES","Total from previous page",prevT],["TOTAIS GERAIS","Totals",allT]];
      labels.forEach((z,j)=>{const yy=y+j*5.2;doc.setDrawColor(line);doc.line(M,yy+5.2,PAGE_W-M,yy+5.2);txt(z[0],74,yy+2.2,3.2,"bold","right");small(z[1],74,yy+4.1,"right");});
      defs.forEach(d=>labels.forEach((z,j)=>{const yy=y+j*5.2; if(d.totalKey){const vv=z[2][d.totalKey];txt(d.count?cnt(vv):t(vv),d.x+d.w/2,yy+3.4,4.1,j===2?"bold":"normal");}}));
    };
    function leftPage(pageNo,rs,prevT,pageT,allT){
      const defs=[
        {num:1,pt:"DATA",en:"DATE",w:18,key:r=>dmy(r.date)},
        {num:2,pt:"PARTIDA",en:"Departure",w:31,key:r=>r.dep,sub:r=>r.off},
        {num:3,pt:"CHEGADA",en:"Arrival",w:31,key:r=>r.arr,sub:r=>r.on},
        {num:4,pt:"AERONAVE",en:"Aircraft",w:40,key:r=>r.model,sub:r=>r.registration},
        {num:5,pt:"TEMPO EM MONOPILOTO",en:"Single pilot time",w:25,totalKey:"single",key:r=>t(singleMin(r))},
        {num:6,pt:"TEMPO EM MULTIPILOTO",en:"Multi-pilot time",w:24,totalKey:"multi",key:r=>t(multiMin(r))},
        {num:7,pt:"TEMPO TOTAL DE VOO",en:"Total time of flight",w:25,totalKey:"flight",key:r=>isSim(r)?"":t(r.blockMin||r.flightMin)},
        {num:8,pt:"NOME DO PILOTO COMANDANTE",en:"Name of pilot in command",w:49,key:r=>r.captain||""},
        {num:"",pt:"DESCOLAGENS",en:"Take-offs",w:22,key:r=>cnt(r.toDay),sub:r=>cnt(r.toNight),count:true},
        {num:"",pt:"ATERRAGENS",en:"Landings",w:22,key:r=>cnt(r.ldgDay),sub:r=>cnt(r.ldgNight),count:true}
      ];
      let x=M;defs.forEach(d=>{d.x=x;title(d.num,d.pt,d.en,x,d.w);x+=d.w});
      const hy=TOP+11.2,hh=11.5;defs.forEach(d=>{cell(d.x,hy,d.w,hh);if(d.sub){doc.line(d.x+d.w*.55,hy+5,d.x+d.w*.55,hy+hh);small(d===defs[1]||d===defs[2]?"LOCAL / Place":d===defs[3]?"MARCA, MODELO / Model":"D",d.x+d.w*.275,hy+3.2);small(d===defs[1]||d===defs[2]?"HORA / Time":d===defs[3]?"MATRÍCULA / Registration":"N",d.x+d.w*.775,hy+3.2)}}); 
      let y=hy+hh;for(let i=0;i<ROWS;i++,y+=ROW_H){const r=rs[i];defs.forEach(d=>{cell(d.x,y,d.w,ROW_H);if(!r)return;if(d.sub){txt(d.key(r),d.x+d.w*.275,y+4.15,3.85,"normal","center",d.w*.5-1);txt(d.sub(r),d.x+d.w*.775,y+4.15,3.65,"normal","center",d.w*.4-1)}else txt(d.key(r),d.x+d.w/2,y+4.15,d===defs[7]?3.55:3.8,"normal","center",d.w-1)})}
      summaryRows(y,defs,pageT,prevT,allT);small("Flight Intelligence · EASA flight crew logbook",M,PAGE_H-2.2,"left");small(String(pageNo),PAGE_W-M,PAGE_H-2.2,"right");
    }
    function rightPage(pageNo,rs,prevT,pageT,allT){
      const defs=[
        {num:9,pt:"CONDIÇÕES OPERACIONAIS",en:"Operational conditions time",w:42},
        {num:10,pt:"FUNÇÕES COMO PILOTO",en:"Pilot function time",w:74},
        {num:11,pt:"SESSÕES EM DISPOSITIVOS DE TREINO ARTIFICIAIS",en:"Synthetic training devices session",w:68},
        {num:12,pt:"OBSERVAÇÕES E AVERBAMENTOS",en:"Remarks and endorsements",w:104}
      ];let x=M;defs.forEach(d=>{d.x=x;title(d.num,d.pt,d.en,x,d.w);x+=d.w});
      const hy=TOP+11.2,hh=11.5;defs.forEach(d=>cell(d.x,hy,d.w,hh));
      const c9=[["NOITE","Night","night"],["IFR","IFR","ifr"]],c10=[["PILOTO COMANDANTE","Pilot in command","pic"],["COPILOTO","Copilot","sic"],["DUPLO COMANDO","Dual","dual"],["INSTRUTOR","Instructor","instr"]],c11=[["DATA / DATE","","simDate"],["TIPO","Type","simType"],["DURAÇÃO TOTAL","Total session time","sim"]];
      const drawSubs=(d,arr)=>{const sw=d.w/arr.length;arr.forEach((a,i)=>{if(i)doc.line(d.x+i*sw,hy,d.x+i*sw,hy+hh);txt(a[0],d.x+(i+.5)*sw,hy+4.1,2.75,"bold");small(a[1],d.x+(i+.5)*sw,hy+7.4)});return sw};drawSubs(defs[0],c9);drawSubs(defs[1],c10);drawSubs(defs[2],c11);txt("OBSERVAÇÕES E AVERBAMENTOS",defs[3].x+defs[3].w/2,hy+4.1,2.9,"bold");small("Remarks and endorsements",defs[3].x+defs[3].w/2,hy+7.4);
      let y=hy+hh;for(let i=0;i<ROWS;i++,y+=ROW_H){const r=rs[i];defs.forEach(d=>cell(d.x,y,d.w,ROW_H));if(!r)continue;
        const put=(d,arr,vals)=>{const sw=d.w/arr.length;vals.forEach((v,j)=>txt(v,d.x+(j+.5)*sw,y+4.15,3.55,"normal","center",sw-1))};
        put(defs[0],c9,[t(r.nightMin),t(r.ifrMin)]);put(defs[1],c10,[t(picMin(r)),t(sicMin(r)),t(dualMin(r)),t(instrMin(r))]);
        put(defs[2],c11,[isSim(r)?dmy(r.date):"",isSim(r)?(r.model||r.flight||"SIM"):"",isSim(r)?t(r.simMin):""]);
        txt(r.notes||"",defs[3].x+2,y+4.15,3.35,"normal","left",defs[3].w-4);
      }
      const map=[{x:defs[0].x,w:defs[0].w/2,totalKey:"night"},{x:defs[0].x+defs[0].w/2,w:defs[0].w/2,totalKey:"ifr"},{x:defs[1].x,w:defs[1].w/4,totalKey:"pic"},{x:defs[1].x+defs[1].w/4,w:defs[1].w/4,totalKey:"sic"},{x:defs[1].x+defs[1].w/2,w:defs[1].w/4,totalKey:"dual"},{x:defs[1].x+defs[1].w*.75,w:defs[1].w/4,totalKey:"instr"},{x:defs[2].x+defs[2].w*2/3,w:defs[2].w/3,totalKey:"sim"}];
      summaryRows(y,map,pageT,prevT,allT);
      const sy=y+16.7;small("Atesto por minha honra que todos os registos nesta caderneta são verdadeiros",defs[3].x+2,sy,"left");small("I certify that the entries in this log are true",defs[3].x+2,sy+2.5,"left");doc.line(defs[3].x+14,sy+8,defs[3].x+defs[3].w-8,sy+8);small("ASSINATURA DO PILOTO / Pilot's signature",defs[3].x+defs[3].w-8,sy+11,"right");small("Flight Intelligence · EASA flight crew logbook",M,PAGE_H-2.2,"left");small(String(pageNo),PAGE_W-M,PAGE_H-2.2,"right");
    }
    let carried=blank(),pageNo=1;const groups=Math.max(1,Math.ceil(data.length/ROWS));
    for(let g=0;g<groups;g++){const rs=data.slice(g*ROWS,(g+1)*ROWS),pt=totals(rs),all=add(carried,pt);if(g)doc.addPage();leftPage(pageNo++,rs,carried,pt,all);doc.addPage();rightPage(pageNo++,rs,carried,pt,all);carried=all}
    doc.setProperties({title:"Flight Intelligence EASA Flight Crew Logbook",subject:"EASA flight crew logbook",author:p.name||"Pilot"});
    doc.save("Flight-Intelligence-EASA-Logbook.pdf")
  }
  function professionalPdf(){const data=rows(),doc=new jspdf.jsPDF({orientation:"landscape",unit:"mm",format:"a4"}),widths=[20,18,14,14,15,15,20,22,56,12,17,17,17],headers=["Date","Flight","From","To","Off","On","Type","Registration","Commander","Role","Block","Night","IFR"];let page=1,y=31;baseHeader(doc,page,"PROFESSIONAL LOGBOOK EXPORT");function tableHead(){let x=8;doc.setFillColor(18,34,52);doc.rect(8,y-5,281,7,"F");doc.setTextColor(220,235,245);doc.setFontSize(6);headers.forEach((h,i)=>{doc.text(h,x+1,y);x+=widths[i]});y+=6}tableHead();data.forEach((r,index)=>{if(y>195){doc.addPage();page++;y=31;baseHeader(doc,page,"PROFESSIONAL LOGBOOK EXPORT");tableHead()}if(index%2===0){doc.setFillColor(244,248,251);doc.rect(8,y-4,281,6,"F")}const values=[dmy(r.date),r.flight,r.dep,r.arr,r.off||"",r.on||"",r.model,r.registration,r.captain||"",r.role,hm(r.blockMin||r.simMin),hm(r.nightMin),hm(r.ifrMin)];let x=8;doc.setTextColor(28,48,65);values.forEach((v,i)=>{doc.text(String(v).slice(0,i===8?30:15),x+1,y);x+=widths[i]});y+=6});const t=sums(data);doc.setFillColor(5,11,20);doc.rect(8,202,281,5,"F");doc.setTextColor(230,242,250);doc.setFontSize(7);doc.text(`${data.length} records · Block ${hm(t.block)} · Night ${hm(t.night)} · IFR ${hm(t.ifr)} · Simulator ${hm(t.sim)}`,10,205.5);doc.save("Flight-Intelligence-Professional-Logbook.pdf")}
  function open(){const d=$("exportDialog");$("exportSelectionCount").textContent=`${rows().length} records selected`;d.showModal?.()||d.setAttribute("open","")}
  function init(){$("exportTemplateList").innerHTML=templates.map((t,i)=>`<label class="template-option ${t.active?"active":"disabled"}"><input type="radio" name="pdfTemplate" value="${t.id}" ${t.active&&i===0?"checked":""} ${t.active?"":"disabled"}><span><strong>${esc(t.name)}</strong><small>${esc(t.description)}</small></span><i>${t.active?"READY":"PREPARED"}</i></label>`).join("");$("exportButton").onclick=open;$("exportCloseButton").onclick=()=>$("exportDialog").close?.();document.querySelectorAll("[data-export-format]").forEach(button=>button.onclick=()=>{try{({csv,xlsx,pdf})[button.dataset.exportFormat]();window.FI_APP?.toast(`${button.dataset.exportFormat.toUpperCase()} exported.`)}catch(e){window.FI_APP?.toast(e.message)}})}
  window.FI_EXPORT={init,templates,csv,xlsx,pdf,open};
})();
