import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";

const root=resolve(process.cwd(),"../logbook-dashboard/release");
const output=resolve(process.cwd(),"public/downloads");
const chunkSize=20*1024*1024;
const inputs=[
  ["android","Android",join(root,"mobile/FlightIntelligence-Android-1.0.apk"),true],
  ["ios-project","iOS Xcode Project",join(root,"mobile/FlightIntelligence-iOS-Xcode-Project.zip"),true],
];
await rm(output,{recursive:true,force:true});await mkdir(output,{recursive:true});
const artifacts=[];
for(const [id,name,file,direct] of inputs){
  const info=await stat(file);const hash=createHash("sha256");const dir=join(output,id);await mkdir(dir,{recursive:true});const chunks=[];let index=0;let stream=createWriteStream(join(dir,`${id}.part${String(index).padStart(3,"0")}`));let written=0;
  for await(const buffer of createReadStream(file)){hash.update(buffer);let offset=0;while(offset<buffer.length){const room=chunkSize-written;const take=Math.min(room,buffer.length-offset);stream.write(buffer.subarray(offset,offset+take));written+=take;offset+=take;if(written===chunkSize){await new Promise(r=>stream.end(r));chunks.push(`/downloads/${id}/${id}.part${String(index).padStart(3,"0")}`);index++;written=0;stream=createWriteStream(join(dir,`${id}.part${String(index).padStart(3,"0")}`))}}}
  if(written>0){await new Promise(r=>stream.end(r));chunks.push(`/downloads/${id}/${id}.part${String(index).padStart(3,"0")}`)}else{stream.end();await rm(join(dir,`${id}.part${String(index).padStart(3,"0")}`),{force:true})}
  artifacts.push({id,name,filename:basename(file),size:info.size,sha256:hash.digest("hex"),chunks,direct:direct?chunks[0]:undefined});
}
artifacts.push(
  {id:"windows",name:"Windows x64",filename:"FlightIntelligence-Windows-x64.zip",size:161242327,sha256:"0c4a3d7a183ba43695007ccdb034cab977da83707166afd992a11dcef5e65e99",chunks:[],handoff:"https://flight-intelligence-windows.diogocpalma.chatgpt.site/?download=1"},
  {id:"mac-arm",name:"macOS Apple Silicon",filename:"FlightIntelligence-macOS-Apple-Silicon.zip",size:133077304,sha256:"72a8922cfbdcbeab90133417882fb5d9c40f54950120df946fa425dc229e07d8",chunks:[],handoff:"https://flight-intelligence-macos-apple.diogocpalma.chatgpt.site/?download=1"},
  {id:"mac-intel",name:"macOS Intel",filename:"FlightIntelligence-macOS-Intel.zip",size:136010845,sha256:"c91bc3c1fc9f52829c948a06346016e1f083507841239ff46a50755f25499424",chunks:[],handoff:"https://flight-intelligence-macos-intel.diogocpalma.chatgpt.site/?download=1"},
);
await writeFile(join(output,"manifest.json"),JSON.stringify({version:"1.0.0-beta",released:"2026-09-12",artifacts},null,2)+"\n");
