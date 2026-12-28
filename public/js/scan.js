// Reads a pasted bill in plain code, on the device. Used in the demo, and when Sarvam can't be reached.
import { amounts, digits, readNumber, CURRENCIES } from './currency.js';
import { currencyOf } from './world.js';

const TOTAL = /\b(?:grand total|total|amount (?:due|payable|paid|to pay)|to pay|you pay|net payable|balance due|bill amount|totale|summe|gesamt(?:betrag)?|importe)\b|à payer|a pagar|合計|总计|總計|कुल|एकूण|মোট|மொத்தம்|మొత్తం|ಒಟ್ಟು|ആകെ|કુલ|ਕੁੱਲ/i;
const SUBTOTAL = /\bsub[\s-]?tota(?:l|le|al)\b|\bitems? total\b|\bcart (?:value|total)\b|\bzwischensumme\b|\bsous[\s-]?total\b|小計|小计|उप[\s-]?(?:योग|कुल|बेरीज)|सब[\s-]?टोटल|উপ[\s-]?মোট|সাব[\s-]?টোটাল|கூட்டுத்தொகை|துணை மொத்தம்|ఉప[\s-]?మొత్తం|సబ్[\s-]?టోటల్|ಉಪ[\s-]?(?:ಒಟ್ಟು|ಮೊತ್ತ)|ഉപ[\s-]?(?:ആകെ|മൊത്തം)|પેટા[\s-]?(?:સરવાળો|કુલ)|ਉਪ[\s-]?(?:ਜੋੜ|ਕੁੱਲ)/i;
// The same words as they are printed on bills in Indian languages. \b does not work in these scripts.
const TAXED = /जी\s?एस\s?टी|टैक्स|জিএসটি|ট্যাক্স|ஜி\s?எஸ்\s?டி|வரி|జీ\s?ఎస్\s?టీ|పన్ను|ಜಿಎಸ್\u200c?ಟಿ|ತೆರಿಗೆ|ജി\s?എസ്\s?ടി|നികുതി|જીએસટી|ટેક્સ|ਜੀਐਸਟੀ|ਟੈਕਸ|ଜିଏସଟି/;
const CUT = /छूट|डिस्काउंट|ছাড়|ছাড়|தள்ளுபடி|తగ్గింపు|ರಿಯಾಯಿತಿ|കിഴിവ്|છૂટ|વળતર|ਛੋਟ|ରିହାତି/;
const EXTRA = /डिलीवरी|डिलिवरी|पैकिंग|सेवा शुल्क|সার্ভিস চার্জ|ডেলিভারি|প্যাকিং|டெலிவரி|பேக்கிங்|சேவைக்? கட்டணம்|డెలివరీ|ప్యాకింగ్|సర్వీస్ ఛార్జీ|ಡೆಲಿವರಿ|ಪ್ಯಾಕಿಂಗ್|ಸೇವಾ ಶುಲ್ಕ|ഡെലിവറി|പാക്കിംഗ്|സർവീസ് ചാർജ്|ડિલિવરી|પેકિંગ|સર્વિસ ચાર્જ|ਡਿਲੀਵਰੀ|ਪੈਕਿੰਗ/;
const CHARGE = /\b(?:fees?|charges?|tax(?:es)?|[csiu]?gst|vat|cess|hst|pst|delivery|shipping|tip|gratuity|service|discount|coupon|promo|offer|voucher|donation|insurance|protection|membership|warranty|packag\w*|packing|round(?:ing|ed)?(?: off)?|surcharge|carry bag|tva|iva|mwst|servicio|propina|livraison|entrega|versand|remise|rabatt|sconto|descuento|desconto)\b/i;
const LESS = /\b(?:discount|coupon|promo|offer|voucher|saved|you save|remise|rabatt|sconto|descuento|desconto)\b/i;
const SKIP = /\b(?:order (?:id|no|number)|invoice|bill no|receipt no|gstin|phone|tel|mobile|table|cashier|token|otp|pin ?code|card ending|ref(?:erence)?|upi)\b|\d{1,2}:\d{2}/i;
const DATE = /\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?\s+\d{4}\b|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4}\b/i;
const HOME = { INR: 'IN', GBP: 'GB', USD: 'US', EUR: 'IE', MXN: 'MX', BRL: 'BR', AUD: 'AU', CAD: 'CA', JPY: 'JP', AED: 'AE', SGD: 'SG' };
const KINDS = [['tickets', /\b(?:(?:e-?)?tickets?|concert|gig|cinema|movie|seats?)\b/i], ['lodging', /\b(?:hotel|nights?|resort|hostel|room)\b/i], ['food', /\b(?:restaurant|cafe|kitchen|delivery|dine|meal)\b/i], ['subscription', /\b(?:subscription|monthly plan|annual plan)\b/i]];
const NUMBER = '\\d(?:[\\d.,\'’\\u00a0]*\\d)?', SIGN = `(?:(?<!\\p{L})(?:${CURRENCIES.join('|')}|R[sS]\\.?|R\\$|RM|kr\\.?)\\s?|[^\\p{L}\\p{M}\\p{N}\\s.,()+=*×%-]\\s?)?`;

/** Is this line a sum of the others? 'subtotal', 'total' or ''. */
export const sumLine = (name) => (SUBTOTAL.test(name) ? 'subtotal' : TOTAL.test(name) && !isCharge(name) ? 'total' : '');
const isCharge = (name) => CHARGE.test(name) || TAXED.test(name) || CUT.test(name) || EXTRA.test(name);
const COLUMNS = new RegExp(`\\s(${NUMBER})\\s+${SIGN}(${NUMBER})$`, 'u'), EACH = new RegExp(`\\s(@?)\\s*${SIGN}(${NUMBER})$`, 'u'), COUNTED = /^(\d{1,3})\s*[x×*]?\s+(?=\p{L})/iu;

