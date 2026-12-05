(function(){
  "use strict";
  const sourceRows=[["---","Duty Ends after 0000 lt",""],["ACF","ACF Trainee",""],["ACF_TR","ACF Flight Trainer",""],["ANL","Approved Nursing Leave","Nursing Leave"],["ANL-FLD","ANL - flight duties",""],["ANL-GND","ANL - ground duties",""],["ANL-OFF","ANL - on free day",""],["ANL-SBY","ANL - leave standby",""],["ANL-VAC","ANL - on vacation",""],["A-SCHUTZ","CBT employment protection","CBT Training"],["BR116","Work Council AT only","Work Council"],["BR117","Work Council AT only","Work Council"],["CBT","CBT day","Duty Day CBT"],["CBT_AVSE","CBT AVSEC Schulung","CBT AVSEC"],["CBT_DG","Dangerous Goods CBT",""],["CBT_GEN","CBT to link w/h Role","CBT pls note further info"],["CBT_OFF","Local Day CBT",""],["CBT_Y","CBT yearly","Duty Day CBT"],["C/I","Check-in","Pilot reporting time at the crew room"],["COA","Coaching Flights",""],["COMOD","Cabin Manager on Duty",""],["COVID_GEN","Covid Antigen Testing","test early for timely result"],["COVID_PCR","Covid PCR Testing","test early for timely result"],["CRM","CRM Recurrent Training",""],["DATSCHUTZ","CRM privacy protection","privacy and data protection"],["DG_FRONT","Dangerous Goods Classroom","dangerous goods classroom"],["DISP","Diponible Day OPS DE only",""],["DISP_FIX","Diponible Day OPS DE only",""],["DT","OFFICE DUTY",""],["DT_ACF","DT ACF",""],["DT_BORD","OFFICE DUTY","Office Duty Bord"],["DT_COMP","DT COMP",""],["DT_CRM","OFFICE DUTY","Office Duty CRM-Trainer"],["DT_FIX","DT not flexible","Non flexible Office Duty"],["DT_INI","Initial CRM, SEP, FA, etc.",""],["DT_INT","OFFICE DUTY","Office Duty Interview"],["DT_MEET","Pilots Meeting/PU Talk",""],["DT_OTH","nicht TNG/Schulung",""],["DT_PAID","OFFICE DUTY","Paid"],["DT_PERS","(Annual) Personnel Talk",""],["DT_PR","Presse/Marketing","Office Duty PR"],["DT_PREP","OFFICE (Ausgleichstag TR)",""],["DT_RC","OFFICE DUTY (Auswahl CPT)",""],["DT_REF","OFFICE DUTY","Office Duty Screening and Ref"],["DT_REFLV1","OFFICE DUTY","Office Duty REF Level 1"],["DT_REFLV2","OFFICE DUTY","Office Duty REF Level 2"],["DT_REFLV3","OFFICE DUTY","Office Duty REF Level 3"],["DT_REFLV4","OFFICE DUTY","Office Duty REF Level 4"],["DT_SA","DT SA Work Council","Work Council"],["DT_SEL","Selection","Office Duty Selection"],["DT_TRNG","DT TRNG",""],["DT_VAR","DT flexible","Flexible Office Duty"],["EBT1","EBT Module 1",""],["EBT2","EBT Module 2",""],["EBT3","EBT Module 3",""],["EBT4","EBT Module 4",""],["EBT5","EBT Module 5",""],["EBT6","EBT Module 6",""],["EE","English Evaluation","Renewal English Level 4"],["E_FDV","forced FTL Extension",""],["ET","English Trainer","Trainer English Level 4"],["EZ","Parental Leave",""],["FCL","FCL Check",""],["FIN_CKTR","Final Check Trainer",""],["FIRE_FT","Fire Fighting",""],["FOMOD","Flight Manager on Duty",""],["FREI","flexible day free of duty",""],["GD_GEN","GroundDuty","ground duty pls note further information"],["GND","grounded",""],["HOTAC","Hotelbooking",""],["HOTEL","Hotelbooking at Homebase",""],["HTL_CHG","Hotel Change",""],["JOKER","Joker request 4 days blk",""],["K","Sick leave assignement",""],["KA","Short Time Work",""],["KCC","Sick leave tracking",""],["KCC-FLD","Sick leave flight duties",""],["KCC-GND","Sick leave ground duties",""],["KCC-OFF","Sick leave on free day",""],["KCC-SBY","Sick leave standby",""],["KCC-VAC","Sick leave on vacation",""],["KND","Sick leave after duty",""],["KUR","Medical Rehabilitation",""],["LFT","LFT","blocked for LFT Duties"],["LINE_CK","Linecheck Trainee",""],["LINE_CKTR","Line Check Trainer",""],["MED_CABDE","Medical Cabin Staff DE",""],["MED_CABIN","Medical Cabin Staff AT/ES",""],["MED_COCDE","Medical Cockpit DE",""],["MED_COCKP","Medical Cockpit AT/ES",""],["MED_OFF","Local Day Medical",""],["NA","Not Available",""],["NA_ERTE","Leave of Absence ES",""],["NA_V","Not Available d/t vaccan.",""],["O_+","Post granted Duty out an OFF",""],["OFF_BEZ","FD out of local day",""],["OFF_NHOME","Day OFF not at Homebase",""],["OFF_RN","Off renunciation","Own off renunciation"],["O_FIX","Local Off Day","Fixed Roster"],["O_FLEX","Local Day","Variable off until publish."],["O_L","Local Day longterm",""],["O_M","Local Day requested",""],["O_NHCA","LD not at HB acc. CA",""],["OPC","OPC",""],["O_RES","RES Duty changed to OFF",""],["O_S","Local Day not requested",""],["O_SUR","OFF surrender voluntary",""],["O_TX","Local Day 10er Block",""],["O_TZ","Monthly Part Time day",""],["O_U","local day vacation",""],["O_V","Local Day vor/nach U",""],["Q","Quarantine (OPS DE only)","Quarantine"],["REF","SIM-Refresher",""],["RES_24","Reserve Duty 24h",""],["SAFETY_FO","Safety First Officer","Safety FO"],["SBTNG","Standby for trainees",""],["SBY-CLY","special SBY CLY",""],["SBY-EWE","special SBY EWE",""],["SBY-FNC","special SBY FNC",""],["SBY-INN","special SBY INN",""],["SBY-JMK","special SBY JMK",""],["SBY-ORE","special SBY ORE",""],["SBY_RS72","Reserve Duty 72h",""],["SBY-SMI","special SBY SMI",""],["SBY-SPC","special SBY SPC",""],["SBY-SZG","special SBY SZG",""],["SBY-TIV","special SBY TIV",""],["SEMINAR","Seminar",""],["SEP","Safety and Emergency",""],["SIM_APT","SIM Flat Panel Trainer",""],["SIM_TR","SIM-Trainer",""],["SIM_TS","SIM-Trainee",""],["S_LIFUS_A","Start LIFUS Programm A","possible Start of LIFUS"],["STBY","Standby",""],["STBY_AP","Standby at Airport",""],["STBY-EWE","STBY EWE",""],["STBY_RES","Reserve Duty",""],["STBY_S1","Standby",""],["STBY_S3","Standby",""],["STBY_S5","Standby",""],["SU","special leave","Special Leave"],["TK","Tarif Commission","Tarif Commission"],["TK_CABP","TK CAB DE Paid",""],["TNG_DAY","Studyday",""],["TRAINER","Trainer Ground",""],["TZ","Part Time Month",""],["U","Vacation",""],["UL","unpaid leave",""],["UNFIT","Unfit for planned duty",""],["UNPAID","unpaid duty",""],["UU","unpaid vacation",""],["V_PT","VAC consumation in BPT",""],["WETDRILL","Wet Drill Training",""],["WORKSHOP","Workshop","Workshop"],["1AID","First Aid","First Aid"]];
  const nursing=new Set(["ANL","ANL-FLD","ANL-GND","ANL-OFF","ANL-SBY","ANL-VAC"]);
  const sick=new Set(["K","KCC","KCC-FLD","KCC-GND","KCC-OFF","KCC-SBY","KCC-VAC","KND"]);
  const vacation=new Set(["U","UU","V_PT","O_U","NA_V"]);
  const parental=new Set(["EZ"]);
  const leave=new Set(["UL","SU","NA","NA_ERTE","Q","KA"]);
  const off=new Set(["FREI","OFF_BEZ","OFF_NHOME","OFF_RN","O_FIX","O_FLEX","O_L","O_M","O_NHCA","O_RES","O_S","O_SUR","O_TX","O_TZ","O_V","TZ"]);
  const standby=new Set(["DISP","DISP_FIX","RES_24","SBTNG","SBY-CLY","SBY-EWE","SBY-FNC","SBY-INN","SBY-JMK","SBY-ORE","SBY_RS72","SBY-SMI","SBY-SPC","SBY-SZG","SBY-TIV","STBY","STBY_AP","STBY-EWE","STBY_RES","STBY_S1","STBY_S3","STBY_S5"]);
  const simulator=new Set(["REF","SIM_APT","SIM_TR","SIM_TS"]);
  const training=new Set(["ACF","ACF_TR","A-SCHUTZ","CBT","CBT_AVSE","CBT_DG","CBT_GEN","CBT_OFF","CBT_Y","COA","CRM","DATSCHUTZ","DG_FRONT","DT_INI","EBT1","EBT2","EBT3","EBT4","EBT5","EBT6","EE","ET","FCL","FIN_CKTR","FIRE_FT","LFT","LINE_CK","LINE_CKTR","OPC","SEMINAR","SEP","S_LIFUS_A","TNG_DAY","TRAINER","WETDRILL","WORKSHOP","1AID"]);
  const office=new Set(["BR116","BR117","DT","DT_ACF","DT_BORD","DT_COMP","DT_CRM","DT_FIX","DT_INT","DT_MEET","DT_OTH","DT_PAID","DT_PERS","DT_PR","DT_PREP","DT_RC","DT_REF","DT_REFLV1","DT_REFLV2","DT_REFLV3","DT_REFLV4","DT_SA","DT_SEL","DT_TRNG","DT_VAR","TK","TK_CABP"]);
  const medical=new Set(["COVID_GEN","COVID_PCR","KUR","MED_CABDE","MED_CABIN","MED_COCDE","MED_COCKP","MED_OFF","UNFIT"]);
  const logistics=new Set(["HOTAC","HOTEL","HTL_CHG","JOKER"]);
  function category(code){
    if(code==="---")return"marker";
    if(nursing.has(code))return"nursing";
    if(sick.has(code))return"sick";
    if(vacation.has(code))return"vacation";
    if(parental.has(code))return"parental";
    if(leave.has(code))return"leave";
    if(off.has(code))return"off";
    if(standby.has(code))return"standby";
    if(simulator.has(code))return"simulator";
    if(training.has(code))return"training";
    if(office.has(code))return"office";
    if(medical.has(code))return"medical";
    if(logistics.has(code))return"logistics";
    return"duty";
  }
  function broadType(cat){
    if(cat==="off")return"rest";
    if(["nursing","vacation","parental","leave"].includes(cat))return"leave";
    if(cat==="standby")return"standby";
    if(cat==="simulator")return"simulator";
    if(cat==="training")return"training";
    return"duty";
  }
  const entries=sourceRows.map(([code,name,description])=>Object.freeze({code,name,description,category:category(code),type:broadType(category(code))}));
  const map=new Map(entries.map(entry=>[entry.code,entry]));
  const aliases=new Map([["O_M R","O_M"],["O_V R","O_V"],["U R","U"]]);
  function normalize(value){return String(value||"").toUpperCase().replace(/\s+/g," ").trim()}
  function canonical(value){const raw=normalize(value);return aliases.get(raw)||raw}
  function get(value){return map.get(canonical(value))||null}
  const matchCodes=entries.filter(e=>e.code!=="---").map(e=>e.code).sort((a,b)=>b.length-a.length);
  function matchActivity(text){
    const body=normalize(text);
    for(const code of matchCodes){
      if(body===code||body.startsWith(code+" "))return {rawCode:body.slice(0,code.length),entry:map.get(code)};
    }
    for(const [alias,base] of aliases){
      if(body===alias||body.startsWith(alias+" "))return {rawCode:alias,entry:map.get(base)};
    }
    return null;
  }
  function describe(value){
    const entry=get(value);if(!entry)return null;
    return {...entry,rawCode:normalize(value),canonicalCode:entry.code};
  }
  window.FI_ROSTER_CODES=Object.freeze({entries,map,get,describe,canonical,normalize,matchActivity,count:entries.length});
})();
