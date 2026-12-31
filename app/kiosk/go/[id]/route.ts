import { SUPABASE_URL, supabaseHeaders } from "@/config/supabase";
import { sendAdCount } from "@/lib/local-ads-data";

/* QR code target: count the scan, then send the phone to the business.
   The address comes from the admin-only ads table, never from the visitor. */
export const dynamic = "force-dynamic";
const ended = () => new Response(
  `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offer ended</title>
<body style="font:18px/1.5 system-ui;display:grid;place-content:center;min-height:90vh;text-align:center;padding:24px">
<h1 style="font-size:26px;margin:0">This offer has ended.</h1><p lang="es">Esta oferta ya terminó.</p></body></html>`,
  { status: 404, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) return ended();
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/local_ads?id=eq.${id}&select=link`,
      { headers: supabaseHeaders, cache: "no-store", signal: AbortSignal.timeout(5000) });
    const link = res.ok ? ((await res.json()) as { link: string }[])[0]?.link : undefined;
    if (!link?.startsWith("https://")) return ended();
    if (process.env.VERCEL_ENV === "production")
      await Promise.race([sendAdCount(id, "scanned", 1), new Promise((r) => setTimeout(r, 1500))]);
    return new Response(null, { status: 302, headers: { location: link, "cache-control": "no-store" } });
  } catch { return ended(); }
}
