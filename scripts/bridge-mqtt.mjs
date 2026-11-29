// Jembatan MQTT -> backend.
// Simulator -> HiveMQ -> skrip ini -> POST /api/sensor -> PostgreSQL
// Jalankan: npm run bridge   (harus tetap menyala selama demo)
import mqtt from "mqtt";
import { muatEnv } from "./env.mjs";
import { ubahPayload } from "./payload.mjs";

muatEnv();
const {
  MQTT_URL,
  MQTT_USERNAME,
  MQTT_PASSWORD,
  MQTT_TOPIC,
  SENSOR_API_KEY = "",
  BACKEND_URL = "http://localhost:3000",
} = process.env;

if (!MQTT_URL || !MQTT_TOPIC) {
  console.error("Isi MQTT_URL dan MQTT_TOPIC di .env.local");
  process.exit(1);
}

async function teruskan(data) {
  try {
    const res = await fetch(`${BACKEND_URL.replace(/\/$/, "")}/api/sensor`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": SENSOR_API_KEY },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(15_000),
    });
    const balasan = await res.text();
    console.log(`-> ${res.status} ${balasan}`);
  } catch (err) {
    console.error("Gagal mengirim ke backend:", err.message);
  }
}

const klien = mqtt.connect(MQTT_URL, {
  username: MQTT_USERNAME || undefined,
  password: MQTT_PASSWORD || undefined,
  reconnectPeriod: 3000,
});

klien.on("connect", () => {
  console.log("Terhubung ke broker MQTT");
  klien.subscribe(MQTT_TOPIC, { qos: 1 }, (err, daftar) => {
    // Kode 128 atau lebih = broker menolak langganan (biasanya izin topic)
    if (err || daftar?.some((d) => d.qos >= 128)) {
      console.error("Gagal subscribe:", err?.message ?? "ditolak broker");
    } else {
      console.log(`Mendengarkan topic: ${MQTT_TOPIC}`);
    }
  });
});
klien.on("error", (err) => console.error("MQTT error:", err.message));
klien.on("reconnect", () => console.log("Mencoba terhubung lagi..."));

// Pesan diproses satu per satu supaya urutannya terjaga (penting untuk laju kenaikan).
let antrean = Promise.resolve();
klien.on("message", (_topic, pesan, paket) => {
  // Pesan "retained" adalah data lama yang disimpan broker. Kalau diteruskan,
  // ia akan tercatat sebagai data baru dan bisa memicu status yang keliru.
  if (paket?.retain) return console.log("Pesan lama (retained) diabaikan");
  const teks = pesan.toString();
  const data = ubahPayload(teks);
  if (!data) return console.warn("Format pesan tidak dikenali:", teks.slice(0, 200));
  console.log("<- MQTT", JSON.stringify(data));
  antrean = antrean.then(() => teruskan(data));
});
