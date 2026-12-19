# Shibuya proof — in-station guide (Den-en-toshi side)

Research date: 2026-12-19 · Data: `src/data/stations/shibuya.ts`

## Verdict so far

**Per-station depth is achievable, and the official data is better than expected.**
Tokyu publishes per-floor plans (B1, B2, B3, B4/B5) dated **2026-08-21**, plus a
platform diagram with **car numbers** next to each escalator and elevator. That's enough
to write sourced turn-by-turn for the main exits from the Den-en-toshi platform,
including "ride car 6–7".

It is **not** enough on its own. The maps give gate and exit names, but not the
physical sign wording or what you see standing there. Every step's `photo` and
`fieldVerified` is still empty. One walk with a phone, about 2 hours, closes that.

## What's verified (official Tokyu maps)

| Fact | Source |
|---|---|
| DT/Hanzomon platform is **B3**, one island platform, track 1 → 中央林間, track 2 → 押上・久喜 | B3 map, platform diagram |
| Car 10 = 中央林間 / 道玄坂 end; car 1 = 押上 / 宮益坂 end | platform diagram |
| Cars 6–7: two UP escalators → **ハチ公改札** (B2) → exits A4–A8, A12 | B3 map, platform diagram |
| Car 10: UP escalator → **道玄坂改札** → exits A0–A2 (109, Bunkamura) | B3 map, platform diagram |
| Car 1 end: UP escalators → **宮益坂方面改札** → exits B1–B7, C1–C3 | B3 map, platform diagram |
| Cars 3–4: DOWN escalator **東横線・副都心線のりかえ** → B4 passage → B5 (no gate) | B3, B4/B5 maps |
| Exit A8 = ハチ公前交差点 / JR線 銀座線 西口バス | B1 map |
| Transfer to JR is via street level (※JRへの乗換えは地上からとなります) | B2 map |
| Elevator by cars 1–2 goes to the B4 passage only, not the gate floor | B3 map, ekizukan |
| Weekday mornings (first train–~10:00), some B4/B5 escalators run one way only | B4/B5 map |
| Exit A0 hours: weekdays 4:35–0:45, weekends 4:35–0:35 | B1 map |

## What's NOT verified (shown with the fallback, never as a command)

- **JR side:** jreast.co.jp and tokyometro.jp both refuse automated requests
  (Akamai "Access Denied"), so I couldn't read JR gate names, the post-renovation
  Yamanote platform, or the Ginza line platform. Someone has to check these by hand
  in a browser or on site.
- **Scramble Square:** not labelled on Tokyu's maps. No route until verified.
- **Exit A8 → Hachiko statue:** where it surfaces relative to the statue.
- **Hikarie/Ginza via Exit B5:** the walking line from 宮益坂中央改札 to B5 changes
  levels; the map doesn't show it as one obvious path.
- **All sign wording and photos.**

## Field-check list (one visit)

For each route in the data file: start on the B3 platform at the given car, walk
it, and for every step **photograph the sign you'd match**, note the exact text
(JA + EN), and time it. Then set `photo` and `fieldVerified`.

1. Car 6–7 → ハチ公改札 → A8 → street. Where is the statue?
2. A8 → JR Hachiko-side gate → Yamanote platform. Gate name and which platform.
3. Car 10 → 道玄坂改札 → A0 / A2.
4. Car 1 → 宮益坂中央改札 → B5 → Hikarie → Ginza line (3F).
5. Car 3–4 → B4 → B5: which escalator lands on Toyoko (3–4) vs Fukutoshin (5–6).
6. Step-free route from the platform to street level (elevator A by cars 9–10 → B2).
7. Scramble Square: find and record a route.

## What the data model enforces

- Every step has `verification: official | secondary | unverified` and source IDs
  with the date printed on the source.
- `unverified` steps must render the **official map + ask-staff card**, worded as
  "we haven't checked this yet."
- `openQuestions` lists known gaps so the UI (and we) can't forget them.
- Official map images are **linked, not copied**. They're Tokyu's copyright.
  Michi's own photos replace them as the field check lands.

## Sources

- [Tokyu — 渋谷駅（構内図・時刻表）](https://www.tokyu.co.jp/railway/station/info/Pid=1.html)
- Official floor plans, as of 2026-08-21: [B1](https://www.tokyu.co.jp/railway/station_map/image/map_shibuya_floor1_1.jpg) · [B2](https://www.tokyu.co.jp/railway/station_map/image/map_shibuya_floor2_1.jpg) · [B3](https://www.tokyu.co.jp/railway/station_map/image/map_shibuya_floor3_1.jpg) · [B4/B5](https://www.tokyu.co.jp/railway/station_map/image/map_shibuya_floor4_1.jpg)
- [Tokyu — 田園都市線渋谷駅 platform diagram (2024-08-30)](https://www.tokyu.co.jp/railway/barrier-free/platform/img/map_shibuya_platform_dt.jpg)
- [駅ずかん — 東急・渋谷駅ホーム 改札口に近い車両 (2026-07-12)](https://trainstation.jp/shibuya/platform-dt01-ty01)
- Background (search only): [マイナビ — 渋谷駅の乗換え経路](https://news.mynavi.jp/article/20240303-shibuyadungeon/)
