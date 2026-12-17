import type { DikrItemType } from "@/db/schema";

export interface SeedDikrSubItem {
  subOrder: number;
  titleMl: string;
}

export interface SeedDikrMainItem {
  itemNumber: number;
  titleMl: string;
  titleAr: string | null;
  type: DikrItemType;
  targetCount: number | null;
  allowCounter?: boolean;
  subItems?: SeedDikrSubItem[];
}

export const FATIHA_SUB_ITEMS: SeedDikrSubItem[] = [
  { subOrder: 1, titleMl: "നബി സ്വല്ലല്ലാഹു അലൈഹിവസല്ലമ" },
  { subOrder: 2, titleMl: "നൊസ്സൻ തങ്ങൾ" },
  { subOrder: 3, titleMl: "ജമാലുല്ലൈലി തങ്ങൾ" },
  { subOrder: 4, titleMl: "കുഞ്ഞി തങ്ങൾ ഉമ്മ" },
  { subOrder: 5, titleMl: "തലപ്പാറ ഉപ്പ" },
  { subOrder: 6, titleMl: "ഉപ്പ" },
  { subOrder: 7, titleMl: "ഉമ്മ" },
  { subOrder: 8, titleMl: "വല്യുമ്മ" },
  { subOrder: 9, titleMl: "വല്യമ്മമാർ, വല്യപ്പമാർ" },
  { subOrder: 10, titleMl: "ഹുസൈൻ ഇളാപ്പ" },
  { subOrder: 11, titleMl: "അഹ്ലുകാർ" },
  { subOrder: 12, titleMl: "മുഹമ്മദ് അലി" },
  { subOrder: 13, titleMl: "മുഹ്‌യിദ്ദീൻ ശൈഖ് റളിയള്ളാഹു അൻഹു" },
  { subOrder: 14, titleMl: "മമ്പുറം തങ്ങൾ ഉപ്പാപ്പ" },
  { subOrder: 15, titleMl: "കുഞ്ഞായിൻ മുസ്ലിയാർ" },
  { subOrder: 16, titleMl: "ഞാൻ സിയാറത്ത് ചെയ്ത മഹാന്മാർ മറ്റെല്ലാവരും" },
  { subOrder: 17, titleMl: "അമ്പിയാ, മുർസൽ, സ്വഹാബത്ത് റളിയള്ളാഹു അൻഹും" },
  { subOrder: 18, titleMl: "ബദരീങ്ങൾ, ഉഹ്ദിയങ്ങൾ" },
  { subOrder: 19, titleMl: "മലായിക്കത്തീങ്ങൾ കുല്ലും അജ്മഈൻ" },
  {
    subOrder: 20,
    titleMl:
      "സി.എം വലിയ്യുള്ളാഹി മടവൂർ, കുണ്ടൂർ അബ്ദുൽ ഖാദിർ മുസ്ലിയാർ, വെള്ളില മുഹമ്മദ് ഫൈസി, കുഞ്ഞുമോൻ ഫൈസി, എം.എ ഉസ്താദ്, ഇ.കെ ഉസ്താദ്, ഒ.കെ ഉസ്താദ്, പൊസോട്ട് തങ്ങൾ, യൂസുഫ് ജീലാനി വൈലത്തൂർ, ബാപ്പു മുസ്ലിയാർ ചാപ്പനങ്ങാടി, ബാപ്പു മുസ്ലിയാർ തിരൂരങ്ങാടി, മറ്റു സംഘടനാ നേതാക്കൾ",
  },
  {
    subOrder: 21,
    titleMl:
      "മുസ്‌ലിമീന വൽ മുസ്‌ലിമാത്ത്, വൽ മുഅ്മിനീന വൽ മുഅ്മിനാത്ത്, വസ്സ്വാലിഹീന വസ്സ്വാലിഹാത്ത്",
  },
];

