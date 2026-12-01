import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(fileURLToPath(import.meta.url));
const directory = join(root, "../miniprogram/data/holidays");
const files = readdirSync(directory).filter((name) => /^\d{4}\.json$/.test(name)).sort();
const data = files.map((name) => JSON.parse(readFileSync(join(directory, name), "utf8")));
const output = `// 由 scripts/sync-holidays.mjs 根据年度 JSON 生成；请勿手动编辑。\nimport type { HolidayYear } from "../../core/holiday-provider";\n\nexport const holidayData: HolidayYear[] = ${JSON.stringify(data, null, 2)};\n`;
const target = join(directory, "compiled.ts");

if (process.argv.includes("--check")) {
  if (readFileSync(target, "utf8") !== output) {
    console.error("节假日运行时数据与 JSON 不一致，请执行 npm run sync:holidays");
    process.exitCode = 1;
  }
} else {
  writeFileSync(target, output);
  console.log(`已从 ${files.length} 个年度 JSON 更新节假日运行时数据`);
}
