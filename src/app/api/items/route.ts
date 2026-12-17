import { NextResponse, connection } from "next/server";
import { asc } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { dikrItems } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { getStaticItems } from "@/lib/server-file-store";

export async function GET() {
  await connection();
  if (!isDatabaseConfigured()) {
    return NextResponse.json(getStaticItems());
  }

  try {
    await ensureSeeded();
    const db = getDb();
    const allItems = await db
      .select()
      .from(dikrItems)
      .orderBy(asc(dikrItems.itemNumber), asc(dikrItems.subOrder));

    const mainItems = allItems
      .filter((i) => i.itemNumber !== null && i.parentId === null)
      .sort((a, b) => (a.itemNumber ?? 0) - (b.itemNumber ?? 0));

    const parent1 = mainItems.find((i) => i.itemNumber === 1);
    const subItems = allItems
      .filter((i) => i.parentId === parent1?.id)
      .sort((a, b) => (a.subOrder ?? 0) - (b.subOrder ?? 0));

    return NextResponse.json({ mainItems, subItems });
  } catch (err) {
    console.error("GET /api/items error:", err);
    return NextResponse.json(
      { error: "Failed to load Dikr items." },
      { status: 500 }
    );
  }
}