export const MAIN_DIKR_ITEMS: SeedDikrMainItem[] = [
  {
    itemNumber: 1,
    titleMl: "ഫാത്തിഹ",
    titleAr: null,
    type: "parent_checklist",
    targetCount: 21,
    subItems: FATIHA_SUB_ITEMS,
  },
  {
    itemNumber: 2,
    titleMl: "ബിസ്മി",
    titleAr: null,
    type: "counter",
    targetCount: 21,
  },
  {
    itemNumber: 3,
    titleMl: "അസ്മാഉൽ ബദർ",
    titleAr: null,
    type: "checkbox",
    targetCount: 1,
  },
  {
    itemNumber: 4,
    titleMl: "അസ്മാഉൽ ഹുസ്ന",
    titleAr: null,
    type: "checkbox",
    targetCount: 1,
  },
  {
    itemNumber: 5,
    titleMl: "നാരിയത്ത് സ്വലാത്ത്",
    titleAr: null,
    type: "counter",
    targetCount: 11,
  },
  {
    itemNumber: 6,
    titleMl: "താജ് സ്വലാത്ത്",
    titleAr: null,
    type: "counter",
    targetCount: 11,
  },
  {
    itemNumber: 7,
    titleMl: "ഇഖ്ലാസ്",
    titleAr: null,
    type: "counter",
    targetCount: 111,
  },
  {
    itemNumber: 8,
    titleMl: "നഫീസത്ത് ബീവി (ഫാത്തിഹ)",
    titleAr: null,
    type: "counter",
    targetCount: 21,
  },
  {
    itemNumber: 9,
    titleMl: "മുഹമ്മദുൽ ബുഹാരി ഉപ്പാപ്പ കൊന്നാര (ഫാത്തിഹ)",
    titleAr: null,
    type: "counter",
    targetCount: 41,
  },
  {
    itemNumber: 10,
    titleMl: "ബദരീങ്ങളുടെ പേരിൽ യാസീൻ",
    titleAr: null,
    type: "checkbox",
    targetCount: 1,
  },
  {
    itemNumber: 11,
    titleMl: "മുഹമ്മദുൽ ബുഹാരി ഉപ്പാപ്പ കൊന്നാരയുടെ പേരിൽ ഒരു യാസീൻ",
    titleAr: null,
    type: "checkbox",
    targetCount: 1,
  },
  {
    itemNumber: 12,
    titleMl: "",
    titleAr: "يَا أَللّٰهُ يَا رَحْمٰنُ يَا رَحِيمُ",
    type: "counter",
    targetCount: 100,
  },
  {
    itemNumber: 13,
    titleMl: "",
    titleAr: "يَا حَيُّ يَا قَيُّومُ",
    type: "counter",
    targetCount: 100,
  },
  {
    itemNumber: 14,
    titleMl: "",
    titleAr: "لَا إِلٰهَ إِلَّا اللّٰهُ مُحَمَّدٌ رَسُولُ اللّٰهِ",
    type: "counter",
    targetCount: 100,
  },
  {
    itemNumber: 15,
    titleMl: "",
    titleAr: "اللّٰهُ اللّٰهُ اللّٰهُ",
    type: "counter",
    targetCount: 100,
  },
  {
    itemNumber: 16,
    titleMl: "",
    titleAr: "لَا إِلٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ",
    type: "counter",
    targetCount: 40,
  },
  {
    itemNumber: 17,
    titleMl: "",
    titleAr: "أَسْتَغْفِرُ اللّٰهَ الْعَظِيمَ",
    type: "counter",
    targetCount: 1000,
  },
  {
    itemNumber: 18,
    titleMl: "സ്വലാത്ത്",
    titleAr: null,
    type: "numeric_total",
    targetCount: null,
  },
  {
    itemNumber: 19,
    titleMl: "ഖത്തം",
    titleAr: null,
    type: "checkbox",
    targetCount: 1,
  },
  {
    itemNumber: 20,
    titleMl: "സൂറത്തുൽ വാഖിഅ",
    titleAr: null,
    type: "checkbox",
    targetCount: 1,
  },
  {
    itemNumber: 21,
    titleMl: "സൂറത്തുൽ മുൽക്ക്",
    titleAr: null,
    type: "checkbox",
    targetCount: 1,
  },
];
