// A page of tricky lines from real kinds of bills, so anyone can hear how Red Pen says them. A link such as hear.html#2 points at one line.
export const LINES = [
  ['en', 'A price in pounds', '<confused>Was the £9.90 booking fee in the price I first saw?'],
  ['en', 'Rupees and paise, and a laugh', '<happy>Good news! [LAUGH] Your ₹1,071.15 is coming back.'],
  ['en', 'A date and a shop’s name', 'This is Shambhavi. My bill from Banyan Grocers is dated 22/12/2026.'],
  ['hi', 'Hindi with English words', '<confused>₹99 की Saver membership मैंने नहीं चुनी। [SIGH] कृपया इसे हटा दीजिए।'],
  ['kn', 'Kannada with two amounts', '<confused>ನನ್ನ ಬಿಲ್‌ನಲ್ಲಿ ₹1,195.64 ಇದೆ, ಆದರೆ ₹1,177.64 ಇರಬೇಕು.'],
  ['ta', 'Tamil with an English fee', '₹14.90 platform fee முதலில் காட்டிய விலையில் இருந்ததா?'],
  ['en', 'A whisper', '<whisper>Look at line four. The same seats are on there twice.'],
];
/** What is printed: the words without the stage directions. */
export const shown = (line) => line.replace(/<\/?[a-z]+>|\[[A-Z]+\]/g, '').replace(/\s+([,.!?।])/g, '$1').replace(/\s+/g, ' ').trim();

const list = globalThis.document?.getElementById('lines');
let playing = null;
const make = (tag, props, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids); return el; };

list?.append(...LINES.map(([language, about, text], i) => {
  const button = make('button', { type: 'button', className: 'plate white', textContent: 'Play' });
  let audio = null;
  button.setAttribute('aria-label', `Play line ${i + 1}: ${about}`);
  button.onclick = async () => {
    playing?.pause();
    if (!audio) {
      button.disabled = true;
      button.textContent = 'Wait';
      try {
        const res = await fetch('api/speak', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ language, text }) }), data = await res.json();
        if (!data.audio) throw new Error();
        audio = new Audio(`data:audio/mpeg;base64,${data.audio}`);
      } catch { button.textContent = 'Try again'; button.disabled = false; return; }
      button.disabled = false;
      button.textContent = 'Play';
    }
    playing = audio;
    audio.currentTime = 0;
    audio.play().catch(() => {});
  };
  return make('li', { id: String(i + 1) }, make('p', { lang: language, textContent: shown(text) }), make('small', { textContent: `${i + 1}. ${about}` }), button);
}));
if (list && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'center' });
