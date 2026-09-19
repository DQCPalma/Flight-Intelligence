"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Check, Download, Laptop, Plane, ShieldCheck, Smartphone } from "lucide-react";
import { SiteLanguagePicker } from "@/components/site-language";

const artifacts={
  android:{href:"/downloads/android/FlightIntelligence-Android-1.2.apk",title:"Android",subtitle:"APK · Android 7+",note:"Direct native install",status:"v1.2",accent:"mint"},
  windows:{href:"https://flight-intelligence-windows.diogocpalma.chatgpt.site/?download=1",title:"Windows",subtitle:"x64 · Windows 10/11",note:"Local installer included",status:"v1.2",accent:"blue"},
  "mac-arm":{href:"https://flight-intelligence-macos-apple.diogocpalma.chatgpt.site/?download=1",title:"macOS",subtitle:"Apple Silicon · M1 or later",note:"Install.command included",status:"v1.2",accent:"violet"},
  "mac-intel":{href:"https://flight-intelligence-macos-intel.diogocpalma.chatgpt.site/?download=1",title:"macOS Intel",subtitle:"Intel · macOS 11+",note:"Install.command included",status:"v1.2",accent:"amber"}
};

function Logo(){return <a href="/" className="brand"><span className="brand-mark"><Plane size={18}/></span><span>Flight <b>Intelligence</b></span></a>}

export default function Downloads(){
  const [recommended,setRecommended]=useState("android");
  useEffect(()=>{const ua=navigator.userAgent.toLowerCase();setRecommended(ua.includes("windows")?"windows":ua.includes("mac")?"mac-arm":ua.includes("android")?"android":"android")},[]);
  return <main className="downloads-page"><header className="subnav"><div className="section-shell"><Logo/><div className="subnav-actions"><SiteLanguagePicker compact/><a href="/" className="back-link"><ArrowLeft size={15}/> Back to site</a></div></div></header><section className="download-hero section-shell"><div className="eyebrow"><span className="status-dot"/> Flight Intelligence v1.2</div><h1>Your cockpit,<br/><span>on every device.</span></h1><p>Native applications installed locally. Direct download links with no pop-ups, account or browser reconstruction required.</p><div className="release-meta"><span><Check size={14}/> Private beta</span><span><ShieldCheck size={14}/> Direct downloads</span><span>13 September 2026</span></div></section>
    <section className="section-shell download-grid">{Object.entries(artifacts).map(([id,card])=><article key={id} className={`download-card ${card.accent} ${recommended===id?"recommended":""}`}>{recommended===id&&<span className="recommend-tag">Recommended for this device</span>}<div className="download-icon">{id==="android"?<Smartphone/>:<Laptop/>}</div><div className="download-status">{card.status}</div><h2>{card.title}</h2><p>{card.subtitle}</p><div className="build-line"><span>Native package</span><span>{card.note}</span></div><a href={card.href} className="download-action" {...(id==="android"?{download:"FlightIntelligence-Android-1.2.apk"}:{})}>Download <Download size={17}/></a>{id==="android"&&<small className="android-upgrade-note">If v1.1 is installed, uninstall it once before installing v1.2.</small>}</article>)}</section>
    <section className="section-shell ios-panel"><div className="ios-copy"><span className="preview-badge">DEVELOPER PREVIEW</span><h2>iPhone & iPad</h2><p>The current iOS project is ready for Xcode and includes the complete v1.2 cockpit. Installing it on an iPhone requires Apple signing.</p><div className="ios-actions"><a href="/downloads/ios-project/FlightIntelligence-iOS-Xcode-v1.2.zip" download className="button button-ghost">Download Xcode project <Download size={16}/></a><span>Not an installable IPA</span></div></div><div className="phone-shell"><div className="phone-island"/><Plane/><strong>Flight Intelligence</strong><span>iOS preview</span></div></section>
    <section className="section-shell install-section"><div><div className="eyebrow">INSTALLATION</div><h2>Built to install.<br/>Not a shortcut to the web.</h2></div><div className="install-steps"><article><span>01</span><h3>Download</h3><p>Choose the native package for your operating system.</p></article><article><span>02</span><h3>Install locally</h3><p>Use the included installer on Windows or macOS.</p></article><article><span>03</span><h3>Open the cockpit</h3><p>The application opens in its own window with local data.</p></article></div></section>
    <footer className="download-footer"><div className="section-shell"><Logo/><p>Private beta builds are not store-signed. Your operating system may request confirmation on first launch.</p><a href="/login">Demo pilot access</a></div></footer>
  </main>
}
