// Revisa las citas y avisa por Telegram (y por Alexa si está configurada).
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = admin.firestore();
const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHATS = JSON.parse(process.env.TELEGRAM_CHATS || "{}"); // {"eduar":"123","arley":"456"}
const COPY_ALL = process.env.TELEGRAM_COPY_ALL;               // opcional: chat que recibe todo
const REM_MIN = 60;                                           // recordatorio: minutos antes de la cita
const VM_TOKEN = process.env.VOICEMONKEY_TOKEN;               // opcional: Alexa con Voice Monkey
const VM_DEVICES = JSON.parse(process.env.VOICEMONKEY_DEVICES || "{}"); // {"eduar":"id-del-echo"}

async function send(chat, text) {
  const r = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text }),
  });
  if (!r.ok) console.error("Telegram error", r.status, await r.text());
  else console.log("Enviado a", chat);
  return r.ok;
}

async function speak(barberId, text) {
  const device = VM_DEVICES[barberId];
  if (!VM_TOKEN || !device) return;
  const r = await fetch("https://api-v3.voicemonkey.io/announce", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: VM_TOKEN, device, speech: text }),
  });
  if (!r.ok) console.error("Voice Monkey error", r.status, await r.text());
  else console.log("Alexa avisada:", device);
}

const hora = (t) => {
  const [h, m] = t.split(":").map(Number), h12 = h % 12 || 12;
  return `${h12}${m ? " y " + m : " en punto"} ${h < 12 ? "de la mañana" : h < 19 ? "de la tarde" : "de la noche"}`;
};
const dia = (d) => new Date(`${d}T12:00:00-05:00`).toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" });

const h12 = (t) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };

(async () => {
  const today = new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10); // fecha en Colombia
  const snap = await db.collection("appointments").where("date", ">=", today).get();
  for (const d of snap.docs) {
    const a = d.data(), upd = {};
    const targets = [...new Set([CHATS[a.barberId], COPY_ALL].filter(Boolean))];
    if (!targets.length) continue;
    const tel = a.phone && a.phone.length > 6 ? a.phone : "sin teléfono";
    if (!a.notifiedNew) {
      let ok = true;
      if (a.source === "web") for (const c of targets) ok = (await send(c, `🆕 Nueva cita\n${a.name}\n${dia(a.date)} a las ${h12(a.start)}\nTel: ${tel}`)) && ok;
      if (ok) {
        upd.notifiedNew = true;
        if (a.source === "web") await speak(a.barberId, `Nueva cita. ${a.name}, el ${dia(a.date)}, a las ${hora(a.start)}.`);
      }
    }
    const mins = (new Date(`${a.date}T${a.start}:00-05:00`) - Date.now()) / 6e4;
    if (!a.notifiedRem && mins > 0 && mins <= REM_MIN + 10) {
      let ok = true;
      for (const c of targets) ok = (await send(c, `⏰ En ${Math.round(mins)} min: ${a.name} (${h12(a.start)})\nTel: ${tel}`)) && ok;
      if (ok) upd.notifiedRem = true;
    }
    if (Object.keys(upd).length) await d.ref.update(upd);
  }
})().catch(e => { console.error(e); process.exit(1); });
