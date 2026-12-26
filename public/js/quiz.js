// The money test and the "catch the extra" bills: questions, rounds and scoring in plain code, shared by the page, the server and the tests.

export const TOPICS = { spend: 'Spending', save: 'Saving', borrow: 'Borrowing', safe: 'Staying safe' };
const T = Object.keys(TOPICS);
export const FULL = 16; // two questions on each of the four topics, two points each

/** Who the test is for. The first word of each question's id says which of these it belongs to. */
export const PEOPLE = { school: 'At school', college: 'In college', job: 'In a job', business: 'I run a business', gig: 'Daily or gig work', home: 'I run the home', retired: 'Retired' };

// Answers go from best to worst: 2 points, 1 point, none. The page shuffles them.
const q = (t, ask, best, fair, poor, why) => ({ t, ask, a: [best, fair, poor], why });
export const BANK = {
  school: [
    q('spend', 'You get pocket money for the week. On Monday you see a game that costs all of it.', 'Wait till Sunday and see if I still want it', 'Buy it and spend nothing else all week', 'Buy it and ask for more money', 'Waiting costs nothing. If you still want it on Sunday, buy it and enjoy it.'),
    q('save', 'You want a football that costs more than you have.', 'Put a little aside every week', 'Wait for my birthday', 'Borrow from a friend', 'Small amounts add up, and you’ll look after something you saved for.'),
    q('borrow', 'A friend paid for your lunch last week.', 'Pay it back today, before they ask', 'Pay it back when they ask', 'Forget it, it was a small amount', 'Pay back quickly and people will trust you the next time.'),
    q('safe', 'Someone in an online game offers free coins for a code from your parent’s phone.', 'Say no and tell my parents', 'Ignore the message', 'Send it, it’s only a few numbers', 'That code can open a bank account. Ignoring it is safe too, but a grown-up should know.'),
  ],
  college: [
    q('spend', 'Your friends plan a trip you can’t afford this month.', 'Tell them my limit and suggest something cheaper', 'Say I’m busy that weekend', 'Go, and sort out the money later', 'Friends can plan around a limit, but only if they know it.'),
    q('save', 'You get your first pay from an internship.', 'Save a part first, then spend', 'Spend what I need and save what’s left', 'Treat everyone, it’s my first pay', 'There’s rarely anything left at the end. Saving first makes it happen.'),
    q('borrow', 'An app offers you a loan in two minutes.', 'Check who lends it and the total I’d pay back', 'Take a very small one to try', 'Take it, I can pay it next month', 'Fast loans can carry fees you only notice later.'),
    q('safe', 'A job offer asks for a small registration fee before the interview.', 'Don’t pay, and look the company up myself', 'Ask them for proof', 'Pay it, it’s a small amount', 'Real employers pay you. They don’t charge you to apply.'),
  ],
  job: [
    q('spend', 'The sale ends tonight, and the jacket in your cart is half price.', 'Leave it till tomorrow and see if I miss it', 'Buy it if I can return it', 'Buy it, half price is a saving', 'If you didn’t plan to buy it, skipping it saves the whole price.'),
    q('save', 'Your salary arrives today.', 'Move my savings out first', 'Pay the bills, then save what’s left', 'Enjoy this week and save next month', 'Money you move on the first day can’t be spent by accident.'),
    q('borrow', 'Your credit card bill shows a total and a much smaller minimum.', 'Pay the full total', 'Pay as much as I can above the minimum', 'Pay the minimum, that’s what it’s for', 'Paying the minimum avoids a late fee, but interest keeps running on the rest.'),
    q('safe', 'A caller says your card will be blocked today unless you read out a code.', 'Hang up and call the number on my card', 'Ask them to call back later', 'Read it out so the card keeps working', 'Your bank never needs that code from you. The hurry is the trick.'),
  ],
  business: [
    q('spend', 'A supplier offers a big discount if you buy three months of stock today.', 'Check how much I really sell first', 'Take a smaller order just in case', 'Take it all, a discount is profit', 'Stock you can’t sell is money sitting on a shelf.'),
    q('save', 'This was your best month ever.', 'Set money aside for tax and slow months', 'Put it all back into the business', 'Buy something nice, I’ve earned it', 'Good months pay for slow ones, and the tax is coming either way.'),
    q('borrow', 'You need a loan for new equipment.', 'Compare the total cost from a few lenders', 'Go to the bank I already use', 'Take the one that pays out fastest', 'Two loans with the same monthly payment can cost very different amounts in total.'),
    q('safe', 'A customer shows you a screenshot of the payment and wants the goods.', 'Check that the money is in my account', 'Hand it over and note their number', 'Hand it over, the screenshot looks right', 'Anyone can make a screenshot. Only your own account shows that you were paid.'),
  ],
  gig: [
    q('spend', 'It was a good day, and you earned more than usual.', 'Keep the extra for a day with no work', 'Spend half and keep half', 'Spend it, tomorrow will be good too', 'When income goes up and down, good days pay for the quiet ones.'),
    q('save', 'Your income changes every week.', 'Save a small share of whatever comes in', 'Save only in good weeks', 'Start when my income is steady', 'A share works every week, big or small.'),
    q('borrow', 'You need a repair to keep working, and you’re short of money.', 'Compare what two ways to borrow cost in total', 'Borrow from whoever agrees first', 'Take an app loan without reading the terms', 'What you pay back matters more than how fast the money comes.'),
    q('safe', 'Somebody wants to pay you, and your phone asks for your PIN to receive it.', 'Refuse, I never need a PIN to receive money', 'Ask them for cash', 'Enter the PIN so the money comes', 'A PIN sends money out. You never need it to receive any.'),
  ],
  home: [
    q('spend', 'The supermarket has “buy two, get one free” on something you rarely use.', 'Walk past, it isn’t on my list', 'Buy one and see', 'Take three, one is free', 'It’s only free if you needed the other two.'),
    q('save', 'School fees come at the same time every year.', 'Put a small part aside every month', 'Cut other spending that month', 'Use the credit card and think later', 'A big bill you can see coming gets small when you split it over the year.'),
    q('borrow', 'A shop says you can pay for a fridge in parts “at no cost”.', 'Ask for the cash price and every fee, then compare', 'Choose the shortest plan', 'Take it, it costs nothing', 'The discount you give up can be the cost. Compare both totals.'),
    q('safe', 'A delivery person asks for a code for a parcel nobody ordered.', 'Keep the code to myself and check with the family', 'Tell them to come back later', 'Give it so they can leave', 'That code may be for something else entirely. No order, no code.'),
  ],
  retired: [
    q('spend', 'A salesman at the door has a price that is only for today.', 'Ask for it in writing and decide tomorrow', 'Pay a small deposit to hold the price', 'Sign now, the price is good', 'A fair offer is still fair tomorrow.'),
    q('save', 'Someone promises to double your savings in a year.', 'Stay away, nobody can promise that', 'Put in a small amount and see', 'Move my savings there', 'High returns are never guaranteed. A promise like that is a warning.'),
    q('borrow', 'A relative asks you to be the guarantor for their loan.', 'Sign only if I could pay all of it myself', 'Ask what the loan is for, then sign', 'Sign, it’s family', 'If they stop paying, the lender can come to you for the full amount.'),
    q('safe', 'A man in uniform on a video call says you’re under arrest and must send money.', 'Hang up, then tell my family and the police', 'Ask for his name and badge number', 'Stay on the call and do what he says', 'Real police don’t arrest you on a video call or ask you to send money.'),
  ],
  any: [
    q('spend', 'A bill arrives and the total looks a bit high.', 'Read every line before I pay', 'Compare it with last month’s', 'Pay it, they must be right', 'Extra charges hide in the lines. The total alone won’t show them.'),
    q('spend', 'A free trial asks for your card.', 'Put the end date in my calendar, then start', 'Start, and try to remember to cancel', 'Start, it’s free', 'A trial turns into a payment on the day you forget it.'),
    q('spend', 'You’re about to pay online, and insurance is already ticked.', 'Untick it, then decide if I need it', 'Read what it covers and leave it', 'Leave it, it’s a small amount', 'If somebody else ticked it, you didn’t choose it.'),
    q('save', 'Something at home breaks and has to be fixed this week.', 'Use the money I keep for emergencies', 'Cut back on other things this month', 'Borrow and think about it later', 'With three months of costs kept aside, a bad week stays a small problem.'),
    q('save', 'You get some money you didn’t expect.', 'Clear debt or save most of it, enjoy the rest', 'Leave it in my account and see', 'Spend it, it’s extra', 'Money without a plan tends to disappear. Give it one on the first day.'),
    q('save', 'You haven’t opened an app you pay for in two months.', 'Cancel it today', 'Keep it one more month', 'Keep it, I might use it', 'You can always come back. Until then it takes money every month.'),
    q('borrow', 'You can wait and pay for a phone in full, or pay in parts with interest.', 'Wait and pay in full', 'Pay in parts over the shortest time', 'Choose the lowest monthly amount', 'A lower monthly amount means more months, and more interest in total.'),
    q('borrow', 'You have two debts, and one has a higher interest rate.', 'Pay extra on the higher rate', 'Pay the same on both', 'Pay whoever reminds me first', 'The higher rate grows fastest, so clearing it first costs you least.'),
    q('borrow', 'A friend asks to borrow a large amount.', 'Lend only what I could lose, and write it down', 'Lend it, I trust them', 'Borrow it myself so I can lend it', 'A short note protects the friendship as much as the money.'),
    q('safe', 'A message says you’ve won a prize, with a link to claim it.', 'Delete it without opening the link', 'Open it but type nothing', 'Fill in my details', 'You can’t win something you never entered, and just opening the link can be risky.'),
    q('safe', 'You need a company’s helpline number.', 'Take it from their own app or my bill', 'Search for it and check it twice', 'Call the first number I find', 'Fake helplines work hard to come up first in a search.'),
    q('safe', 'A helpful caller asks you to install an app that shares your screen.', 'Refuse and hang up', 'Ask why they need it', 'Install it so they can help', 'With your screen shared, they can see your codes and your bank app.'),
  ],
};

