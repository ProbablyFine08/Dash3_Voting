import fs from 'node:fs';
import crypto from 'node:crypto';

const [section, inputFile = 'students.csv'] = process.argv.slice(2);
if (!section) {
  console.error('Usage: node scripts/make-roster.mjs "SECTION-NAME" [students.csv]');
  process.exit(1);
}

// No 0/O/1/I/L, so codes are easy to read and type
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const makeCode = () =>
  Array.from({ length: 8 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');

const lines = fs.readFileSync(inputFile, 'utf8')
  .split(/\r?\n/).map(l => l.trim()).filter(Boolean);

const seen = new Set();
const rows = [];
const problems = [];

lines.forEach((line, i) => {
  const m = line.match(/\b\d{9}\b/);
  if (!m) {
    if (i === 0) return;                       // header row
    problems.push(`Line ${i + 1}: no 9-digit number -> ${line}`);
    return;
  }
  const sn = m[0];
  if (seen.has(sn)) {
    problems.push(`Line ${i + 1}: duplicate ${sn}`);
    return;
  }
  seen.add(sn);
  const name = line.replace(sn, '').replace(/[",]/g, ' ').replace(/\s+/g, ' ').trim();
  rows.push({ name, sn, code: makeCode() });
});

const q = s => `"${s.replace(/"/g, '""')}"`;

// For Supabase import (matches the roster table's columns)
fs.writeFileSync(
  'roster.csv',
  'student_number,section,claim_code\n' +
    rows.map(r => `${r.sn},${q(section)},${r.code}`).join('\n') + '\n'
);

// For you to hand out privately
fs.writeFileSync(
  'claim-codes.csv',
  'name,student_number,claim_code\n' +
    rows.map(r => `${q(r.name)},${r.sn},${r.code}`).join('\n') + '\n'
);

console.log(`Wrote ${rows.length} students to roster.csv and claim-codes.csv`);
if (problems.length) console.warn('\nCheck these lines:\n' + problems.join('\n'));