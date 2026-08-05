import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const sourceDir = "/Users/alyssachiu/Documents/Codex/2026-08-04/continuing-from-dashboard-data-selection-chatgpt/outputs/dashboard-data-selection";
const outputDir = "/Users/alyssachiu/Documents/Codex/2026-08-04/continuing-from-dashboard-data-selection-chatgpt/outputs/dashboard-data-selection-revised";
const sourceXlsx = `${sourceDir}/synthetic_hotel_enrollment_data.xlsx`;
const outputXlsx = `${outputDir}/synthetic_hotel_enrollment_data_revised.xlsx`;
const outputTsv = `${outputDir}/synthetic_hotel_enrollment_data_revised.tsv`;
await fs.mkdir(outputDir, { recursive: true });

const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(sourceXlsx));
const sheet = workbook.worksheets.getItem("Enrollment Data");

// Required pre-edit visual study of the source workbook.
const before = await workbook.render({ sheetName: "Enrollment Data", range: "A1:L16", scale: 1.25, format: "png" });
await fs.writeFile("work/employee_distribution_before.png", new Uint8Array(await before.arrayBuffer()));

// 150 signups distributed across 15 employees. Every count is between 1 and 60.
const signupCounts = [33, 25, 20, 15, 12, 10, 8, 7, 5, 4, 3, 3, 2, 2, 1];
const employees = [];
signupCounts.forEach((count, index) => {
  for (let i = 0; i < count; i += 1) employees.push(`Employee ${index + 1}`);
});

let seed = 15082026;
function random() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
for (let i = employees.length - 1; i > 0; i -= 1) {
  const j = Math.floor(random() * (i + 1));
  [employees[i], employees[j]] = [employees[j], employees[i]];
}

sheet.getRange("B2:B151").values = employees.map((name) => [name]);
sheet.getRange("B2:B151").dataValidation = {
  rule: { type: "list", values: signupCounts.map((_, index) => `Employee ${index + 1}`) },
};

const xlsx = await SpreadsheetFile.exportXlsx(workbook);
await xlsx.save(outputXlsx);

const values = sheet.getRange("A1:L151").values;
const pad = (n) => String(n).padStart(2, "0");
const lines = values.map((row, rowIndex) => row.map((value, colIndex) => {
  if (rowIndex > 0 && colIndex === 0) {
    const date = value instanceof Date
      ? value
      : new Date(Date.UTC(1899, 11, 30) + Number(value) * 86400000);
    return `${pad(date.getUTCMonth() + 1)}/${pad(date.getUTCDate())}/${date.getUTCFullYear()}`;
  }
  if (rowIndex > 0 && colIndex === 8) return `$${Number(value).toFixed(2)}`;
  return String(value ?? "").replaceAll("\t", " ").replaceAll("\n", " ");
}).join("\t"));
await fs.writeFile(outputTsv, `${lines.join("\n")}\n`, "utf8");

const after = await workbook.render({ sheetName: "Enrollment Data", range: "A1:L16", scale: 1.25, format: "png" });
await fs.writeFile("work/employee_distribution_after.png", new Uint8Array(await after.arrayBuffer()));

const check = await workbook.inspect({
  kind: "table",
  range: "Enrollment Data!A1:L12",
  include: "values,formulas",
  tableMaxRows: 12,
  tableMaxCols: 12,
  maxChars: 7000,
});
const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",
  options: { useRegex: true, maxResults: 100 },
  summary: "final formula error scan",
});
console.log(check.ndjson);
console.log(errors.ndjson);
console.log(JSON.stringify({ totalRows: employees.length, employeeCount: signupCounts.length, signupCounts }));
