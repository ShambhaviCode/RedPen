// Every country with its currency, and every language the app can switch to. Shared by the page and the server.
const BY_CURRENCY = 'EUR:AD AT AX BE BG BL CY DE EE ES FI FR GF GP GR HR IE IT LT LU LV MC ME MF MQ MT NL PM PT RE SI SK SM VA XK YT|USD:AS BQ EC FM GU IO MH MP PR PW SV TC TL UM US VG VI ZW|GBP:GB GG IM JE|INR:IN|AED:AE|AFN:AF|XCD:AG AI DM GD KN LC MS VC|ALL:AL|AMD:AM|AOA:AO|ARS:AR|AUD:AU CC CX HM KI NF NR TV|AWG:AW|AZN:AZ|BAM:BA|BBD:BB|BDT:BD|XOF:BF BJ CI GW ML NE SN TG|BHD:BH|BIF:BI|BMD:BM|BND:BN|BOB:BO|BRL:BR|BSD:BS|BTN:BT|NOK:BV NO SJ|BWP:BW|BYN:BY|BZD:BZ|CAD:CA|CDF:CD|XAF:CF CG CM GA GQ TD|CHF:CH LI|NZD:CK NU NZ PN TK|CLP:CL|CNY:CN|COP:CO|CRC:CR|CUP:CU|CVE:CV|XCG:CW SX|CZK:CZ|DJF:DJ|DKK:DK FO GL|DOP:DO|DZD:DZ|EGP:EG|MAD:EH MA|ERN:ER|ETB:ET|FJD:FJ|FKP:FK GS|GEL:GE|GHS:GH|GIP:GI|GMD:GM|GNF:GN|GTQ:GT|GYD:GY|HKD:HK|HNL:HN|HTG:HT|HUF:HU|IDR:ID|ILS:IL PS|IQD:IQ|IRR:IR|ISK:IS|JMD:JM|JOD:JO|JPY:JP|KES:KE|KGS:KG|KHR:KH|KMF:KM|KPW:KP|KRW:KR|KWD:KW|KYD:KY|KZT:KZ|LAK:LA|LBP:LB|LKR:LK|LRD:LR|LSL:LS|LYD:LY|MDL:MD|MGA:MG|MKD:MK|MMK:MM|MNT:MN|MOP:MO|MRU:MR|MUR:MU|MVR:MV|MWK:MW|MXN:MX|MYR:MY|MZN:MZ|NAD:NA|XPF:NC PF WF|NGN:NG|NIO:NI|NPR:NP|OMR:OM|PAB:PA|PEN:PE|PGK:PG|PHP:PH|PKR:PK|PLN:PL|PYG:PY|QAR:QA|RON:RO|RSD:RS|RUB:RU|RWF:RW|SAR:SA|SBD:SB|SCR:SC|SDG:SD|SEK:SE|SGD:SG|SHP:SH|SLE:SL|SOS:SO|SRD:SR|SSP:SS|STN:ST|SYP:SY|SZL:SZ|THB:TH|TJS:TJ|TMT:TM|TND:TN|TOP:TO|TRY:TR|TTD:TT|TWD:TW|TZS:TZ|UAH:UA|UGX:UG|UYU:UY|UZS:UZ|VES:VE|VND:VN|VUV:VU|WST:WS|YER:YE|ZAR:ZA|ZMW:ZM';
const CURRENCY = Object.fromEntries(BY_CURRENCY.split('|').flatMap((g) => { const [c, list] = g.split(':'); return list.split(' ').map((k) => [k, c]); }));
export const ALL_COUNTRIES = Object.keys(CURRENCY).sort();
export const currencyOf = (country) => CURRENCY[country] || 'USD';
const regions = new Intl.DisplayNames('en', { type: 'region' });
export const countryName = (c) => (CURRENCY[c] ? regions.of(c) : 'Another country');

