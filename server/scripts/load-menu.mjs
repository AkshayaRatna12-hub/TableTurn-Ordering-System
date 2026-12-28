import ExcelJS from "exceljs";
import { writeFileSync, mkdirSync } from "node:fs";

const STATIONS = { bar: "Bar", kitchen: "Kitchen", kit: "Kitchen", tandoor: "Tandoor",
  tan: "Tandoor", pizza: "Pizza", piz: "Pizza", "beach boy": "Beach", bea: "Beach" };

const book = new ExcelJS.Workbook();
await book.xlsx.readFile(process.argv[2]);
const rows = [];
book.getWorksheet("MENU").eachRow((row, number) => {
  if (number === 1) return;
  rows.push([1, 2, 3, 4, 5, 6, 7, 8].map((i) => String(row.getCell(i).value ?? "").trim()));
});

const unique = [...new Map(rows.map((r) => [r.join("|"), r])).values()];

const names = {};
for (const r of unique) {
  const key = r[3].toLowerCase();
  if (!names[key] || names[key] === names[key].toUpperCase()) names[key] = r[3];
}

const menu = unique.map(([code, shack, section, item, price, madeAt, happy, gst]) => ({
  code,
  shack,
  section: section.toUpperCase(),
  name: names[item.toLowerCase()],
  station: STATIONS[madeAt.toLowerCase()] ?? null,
  price: price.match(/\d+/) ? Number(price.match(/\d+/)[0]) : null,
  plusTax: price.includes("tax"),
  happyHourPrice: /^\d+$/.test(happy) ? Number(happy)
    : section.toUpperCase() === "BAR" && happy === "HH" && price.match(/\d+/)
      ? Math.round((Number(price.match(/\d+/)[0]) * 7) / 100) * 10
      : null,
  happyHourMarked: happy !== "",
  gstRate: { FOOD: 5, BAR: 18, BEACH: 18 }[section.toUpperCase()] ?? null,
  gstInFile: gst || null,
}));

mkdirSync("data", { recursive: true });
writeFileSync("data/menu.json", JSON.stringify(menu, null, 2));
console.log(`Rows in file: ${rows.length}`);
console.log(`Exact repeats left out: ${rows.length - unique.length}`);
console.log(`Items loaded: ${menu.length}`);
console.log(`No price: ${menu.filter((m) => m.price === null).map((m) => m.code).join(", ")}`);
console.log(`Unknown station: ${menu.filter((m) => !m.station).length}`);
