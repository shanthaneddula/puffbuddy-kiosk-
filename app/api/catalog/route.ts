import { NextResponse } from "next/server";
import {
  buildKioskPayload,
  catalogSource,
  loadOpsWithFallback,
} from "@/lib/master-catalog";

export const dynamic = "force-dynamic";

// Read-only JSON snapshot of published flavors for AI tools / integrations,
// and (with CATALOG_SOURCE=ops) the product list for the kiosk screen.
// Never returns sample products: if nothing good is available it answers 503.
export async function GET() {
  const source = catalogSource();
  if (source === "ops") {
    const payload = await loadOpsWithFallback();
    if (!payload)
      return NextResponse.json({ error: "catalog temporarily unavailable", source: "ops" }, { status: 503 });
    return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } });
  }
  try {
    const payload = await buildKioskPayload();
    return NextResponse.json({
      count: payload.count,
      generated_at: payload.generated_at,
      flavors: payload.flavors,
    });
  } catch {
    return NextResponse.json(
      { error: "catalog temporarily unavailable" },
      { status: 503 },
    );
  }
}