/**
 * A count and a price printed in columns: "Lemon rice 2 95 190" or "2 x Lemon rice 95 190".
 * fits says whether they multiply to the amount. When they don't, that is either a wrong sum or a name with numbers in it.
 */
function columns(name, amount, num) {
  const front = name.match(COUNTED), m = front ? name.slice(front[0].length).match(EACH) : name.match(COLUMNS);
  if (!m) return null;
  let qty = front ? Number(front[1]) : num(m[1]), rate = num(m[2]);
  if (!front && qty > rate) [qty, rate] = [rate, qty];
  if (!(qty > 0) || qty > 999 || !(rate > 0)) return null;
  const rest = front ? name.slice(front[0].length) : name, ratio = amount / (qty * rate);
  return { qty, rate, name: rest.slice(0, m.index), fits: Math.abs(qty * rate - amount) < 0.02, near: Number.isInteger(qty) && ratio > 1 / 3 && ratio < 3, at: front && m[1] === '@' };
}

/** Text to a bill, or null when there are no priced lines in it. */
export function scan(text, country) {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/[|\t]+/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
  const home = currencyOf(country), seen = amounts(text, home), votes = {};
  for (const a of seen) votes[a.currency] = (votes[a.currency] || 0) + 1;
  const currency = Object.entries(votes).sort((a, b) => b[1] - a[1])[0]?.[0] || home, d = digits(currency), num = (v) => readNumber(v, d);
  const bill = { shop: '', date: '', country: currency === home ? country : HOME[currency] || '', currency, online: /\b(?:order|delivery|checkout|booking|e-?ticket|platform fee|app)\b|https?:|www\./i.test(text), kind: KINDS.find(([, re]) => re.test(text))?.[0] || 'other', items: [], charges: [], subtotal: null, total: null };
  const last = new RegExp(`^(.*?)[\\s:=.-]*([-−(]?)\\s*${SIGN}([-−]?)(${NUMBER})\\s*(?:/-|\\)|${CURRENCIES.join('|')}|kr|zł|Kč|[^\\p{L}\\p{M}\\p{N}\\s%])?$`, 'u');

  // One line that multiplies out shows that the bill is laid out in columns.
  const inColumns = lines.some((line) => { const m = line.match(last); return m && !SUBTOTAL.test(m[1]) && !TOTAL.test(m[1]) && !isCharge(m[1]) && columns(m[1], num(m[4]), num)?.fits; });

  for (const line of lines) {
    const date = line.match(DATE);
    if (date) { // "Tiffin Rocket, order 24 Dec 2026" names the shop too
      bill.date ||= date[0];
      const before = line.slice(0, date.index).replace(/(?:[\s,:|#-]|\b(?:order(?:ed)?|invoice|bill|receipt|date|on|placed)\b)+$/i, '').trim();
      if (/\p{L}{2}/u.test(before)) bill.shop ||= before.slice(0, 60);
      continue;
    }
    const m = SKIP.test(line) && !TOTAL.test(line) ? null : line.match(last), amount = m ? num(m[4]) : null;
    let name = m?.[1] || '';
    if (amount === null || !/\p{L}/u.test(name) || (/^\d{7,}$/.test(m[4]))) { if (!bill.shop && /\p{L}{2}/u.test(line) && !m) bill.shop = (line.match(/\b(?:order|bill|receipt) (?:from|with|at) (.+?)(?= is\b| has\b| was\b|[!.,]|$)/i)?.[1] || line).slice(0, 60); continue; }
    const less = Boolean(m[2] || m[3]);
    if (SUBTOTAL.test(name)) { bill.subtotal = amount; continue; }
    if (TOTAL.test(name) && !isCharge(name)) { bill.total = amount; continue; }
    if (isCharge(name)) {
      const percent = name.match(/(\d+(?:[.,]\d+)?)\s*%/);
      name = name.replace(/[\s(@]*\d+(?:[.,]\d+)?\s*%\s*\)?/, '').trim();
      bill.charges.push({ name: name.slice(0, 60) || 'Charge', percent: percent ? Number(percent[1].replace(',', '.')) : null, amount: less || LESS.test(name) || CUT.test(name) ? -amount : amount });
      continue;
    }
    // "2 x 79", "79 x 2" beside the name, or a count in front of it.
    let qty = null, rate = null;
    const pair = name.match(new RegExp(`\\(?${SIGN}(${NUMBER})\\s*[xX×*@]\\s*${SIGN}(${NUMBER})\\)?\\s*$`, 'u')), front = name.match(COUNTED), cols = pair ? null : columns(name, amount, num), back = name.match(/\s[x×*]\s?(\d{1,3})$/i);
    if (pair) {
      const a = num(pair[1]), b = num(pair[2]);
      [qty, rate] = Number.isInteger(a) && (a <= b || !Number.isInteger(b)) ? [a, b] : [b, a];
      name = name.slice(0, pair.index);
    } else if (cols && (cols.fits || (cols.near && (cols.at || inColumns)))) { ({ qty, rate, name } = cols); } else if (front) { qty = Number(front[1]); name = name.slice(front[0].length); } else if (back) { qty = Number(back[1]); name = name.slice(0, back.index); }
    name = name.replace(/[\s:=,.(-]+$/, '').trim();
    if (/\p{L}/u.test(name)) bill.items.push({ name: name.slice(0, 80), qty, rate, mrp: null, amount: less ? -amount : amount });
  }
  if (!bill.items.length) return null;
  bill.shop ||= 'Your bill';
  return bill;
}
