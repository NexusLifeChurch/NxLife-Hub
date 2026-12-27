#!/usr/bin/env node
/**
 * Dry-Run Validator for Legacy `01_Members` Google Sheets CSV Export (~450 rows)
 * Aligned with Approved BRD v1.0 / Core Data Dictionary:
 *  - M_ID format: MYYMM-0000 (CE year, month 01-12, 4-digit yearly sequence)
 *  - Duplicate M_ID detection
 *  - Valid NxLife_Status: Friends | Family | Kids | Bye
 *  - Send_Status consistency check (Friends / Bye expected after Send; Kids should not have Send_Status)
 *  - Optional presence summary for Source_Code, Church_Code & Current_Care_ID
 *  - Suggested 06_Sys_Sequences (`MEM_YYYY`) seed values
 *
 * Usage:
 *   npm run validate:legacy -- ./scripts/input/01_members-snapshot.csv
 *
 * NOTE: scripts/input/ is gitignored — NEVER commit real church member data!
 */
import fs from 'node:fs';
import path from 'node:path';

const MEMBER_CODE_REGEX = /^M(\d{2})(0[1-9]|1[0-2])-(\d{4})$/;
const VALID_NXLIFE_STATUS = new Set(['friends', 'family', 'kids', 'bye']);
const VALID_SEND_STATUS = new Set(['ncf', 'ncf-rtn', 'oth', 'oth-rtn']);

const inputPath = process.argv[2];
if (!inputPath) {
  console.log('Usage: npm run validate:legacy -- <path-to-01_members-snapshot.csv>');
  process.exit(0);
}

const resolved = path.resolve(inputPath);
if (!fs.existsSync(resolved)) {
  console.error(`File not found: ${resolved}`);
  process.exit(1);
}

const lines = fs
  .readFileSync(resolved, 'utf8')
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter(Boolean);

if (lines.length < 2) {
  console.error('CSV must contain a header row and at least one data row.');
  process.exit(1);
}

const header = lines[0].split(',').map((h) => h.trim().toLowerCase());
const findCol = (names) => header.findIndex((h) => names.includes(h));

const codeIdx = findCol(['m_id', 'member_code', 'code', 'id']);
const statusIdx = findCol(['nxlife_status', 'status']);
const sendIdx = findCol(['send_status']);
const sourceIdx = findCol(['source_code', 'source']);
const churchCodeIdx = findCol(['church_code']);
const careIdx = findCol(['current_care_id', 'care_id', 'care']);

const seen = new Set();
const maxSeqByYear = new Map();
let invalidCodes = 0;
let duplicates = 0;
let invalidStatus = 0;
let sendStatusWarnings = 0;
let invalidSendStatus = 0;
let missingSource = 0;
let pendingChurchCode = 0;
let missingCare = 0;

for (let i = 1; i < lines.length; i++) {
  const cols = lines[i].split(',').map((c) => c.trim());
  const code = codeIdx >= 0 ? (cols[codeIdx] ?? '').toUpperCase() : '';
  const statusRaw = statusIdx >= 0 ? (cols[statusIdx] ?? '').toLowerCase() : '';
  const sendRaw = sendIdx >= 0 ? (cols[sendIdx] ?? '').toLowerCase() : '';
  const sourceVal = sourceIdx >= 0 ? (cols[sourceIdx] ?? '') : '';
  const churchCodeVal = churchCodeIdx >= 0 ? (cols[churchCodeIdx] ?? '') : '';
  const careVal = careIdx >= 0 ? (cols[careIdx] ?? '') : '';

  const match = MEMBER_CODE_REGEX.exec(code);
  if (!match) {
    invalidCodes++;
  } else {
    const yearKey = `MEM_20${match[1]}`;
    const seq = Number(match[3]);
    if (seq > (maxSeqByYear.get(yearKey) ?? 0)) {
      maxSeqByYear.set(yearKey, seq);
    }
  }

  if (code) {
    if (seen.has(code)) duplicates++;
    seen.add(code);
  }

  if (statusIdx >= 0 && !VALID_NXLIFE_STATUS.has(statusRaw)) {
    invalidStatus++;
  }

  if (sendIdx >= 0 && sendRaw) {
    if (!VALID_SEND_STATUS.has(sendRaw)) {
      invalidSendStatus++;
    }
    if (statusRaw && statusRaw !== 'friends' && statusRaw !== 'bye') {
      sendStatusWarnings++;
    }
  }

  if (sourceIdx >= 0 && !sourceVal) missingSource++;
  if (churchCodeIdx >= 0 && churchCodeVal.startsWith('(')) pendingChurchCode++;
  if (careIdx >= 0 && !careVal) missingCare++;
}

console.log('=== Legacy 01_Members Dry-Run Report (BRD v1.0) ===');
console.log(`Total data rows      : ${lines.length - 1}`);
console.log(`Detected columns     : m_id=${codeIdx}, nxlife_status=${statusIdx}, send_status=${sendIdx}, source_code=${sourceIdx}, church_code=${churchCodeIdx}, current_care_id=${careIdx}`);
console.log(`Invalid M_ID codes   : ${invalidCodes}`);
console.log(`Duplicate M_ID codes : ${duplicates}`);
console.log(`Invalid NxLife_Status: ${invalidStatus}`);
console.log(`Invalid Send_Status  : ${invalidSendStatus}`);
console.log(`Send w/ non-Fri/Bye  : ${sendStatusWarnings} (verify SEND/RETURN vs NxLife_Status rule)`);
console.log(`Missing Source_Code  : ${missingSource}`);
console.log(`Pending Church_Code  : ${pendingChurchCode} (starts with '(')`);
console.log(`Missing Current_Care : ${missingCare} (default to CARE_UNASSIGNED)`);
console.log('Suggested 04_Sys_Sequences seed:');
for (const [key, value] of [...maxSeqByYear.entries()].sort()) {
  console.log(`  ${key} -> ${value}`);
}
