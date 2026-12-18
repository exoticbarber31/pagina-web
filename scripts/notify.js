// Revisa las citas y avisa por Telegram: cita nueva y recordatorio antes de la cita.
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = admin.firestore();
const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHATS = JSON.parse(process.env.TELEGRAM_CHATS || "{}"); // {"eduar":"123","arley":"456"}
const COPY_ALL = process.env.TELEGRAM_COPY_ALL;               // opcional: chat que recibe todo
const REM_MIN = 60;                                           // recordatorio: minutos antes de la cita

async function send(chat, text) {
  const r = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text }),
  });
  if (!r.ok) console.error("Telegram error", r.status, await r.text());
  return r.ok;
}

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
      if (a.source === "web") for (const c of targets) ok = (await send(c, `🆕 Nueva cita\n${a.name}\n${a.date} a las ${a.start}\nTel: ${tel}`)) && ok;
      if (ok) upd.notifiedNew = true;
    }
    const mins = (new Date(`${a.date}T${a.start}:00-05:00`) - Date.now()) / 6e4;
    if (!a.notifiedRem && mins > 0 && mins <= REM_MIN + 10) {
      let ok = true;
      for (const c of targets) ok = (await send(c, `⏰ En ${Math.round(mins)} min: ${a.name} (${a.start})\nTel: ${tel}`)) && ok;
      if (ok) upd.notifiedRem = true;
    }
    if (Object.keys(upd).length) await d.ref.update(upd);
  }
})().catch(e => { console.error(e); process.exit(1); });
