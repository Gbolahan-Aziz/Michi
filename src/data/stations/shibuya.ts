/**
 * Shibuya (渋谷) — in-station guide data, Tokyu Den-en-toshi / Metro Hanzomon side.
 *
 * NEVER GUESS. Every step carries `verification` and `sources`.
 *   - "official"   : read directly off an operator's published station map.
 *   - "secondary"  : from a dated third-party guide; agrees with official maps
 *                    where they overlap, but the specific fact is not on them.
 *   - "unverified" : not confirmed. The UI MUST show the fallback (official map
 *                    + ask-staff phrase) and say so — never present it as a
 *                    direct command.
 * Field check (walk it, photograph each sign) upgrades a step to `fieldVerified`.
 *
 * Research date: 2026-12-19. Re-check sources when `sources[].asOf` is > 6 months old.
 */

import type { StationGuide } from "./types";

// ---------------------------------------------------------------------------

const S = {
  tokyuPage: "tokyu-shibuya-page",
  b1: "tokyu-map-b1",
  b2: "tokyu-map-b2",
  b3: "tokyu-map-b3",
  b4b5: "tokyu-map-b4-b5",
  dtPlatform: "tokyu-dt-platform",
  tsPlatform: "ekizukan-platform",
} as const;

export const shibuya: StationGuide = {
  id: "shibuya",
  name: { ja: "渋谷", en: "Shibuya" },
  codes: ["DT01", "TY01", "Z01", "F16", "G01"],

  sources: [
    {
      id: S.tokyuPage,
      title: "東急電鉄 渋谷駅（構内図・時刻表）",
      url: "https://www.tokyu.co.jp/railway/station/info/Pid=1.html",
      asOf: "2026-12-19 (retrieved)",
    },
    {
      id: S.b1,
      title: "東横線・田園都市線渋谷駅平面図1 (B1F)",
      url: "https://www.tokyu.co.jp/railway/station_map/image/map_shibuya_floor1_1.jpg",
      asOf: "2026-08-21",
    },
    {
      id: S.b2,
      title: "東横線・田園都市線渋谷駅平面図2 (B2F gates, exits)",
      url: "https://www.tokyu.co.jp/railway/station_map/image/map_shibuya_floor2_1.jpg",
      asOf: "2026-08-21",
    },
    {
      id: S.b3,
      title: "東横線・田園都市線渋谷駅平面図3 (B3F 田園都市線・半蔵門線ホーム)",
      url: "https://www.tokyu.co.jp/railway/station_map/image/map_shibuya_floor3_1.jpg",
      asOf: "2026-08-21",
    },
    {
      id: S.b4b5,
      title: "東横線・田園都市線渋谷駅平面図4 (B4F passage, B5F 東横線・副都心線ホーム)",
      url: "https://www.tokyu.co.jp/railway/station_map/image/map_shibuya_floor4_1.jpg",
      asOf: "2026-08-21",
    },
    {
      id: S.dtPlatform,
      title: "田園都市線渋谷駅ホームと車両の段差・隙間 (platform diagram with car numbers)",
      url: "https://www.tokyu.co.jp/railway/barrier-free/platform/img/map_shibuya_platform_dt.jpg",
      asOf: "2024-08-30",
    },
    {
      id: S.tsPlatform,
      title: "駅ずかん 東急・渋谷駅ホーム｜改札口に近い車両",
      url: "https://trainstation.jp/shibuya/platform-dt01-ty01",
      asOf: "2026-07-12",
    },
  ],

  platform: {
    floor: "B3",
    layout: "One island platform shared by Tokyu Den-en-toshi and Metro Hanzomon (through-running).",
    tracks: [
      { track: 1, toward: "中央林間 Chuo-Rinkan (outbound, Den-en-toshi)", verification: "official" },
      { track: 2, toward: "押上・南栗橋・久喜 Oshiage / Kuki (Hanzomon through-service)", verification: "official" },
    ],
    carOrientation:
      "Car 10 = 中央林間 end = 道玄坂 side. Car 1 = 押上 end = 宮益坂 side. Same numbering on both tracks (official platform diagram).",
    cars: 10,
    features: [
      {
        kind: "up",
        nearCars: [10],
        to: { ja: "道玄坂改札へ", en: "Dogenzaka Gate" },
        short: "109",
        verification: "official",
        sources: [S.b3, S.dtPlatform],
      },
      {
        kind: "lift",
        nearCars: [9],
        to: { ja: "B2F 通路へ", en: "Lift to B2 gates" },
        short: "Lift",
        verification: "official",
        sources: [S.b3, S.dtPlatform],
      },
      {
        kind: "up",
        nearCars: [7],
        to: { ja: "ハチ公改札へ", en: "Hachiko Gate" },
        short: "Hachiko",
        verification: "official",
        sources: [S.b3, S.dtPlatform],
      },
      {
        kind: "up",
        nearCars: [6],
        to: { ja: "ハチ公改札へ", en: "Hachiko Gate" },
        short: "Hachiko",
        verification: "official",
        sources: [S.b3, S.dtPlatform],
      },
      {
        kind: "down",
        nearCars: [3, 4],
        to: { ja: "東横線・副都心線のりかえ", en: "Toyoko / Fukutoshin" },
        short: "Toyoko",
        verification: "official",
        sources: [S.b3, S.dtPlatform],
      },
      {
        kind: "lift",
        nearCars: [2],
        to: { ja: "B4F 通路へ", en: "Lift to B4 only" },
        short: "Lift B4",
        verification: "official",
        sources: [S.b3, S.dtPlatform],
      },
      {
        kind: "up",
        nearCars: [1],
        to: { ja: "宮益坂方面改札へ", en: "Miyamasuzaka gates" },
        short: "Hikarie",
        verification: "official",
        sources: [S.b3, S.dtPlatform],
      },
    ],
  },

  routes: [
    // -----------------------------------------------------------------------
    {
      id: "dt-to-hachiko",
      label: "Hachiko exit",
      icon: "dog",
      ask: { ja: "ハチ公口へ行きたいです。どう行けばいいですか？", en: "I want to go to the Hachiko exit. How do I get there?" },
      from: "Den-en-toshi train (arriving from Aobadai, inbound)",
      to: "Street level — Hachiko crossing (ハチ公前交差点)",
      boardCars: { cars: [6, 7], verification: "official", sources: [S.dtPlatform, S.tsPlatform] },
      steps: [
        {
          id: "get-off",
          short: "Get off",
          icon: "train",
          floor: "B3",
          say: "Get off here. Inbound trains stop at platform 2; both tracks share one island platform.",
          pose: "happy",
          verification: "official",
          sources: [S.b3, S.dtPlatform],
          note: "Many inbound trains continue onto the Hanzomon line. You MUST get off at Shibuya — the train doesn't terminate here.",
        },
        {
          id: "escalator-up-hachiko",
          short: "Escalator up",
          icon: "up",
          floor: "B3",
          say: "Take the UP escalator near cars 6–7.",
          sign: { ja: "ハチ公改札へ", en: "To Hachiko Gate" },
          pose: "pointing",
          verification: "official",
          sources: [S.b3, S.dtPlatform],
          photo: null,
          fieldVerified: null,
          note: "Two UP escalators lead to ハチ公改札 (one either side of mid-platform). Platform sign reads ハチ公方面 (A4〜A8・A12出口).",
        },
        {
          id: "hachiko-gate",
          short: "Tap out",
          icon: "gate",
          floor: "B2",
          say: "Tap out at Hachiko Gate.",
          sign: { ja: "ハチ公改札", en: "Hachiko Gate" },
          pose: "calm",
          verification: "official",
          sources: [S.b2],
          photo: null,
          fieldVerified: null,
        },
        {
          id: "to-exit-a8",
          short: "Exit A8",
          icon: "exit",
          floor: "B2",
          say: "Follow signs for Exit A8, then go up through B1 to the street.",
          sign: { ja: "出口A8 ハチ公方面", en: "Exit A8 — Hachiko" },
          pose: "pointing",
          verification: "official",
          sources: [S.b2, S.b1],
          photo: null,
          fieldVerified: null,
          note: "Official B1 map labels A8: ハチ公前交差点 / JR線 銀座線 西口バス. Exact walking line between the gate and the A8 stair is drawn on the map but NOT walked yet.",
        },
        {
          id: "street",
          short: "Hachiko crossing",
          icon: "walk",
          floor: "1F",
          say: "You're at Hachiko crossing.",
          pose: "happy",
          verification: "unverified",
          sources: [],
          note: "Where exactly A8 surfaces relative to the Hachiko statue is not on Tokyu's map. Field-check before stating it.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: "dt-to-jr",
      label: "JR Yamanote",
      icon: "train",
      ask: {
        ja: "JR山手線に乗り換えたいです。どう行けばいいですか？",
        en: "I want to change to the JR Yamanote Line. How do I get there?",
      },
      from: "Den-en-toshi train (inbound)",
      to: "JR Yamanote line",
      boardCars: { cars: [6, 7], verification: "secondary", sources: [S.tsPlatform] },
      steps: [
        {
          id: "jr-via-hachiko",
          short: "Exit A8 to street",
          icon: "exit",
          floor: "B3",
          say: "Go up toward Hachiko Gate (cars 6–7), tap out, then take Exit A8 to the street.",
          sign: { ja: "ハチ公改札へ", en: "To Hachiko Gate" },
          pose: "pointing",
          verification: "official",
          sources: [S.b3, S.b2, S.b1],
          note: "There's no direct ticket-gate-to-ticket-gate transfer. The official map notes: ※JRへの乗換えは地上からとなります (transfer to JR is via street level) — that note is printed by elevator 23.",
        },
        {
          id: "jr-gate",
          short: "Into JR",
          icon: "jr",
          floor: "1F",
          say: "Enter JR at the Hachiko side.",
          pose: "alert",
          verification: "unverified",
          sources: [],
          note: "JR East's station map couldn't be fetched (the site refuses automated requests). JR gate names and the Yamanote platform layout changed during the 2023–24 renovation — confirm on site. Show the official map + ask-staff card.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: "dt-to-dogenzaka-109",
      label: "SHIBUYA109",
      icon: "shop",
      ask: { ja: "SHIBUYA109へ行きたいです。どの出口ですか？", en: "I want to go to SHIBUYA109. Which exit?" },
      from: "Den-en-toshi train (inbound)",
      to: "SHIBUYA109 / Bunkamura / Dogenzaka",
      boardCars: { cars: [10], verification: "official", sources: [S.dtPlatform, S.tsPlatform] },
      steps: [
        {
          id: "escalator-dogenzaka",
          short: "Escalator up",
          icon: "up",
          floor: "B3",
          say: "Ride car 10. Take the UP escalator at the very end of the platform.",
          sign: { ja: "道玄坂改札へ", en: "To Dogenzaka Gate" },
          pose: "pointing",
          verification: "official",
          sources: [S.b3, S.dtPlatform],
          photo: null,
        },
        {
          id: "dogenzaka-gate",
          short: "Tap out → A0",
          icon: "gate",
          floor: "B2",
          say: "Tap out at Dogenzaka Gate, then follow Exit A0 / A2 for SHIBUYA109.",
          sign: { ja: "道玄坂改札", en: "Dogenzaka Gate" },
          pose: "calm",
          verification: "official",
          sources: [S.b2, S.b1],
          note: "A0 hours (official): weekdays 4:35–0:45, weekends/holidays 4:35–0:35. A2 = 文化村通り方面 (Bunkamura). SHIBUYA109 also has its own elevator from B2 (10:00–21:00).",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: "dt-to-hikarie",
      label: "Hikarie",
      icon: "city",
      ask: { ja: "渋谷ヒカリエへ行きたいです。どう行けばいいですか？", en: "I want to go to Shibuya Hikarie. How do I get there?" },
      from: "Den-en-toshi train (inbound)",
      to: "Shibuya Hikarie (and Ginza line direction)",
      boardCars: { cars: [1, 2], verification: "secondary", sources: [S.tsPlatform] },
      steps: [
        {
          id: "escalator-miyamasuzaka",
          short: "Escalator up",
          icon: "up",
          floor: "B3",
          say: "Head to the 押上 end (car 1). Take the UP escalator to the Miyamasuzaka gates.",
          sign: { ja: "宮益坂方面改札へ", en: "To Miyamasuzaka-side gates" },
          pose: "pointing",
          verification: "official",
          sources: [S.b3],
        },
        {
          id: "exit-b5",
          short: "Exit B5",
          icon: "exit",
          floor: "B2",
          say: "Tap out, then follow Exit B5 — 渋谷ヒカリエ / 銀座線.",
          sign: { ja: "出口B5 銀座線 渋谷ヒカリエ", en: "Exit B5 — Ginza Line / Hikarie" },
          pose: "pointing",
          verification: "unverified",
          sources: [S.b2],
          note: "B5 is on the official B2 map next to 渋谷ヒカリエ1改札, but the walking line from 宮益坂中央改札 to B5 crosses B2→B3 levels and isn't one marked route. Walk it before giving a direct command.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: "dt-to-toyoko-fukutoshin",
      label: "Toyoko / Fukutoshin",
      icon: "transfer",
      ask: { ja: "東横線・副都心線に乗り換えたいです。どこですか？", en: "I want to change to the Toyoko / Fukutoshin Line. Where is it?" },
      from: "Den-en-toshi train (inbound)",
      to: "Toyoko line / Fukutoshin line (B5)",
      boardCars: { cars: [3, 4], verification: "official", sources: [S.dtPlatform, S.b3] },
      steps: [
        {
          id: "down-escalator",
          short: "Escalator down",
          icon: "down",
          floor: "B3",
          say: "Near cars 3–4, take the DOWN escalator (no gate needed).",
          sign: { ja: "東横線・副都心線のりかえ", en: "Transfer: Toyoko / Fukutoshin" },
          pose: "pointing",
          verification: "official",
          sources: [S.b3, S.dtPlatform],
        },
        {
          id: "b4-passage",
          short: "Down to B5",
          icon: "down",
          floor: "B4",
          say: "Through the B4 passage, go down to B5.",
          pose: "calm",
          verification: "official",
          sources: [S.b4b5],
          note: "Weekdays first train–~10:00 some B4/B5 escalators run one way only (official map ※). Toyoko to 横浜 = platforms 3–4; Fukutoshin to 池袋・和光市 = platforms 5–6 (ekizukan). Which escalator lands on which platform: field-check.",
        },
      ],
    },
  ],

  fallback: {
    mapUrl: "https://www.tokyu.co.jp/railway/station/info/Pid=1.html",
    askStaff: {
      ja: "すみません、＿＿＿へ行きたいです。どう行けばいいですか？",
      en: "Excuse me, I want to go to ___. How do I get there?",
    },
  },

  openQuestions: [
    "JR East Shibuya map (gate names, Yamanote platform after 2023–24 works) — jreast.co.jp refuses automated access; need manual check.",
    "Tokyo Metro Shibuya map (Ginza line 3F platform, Hanzomon side) — tokyometro.jp refuses automated access.",
    "Shibuya Scramble Square route: not labelled on Tokyu's maps. Don't route there until verified.",
    "Exact surface position of Exit A8 vs. the Hachiko statue.",
    "Real sign wording + photos for every step (official maps give the names, not the physical signs).",
    "Elevator near cars 1–2 goes DOWN to B4 passage only — it does NOT reach the gate floor (official B3 map + ekizukan). Step-free route to the street needs its own verified path.",
  ],
};