const rand = (n, pick = Math.random) => Math.floor(pick() * n);
export function shuffle(list, pick = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = rand(i + 1, pick); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
/** A question as it is shown: answers in a new order, each with its points. */
export const dealt = (item, pick) => ({ ...item, options: shuffle(item.a.map((says, i) => ({ says, points: 2 - i })), pick) });

/** Eight questions: four about this person's life and four for everyone, so every topic comes up twice. own replaces the first four. */
export function paper(who, own = [], pick = Math.random) {
  const first = T.map((t) => own.find((o) => o.t === t) || (BANK[who] || BANK.job).find((o) => o.t === t));
  const then = T.map((t) => { const pool = BANK.any.filter((o) => o.t === t); return pool[rand(pool.length, pick)]; });
  return [...first, ...shuffle(then, pick)].map((o) => dealt(o, pick));
}
/** answers: [{ t, points }] in, points for each topic and in total out. */
export function score(answers) {
  const by = Object.fromEntries(T.map((t) => [t, 0]));
  for (const { t, points } of answers) by[t] += points;
  const total = T.reduce((n, t) => n + by[t], 0), weakest = T.reduce((a, b) => (by[b] < by[a] ? b : a));
  return { by, total, weakest: by[weakest] < 4 ? weakest : null };
}
export const remark = (total) => (total === FULL ? 'Nothing to correct.' : total >= 14 ? 'Very careful. Keep it up.' : total >= 10 ? 'Careful, with a gap or two.' : total >= 6 ? 'A good start. Work on the gaps.' : 'Good that you checked. Start with one habit.');

export const today = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

// For any other life, a model writes only the situation. The answers, their points and the reasons are these, so they are always right.
const FRAMES = [
  q('spend', 'You see something you like, and it is on offer today.', 'Leave it till tomorrow and see if I miss it', 'Buy it if I can return it', 'Buy it, an offer is a saving', 'If you didn’t plan to buy it, skipping it saves the whole price.'),
  q('save', 'You earn more than usual this week.', 'Put a part of it aside the same day', 'Leave it in my account and see', 'Spend it, it’s extra', 'Money without a plan tends to disappear. Give it one on the first day.'),
  q('borrow', 'You need a repair, and you’re short of money.', 'Compare what two ways to pay later cost in total', 'Take the first offer I get', 'Take the one that pays out fastest', 'What you pay back in total matters more than how fast the money comes.'),
  q('safe', 'Someone who sounds official calls and asks for the code on your phone.', 'Hang up and call them on a number I know', 'Ask them to call back later', 'Read it out, they sound official', 'Nobody honest needs a code from your phone. The hurry is the trick.'),
];
const FITS = { spend: /offer/i, save: /\b(?:pay|pays|paid|money|earn|sell|sold|tip|tips|bonus|income|pension|cash|wages?)\b/i, borrow: /\b(?:break|breaks|broken|tears?|stops?|payday|money|cash|repair|fix)\b/i, safe: /\bcode on your phone\b/i };
/** raw: { spend, save, borrow, safe }, one situation each. Always gives four. One that is missing, off the topic, or has a number or a link in it is replaced by a plain one. */
export function dress(raw) {
  return FRAMES.map((f) => {
    const line = typeof raw?.[f.t] === 'string' ? raw[f.t].replace(/\s+/g, ' ').trim().replace(/\b(.{8,40}?) \1\b/gi, '$1') : '';
    if (line.length < 20 || line.length > 170 || /\d|[₹$€£%<>{}[\]]|https?:|\?/.test(line) || !/\byou/i.test(line) || !FITS[f.t].test(line)) return f;
    return { ...f, written: true, ask: `${line.charAt(0).toUpperCase()}${line.slice(1)}${/[.!”]$/.test(line) ? '' : '.'}` };
  });
}

// ---- Catch the extra ----
// wanted is what was ordered. What is wrong with each bill comes from check.js, so the game and a real bill follow the same rules.
const inr = (shop, kind, online, items, charges) => ({ shop, date: '', country: 'IN', currency: 'INR', online, kind, items: items.map(([name, qty, rate, amount, mrp = null]) => ({ name, qty, rate, mrp, amount })), charges: charges.map(([name, percent, amount]) => ({ name, percent, amount })), subtotal: null, total: null });
export const ROUNDS = [
  { id: 'dinner', wanted: 'Two masala dosas and two lime sodas, at the restaurant.', bill: inr('Banyan Tree Kitchen', 'restaurant', false, [['Masala dosa', 2, 140, 280], ['Lime soda', 2, 60, 120], ['Lime soda', 2, 60, 120]], [['Service charge', 10, 52], ['GST', 5, 28.6]]) },
  { id: 'movie', wanted: 'Two cinema tickets and one popcorn, booked online.', bill: inr('Moonbeam Cinemas', 'tickets', true, [['Ticket, row F', 2, 260, 520], ['Popcorn', 1, 180, 180]], [['Convenience fee', null, 71], ['Ticket insurance', null, 39], ['GST', 18, 145.8]]) },
  { id: 'pharmacy', wanted: 'Three strips of vitamin C, one sunscreen and cotton wool, in your own bag.', bill: inr('Neem Leaf Pharmacy', 'shopping', false, [['Vitamin C strip', 3, 45, 180], ['Sunscreen', 1, 430, 430, 399], ['Cotton wool', 1, 38, 38]], [['Carry bag', null, 12]]) },
  { id: 'cab', wanted: 'One cab ride home, with a toll on the way.', bill: inr('Yellow Kite Cabs', 'travel', true, [['Ride, 14 km', 1, 386, 386], ['Toll', 1, 40, 40]], [['Advance tip', null, 50], ['Booking fee', null, 25], ['GST', 5, 21.3]]) },
  { id: 'grocery', wanted: 'Rice, tomatoes and two packs of tofu, delivered home.', bill: inr('Basket Lane', 'shopping', true, [['Rice, 5 kg', 1, 425, 425], ['Tomatoes, 1 kg', 1, 48, 48], ['Tofu', 2, 110, 330]], [['Delivery', null, 25], ['Monthly membership', null, 99], ['Handling fee', null, 11]]) },
  { id: 'phone', wanted: 'Your usual phone plan and one extra data pack.', bill: inr('Parrot Mobile', 'subscription', false, [['Monthly plan', 1, 299, 299], ['Data pack', 1, 48, 48], ['Data pack', 1, 48, 48]], [['Caller tune', null, 36], ['GST', 18, 77.58]]) },
];
