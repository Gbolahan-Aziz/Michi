// Writes Japan's public holidays (this year − 1 … + 4) to src/data/holidays.json.
// Source: @holiday-jp/holiday_jp (Cabinet Office list). Re-run yearly.
import { writeFileSync } from "node:fs";
import holidayJp from "@holiday-jp/holiday_jp";

const y = new Date().getFullYear();
const dates = Object.keys(holidayJp.holidays).filter((d) => {
  const yr = Number(d.slice(0, 4));
  return yr >= y - 1 && yr <= y + 4;
});
writeFileSync(
  new URL("../src/data/holidays.json", import.meta.url),
  JSON.stringify(
    { source: "@holiday-jp/holiday_jp " + holidayJp.VERSION, generated: new Date().toISOString().slice(0, 10), dates },
    null,
    1,
  ) + "\n",
);
console.log(`holidays.json: ${dates.length} dates, ${dates[0]} … ${dates[dates.length - 1]}`);
