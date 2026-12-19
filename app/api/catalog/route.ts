import { NextResponse } from "next/server";
import { fetchPublishedCatalog } from "@/lib/catalog-snapshot";

export const dynamic = "force-dynamic";

// Read-only JSON snapshot of published flavors for AI tools / integrations.
export async function GET() {
  try {
    const flavors = await fetchPublishedCatalog();
    return NextResponse.json({
      count: flavors.length,
      generated_at: new Date().toISOString(),
      flavors,
    });
  } catch {
    return NextResponse.json(
      { error: "catalog temporarily unavailable" },
      { status: 503 },
    );
  }
}
