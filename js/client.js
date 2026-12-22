import {db,fs,$,cop,iso,dayName,getConfig,slots,activeBarbers,busyId,mins,pick} from "./lib.js";
import {SHOP} from "./config.js";
const ampm=t=>{const[h,m]=t.split(":").map(Number);return `${h%12||12}:${String(m).padStart(2,"0")} ${h<12?"AM":"PM"}`}; // solo para mostrar; por dentro la hora sigue en 24 h
const fecha=d=>new Date(d+"T12:00:00").toLocaleDateString("es-CO",{weekday:"long",day:"numeric",month:"long"}); // solo para mostrar


const S={};let C;const mk=(h)=>{const t=document.createElement("template");t.innerHTML=h.trim();return t.content.firstChild};
C=await getConfig();
for(const[k,v]of Object.entries(C.services)){const b=mk(`<button class="opt"><b>${v.name}</b><span>${C.duration} min · ${cop(v.price)}</span></button>`);
 b.onclick=()=>{S.svc=k;pick($("#svc"),b);showDays()};$("#svc").append(b)}
function showDays(){$("#s2").hidden=false;const box=$("#days");box.innerHTML="";const d=new Date();
 for(let i=0;i<=C.maxDays;i++,d.setDate(d.getDate()+1)){if(C.closedDays.includes(d.getDay()))continue;const date=iso(d),b=mk(`<button class="opt">${dayName(d)}</button>`);
  b.onclick=()=>{S.date=date;pick(box,b);showBarbers()};box.append(b)}}
function showBarbers(){const list=activeBarbers(C,S.date),box=$("#barbers");$("#s3").hidden=false;box.innerHTML="";
 list.forEach(x=>{const b=mk(`<button class="opt">${x.name}</button>`);b.onclick=()=>{S.barber=x.id;pick(box,b);showHours()};box.append(b)});
 if(list.length==1)box.firstChild.click();$("#s4").hidden=$("#s5").hidden=true}
async function showHours(){$("#s4").hidden=false;$("#s5").hidden=true;const box=$("#hours");box.innerHTML="";
 const q=fs.query(fs.collection(db,"busy"),fs.where("date","==",S.date),fs.where("barberId","==",S.barber));
 const taken=new Set((await fs.getDocs(q)).docs.map(d=>d.data().start)),now=Date.now();
 const free=slots(C,S.date).filter(t=>!taken.has(t)&&new Date(`${S.date}T${t}`).getTime()>now+C.minAdvanceMin*6e4);
 if(!free.length)box.textContent="Sin huecos este día, prueba otro.";
 free.forEach(t=>{const b=mk(`<button class="opt">${ampm(t)}</button>`);b.onclick=()=>{S.time=t;pick(box,b);$("#s5").hidden=false;S.t0=S.t0||Date.now()};box.append(b)})}
$("#name").value=localStorage.getItem("n")||"";$("#phone").value=localStorage.getItem("p")||"";
let locked=false;const syncB=()=>{const lock=!!localStorage.getItem("b")&&$("#phone").value.replace(/\D/g,"")==localStorage.getItem("p");if(lock)$("#bday").value=localStorage.getItem("b");else if(locked)$("#bday").value="";$("#bday").disabled=lock;locked=lock};
$("#phone").oninput=syncB;syncB();
$("#go").onclick=async()=>{const name=$("#name").value.trim(),phone=$("#phone").value.replace(/\D/g,""),bday=$("#bday").value;
 if($("#hp").value||Date.now()-S.t0<4000)return $("#msg").textContent="Revisa tus datos e inténtalo de nuevo.";if(name.length<2||phone.length<7||!bday||!$("#ok").checked)return $("#msg").textContent="Completa nombre, móvil y acepta la privacidad.";
 $("#go").disabled=true;const id=crypto.randomUUID(),b=fs.writeBatch(db);
 b.set(fs.doc(db,"appointments",id),{barberId:S.barber,date:S.date,start:S.time,service:S.svc,name,phone,source:"web",createdAt:fs.serverTimestamp()});
 b.set(fs.doc(db,"busy",busyId(S.barber,S.date,S.time)),{barberId:S.barber,date:S.date,start:S.time,type:"appt",apptId:id});
 try{await b.commit();fs.setDoc(fs.doc(db,"customers",phone),{name,birthday:bday}).catch(()=>{});localStorage.setItem("b",bday);localStorage.setItem("n",name);localStorage.setItem("p",phone);localStorage.setItem("ap",JSON.stringify({id,barber:S.barber,date:S.date,start:S.time,svc:C.services[S.svc].name}));
  const sv=C.services[S.svc],msg=encodeURIComponent(`Hola, soy ${name}. Reservé ${sv.name} el ${fecha(S.date)} a las ${ampm(S.time)}.`);
  $("#book").innerHTML=`<h2>¡Reservado!</h2><p>${sv.name} · ${fecha(S.date)} · ${ampm(S.time)}<br>${cop(sv.price)} (cejas incluidas). Te esperamos en ${SHOP.address}.</p><p class="msg">⏱️ Tienes 5 minutos de tolerancia: si no llegas a tiempo, puedes perder tu turno.</p><a class="btn g" href="https://wa.me/${SHOP.whatsapp}?text=${msg}">Avisar por WhatsApp (opcional)</a><button id="cx" class="btn g">Cancelar esta cita</button><p class="note">Se puede cancelar hasta 1 hora antes.</p>`;$("#cx").onclick=cancelAp}
 catch(e){$("#msg").textContent=e.code=="permission-denied"?"Ese hueco se acaba de ocupar. Elige otra hora.":"No se pudo reservar. Revisa tu conexión e inténtalo de nuevo.";$("#go").disabled=false;if(e.code=="permission-denied")showHours()}};

/* ===== CANCELAR MI CITA (solo en el celular donde se reservó) ===== */
async function cancelAp(){const a=JSON.parse(localStorage.getItem("ap")||"null");if(!a)return;
 if(new Date(`${a.date}T${a.start}`)-Date.now()<36e5)return alert("Faltan menos de 1 hora. Escríbenos por WhatsApp para cancelar.");
 if(!confirm(`¿Cancelar tu cita del ${fecha(a.date)} a las ${ampm(a.start)}?`))return;
 const b=fs.writeBatch(db);b.delete(fs.doc(db,"appointments",a.id));b.delete(fs.doc(db,"busy",busyId(a.barber,a.date,a.start)));
 try{await b.commit();localStorage.removeItem("ap");location.reload()}catch{alert("No se pudo cancelar. Escríbenos por WhatsApp.")}}
const ap=JSON.parse(localStorage.getItem("ap")||"null");
if(ap&&new Date(`${ap.date}T${ap.start}`)>Date.now()){$("#mine").hidden=false;$("#mine").innerHTML=`<b>Tu próxima cita</b><br>${ap.svc} · ${fecha(ap.date)} · ${ampm(ap.start)}<button id="cx2" class="btn g">Cancelar esta cita</button>`;$("#cx2").onclick=cancelAp}else if(ap)localStorage.removeItem("ap");
