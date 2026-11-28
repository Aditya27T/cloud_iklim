// Pengganti sementara simulator rekan: mengirim data banjir lewat MQTT.
// Jalankan (saat `npm run bridge` menyala): node scripts/uji-mqtt.mjs
import mqtt from "mqtt";
import { muatEnv } from "./env.mjs";

muatEnv();
const { MQTT_URL, MQTT_USERNAME, MQTT_PASSWORD, MQTT_TOPIC } = process.env;
if (!MQTT_URL || !MQTT_TOPIC || /[#+]/.test(MQTT_TOPIC)) {
  console.error("Isi MQTT_URL dan MQTT_TOPIC (tanpa # atau +) di .env.local");
  process.exit(1);
}

const klien = mqtt.connect(MQTT_URL, {
  username: MQTT_USERNAME || undefined,
  password: MQTT_PASSWORD || undefined,
});
klien.on("error", (err) => {
  console.error("MQTT error:", err.message);
  process.exit(1);
});
klien.once("connect", async () => {
  for (const cm of [40, 62, 88, 110, 122]) {
    const data = JSON.stringify({ tinggi_air: cm, status_hujan: true });
    klien.publish(MQTT_TOPIC, data, { qos: 1 });
    console.log("kirim", data);
    await new Promise((r) => setTimeout(r, 4000));
  }
  klien.end();
});
