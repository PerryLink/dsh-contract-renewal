import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const FILES = [
  'README.md',
  'README-zh-TW.md',
  'README-en.md',
  'README-ja.md',
  'README-ko.md',
  'README-hi.md',
  'README-es.md',
  'README-pt.md',
  'README-fr.md',
  'README-de.md',
  'README-ru.md',
];
const INSTALL_COMMANDS = ['dsh plugin --profile <profile> add dsh-contract-renewal'];
const CANONICAL_SWITCHER =
  '[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)';
const CONFIG_HEADING_RE =
  /^##\s+(?:Configuration|配置|設定|구성|कॉन्फ़िगरेशन|Configuración|Configuração|Konfiguration|Конфигурация)\s*$/u;
const HEADER_CELLS = new Set([
  'Key', 'Flag', 'Option', 'Name', 'Setting', 'Field',
  '键', '配置键', '配置项', '参数', '选项', '字段',
  'Clave', 'Chave', 'कुंजी',
]);
const SEPARATOR_ROW_RE = /^\|\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?\s*$/u;

function extractHeadings(markdown) {
  return markdown
    .split(/\r?\n/)
    .filter((line) => /^##\s+/.test(line))
    .map((line) => line.replace(/^##\s+/, '').trim());
}

function extractConfigKeys(markdown) {
  const lines = markdown.split(/\r?\n/);
  const start = lines.findIndex((line) => CONFIG_HEADING_RE.test(line.trim()));
  if (start === -1) return [];
  const end = lines.findIndex((line, idx) => idx > start && /^##\s+/.test(line.trim()));
  const section = lines.slice(start + 1, end === -1 ? undefined : end);

  const tableKeys = [];
  for (let i = 0; i < section.length; i += 1) {
    const line = section[i].trim();
    if (!line.startsWith('|')) continue;
    if (SEPARATOR_ROW_RE.test(line)) continue;
    const nextLine = section[i + 1]?.trim();
    if (nextLine && SEPARATOR_ROW_RE.test(nextLine)) continue;
    const cells = line.split('|').map((cell) => cell.trim()).filter(Boolean);
    if (cells.length === 0) continue;
    const rawKey = cells[0].replace(/`/g, '').trim();
    if (!rawKey || HEADER_CELLS.has(rawKey) || /^[\s:-]+$/u.test(rawKey)) continue;
    tableKeys.push(rawKey);
  }
  return [...new Set(tableKeys)];
}

const baseline = readFileSync(join(root, FILES[0]), 'utf8');
const baselineHeadings = extractHeadings(baseline);
const baselineKeys = extractConfigKeys(baseline);

let failed = false;

for (const file of FILES) {
  const fullPath = join(root, file);
  if (!existsSync(fullPath)) {
    console.error(`[FAIL] ${file}: missing file`);
    failed = true;
    continue;
  }
  const content = readFileSync(fullPath, 'utf8');
  const headings = extractHeadings(content);

  if (headings.length !== baselineHeadings.length) {
    console.error(`[FAIL] ${file}: expected ${baselineHeadings.length} h2 sections, got ${headings.length}`);
    failed = true;
  }
  if (!content.includes(CANONICAL_SWITCHER)) {
    console.error(`[FAIL] ${file}: missing canonical 11-language switcher`);
    failed = true;
  }
  for (const cmd of INSTALL_COMMANDS) {
    if (!content.includes(cmd)) {
      console.error(`[FAIL] ${file}: missing install command "${cmd}"`);
      failed = true;
    }
  }
  for (const key of baselineKeys) {
    if (!content.includes(`\`${key}\``)) {
      console.error(`[FAIL] ${file}: missing config key \`${key}\``);
      failed = true;
    }
  }
}

if (failed) {
  process.exit(1);
}

console.log(
  `readme-sync: all ${FILES.length} READMEs share ${baselineHeadings.length} sections, ${INSTALL_COMMANDS.length} install command(s), canonical 11-language switcher, and ${baselineKeys.length} config keys.`,
);
