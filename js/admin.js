import {db,fs,au,auth,$,cop,iso,getConfig,slots,activeBarbers,busyId,DOM,secApp} from "./lib.js";
const ampm=t=>{const[h,m]=t.split(":").map(Number);return `${h%12||12}:${String(m).padStart(2,"0")} ${h<12?"AM":"PM"}`}; // solo para mostrar; por dentro la hora sigue en 24 h
const fecha=d=>new Date(d+"T12:00:00").toLocaleDateString("es-CO",{weekday:"long",day:"numeric",month:"long"}); // solo para mostrar
const setT=(sel,v)=>{const s=$(sel);if(![...s.options].some(o=>o.value==v))s.add(new Option(ampm(v),v));s.value=v}; // listas de hora siempre en AM/PM
for(const sel of["#op","#cl","#close"]){const s=$(sel);for(let m=300;m<1440;m+=15){const v=String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");s.add(new Option(ampm(v),v))}}


let C,date=iso(new Date()),bid,me,cust={};const col=n=>fs.collection(db,n),D=(n,i)=>fs.doc(db,n,i),own=()=>me.role=="owner";
const wa=p=>"https://wa.me/"+(p.length==10?"57"+p:p),cfg=d=>fs.setDoc(D("config","shop"),d,{merge:true}),re=async()=>{C=await getConfig();load()};
$("#login").onsubmit=e=>{e.preventDefault();const u=$("#em").value.trim().toLowerCase();au.signInWithEmailAndPassword(auth,u.includes("@")?u:u+DOM,$("#pw").value).catch(()=>$("#lmsg").textContent="Usuario o contraseña incorrectos")};
$("#out").onclick=()=>au.signOut(auth);
$("#pwd").onclick=()=>{const p=prompt("Nueva contraseña (mín. 6):");if(p)au.updatePassword(auth.currentUser,p).then(()=>alert("Listo")).catch(()=>alert("Sal, vuelve a entrar e inténtalo de nuevo"))};
au.onAuthStateChanged(auth,async u=>{$("#login").hidden=!!u;$("#panel").hidden=!u;if(!u)return;
 const s=await fs.getDoc(D("staff",u.uid));if(!s.exists()){$("#lmsg").textContent="Sin permiso";return au.signOut(auth)}
 me=s.data();C=await getConfig();bid=me.barberId;$("#date").value=date;fillCfg();load()});
$("#date").onchange=e=>{date=e.target.value;load()};
async function load(){const o=own(),bs=o?C.barbers:C.barbers.filter(b=>b.id==me.barberId);if(!bs.some(b=>b.id==bid))bid=bs[0].id;
 $("#owner").hidden=$("#own").hidden=!o;$("#tabs").innerHTML="";
 bs.forEach(b=>{const x=document.createElement("button");x.className="btn s "+(b.id==bid?"":"g");x.textContent=b.name+(activeBarbers(C,date).some(a=>a.id==b.id)?"":" (inactivo)");x.onclick=()=>{bid=b.id;load()};$("#tabs").append(x)});
 const cb=bs.find(x=>x.id==bid);$("#toggle").hidden=!o||cb.always;$("#always").hidden=!o||cb.id==me.barberId;$("#always").textContent=cb.always?"Solo días elegidos":"Habilitar todos los días";$("#toggle").textContent=(C.extraDates?.[bid]||[]).includes(date)?"Desactivar este día":"Activar este día";
 setT("#close",C.overrides?.[date]?.close||C.close);
 const q=n=>fs.getDocs(fs.query(col(n),fs.where("date","==",date),fs.where("barberId","==",bid)));
 if(!Object.keys(cust).length)(await fs.getDocs(col("customers"))).forEach(d=>cust[d.id]=d.data());
 const busy={},ap={};(await q("busy")).forEach(d=>busy[d.data().start]=d.data());(await q("appointments")).forEach(d=>ap[d.id]=d.data());
 const box=$("#slots");box.innerHTML="";
 for(const t of slots(C,date)){const x=busy[t],a=x&&ap[x.apptId],r=document.createElement("div");r.className="row "+(x?(x.type=="block"?"block":"busy"):"");
  const cake=a&&cust[a.phone]?.birthday?.slice(5)==date.slice(5)?" 🎂 cumpleaños":"";
  r.innerHTML=`<b>${ampm(t)}</b><span>${a?`${a.name}${cake} · ${C.services[a.service]?.name||""} ${a.phone.length>6?`<a style="color:#d9a74a" href="${wa(a.phone)}">${a.phone}</a>`:""}`:x?"Bloqueado":"Libre"}</span><span></span>`;
  const act=r.lastChild,btn=(l,f,g)=>{const e=document.createElement("button");e.className="btn s "+(g?"g":"");e.textContent=l;e.onclick=async()=>{await f();load()};act.append(e)};
  if(!x){btn("+ Cita",()=>add(t));btn("Bloquear",()=>put(t,"block"),1)}else btn(a?"Anular":"Desbloquear",()=>del(t,x),1);box.append(r)}
 const tm=new Date();tm.setDate(tm.getDate()+1);const tq=await fs.getDocs(fs.query(col("appointments"),fs.where("date","==",iso(tm)),fs.where("barberId","==",bid)));
 const list=tq.docs.map(d=>d.data()).filter(a=>a.phone.length>6).sort((a,b)=>a.start>b.start?1:-1);
 $("#rem").innerHTML=list.map(a=>`<div class="row"><span>${ampm(a.start)} · ${a.name}</span><a class="btn s" href="${wa(a.phone)}?text=${encodeURIComponent(`Hola ${a.name}, te recordamos tu cita mañana a las ${ampm(a.start)} en Exotic Barber. ¿Nos confirmas? 💈`)}">Avisar</a></div>`).join("")||"<p>Sin citas mañana.</p>";
  extra();revs();
 if(o){$("#bl").innerHTML="";C.barbers.forEach(b=>{const r=document.createElement("div");r.className="row";r.innerHTML=`<span>${b.name}</span>`;if(b.id!=me.barberId){const e=document.createElement("button");e.className="btn s g";e.textContent="Quitar";e.onclick=()=>rmB(b);r.append(e)}$("#bl").append(r)})}}
const put=(t,type)=>fs.setDoc(D("busy",busyId(bid,date,t)),{barberId:bid,date,start:t,type});
async function add(t){const n=prompt("Nombre del cliente (opcional):");if(n===null)return;const id=crypto.randomUUID(),b=fs.writeBatch(db);
 b.set(D("appointments",id),{barberId:bid,date,start:t,service:"corte",name:n||"Cliente",phone:"0",source:"admin",createdAt:fs.serverTimestamp()});
 b.set(D("busy",busyId(bid,date,t)),{barberId:bid,date,start:t,type:"appt",apptId:id});await b.commit()}
async function del(t,x){const b=fs.writeBatch(db);b.delete(D("busy",busyId(bid,date,t)));if(x.apptId)b.delete(D("appointments",x.apptId));await b.commit()}
$("#blockDay").onclick=async()=>{if(!confirm("¿Bloquear todo el día libre?"))return;const s=await fs.getDocs(fs.query(col("busy"),fs.where("date","==",date),fs.where("barberId","==",bid))),used=new Set(s.docs.map(d=>d.data().start)),b=fs.writeBatch(db);
 slots(C,date).filter(t=>!used.has(t)).forEach(t=>b.set(D("busy",busyId(bid,date,t)),{barberId:bid,date,start:t,type:"block"}));await b.commit();load()};
$("#unblockDay").onclick=async()=>{const s=await fs.getDocs(fs.query(col("busy"),fs.where("date","==",date),fs.where("barberId","==",bid),fs.where("type","==","block"))),b=fs.writeBatch(db);s.forEach(d=>b.delete(d.ref));await b.commit();load()};
$("#toggle").onclick=async()=>{const on=(C.extraDates?.[bid]||[]).includes(date);await cfg({extraDates:{[bid]:on?fs.arrayRemove(date):fs.arrayUnion(date)}});re()};
$("#always").onclick=async()=>{await cfg({barbers:C.barbers.map(b=>b.id==bid?{...b,always:!b.always}:b)});re()};
$("#saveClose").onclick=async()=>{await cfg({overrides:{[date]:{close:$("#close").value}}});re()};
function fillCfg(){$("#pc").value=C.services.corte.price;$("#pb").value=C.services.barba.price;$("#du").value=C.duration;setT("#op",C.open);setT("#cl",C.close)}
$("#save").onclick=async()=>{await cfg({duration:+$("#du").value,open:$("#op").value,close:$("#cl").value,services:{corte:{name:"Corte",price:+$("#pc").value},barba:{name:"Corte + barba",price:+$("#pb").value}}});$("#cmsg").textContent="Guardado";re()};
$("#addB").onclick=async()=>{const name=$("#bn").value.trim(),u=$("#bu").value.trim().toLowerCase().replace(/[^a-z0-9]/g,""),p=$("#bp").value;if(!name||!u||p.length<6)return alert("Completa nombre, usuario y contraseña de 6+ caracteres");
 try{const a2=au.getAuth(secApp()),c=await au.createUserWithEmailAndPassword(a2,u+DOM,p);await au.signOut(a2);
  await fs.setDoc(D("staff",c.user.uid),{name,username:u,role:"barber",barberId:u});await cfg({barbers:[...C.barbers,{id:u,name,always:false}]});["#bn","#bu","#bp"].forEach(i=>$(i).value="");re()}
 catch(e){alert(e.code=="auth/email-already-in-use"?"Ese usuario ya existe, usa otro":"Error: "+e.code)}};
async function rmB(b){if(!confirm("¿Quitar a "+b.name+"?"))return;const s=await fs.getDocs(fs.query(col("staff"),fs.where("barberId","==",b.id)));s.forEach(d=>fs.deleteDoc(d.ref));await cfg({barbers:C.barbers.filter(x=>x.id!=b.id)});re()}
/* ===== AVISOS EXTRA (gratis, abren WhatsApp con el mensaje escrito) ===== */
const MSG={ // edita aquí los textos
 gone:(n,w)=>`Hola ${n}, hace ${w} semanas que no te vemos por Exotic Barber. ¿Te guardo un hueco esta semana? 💈`,
 bday:n=>`¡Feliz cumpleaños ${n}! 🎂 En Exotic Barber tu corte de cumpleaños va por la casa. ¿Cuándo te esperamos?`
};
const link=(p,t)=>`${wa(p)}?text=${encodeURIComponent(t)}`;
function extra(){const md=d=>iso(d).slice(5),rows=[];
 for(let i=0;i<8;i++){const d=new Date();d.setDate(d.getDate()+i);
  Object.entries(cust).forEach(([p,c])=>{if(c.birthday?.slice(5)==md(d))rows.push(`<div class="row"><span>🎂 ${c.name} · ${i?"en "+i+" día(s)":"HOY"}</span><a class="btn s" href="${link(p,MSG.bday(c.name))}">Felicitar</a></div>`)})}
 $("#bday").innerHTML=rows.join("")||"<p>Nadie cumple años esta semana.</p>"}
$("#goneBtn").onclick=async()=>{const today=iso(new Date()),last={},future=new Set();
 (await fs.getDocs(col("appointments"))).forEach(d=>{const a=d.data();if(a.phone.length<7)return;if(a.date>=today)future.add(a.phone);else if(!last[a.phone]||a.date>last[a.phone].date)last[a.phone]={date:a.date,name:a.name}});
 const out=Object.entries(last).filter(([p])=>!future.has(p)).map(([p,l])=>[p,l.name,Math.floor((Date.now()-new Date(l.date))/6048e5)]).filter(x=>x[2]>=4).sort((a,b)=>b[2]-a[2]).slice(0,30);
 $("#gone").innerHTML=out.map(([p,n,w])=>`<div class="row"><span>${n} · ${w} semanas</span><a class="btn s" href="${link(p,MSG.gone(n,w))}">Escribir</a></div>`).join("")||"<p>Nadie lleva más de 4 semanas sin venir.</p>"};
/* ===== CANCELAR DÍA Y AVISAR A LOS CLIENTES ===== */
$("#cancelDay").onclick=async()=>{const s=await fs.getDocs(fs.query(col("appointments"),fs.where("date","==",date),fs.where("barberId","==",bid)));
 const L=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>a.start>b.start?1:-1),box=$("#dayList");
 const txt=a=>`Hola ${a.name}, lamentamos avisarte que el ${fecha(date)} no podremos atenderte (tu cita de las ${ampm(a.start)}). Te pedimos disculpas. Puedes reservar otro día en nuestra página. 🙏`;
 box.innerHTML=`<p class="msg">${L.length} cita(s) ese día. Avisa a cada cliente (toca "Avisar" y envía) y luego pulsa el botón final.</p>`+L.map(a=>`<div class="row"><span>${ampm(a.start)} · ${a.name}</span>${a.phone.length>6?`<a class="btn s" href="${link(a.phone,txt(a))}">Avisar</a>`:"<span>sin teléfono</span>"}</div>`).join("")+`<button id="doCancel" class="btn">Anular citas y bloquear el día</button>`;
 $("#doCancel").onclick=async()=>{if(!confirm("¿Anular estas citas y bloquear todo el día?"))return;const b=fs.writeBatch(db);
  L.forEach(a=>b.delete(D("appointments",a.id)));slots(C,date).forEach(t=>b.set(D("busy",busyId(bid,date,t)),{barberId:bid,date,start:t,type:"block"}));
  await b.commit();box.innerHTML="";load()}};

/* ===== RESEÑAS (solo dueño: puede eliminar) ===== */
async function revs(){if(!own())return;const s=await fs.getDocs(fs.query(col("reviews"),fs.orderBy("createdAt","desc"),fs.limit(50))),box=$("#revs");box.innerHTML="";
 s.forEach(d=>{const r=d.data(),row=document.createElement("div"),t=document.createElement("span"),b=document.createElement("button");row.className="row";
  t.textContent=`${"★".repeat(r.rating)} ${r.name}: ${r.text||"(sin texto)"}`;b.className="btn s g";b.textContent="Eliminar";
  b.onclick=async()=>{if(confirm("¿Eliminar esta reseña?")){await fs.deleteDoc(d.ref);revs()}};row.append(t,b);box.append(row)});
 if(!s.size)box.innerHTML="<p>Aún no hay reseñas.</p>"}
