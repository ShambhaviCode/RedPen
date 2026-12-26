// A formal complaint, put together from the bill itself. Nothing is guessed: what the bill doesn't show stays a gap for the person to fill in.
import { money, roundTo, digits } from './currency.js';
import { toAsk, taxOnTop } from './check.js';

/** The letter as pieces. raw pieces are names and dates that must never be translated. */
export function letter(bill, flags) {
  const open = flags.filter((f) => f.amount > 0 && !f.fine), cur = bill.currency, cash = (n) => money(n, cur), sum = roundTo(toAsk(open) + taxOnTop(open), digits(cur)), sure = open.filter((f) => f.grade === 'sum');
  const p = [{ label: 'To', raw: bill.shop }, { label: 'Bill date', raw: bill.date || '[date on the bill]' }, { label: 'Bill or order number', raw: '[number on the bill]' }];
  if (bill.total !== null) p.push({ label: 'Bill total', raw: cash(bill.total) });
  p.push({ gap: true }, { text: 'Please check this bill. I went through it line by line and have questions about the points below.' }, { gap: true });
  open.forEach((f, i) => {
    p.push({ text: `${i + 1}. ${f.ask}` });
    if (f.expected !== null) p.push({ text: `Charged ${cash(f.charged)}. By the numbers printed on the bill, it should be ${cash(f.expected)}.` });
  });
  p.push({ gap: true });
  if (sure.length) p.push({ text: 'The sums above can be checked from the bill itself.' });
  p.push({ text: `If you agree, please send me a corrected bill and refund ${cash(sum)}. If you don’t agree with a point, please tell me why in writing.` }, { text: 'I’ve kept a copy of the bill and can send it to you.' }, { gap: true }, { label: 'Name', raw: '[your name]' }, { label: 'Phone or email', raw: '[how to reach you]' });
  return p;
}
/** The letter as plain text. say turns one line into the reader's language. */
export async function letterText(bill, flags, say = (s) => s) {
  const lines = await Promise.all(letter(bill, flags).map(async (x) => (x.gap ? '' : x.label ? `${await say(x.label)}: ${x.raw}` : say(x.text))));
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
/** Where a complaint can go next, if the seller doesn't answer. Only places with an official page. checked is when that page was last read. */
export const NEXT = { IN: { who: 'National Consumer Helpline, 1915', what: 'It is free and takes complaints by phone, WhatsApp and online.', url: 'https://consumerhelpline.gov.in', checked: '2026-12-26' } };

/** The findings as text to copy, with every number that supports them. */
export const findingsText = (bill, flags) => [`${bill.shop}${bill.total !== null ? `, total ${money(bill.total, bill.currency)}` : ''}`, ...flags.map((f) => `- ${f.title}. ${f.why}${f.expected !== null ? ` Charged ${money(f.charged, bill.currency)}, should be ${money(f.expected, bill.currency)}, difference ${money(f.amount, bill.currency)}.` : ''}`)].join('\n');