// Sarvam's own languages first, then the rest of the world.
export const INDIAN = 'hi bn ta te mr gu kn ml pa od ur as ne kok mai sa sd ks doi brx mni sat'.split(' ');
export const LANGUAGES = ['en', ...INDIAN, ...'es pt fr de it nl pl ro cs sk hu el bg hr sr bs sl uk ru sv da no fi is et lv lt ga cy ca eu gl mt sq mk tr az kk ky uz tk ka hy he ar fa ps ku si dv my th lo km vi id ms fil jv ja ko zh zh-TW mn sw am so ha yo ig zu xh af rw'.split(' ')];
// Written out in full, because many phones only know the names of the bigger languages and would show "or" for Odia.
const SPELT = Object.fromEntries([
  'en|English|English~hi|Hindi|हिन्दी~bn|Bangla|বাংলা~ta|Tamil|தமிழ்~te|Telugu|తెలుగు~mr|Marathi|मराठी~gu|Gujarati|ગુજરાતી~kn|Kannada|ಕನ್ನಡ~ml|Malayalam|മലയാളം~pa|Punjabi|ਪੰਜਾਬੀ~od|Odia|ଓଡ଼ିଆ~ur|Urdu|اردو',
  'as|Assamese|অসমীয়া~ne|Nepali|नेपाली~kok|Konkani|कोंकणी~mai|Maithili|मैथिली~sa|Sanskrit|संस्कृतम्~sd|Sindhi|سنڌي~ks|Kashmiri|کٲشُر~doi|Dogri|डोगरी~brx|Bodo|बड़ो~mni|Manipuri|মৈতৈলোন্~sat|Santali|ᱥᱟᱱᱛᱟᱲᱤ',
  'es|Spanish|Español~pt|Portuguese|Português~fr|French|Français~de|German|Deutsch~it|Italian|Italiano~nl|Dutch|Nederlands~pl|Polish|Polski~ro|Romanian|Română~cs|Czech|Čeština~sk|Slovak|Slovenčina',
  'hu|Hungarian|Magyar~el|Greek|Ελληνικά~bg|Bulgarian|Български~hr|Croatian|Hrvatski~sr|Serbian|Српски~bs|Bosnian|Bosanski~sl|Slovenian|Slovenščina~uk|Ukrainian|Українська~ru|Russian|Русский~sv|Swedish|Svenska',
  'da|Danish|Dansk~no|Norwegian|Norsk~fi|Finnish|Suomi~is|Icelandic|Íslenska~et|Estonian|Eesti~lv|Latvian|Latviešu~lt|Lithuanian|Lietuvių~ga|Irish|Gaeilge~cy|Welsh|Cymraeg~ca|Catalan|Català~eu|Basque|Euskara',
  'gl|Galician|Galego~mt|Maltese|Malti~sq|Albanian|Shqip~mk|Macedonian|Македонски~tr|Turkish|Türkçe~az|Azerbaijani|Azərbaycan~kk|Kazakh|Қазақша~ky|Kyrgyz|Кыргызча~uz|Uzbek|O‘zbek~tk|Turkmen|Türkmençe',
  'ka|Georgian|ქართული~hy|Armenian|Հայերեն~he|Hebrew|עברית~ar|Arabic|العربية~fa|Persian|فارسی~ps|Pashto|پښتو~ku|Kurdish|Kurdî~si|Sinhala|සිංහල~dv|Divehi|ދިވެހި~my|Burmese|မြန်မာ~th|Thai|ไทย~lo|Lao|ລາວ',
  'km|Khmer|ខ្មែរ~vi|Vietnamese|Tiếng Việt~id|Indonesian|Bahasa Indonesia~ms|Malay|Bahasa Melayu~fil|Filipino|Filipino~jv|Javanese|Basa Jawa~ja|Japanese|日本語~ko|Korean|한국어~zh|Simplified Chinese|简体中文',
  'zh-TW|Traditional Chinese|繁體中文~mn|Mongolian|Монгол~sw|Swahili|Kiswahili~am|Amharic|አማርኛ~so|Somali|Soomaali~ha|Hausa|Hausa~yo|Yoruba|Èdè Yorùbá~ig|Igbo|Igbo~zu|Zulu|IsiZulu~xh|Xhosa|IsiXhosa',
  'af|Afrikaans|Afrikaans~rw|Kinyarwanda|Ikinyarwanda',
].flatMap((r) => r.split('~')).map((r) => { const [code, english, own] = r.split('|'); return [code, { english, own }]; }));
export const languageName = (code) => SPELT[code]?.english || code;
export const ownName = (code) => SPELT[code]?.own || code;
export const isRtl = (code) => ['ar', 'ur', 'he', 'fa', 'ps', 'ku', 'sd', 'ks', 'dv'].includes(code);
/** Many laptops in India are set to US English, so the clock is asked first: India's time zone belongs to India alone. */
export const homeCountry = (tag, zone) => (/^Asia\/(?:Kolkata|Calcutta)$/.test(zone || '') ? 'IN' : new Intl.Locale(tag || 'en').maximize().region);
/** The language most people speak in a country, if the app has it. */
export function usualLanguage(country) {
  try {
    const m = new Intl.Locale(`und-${country}`).maximize(), l = m.language === 'nb' || m.language === 'nn' ? 'no' : m.language === 'zh' && m.script === 'Hant' ? 'zh-TW' : m.language === 'or' ? 'od' : m.language;
    return LANGUAGES.includes(l) ? l : 'en';
  } catch { return 'en'; }
}
