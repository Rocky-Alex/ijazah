import { eq, and, isNull } from "drizzle-orm";
import { getDb } from "./index";
import { dikrItems, appSettings } from "./schema";
import { MAIN_DIKR_ITEMS } from "../lib/dikr-data";

export async function ensureSeeded() {
  const db = getDb();

  // Check if main items already exist
  const existingMain = await db
    .select()
    .from(dikrItems)
    .where(isNull(dikrItems.parentId));

  if (existingMain.length < 21) {
    for (const item of MAIN_DIKR_ITEMS) {
      let existing = existingMain.find((r) => r.itemNumber === item.itemNumber);

      if (!existing) {
        const [inserted] = await db
          .insert(dikrItems)
          .values({
            itemNumber: item.itemNumber,
            parentId: null,
            subOrder: null,
            titleMl: item.titleMl,
            titleAr: item.titleAr,
            type: item.type,
            targetCount: item.targetCount,
            allowCounter: Boolean(item.allowCounter),
          })
          .returning();
        existing = inserted;
      }

      if (item.subItems && existing) {
        const existingSubs = await db
          .select()
          .from(dikrItems)
          .where(eq(dikrItems.parentId, existing.id));

        for (const sub of item.subItems) {
          const foundSub = existingSubs.find(
            (s) => s.subOrder === sub.subOrder
          );
          if (!foundSub) {
            await db.insert(dikrItems).values({
              itemNumber: null,
              parentId: existing.id,
              subOrder: sub.subOrder,
              titleMl: sub.titleMl,
              titleAr: null,
              type: "checkbox",
              targetCount: 1,
              allowCounter: false,
            });
          }
        }
      }
    }
  } else {
    // Ensure all 21 sub-items under #1 exist
    const parent1 = existingMain.find((r) => r.itemNumber === 1);
    const seedParent1 = MAIN_DIKR_ITEMS.find((r) => r.itemNumber === 1);
    if (parent1 && seedParent1?.subItems) {
      const existingSubs = await db
        .select()
        .from(dikrItems)
        .where(eq(dikrItems.parentId, parent1.id));

      if (existingSubs.length < 21) {
        for (const sub of seedParent1.subItems) {
          const foundSub = existingSubs.find(
            (s) => s.subOrder === sub.subOrder
          );
          if (!foundSub) {
            await db.insert(dikrItems).values({
              itemNumber: null,
              parentId: parent1.id,
              subOrder: sub.subOrder,
              titleMl: sub.titleMl,
              titleAr: null,
              type: "checkbox",
              targetCount: 1,
              allowCounter: false,
            });
          }
        }
      }
    }
  }

  // Ensure items #5 and #6 have counter target 11 if previously seeded as checkbox
  for (const num of [5, 6]) {
    const row = existingMain.find((r) => r.itemNumber === num);
    if (row && (row.type !== "counter" || row.targetCount !== 11)) {
      await db
        .update(dikrItems)
        .set({ type: "counter", targetCount: 11, allowCounter: false })
        .where(eq(dikrItems.id, row.id));
    }
  }

  // Ensure items #13-#17 keep Arabic only (no Malayalam transliteration)
  for (const num of [13, 14, 15, 16, 17]) {
    const row = existingMain.find((r) => r.itemNumber === num);
    if (row && row.titleMl !== "") {
      await db
        .update(dikrItems)
        .set({ titleMl: "" })
        .where(eq(dikrItems.id, row.id));
    }
  }

  // Ensure default app_settings row exists
  const settings = await db.select().from(appSettings).limit(1);
  if (settings.length === 0) {
    await db.insert(appSettings).values({
      uiLanguage: "en",
      recipientEmail: "",
      emailProvider: "resend",
      autoSendMonthly: false,
      autoSendDay: 1,
    });
  }
}

async function runCliSeed() {
  try {
    console.log("Seeding Ijazah database...");
    await ensureSeeded();
    console.log("Seed completed successfully: 21 main items + 21 Fatiha sub-items.");
    process.exit(0);
  } catch (err) {
    console.error("Seed failed:", err);
    process.exit(1);
  }
}

// Run when invoked directly via `npx tsx src/db/seed.ts`
if (
  typeof process !== "undefined" &&
  process.argv[1] &&
  (process.argv[1].endsWith("seed.ts") || process.argv[1].endsWith("seed.js"))
) {
  runCliSeed();
}
