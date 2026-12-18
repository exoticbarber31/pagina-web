import {getConfig,cop,$,db,fs} from "./lib.js";import {SHOP,CUTS_FOLDER_ID} from "./config.js";
const f=t=>{const[h,m]=t.split(":");return ((h%12)||12)+":"+m+(h<12?" am":" pm")},C=await getConfig();
$("#hours").textContent=`Todos los días ${f(C.open)} – ${f(C.close)}`;$("#pause").textContent=`Pausa de almuerzo ${f(C.breakStart)} – ${f(C.breakEnd)}`;
$("#prices").innerHTML=Object.values(C.services).map(s=>`<li><span>${s.name}</span><b>${cop(s.price)}</b></li>`).join("");
$("#wa").href="https://wa.me/"+SHOP.whatsapp;
if(CUTS_FOLDER_ID)$("#cuts").innerHTML=`<iframe class="cuts-frame" src="https://drive.google.com/embeddedfolderview?id=${CUTS_FOLDER_ID}#grid" loading="lazy" title="Cortes"></iframe>`;

/* ===== RESEÑAS ===== */
const stars=n=>"★".repeat(n)+"☆".repeat(5-n),t0=Date.now();
async function loadRevs(){const s=await fs.getDocs(fs.query(fs.collection(db,"reviews"),fs.orderBy("createdAt","desc"),fs.limit(30)));
 const L=s.docs.map(d=>d.data()),box=$("#revs");box.innerHTML="";
 if(!L.length){box.innerHTML='<p class="muted">Sé el primero en dejar una reseña.</p>';$("#avg").textContent="";return}
 $("#avg").textContent=`★ ${(L.reduce((a,r)=>a+r.rating,0)/L.length).toFixed(1)} de 5 · ${L.length} reseña(s)`;
 L.forEach(r=>{const c=document.createElement("article"),h=document.createElement("b"),p=document.createElement("p");c.className="card";h.textContent=`${r.name} · ${stars(r.rating)}`;p.textContent=r.text||"";c.append(h,p);box.append(c)})}
loadRevs().catch(()=>{});
$("#rs").onclick=async()=>{const name=$("#rn").value.trim(),text=$("#rt").value.trim(),rating=+$("#rr").value;
 if($("#rh").value||Date.now()-t0<5000)return;if(localStorage.getItem("rv"))return $("#rm").textContent="Ya dejaste una reseña desde este celular. ¡Gracias!";
 if(name.length<2)return $("#rm").textContent="Escribe tu nombre.";
 try{await fs.addDoc(fs.collection(db,"reviews"),{name,rating,text,createdAt:fs.serverTimestamp()});localStorage.setItem("rv","1");$("#rm").textContent="¡Gracias por tu reseña!";$("#rs").disabled=true;loadRevs()}
 catch{$("#rm").textContent="No se pudo publicar. Inténtalo de nuevo."}};
