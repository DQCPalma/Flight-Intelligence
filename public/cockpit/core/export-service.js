(function(){
  "use strict";
  const $=id=>document.getElementById(id),esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const hm=value=>{const n=Math.max(0,Math.round(Number(value)||0));return `${String(Math.floor(n/60)).padStart(2,"0")}:${String(n%60).padStart(2,"0")}`},dmy=iso=>iso?iso.split("-").reverse().join("/"):"";
  // Flight Intelligence v18.56 · larger EASA typography and wrapped PilotLog headers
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
<<<<<<< HEAD
  function easaPdf(){const data=rows(),doc=new jspdf.jsPDF({orientation:"landscape",unit:"mm",format:"a4"}),p=pilot();baseHeader(doc,1,"EASA FCL.050 · PILOT PROFILE");doc.setTextColor(24,43,57);doc.setFont("helvetica","bold");doc.setFontSize(18);doc.text(p.name||"Pilot",18,43);doc.setFontSize(8);doc.setFont("helvetica","normal");doc.setTextColor(95,112,125);doc.text(`${p.role||""} · ${p.airline||""} · ${p.base||""}`,18,50);const profileRows=[["Address",p.address||"Not provided"],["Licence number",p.licenceNumber||"Not provided"],["Licence",p.licence||"Not provided"],["Licence authority",p.authority||"Not provided"],["Medical",p.medical||"Not provided"],["Nationality",p.nationality||"Not provided"],["Fleet / type",p.fleet||"Not provided"],["Employee ID",p.employeeId||"Not provided"],["Email",p.email||"Not provided"],["Phone",p.phone||"Not provided"]];let py=66;profileRows.forEach(([label,value],i)=>{const col=i%2,row=Math.floor(i/2),x=18+col*132,y=py+row*21;doc.setFillColor(245,248,250);doc.roundedRect(x,y-5,120,16,2,2,"F");doc.setTextColor(95,112,125);doc.setFont("helvetica","normal");doc.setFontSize(6);doc.text(label.toUpperCase(),x+4,y);doc.setTextColor(24,43,57);doc.setFont("helvetica","bold");doc.setFontSize(9);doc.text(String(value).slice(0,58),x+4,y+6,{maxWidth:112})});doc.setTextColor(95,112,125);doc.setFont("helvetica","normal");doc.setFontSize(6);doc.text("Pilot details supplied from the Flight Intelligence pilot profile.",18,193);const headers=["Date","Flt","From","Off","To","On","Type","Reg","Commander","Block","Night","IFR","SIC","SIM","TO D","TO N","LDG D","LDG N","Remarks"],widths=[17,9,14,9,14,9,15,17,29,13,13,13,13,12,10,10,10,10,34],perPage=27,totalPages=Math.max(1,Math.ceil(data.length/perPage)),carried={block:0,night:0,ifr:0,sic:0,sim:0,toD:0,toN:0,ldgD:0,ldgN:0};
    for(let page=1;page<=totalPages;page++){doc.addPage();baseHeader(doc,page+1,"EASA FCL.050 · FLIGHT CREW LOGBOOK");let y=29,x=8;doc.setFillColor(21,40,58);doc.rect(8,y-5,281,8,"F");doc.setTextColor(233,242,249);doc.setFontSize(5.2);doc.setFont("helvetica","bold");headers.forEach((h,i)=>{doc.text(h,x+1,y,{maxWidth:widths[i]-2});x+=widths[i]});y+=6;const pageRows=data.slice((page-1)*perPage,page*perPage);pageRows.forEach((r,index)=>{if(index%2===0){doc.setFillColor(245,248,250);doc.rect(8,y-3.7,281,5.2,"F")}const values=[dmy(r.date),r.flight,r.dep,r.off,r.arr,r.on,r.model,r.registration,r.captain||"",r.role==="SIM"?"":hm(r.blockMin),hm(r.nightMin),hm(r.ifrMin),hm(r.sicMin),hm(r.simMin),r.toDay,r.toNight,r.ldgDay,r.ldgNight,r.notes||r.role];x=8;doc.setTextColor(24,43,57);doc.setFont("helvetica","normal");doc.setFontSize(5);values.forEach((v,i)=>{doc.text(String(v??"").slice(0,i===8?22:i===18?28:12),x+1,y,{maxWidth:widths[i]-2});x+=widths[i]});doc.setDrawColor(214,222,229);doc.line(8,y+1.6,289,y+1.6);y+=5.2});const ps=sums(pageRows);Object.keys(carried).forEach(k=>carried[k]+=ps[k]);y=Math.max(y+2,177);doc.setFillColor(226,234,240);doc.rect(8,y-4,281,7,"F");doc.setFont("helvetica","bold");doc.setTextColor(30,48,62);doc.setFontSize(5.4);doc.text(`PAGE TOTALS  Block ${hm(ps.block)}  ·  Night ${hm(ps.night)}  ·  IFR ${hm(ps.ifr)}  ·  SIC ${hm(ps.sic)}  ·  SIM ${hm(ps.sim)}  ·  TO ${ps.toD}/${ps.toN}  ·  LDG ${ps.ldgD}/${ps.ldgN}`,10,y);doc.setFillColor(5,11,20);doc.rect(8,y+4,281,7,"F");doc.setTextColor(238,246,251);doc.text(`TOTAL TO DATE  Block ${hm(carried.block)}  ·  Night ${hm(carried.night)}  ·  IFR ${hm(carried.ifr)}  ·  SIC ${hm(carried.sic)}  ·  SIM ${hm(carried.sim)}  ·  Landings ${carried.ldgD+carried.ldgN}`,10,y+8.6);doc.setTextColor(95,112,125);doc.setFont("helvetica","normal");doc.text("I certify that the entries in this log are true and correct.",8,204);doc.line(190,204,289,204);doc.text("Pilot signature / date",289,208,{align:"right"})}doc.save("Flight-Intelligence-EASA-Logbook.pdf")}
=======
  function easaPdf(){
    if(!window.jspdf?.jsPDF)throw new Error("PDF engine unavailable");
    const data=rows(),p=pilot(),doc=new jspdf.jsPDF({orientation:"landscape",unit:"mm",format:"a4"});
    const W=297,H=210,X=11,Y=6.2,TW=275,H1=7.8,H2=10.1,H3=8.8,HEAD=H1+H2+H3,ROWS=20,RH=6.55,TH=9.35;
    const DATA_Y=Y+HEAD,DATA_END=DATA_Y+ROWS*RH,TOTAL_END=DATA_END+TH*3;
    const ink=[8,8,8],muted=[40,40,40];
    const num=v=>Math.max(0,Number(v)||0),ct=v=>num(v)?String(Math.round(num(v))):"",date=v=>v?String(v).split("-").reverse().join("-"):"";
    const isSim=r=>String(r.role||"").toUpperCase()==="SIM"||num(r.simMin)>0;
    const val=(r,...ks)=>{for(const k of ks)if(r?.[k]!==undefined&&r?.[k]!==null&&r?.[k]!=="")return r[k];return""};
    const pic=r=>num(val(r,"picMin","pic"))||(String(r.role||"").toUpperCase()==="PIC"?num(r.blockMin):0);
    const sic=r=>num(val(r,"sicMin","copilotMin","coPilotMin"))||(String(r.role||"").toUpperCase()==="PIC"||isSim(r)?0:num(r.blockMin));
    const dual=r=>num(val(r,"dualMin","dual")),instr=r=>num(val(r,"instructorMin","instrMin"));
    const single=r=>num(val(r,"singlePilotMin","singleMin"));
    const multi=r=>isSim(r)?0:(num(val(r,"multiPilotMin","multiMin"))||(!single(r)?num(r.blockMin):0));
    const total=rs=>({single:rs.reduce((a,r)=>a+single(r),0),multi:rs.reduce((a,r)=>a+multi(r),0),flight:rs.reduce((a,r)=>a+(isSim(r)?0:num(r.blockMin||r.flightMin)),0),night:rs.reduce((a,r)=>a+num(r.nightMin),0),ifr:rs.reduce((a,r)=>a+num(r.ifrMin),0),pic:rs.reduce((a,r)=>a+pic(r),0),sic:rs.reduce((a,r)=>a+sic(r),0),dual:rs.reduce((a,r)=>a+dual(r),0),instr:rs.reduce((a,r)=>a+instr(r),0),sim:rs.reduce((a,r)=>a+num(r.simMin),0),toD:rs.reduce((a,r)=>a+num(r.toDay),0),toN:rs.reduce((a,r)=>a+num(r.toNight),0),ldgD:rs.reduce((a,r)=>a+num(r.ldgDay),0),ldgN:rs.reduce((a,r)=>a+num(r.ldgNight),0)});
    const zero=()=>total([]),add=(a,b)=>Object.fromEntries(Object.keys(a).map(k=>[k,num(a[k])+num(b[k])]));
    function solid(lw=.18){doc.setDrawColor(...ink);doc.setLineWidth(lw);doc.setLineDashPattern([],0)}
    function dashed(lw=.16){doc.setDrawColor(...ink);doc.setLineWidth(lw);doc.setLineDashPattern([1.0,.9],0)}
    function line(x1,y1,x2,y2,lw=.18,dash=false){dash?dashed(lw):solid(lw);doc.line(x1,y1,x2,y2);solid()}
    function box(x,y,w,h,lw=.18){solid(lw);doc.rect(x,y,w,h)}
    function txt(v,x,y,size=5,style="normal",align="center",mw){doc.setTextColor(...ink);doc.setFont("helvetica",style);doc.setFontSize(size);doc.text(String(v??""),x,y,{align,maxWidth:mw})}
    function fit(v,x,y,w,size=5.6,style="normal"){let z=size;doc.setFont("helvetica",style);doc.setFontSize(z);while(z>3.45&&doc.getTextWidth(String(v??""))>w-1.4){z-=.15;doc.setFontSize(z)}txt(v,x,y,z,style,"center",w-1)}
    function italic(v,x,y,size=3.2,align="center",mw){txt(v,x,y,size,"italic",align,mw)}
    function timeParts(v){const n=num(v);return n?[String(Math.floor(n/60)),String(n%60).padStart(2,"0")]:["",""]}
    function timeValue(v,x,y,w,size=6.6,style="normal"){const [h,m]=timeParts(v);if(!h&&!m)return;txt(h,x+w/2-.7,y,size,style,"right");txt(m,x+w/2+.7,y,size,style,"left")}
    function dashedTimeAxis(x,y1,y2){line(x,y1,x,y2,.14,true)}
    function doubleFrame(){box(X-1.5,Y-1.5,TW+3,TOTAL_END-Y+3,.55);box(X-.65,Y-.65,TW+1.3,TOTAL_END-Y+1.3,.16)}
    function wrapped(v,x,y,w,size=5.7,style="normal",lineH=2.35){doc.setTextColor(...ink);doc.setFont("helvetica",style);doc.setFontSize(size);const lines=doc.splitTextToSize(String(v??""),Math.max(4,w-1.4));const totalH=(lines.length-1)*lineH;lines.forEach((lineText,i)=>doc.text(lineText,x,y-totalH/2+i*lineH,{align:"center"}));return lines.length}
    function headerMain(n,pt,en,x,w){
      txt(n,x+w/2,Y+5.2,8.5,"bold");
      const ptY=Y+H1+4.15;
      const ptLines=wrapped(pt,x+w/2,ptY,w,5.65,"normal",2.45);
      if(en){const enY=Y+H1+H2-1.45+(ptLines>1?.25:0);italic(en,x+w/2,enY,3.75,"center",w-1)}
    }
    function headerSub(pt,en,x,w){
      const ptLines=wrapped(pt,x+w/2,Y+H1+H2+3.45,w,4.9,"normal",2.15);
      if(en)italic(en,x+w/2,Y+H1+H2+7.15+(ptLines>1?.15:0),3.45,"center",w-1)
    }
    function arrowLabel(pt,en,y,x2){const tx=x2-18;txt(pt,tx,y+3.2,4.75,"normal","right");italic(en,tx,y+5.7,3.1,"right");line(tx+2,y+4.1,x2-2.3,y+4.1,.18,false);line(x2-4.7,y+2.7,x2-2.3,y+4.1,.18,false);line(x2-4.7,y+5.5,x2-2.3,y+4.1,.18,false)}
    function cleanRemark(r){const s=String(r.notes||"").trim();if(!s||/^Imported from\b/i.test(s)||/^Roster\b/i.test(s))return"";return s}
    function intro(){
      doc.setFillColor(255,255,255);doc.rect(0,0,W,H,"F");
      doc.setDrawColor(230,237,242);doc.setLineWidth(1);doc.circle(149,78,39);
      doc.setDrawColor(238,243,247);doc.setLineWidth(7);doc.line(119,91,178,68);
      doc.setTextColor(29,111,164);doc.setFont("helvetica","normal");doc.setFontSize(27);doc.text("FLIGHT INTELLIGENCE",149,73,{align:"center"});
      doc.setTextColor(35,48,61);doc.setFont("helvetica","bold");doc.setFontSize(14);doc.text("EASA FLIGHT CREW LOGBOOK",149,86,{align:"center"});
      doc.setFillColor(29,111,164);doc.roundedRect(34,123,229,55,1.5,1.5,"F");
      doc.setTextColor(255,255,255);doc.setFontSize(14);doc.text(p.name||"Pilot",149,151,{align:"center"});
      doc.setFont("helvetica","normal");doc.setFontSize(6.5);doc.text("Generated by Flight Intelligence",149,162,{align:"center"});
      doc.addPage();
      doc.setFillColor(29,43,66);doc.rect(34,25,52,160,"F");
      const fields=[["Name",p.name||""],["Date of Birth",p.dob||p.dateOfBirth||""],["Career Started",p.careerStarted||""],["City, Country",p.cityCountry||""],["Address",p.address||""],["Licence",p.licence||""],["Licence number",p.licenceNumber||""],["Authority",p.authority||"EASA"],["Contact",p.email||p.contact||""]];
      let yy=44;fields.forEach(([k,v],i)=>{doc.setTextColor(255,255,255);doc.setFont("helvetica","normal");doc.setFontSize(7);doc.text(k,81,yy,{align:"right"});doc.setTextColor(40,54,75);doc.setFont("helvetica","bold");doc.text(String(v||""),89,yy,{maxWidth:155});yy+=i===5?20:12});
      doc.setTextColor(29,111,164);doc.setFontSize(15);doc.text("FLIGHT INTELLIGENCE",252,31,{align:"right"});
      doc.setTextColor(72,82,90);doc.setFont("helvetica","normal");doc.setFontSize(6);doc.text("Pilot profile",252,37,{align:"right"});
      doc.addPage();
      doc.setTextColor(29,111,164);doc.setFont("helvetica","bold");doc.setFontSize(18);doc.text("FLIGHT INTELLIGENCE",42,56);
      doc.setTextColor(38,51,71);doc.setFontSize(10);doc.text("EASA Flight Crew Logbook",42,67);
      doc.setFillColor(29,111,164);doc.rect(34,123,229,55,"F");
      doc.setTextColor(255,255,255);doc.setFont("helvetica","normal");doc.setFontSize(7);doc.text("Professional export prepared for pilot record keeping",252,163,{align:"right"});
      doc.setFontSize(6);doc.text("Generated "+new Date().toLocaleDateString("en-GB"),252,170,{align:"right"});
    }
    function left(rs,prevT,pageT,allT){
      const widths=[16,36,36,36,36,18,18,39,20,20],c=[];let x=X;
      widths.forEach(w=>{c.push({x,w});x+=w});
      doubleFrame();box(X,Y,TW,TOTAL_END-Y,.18);
      line(X,Y+H1,X+TW,Y+H1);line(X,Y+H1+H2,X+TW,Y+H1+H2);line(X,DATA_Y,X+TW,DATA_Y);
      for(let i=1;i<c.length;i++){const top=(i===5||i===9)?Y+H1:Y;line(c[i].x,top,c[i].x,i<4?DATA_END:TOTAL_END)}
      const depSplit=c[1].x+c[1].w*2/3,arrSplit=c[2].x+c[2].w*2/3,acSplit=c[3].x+c[3].w/2,singleSplit=c[4].x+c[4].w/2,toSplit=c[8].x+c[8].w/2,ldgSplit=c[9].x+c[9].w/2;
      line(depSplit,Y+H1+H2,depSplit,DATA_END);line(arrSplit,Y+H1+H2,arrSplit,DATA_END);line(acSplit,Y+H1+H2,acSplit,DATA_END);line(singleSplit,Y+H1+H2,singleSplit,TOTAL_END);line(toSplit,Y+H1+H2,toSplit,TOTAL_END);line(ldgSplit,Y+H1+H2,ldgSplit,TOTAL_END);
      headerMain("1","DATA","",c[0].x,c[0].w);headerSub("DATE","(dd/mm/yy)",c[0].x,c[0].w);
      headerMain("2","PARTIDA","Departure",c[1].x,c[1].w);headerSub("LOCAL","Place",c[1].x,c[1].w*2/3);headerSub("HORA","Time",depSplit,c[1].w/3);
      headerMain("3","CHEGADA","Arrival",c[2].x,c[2].w);headerSub("LOCAL","Place",c[2].x,c[2].w*2/3);headerSub("HORA","Time",arrSplit,c[2].w/3);
      headerMain("4","AERONAVE","Aircraft",c[3].x,c[3].w);headerSub("MARCA, MODELO, VARIANTE","Model, mark, variant",c[3].x,c[3].w/2);headerSub("MATRÍCULA","Registration",acSplit,c[3].w/2);
      headerMain("","TEMPO EM MONOPILOTO","Single pilot time",c[4].x,c[4].w);headerSub("SE","",c[4].x,c[4].w/2);headerSub("ME","",singleSplit,c[4].w/2);
      headerMain("","TEMPO EM MULTIPILOTO","Multi-pilot time",c[5].x,c[5].w);
      txt("5",c[4].x+(c[4].w+c[5].w)/2,Y+5.0,8.0,"bold");
      headerMain("6","TEMPO TOTAL DE VOO","Total time of flight",c[6].x,c[6].w);
      headerMain("7","NOME DO PILOTO COMANDANTE","Name of pilot in command",c[7].x,c[7].w);
      headerMain("","DESCOLAGENS","Take-offs",c[8].x,c[8].w);headerSub("D","",c[8].x,c[8].w/2);headerSub("N","",toSplit,c[8].w/2);
      headerMain("","ATERRAGENS","Landings",c[9].x,c[9].w);headerSub("D","",c[9].x,c[9].w/2);headerSub("N","",ldgSplit,c[9].w/2);
      txt("8",c[8].x+(c[8].w+c[9].w)/2,Y+5.0,8.0,"bold");
      for(let i=0;i<=ROWS;i++)line(X,DATA_Y+i*RH,X+TW,DATA_Y+i*RH,.16);
      const timeSubs=[
        [c[4].x,c[4].w/2],[singleSplit,c[4].w/2],[c[5].x,c[5].w],[c[6].x,c[6].w]
      ];
      timeSubs.forEach(([sx,sw])=>dashedTimeAxis(sx+sw/2,DATA_Y,TOTAL_END));
      let y=DATA_Y;
      for(let i=0;i<ROWS;i++,y+=RH){const r=rs[i];if(!r)continue;const ty=y+4.35;
        fit(date(r.date),c[0].x+c[0].w/2,ty,c[0].w,6.75,"normal");
        fit(r.dep||"",c[1].x+c[1].w/3,ty,c[1].w*2/3,7.15,"normal");fit(r.off||"",depSplit+c[1].w/6,ty,c[1].w/3,6.95,"normal");
        fit(r.arr||"",c[2].x+c[2].w/3,ty,c[2].w*2/3,7.15,"normal");fit(r.on||"",arrSplit+c[2].w/6,ty,c[2].w/3,6.95,"normal");
        fit(r.model||"",c[3].x+c[3].w/4,ty,c[3].w/2,6.9,"normal");fit(r.registration||"",acSplit+c[3].w/4,ty,c[3].w/2,6.9,"normal");
        timeValue(single(r),c[4].x,ty,c[4].w/2,7.3);timeValue(0,singleSplit,ty,c[4].w/2,7.3);
        timeValue(multi(r),c[5].x,ty,c[5].w,7.6);timeValue(isSim(r)?0:num(r.blockMin||r.flightMin),c[6].x,ty,c[6].w,7.6);
        fit(r.captain||"",c[7].x+c[7].w/2,ty,c[7].w,5.65,"normal");
        txt(ct(r.toDay),c[8].x+c[8].w/4,ty,7.05);txt(ct(r.toNight),toSplit+c[8].w/4,ty,7.05);txt(ct(r.ldgDay),c[9].x+c[9].w/4,ty,7.05);txt(ct(r.ldgNight),ldgSplit+c[9].w/4,ty,7.05);
      }
      for(let j=0;j<=3;j++)line(X,DATA_END+j*TH,X+TW,DATA_END+j*TH,.18);
      const bands=[["TOTAL DA PÁGINA","Total this page",pageT],["TRANSPORTE DAS PÁGINAS ANTERIORES","Total from previous page",prevT],["TOTAIS GERAIS","Totals",allT]];
      bands.forEach((b,j)=>{const yy=DATA_END+j*TH,ty=yy+5.9;arrowLabel(b[0],b[1],yy,c[4].x);
        timeValue(b[2].single,c[4].x,ty,c[4].w/2,j===2?7.35:6.9,j===2?"bold":"normal");
        timeValue(b[2].multi,c[5].x,ty,c[5].w,j===2?7.35:6.9,j===2?"bold":"normal");
        timeValue(b[2].flight,c[6].x,ty,c[6].w,j===2?7.35:6.9,j===2?"bold":"normal");
        txt(ct(b[2].toD),c[8].x+c[8].w/4,ty,j===2?7.35:6.9,j===2?"bold":"normal");txt(ct(b[2].toN),toSplit+c[8].w/4,ty,j===2?7.35:6.9,j===2?"bold":"normal");
        txt(ct(b[2].ldgD),c[9].x+c[9].w/4,ty,j===2?7.35:6.9,j===2?"bold":"normal");txt(ct(b[2].ldgN),ldgSplit+c[9].w/4,ty,j===2?7.35:6.9,j===2?"bold":"normal");
      });
    }
    function right(rs,prevT,pageT,allT){
      const widths=[38,78,58,101],c=[];let x=X;widths.forEach(w=>{c.push({x,w});x+=w});
      doubleFrame();box(X,Y,TW,TOTAL_END-Y,.18);
      line(X,Y+H1,X+TW,Y+H1);line(X,Y+H1+H2,X+TW,Y+H1+H2);line(X,DATA_Y,X+TW,DATA_Y);
      for(let i=1;i<c.length;i++)line(c[i].x,Y,c[i].x,TOTAL_END);
      const subs=[];
      [[c[0],2],[c[1],4],[c[2],3]].forEach(([q,n])=>{for(let i=1;i<n;i++){const sx=q.x+q.w*i/n;line(sx,Y+H1+H2,sx,DATA_END);subs.push(sx)}});
      headerMain("9","CONDIÇÕES OPERACIONAIS","Operational conditions time",c[0].x,c[0].w);
      headerMain("10","FUNÇÕES COMO PILOTO","Pilot function time",c[1].x,c[1].w);
      headerMain("11","SESSÕES EM DISPOSITIVOS DE TREINO ARTIFICIAIS","Synthetic training devices session",c[2].x,c[2].w);
      headerMain("12","OBSERVAÇÕES E AVERBAMENTOS","Remarks and endorsements",c[3].x,c[3].w);
      const labs0=[["NOITE","Night"],["IFR","IFR"]],labs1=[["PILOTO COMANDANTE","Pilot in command"],["COPILOTO","Copilot"],["DUPLO COMANDO","Dual"],["INSTRUTOR","Instructor"]],labs2=[["DATA/DATE","(dd/mm/yy)"],["TIPO","Type"],["DURAÇÃO TOTAL DA SESSÃO","Total session time"]];
      [labs0,labs1,labs2].forEach((labs,gi)=>{const q=c[gi],sw=q.w/labs.length;labs.forEach((a,i)=>headerSub(a[0],a[1],q.x+i*sw,sw))});
      for(let i=0;i<=ROWS;i++)line(X,DATA_Y+i*RH,X+TW,DATA_Y+i*RH,.16);
      const timeCells=[];
      for(let i=0;i<2;i++)timeCells.push([c[0].x+i*c[0].w/2,c[0].w/2]);
      for(let i=0;i<4;i++)timeCells.push([c[1].x+i*c[1].w/4,c[1].w/4]);
      timeCells.push([c[2].x+c[2].w*2/3,c[2].w/3]);
      timeCells.forEach(([sx,sw])=>dashedTimeAxis(sx+sw/2,DATA_Y,TOTAL_END));
      let y=DATA_Y;
      for(let i=0;i<ROWS;i++,y+=RH){const r=rs[i];if(!r)continue;const ty=y+4.35;
        timeValue(r.nightMin,c[0].x,ty,c[0].w/2,7.35);timeValue(r.ifrMin,c[0].x+c[0].w/2,ty,c[0].w/2,7.35);
        timeValue(pic(r),c[1].x,ty,c[1].w/4,7.35);timeValue(sic(r),c[1].x+c[1].w/4,ty,c[1].w/4,7.35);timeValue(dual(r),c[1].x+c[1].w/2,ty,c[1].w/4,7.35);timeValue(instr(r),c[1].x+c[1].w*.75,ty,c[1].w/4,7.35);
        if(isSim(r)){fit(date(r.date),c[2].x+c[2].w/6,ty,c[2].w/3,6.55);fit(r.model||r.flight||"SIM",c[2].x+c[2].w/2,ty,c[2].w/3,6.55);timeValue(r.simMin,c[2].x+c[2].w*2/3,ty,c[2].w/3,7.35)}
        const remark=cleanRemark(r);if(remark){doc.setFont("helvetica","normal");doc.setFontSize(5.0);doc.setTextColor(...ink);doc.text(remark,c[3].x+2,ty,{maxWidth:c[3].w-4})}
      }
      for(let j=0;j<=3;j++)line(X,DATA_END+j*TH,c[3].x,DATA_END+j*TH,.18);
      const bands=[pageT,prevT,allT];
      bands.forEach((b,j)=>{const yy=DATA_END+j*TH,ty=yy+5.9,style=j===2?"bold":"normal",fs=j===2?7.35:6.9;
        timeValue(b.night,c[0].x,ty,c[0].w/2,fs,style);timeValue(b.ifr,c[0].x+c[0].w/2,ty,c[0].w/2,fs,style);
        timeValue(b.pic,c[1].x,ty,c[1].w/4,fs,style);timeValue(b.sic,c[1].x+c[1].w/4,ty,c[1].w/4,fs,style);timeValue(b.dual,c[1].x+c[1].w/2,ty,c[1].w/4,fs,style);timeValue(b.instr,c[1].x+c[1].w*.75,ty,c[1].w/4,fs,style);
        timeValue(b.sim,c[2].x+c[2].w*2/3,ty,c[2].w/3,fs,style);
      });
      const sy=DATA_END;txt("Atesto por minha honra que todos os registos nesta caderneta são verdadeiros",c[3].x+c[3].w/2,sy+7.2,3.6,"normal");italic("I certify that the entries in this log are true",c[3].x+c[3].w/2,sy+10.2,3.0);line(c[3].x+18,sy+20.0,c[3].x+c[3].w-8,sy+20.0,.18);txt("ASSINATURA DO PILOTO",c[3].x+c[3].w/2,sy+23.0,4.2,"normal");italic("Pilot's signature",c[3].x+c[3].w/2,sy+25.4,3.0);
    }
    intro();
    let carried=zero();const groups=Math.max(1,Math.ceil(data.length/ROWS));
    for(let g=0;g<groups;g++){const rs=data.slice(g*ROWS,(g+1)*ROWS),pt=total(rs),all=add(carried,pt);doc.addPage();left(rs,carried,pt,all);doc.addPage();right(rs,carried,pt,all);carried=all}
    doc.setProperties({title:"Flight Intelligence - EASA Flight Crew Logbook",subject:"EASA Flight Crew Logbook",author:p.name||"Pilot",creator:"Flight Intelligence"});
    doc.save("Flight-Intelligence-EASA-Logbook.pdf")
  }
>>>>>>> origin/v19.03-roster-landing
  function professionalPdf(){const data=rows(),doc=new jspdf.jsPDF({orientation:"landscape",unit:"mm",format:"a4"}),widths=[20,18,14,14,15,15,20,22,56,12,17,17,17],headers=["Date","Flight","From","To","Off","On","Type","Registration","Commander","Role","Block","Night","IFR"];let page=1,y=31;baseHeader(doc,page,"PROFESSIONAL LOGBOOK EXPORT");function tableHead(){let x=8;doc.setFillColor(18,34,52);doc.rect(8,y-5,281,7,"F");doc.setTextColor(220,235,245);doc.setFontSize(6);headers.forEach((h,i)=>{doc.text(h,x+1,y);x+=widths[i]});y+=6}tableHead();data.forEach((r,index)=>{if(y>195){doc.addPage();page++;y=31;baseHeader(doc,page,"PROFESSIONAL LOGBOOK EXPORT");tableHead()}if(index%2===0){doc.setFillColor(244,248,251);doc.rect(8,y-4,281,6,"F")}const values=[dmy(r.date),r.flight,r.dep,r.arr,r.off||"",r.on||"",r.model,r.registration,r.captain||"",r.role,hm(r.blockMin||r.simMin),hm(r.nightMin),hm(r.ifrMin)];let x=8;doc.setTextColor(28,48,65);values.forEach((v,i)=>{doc.text(String(v).slice(0,i===8?30:15),x+1,y);x+=widths[i]});y+=6});const t=sums(data);doc.setFillColor(5,11,20);doc.rect(8,202,281,5,"F");doc.setTextColor(230,242,250);doc.setFontSize(7);doc.text(`${data.length} records · Block ${hm(t.block)} · Night ${hm(t.night)} · IFR ${hm(t.ifr)} · Simulator ${hm(t.sim)}`,10,205.5);doc.save("Flight-Intelligence-Professional-Logbook.pdf")}
  function open(){const d=$("exportDialog");$("exportSelectionCount").textContent=`${rows().length} records selected`;d.showModal?.()||d.setAttribute("open","")}
  function init(){$("exportTemplateList").innerHTML=templates.map((t,i)=>`<label class="template-option ${t.active?"active":"disabled"}"><input type="radio" name="pdfTemplate" value="${t.id}" ${t.active&&i===0?"checked":""} ${t.active?"":"disabled"}><span><strong>${esc(t.name)}</strong><small>${esc(t.description)}</small></span><i>${t.active?"READY":"PREPARED"}</i></label>`).join("");$("exportButton").onclick=open;$("exportCloseButton").onclick=()=>$("exportDialog").close?.();document.querySelectorAll("[data-export-format]").forEach(button=>button.onclick=()=>{try{({csv,xlsx,pdf})[button.dataset.exportFormat]();window.FI_APP?.toast(`${button.dataset.exportFormat.toUpperCase()} exported.`)}catch(e){window.FI_APP?.toast(e.message)}})}
  window.FI_EXPORT={init,templates,csv,xlsx,pdf,open};
})();
