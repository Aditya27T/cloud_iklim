import { readFile } from "node:fs/promises";
import { lokasiFoto } from "@/lib/foto";

const TIPE: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

// GET /api/foto/<nama-file> : menampilkan foto laporan
export async function GET(_req: Request, ctx: { params: Promise<{ nama: string }> }) {
  const { nama } = await ctx.params;
  const file = lokasiFoto(nama);
  if (!file) return new Response("Tidak ditemukan", { status: 404 });
  try {
    const isi = await readFile(file);
    return new Response(new Uint8Array(isi), {
      headers: {
        "Content-Type": TIPE[nama.split(".")[1]],
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Tidak ditemukan", { status: 404 });
  }
}
