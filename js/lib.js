import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import * as fs from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import * as au from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {initializeAppCheck,ReCaptchaEnterpriseProvider} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check.js";
import {FIREBASE,DEFAULTS,RECAPTCHA_SITE_KEY} from "./config.js";
const app=initializeApp(FIREBASE);
if(RECAPTCHA_SITE_KEY)initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider(RECAPTCHA_SITE_KEY),isTokenAutoRefreshEnabled:true});
export const db=fs.getFirestore(app),auth=au.getAuth(app);export {fs,au};
export const DOM="@exoticbarber.app";export const secApp=()=>initializeApp(FIREBASE,"sec"+Date.now());
export const $=s=>document.querySelector(s);
export const cop=n=>"$"+Number(n).toLocaleString("es-CO");
export const iso=d=>d.toLocaleDateString("sv");
export const mins=t=>{const[h,m]=t.split(":");return h*60+ +m};
export const hhmm=m=>String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
export const dayName=d=>d.toLocaleDateString("es-CO",{weekday:"short",day:"numeric",month:"short"});
export const busyId=(b,d,s)=>`${b}_${d}_${s.replace(":","")}`;
export const activeBarbers=(c,date)=>c.barbers.filter(b=>b.always||(c.extraDates?.[b.id]||[]).includes(date));
export async function getConfig(){try{const s=await fs.getDoc(fs.doc(db,"config","shop"));return{...DEFAULTS,...(s.exists()?s.data():{})}}catch{return DEFAULTS}}
export function slots(c,date){const o=[];for(let t=mins(c.open);t+c.duration<=mins(c.overrides?.[date]?.close||c.close);t+=c.duration){if(t<mins(c.breakEnd)&&t+c.duration>mins(c.breakStart))continue;o.push(hhmm(t))}return o}
export function pick(box,btn){[...box.children].forEach(x=>x.classList.remove("on"));btn.classList.add("on")}
