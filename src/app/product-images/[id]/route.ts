import { readProductImage } from "../../lib/shop-db";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = /^[a-f0-9-]{36}$/.test(id) ? await readProductImage(id) : undefined;
  if (!data) return new Response(null, { status: 404 });

  return new Response(Uint8Array.from(data), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
