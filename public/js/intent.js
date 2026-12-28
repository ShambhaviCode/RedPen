// What somebody wants, from what they typed or said. Plain rules, so it is instant, works without a model and is the same every time.
import { amounts, readNumber, digits } from './currency.js';

const HELLO = /^(?:h(?:i|ello|ey)+|yo|namaste|namaskar|vanakkam|good (?:morning|afternoon|evening)|thanks?(?: you)?|thank you|ok(?:ay)?|नमस्ते|नमस्कार|धन्यवाद|வணக்கம்|నమస్తే|ನಮಸ್ಕಾರ|নমস্কার|હેલો|hola|bonjour|hallo)(?=[\s!.,?]|$)[\s!.,]*(?:red pen|there|friend|how are you.*|कैसे हैं.*)?[\s!?.]*$/iu;
const ASKS = /[?？]|^\s*(?:what|why|how|which|when|who|where|can|could|should|is|are|do|does|did|will|would|if|tell|explain|calculate|work out|help|क्या|कितन|कैसे|क्यों|कौन|कब|என்ன|எப்படி|எவ்வளவு|ఎంత|ఎలా|কত|কেন|qué|cuánto|comment|combien|wie)(?=\s|$|\p{L})/iu;
const WORDS = {
  compare_bills: /\bcompare\b.*\b(?:bills?|orders?|carts?|invoices?|receipts?)\b|\b(?:two|2|both)\b.*\b(?:bills|orders|carts|invoices)\b.*\b(?:compare|cheaper|difference)\b/i,
  emi: /\bemis?\b|\binstal?lments?\b|\b(?:loan|mortgage)\b.*(?:\d|interest|month)|ईएमआई|लोन|ಸಾಲ|கடன்|రుణ|లోన్/iu,
  discount: /\b\d+(?:\.\d+)?\s*(?:%|percent)\s*(?:off|discount)|\bdiscount\b|\bsale price\b|छूट|தள்ளுபடி|తగ్గింపు/iu,
  tax: /\b(?:[cs]?gst|vat|sales tax|tax)\b.*\d|\d.*\b(?:[cs]?gst|vat|tax)\b|जीएसटी/iu,
  unit_price: /\bper (?:gram|kg|kilo|litre|liter|ml|piece|unit|100)\b|\b\d+(?:\.\d+)?\s*(?:g|gm|kg|ml|l|ltr|pcs|pieces)\b.*\b\d+(?:\.\d+)?\s*(?:g|gm|kg|ml|l|ltr|pcs|pieces)\b/i,
  debt: /\b(?:credit card|card|debt|owe)\b.*\b(?:interest|minimum|pay(?:ing)?|gone|clear)\b|\b\d.*\b(?:debt|owe)\b/i,
  subscription: /\bsubscriptions?\b|\b(?:a|per|every) (?:month|year|week)\b.*\b(?:year|annual|annually|month)\b|\brenew(?:s|al)?\b|सब्सक्रिप्शन/iu,
  plan: /\b(?:salary|payday|budget|emergency fund|savings? plan|plan my money|how much should i save)\b|सैलरी|वेतन|बजट|சம்பளம்|జీతం/iu,
};
const CHECK = /\b(?:check|look at|read|scan|review|verify|upload|add)\b.{0,24}\b(?:bill|invoice|receipt|statement|order)\b|बिल.{0,12}(?:देख|चेक|जाँच|जांच)|பில்.{0,12}பார்/iu;
const PAPER = /\b(?:sub ?total|grand total|total|amount (?:due|payable)|invoice|receipt|bill no|order (?:no|id|#)|qty|[csi]?gst|vat|tax|mrp|delivery fee|platform fee|convenience fee|service charge)\b|कुल|टोटल|மொத்தம்|మొత్తం|মোট|importe|summe|gesamt|totale/iu;

const PRICE = /(?:^|[\s:=₹$£€¥])\p{Nd}[\p{Nd},.]*\s*(?:\/-)?\s*$/u;
/** Is this the text of a bill? It needs prices on lines of their own, or several prices with the words a bill has. A question about a bill is not one. */
export function looksLikeBill(text) {
  const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean), priced = lines.filter((l) => /\p{L}/u.test(l) && PRICE.test(l)).length;
  if (priced >= 2) return true;
  if (/[?？]\s*$/.test(text)) return false;
  const sums = Math.max(amounts(text, 'INR').length, (text.match(/\p{Nd}[\p{Nd},.]*/gu) || []).length >= 3 ? 2 : 0), words = new Set((text.match(new RegExp(PAPER.source, 'giu')) || []).map((w) => w.toLowerCase())).size;
  if (priced >= 1 && words >= 1 && !ASKS.test(text)) return true;
  return sums >= 2 && words >= 2 && !ASKS.test(text);
}

const NOT_A_THING = /\b(?:i|we|my|our|you|your|he|she|they|it|at|in|on|to|by|from|for|of|was|were|am|is|are|a|per|every|and|or|than|off|percent)\b|[%?？\n]/i;
/** A capital to start with, unless the name brings its own: gym is Gym, and iPhone stays iPhone. */
const named = (s) => (/^\p{Ll}+(?!\p{L})/u.test(s) ? s[0].toUpperCase() + s.slice(1) : s);
/** "AI app 1,999" is a thing and what it costs, and nothing else. Which of the two it is, a plan or a purchase, only the person knows. */
export function nameAndPrice(text, home = 'INR') {
  const m = String(text ?? '').trim().match(/^(\p{L}[\p{L}\p{M}\p{N}'’&+.\- ]{1,48}?)[\s:=-]+((?:[₹$£€¥]|rs\.?|inr|usd|eur|gbp|aed|sgd|aud|cad)?\s*\p{Nd}[\p{Nd},.]*)\s*(?:\/-)?$/iu);
  if (!m || NOT_A_THING.test(m[1]) || ASKS.test(text) || PAPER.test(m[1])) return null;
  const { currency, amount } = amounts(m[2], home)[0] || { currency: home, amount: readNumber(m[2], digits(home)) };
  return amount >= 1 && (amounts(m[2], '?')[0] || amount >= 40) ? { name: named(m[1]), amount, currency } : null; // "Room 24" is not a price
}

const SUMS = ['emi', 'discount', 'tax', 'unit_price', 'debt'];
/** One of: empty, greeting, bill, check, compare_bills, emi, discount, tax, unit_price, debt, subscription, plan, priced, question, talk. */
export function intent(text) {
  const t = String(text ?? '').normalize('NFC').trim();
  if (!t) return 'empty';
  if (HELLO.test(t)) return 'greeting';
  if (looksLikeBill(t)) return 'bill';
  if (nameAndPrice(t)) return 'priced';
  if (WORDS.compare_bills.test(t)) return 'compare_bills';
  for (const k of SUMS) if (WORDS[k].test(t)) return k;
  if (CHECK.test(t)) return 'check';
  if (WORDS.subscription.test(t)) return 'subscription';
  if (WORDS.plan.test(t)) return 'plan';
  return ASKS.test(t) || /\p{Nd}/u.test(t) ? 'question' : 'talk';
}
/** Could there be a sum in it? Only these messages are read by the model that copies numbers out. */
export const mayBeSum = (text) => SUMS.includes(intent(text)) || /\p{Nd}/u.test(text);
