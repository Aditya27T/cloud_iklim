// Pengaman untuk endpoint yang menulis data (sensor, reset).
// Request wajib membawa header "x-api-key" yang sama dengan SENSOR_API_KEY.
// Jika SENSOR_API_KEY kosong: terbuka hanya saat `npm run dev`, DITOLAK di production.
const CONTOH = "ganti-dengan-kunci-rahasia-anda"; // nilai di .env.example

export function cekApiKey(req: Request): Response | null {
  const kunci = process.env.SENSOR_API_KEY;
  const online = process.env.NODE_ENV === "production";
  if (!kunci || (online && kunci === CONTOH)) {
    if (!online) return null;
    return Response.json(
      { error: "SENSOR_API_KEY belum diatur di server" },
      { status: 503 },
    );
  }
  if (req.headers.get("x-api-key") !== kunci) {
    return Response.json({ error: "API key salah atau tidak ada" }, { status: 401 });
  }
  return null;
}
