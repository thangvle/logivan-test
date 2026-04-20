import { readFile, writeFile } from 'fs/promises';
import { matchInvoices } from './matcher';
import type { DataStructure } from './types';

const data: DataStructure = JSON.parse(await readFile('Sept 1 2025.json', 'utf-8'));
const matches = matchInvoices(data.data.vat_invoices, data.data.deliveries);

console.log(`\nMatched: ${matches.length} / ${data.data.vat_invoices.length} invoices`);
console.log(`Average confidence: ${Math.round(matches.reduce((s, m) => s + m.confidence, 0) / matches.length)}%\n`);

matches.forEach((m, i) => {
  const inv = data.data.vat_invoices.find(v => v.id === m.invoiceId);
  console.log(`${i + 1}. ${inv?.invoice_identifier} → Delivery ${m.deliveryId} (${m.confidence}%)`);
  console.log(`   ${m.matchedBy.join(', ')}`);
});

await writeFile('matches.json', JSON.stringify(matches, null, 2));
console.log('\n✓ Saved to matches.json');

