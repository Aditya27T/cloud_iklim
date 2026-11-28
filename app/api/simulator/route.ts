import { POST as terimaSensor } from "@/app/api/sensor/route";
import { POST as resetData } from "@/app/api/reset/route";

export const maxDuration = 30;

// POST /api/simulator
// Perantara untuk halaman /simulator. Browser hanya mengirim PIN;
// SENSOR_API_KEY tetap tersimpan di server.
// Body: { pin, aksi: "kirim", tinggi_air, status_hujan } atau { pin, aksi: "reset" }
export async function POST(req: Request) {
  const pinBenar = process.env.SIMULATOR_PIN;
  if (!pinBenar || pinBenar.length < 6) {
    return Response.json(
      { error: "SIMULATOR_PIN (minimal 6 karakter) belum diatur di server" },
      { status: 503 },
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return Response.json({ error: "Body harus berupa JSON" }, { status: 400 });
  }
  if (body.pin !== pinBenar) {
    await new Promise((r) => setTimeout(r, 1000)); // perlambat tebak-tebakan PIN
    return Response.json({ error: "PIN salah" }, { status: 401 });
  }
  if (body.aksi !== "kirim" && body.aksi !== "reset") {
    return Response.json({ error: "aksi tidak dikenal" }, { status: 400 });
  }

  const dalam = new Request(req.url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.SENSOR_API_KEY ?? "",
    },
    body: JSON.stringify({
      tinggi_air: body.tinggi_air,
      status_hujan: body.status_hujan,
    }),
  });
  return body.aksi === "reset" ? resetData(dalam) : terimaSensor(dalam);
}
