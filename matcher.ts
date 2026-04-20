import type { Delivery, VATInvoice } from './types';

export interface MatchResult {
  deliveryId: number;
  invoiceId: number;
  confidence: number;
  matchedBy: string[];
}

const WEIGHTS = { dropoff: 0.4, pickup: 0.2, date: 0.15, truck: 0.15, company: 0.05, weight: 0.05 };
const normalize = (s: string) => s.replace(/[\s.\-]/g, '').toUpperCase();
const normalizeName = (s: string) => s.toLowerCase().replace(/[^\w]/g, '');

function parseInvoiceDate(dateStr: string): Date | null {
  try {
    // Try DD/MM/YYYY format first
    if (dateStr.includes('/')) {
      const [d, m, y] = dateStr.split('/').map(Number);
      return new Date(y, m - 1, d);
    }
    // Try M/D/YYYY H:MM:SS format (Release Date)
    return new Date(dateStr);
  } catch {
    return null;
  }
}

function matchDates(invoice: VATInvoice, delivery: Delivery): boolean {
  const invoiceDate = parseInvoiceDate(invoice.metadata['(Date)']);
  const releaseDate = parseInvoiceDate(invoice.metadata['Release Date']);
  const pickupDate = new Date(delivery.pickup_date);
  const dropoffDate = new Date(delivery.dropoff_date);

  const tolerance = 2 * 86400000; // 2 days in ms

  // Check if invoice date or release date matches pickup or dropoff date
  for (const invDate of [invoiceDate, releaseDate]) {
    if (!invDate) continue;
    for (const delDate of [pickupDate, dropoffDate]) {
      if (Math.abs(invDate.getTime() - delDate.getTime()) <= tolerance) {
        return true;
      }
    }
  }

  return false;
}

function calculateMatch(invoice: VATInvoice, delivery: Delivery): MatchResult {
  const matched: string[] = [];
  let score = 0;

  if (invoice.dropoff_location_id === delivery.dropoff_location_id) {
    score += WEIGHTS.dropoff * 100;
    matched.push('dropoff_location');
  }

  if (invoice.location_id === delivery.pickup_location_id) {
    score += WEIGHTS.pickup * 100;
    matched.push('pickup_location');
  }

  if (matchDates(invoice, delivery)) {
    score += WEIGHTS.date * 100;
    matched.push('date');
  }

  const plate = normalize(invoice.truck_plate || '');
  const shipNo = normalize(invoice.metadata['(Ship No.; Truck No.)'] || '');
  if (plate && (plate === shipNo || shipNo.includes(plate))) {
    score += WEIGHTS.truck * 100;
    matched.push('truck_plate');
  }

  const invName = normalizeName(invoice.metadata["(Customer's name)"] || '');
  const delName = normalizeName(delivery.broker_company.name || '');
  if (invName && delName && (invName.includes(delName) || delName.includes(invName))) {
    score += WEIGHTS.company * 100;
    matched.push('company');
  }

  const invWeight = invoice.sku_data.net_weight;
  const delWeight = delivery.weight_unit === 'kg' ? delivery.weight / 1000 : delivery.weight;
  if (invWeight && delWeight && Math.abs(invWeight - delWeight) <= delWeight * 0.1) {
    score += WEIGHTS.weight * 100;
    matched.push('weight');
  }

  return { deliveryId: delivery.id, invoiceId: invoice.id, confidence: Math.round(score), matchedBy: matched };
}

export function matchInvoices(invoices: VATInvoice[], deliveries: Delivery[]): MatchResult[] {
  const matches: MatchResult[] = [];
  const used = new Set<number>();

  const allMatches = invoices.flatMap(inv =>
    deliveries.map(del => calculateMatch(inv, del)).filter(m => m.confidence >= 50)
  ).sort((a, b) => b.confidence - a.confidence);

  for (const match of allMatches) {
    if (!used.has(match.deliveryId) && !matches.find(m => m.invoiceId === match.invoiceId)) {
      matches.push(match);
      used.add(match.deliveryId);
    }
  }

  return matches;
}
