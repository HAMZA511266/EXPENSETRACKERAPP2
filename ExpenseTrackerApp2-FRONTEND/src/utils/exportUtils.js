import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

// Uses the MODERN expo-file-system API (File/Directory/Paths classes) —
// current as of Expo SDK 54+. The old function-style API
// (FileSystem.writeAsStringAsync etc.) throws at runtime on SDK 54+; if
// you're still on an older SDK, swap the File/Paths calls below for
// `import * as FileSystem from 'expo-file-system/legacy'` instead.

function csvEscape(value) {
  const str = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

// rows: array of plain objects. columns: [{key, label}] — label becomes the
// CSV header, key looks up the value on each row.
function buildCSV(rows, columns) {
  const header = columns.map(c => csvEscape(c.label)).join(',');
  const lines = rows.map(row => columns.map(c => csvEscape(row[c.key])).join(','));
  return [header, ...lines].join('\n');
}

async function shareFile(uri, mimeType, dialogTitle) {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("Sharing isn't available on this device");
  }
  await Sharing.shareAsync(uri, {mimeType, dialogTitle});
}

// Pure-JS base64 -> raw bytes decoder — deliberately not relying on
// `atob`/`Buffer`, since neither is reliably available in React Native's
// Hermes engine. Verified byte-for-byte against real binary data (not just
// text) before use here, since a PDF is binary, not a UTF-8 string.
function base64ToUint8Array(base64) {
  const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const cleaned = base64.replace(/[^A-Za-z0-9+/=]/g, '');
  const bytes = [];
  let buffer = 0, bits = 0;
  for (let i = 0; i < cleaned.length; i++) {
    const c = cleaned[i];
    if (c === '=') break;
    const idx = CHARS.indexOf(c);
    if (idx === -1) continue;
    buffer = (buffer << 6) | idx;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xFF);
    }
  }
  return new Uint8Array(bytes);
}

// Writes rows to a real CSV file (app cache dir) and opens the native share
// sheet so the user can save it, AirDrop it, email it, etc.
export async function exportAsCSV(rows, columns, filename) {
  const csvContent = buildCSV(rows, columns);
  const file = new File(Paths.cache, filename.endsWith('.csv') ? filename : `${filename}.csv`);
  if (file.exists) file.delete();
  file.create();
  file.write(csvContent);
  await shareFile(file.uri, 'text/csv', 'Export CSV');
  return file.uri;
}

// Renders HTML to a PDF and opens the share sheet.
//
// Earlier version copied expo-print's own output file into a File created
// via Paths.cache, using File.copy(). That throws "Missing 'READ' permission
// for accessing the file" — expo-print's URI comes from its own native
// module/FileProvider, and Android's permission grant for that URI doesn't
// carry over to a *different* native module (expo-file-system's File class)
// trying to read it independently later. No combination of these two
// modules' own APIs resolves that; it's a real cross-module interop gap,
// not a bug in how copy() was being called.
//
// The fix: skip file-to-file copying entirely. printToFileAsync can return
// the PDF's own bytes directly as base64 (no separate file read required),
// which we decode and write into a File this module created itself via
// Paths.cache — fully inside expo-file-system's own tracking from the start,
// same as exportAsCSV already does successfully.
export async function exportAsPDF(html, filename) {
  const {base64} = await Print.printToFileAsync({html, base64: true});
  const bytes = base64ToUint8Array(base64);

  const name = filename?.endsWith('.pdf') ? filename : `${filename || 'Export'}.pdf`;
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(bytes);

  await shareFile(file.uri, 'application/pdf', filename || 'Export PDF');
  return file.uri;
}

// ── Shared report HTML (used by exportAsPDF callers) ──────────────────────────
// A simple, consistent styled report — title, optional subtitle, a table.
// columns: [{key, label}], rows: array of plain objects, totals: optional
// [{label, value}] shown as a summary strip above the table.
export function buildReportHTML({title, subtitle, columns, rows, totals}) {
  const totalsHtml = totals?.length
    ? `<div class="totals">${totals.map(t => `
        <div class="totals-item">
          <div class="totals-label">${t.label}</div>
          <div class="totals-value">${t.value}</div>
        </div>`).join('')}</div>`
    : '';

  const tableRows = rows.map(row => `
    <tr>${columns.map(c => `<td>${row[c.key] ?? ''}</td>`).join('')}</tr>
  `).join('');

  return `
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #1A1412; padding: 32px; }
          h1 { font-size: 22px; margin-bottom: 4px; }
          .subtitle { color: #7A6055; font-size: 12px; margin-bottom: 20px; }
          .totals { display: flex; gap: 16px; margin-bottom: 24px; }
          .totals-item { border: 1px solid #E5E0DA; border-radius: 10px; padding: 10px 14px; }
          .totals-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: #7A6055; margin-bottom: 4px; }
          .totals-value { font-size: 16px; font-weight: 700; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th { text-align: left; padding: 8px 10px; background: #F3EFE9; font-size: 10px; text-transform: uppercase; letter-spacing: 0.4px; color: #7A6055; }
          td { padding: 8px 10px; border-bottom: 1px solid #F0ECE6; }
          tr:nth-child(even) td { background: #FAF8F5; }
          .footer { margin-top: 24px; font-size: 10px; color: #A69A8E; text-align: center; }
        </style>
      </head>
      <body>
        <h1>${title}</h1>
        ${subtitle ? `<div class="subtitle">${subtitle}</div>` : ''}
        ${totalsHtml}
        <table>
          <thead><tr>${columns.map(c => `<th>${c.label}</th>`).join('')}</tr></thead>
          <tbody>${tableRows}</tbody>
        </table>
        <div class="footer">Generated by SpendWise · ${new Date().toLocaleDateString()}</div>
      </body>
    </html>
  `;
}