import test from 'node:test';
import assert from 'node:assert/strict';
import { intent, looksLikeBill, mayBeSum, nameAndPrice } from '../public/js/intent.js';

const all = (want, list) => { for (const t of list) assert.equal(intent(t), want, t); };
test('greetings and small talk are not bills', () => {
  all('greeting', ['Hello', 'hi there!', 'namaste', 'नमस्ते', 'வணக்கம்', 'Hello how are you my friend today', 'thanks']);
  all('talk', ['I love rainy days and long walks', 'my cousin is visiting us next week']);
  all('empty', ['', '   ', null, undefined]);
  for (const t of ['The river runs past the old mill and children play there every evening until the lamps come on.', 'We met at 5 and left at 7', 'In 1998 we moved to house number 24']) assert.equal(looksLikeBill(t), false, t);
});
test('bills are recognised, whole or in part, in several languages', () => {
  all('bill', ['Khichdi 180\nLime soda 60\nGST 5% 12\nTotal 252', 'Order from Green Bowl. Khichdi 180, platform fee 9, GST 9. Total ₹198', 'Total 252\nKhichdi 180', 'खिचड़ी 180\nनींबू पानी 60\nकुल 240', 'Tacos de nopales 85,00\nAgua 60,00\nTotal 145,00', 'சாம்பார் சாதம் 120\nமொத்தம் 120', 'Your booking at Banyan Kite Resort is confirmed! Room 2 x 4500 = 9000. Total 9000. GST 1080']);
});
test('a question about a bill is a question', () => {
  for (const t of ['Why is my electricity bill higher?', 'Is a 10% service charge on a total of 1840 normal?', 'What does platform fee 9 mean on my bill, total 198?']) assert.notEqual(intent(t), 'bill', t);
});
test('money sums get their own kind', () => {
  all('emi', ['What is the EMI on a loan of 5 lakh at 10% for 3 years?', 'How much interest will I pay on this EMI?', '5 लाख के लोन पर 10% ब्याज से 3 साल की EMI कितनी होगी?']);
  all('discount', ['Jacket is 3499 with 35% off, what do I pay?', '20 percent off 1500']);
  all('tax', ['12% GST on 2500?', 'how much is the GST inside 1180']);
  all('unit_price', ['Which is cheaper, 500 g for 140 or 750 g for 199?', 'price per gram of 250 g for 90']);
  all('debt', ['If I pay 5000 a month on a 60,000 card debt at 42%, when is it gone?', 'what happens if I only pay the minimum on my credit card, minimum pay']);
});
test('requests go to the right place', () => {
  all('compare_bills', ['Compare these two grocery orders.', 'compare my bills']);
  all('check', ['Can you check this invoice?', 'please look at my receipt', 'मेरा बिल देखो']);
  all('subscription', ['How much does this subscription cost me annually?', 'I pay 649 a month, what is that in a year?']);
  all('plan', ['Help me plan my money', 'my salary comes on the 1st']);
  all('question', ['Can a restaurant force me to pay service charge?']);
});
test('only messages that could hold a sum are read for one', () => {
  assert.equal(mayBeSum('What is 15% of 840?'), true);
  assert.equal(mayBeSum('Can a restaurant force me to pay service charge?'), false);
});

test('a name and a price is asked about, not guessed at', () => {
  all('priced', ['AI app 1,999', 'Headphones 24,990', 'Gym ₹2,499', 'Music Plus Rs. 119', 'CloudBox 2 TB 6500', 'Netflix: 649', 'जिम 2499', 'Songs $9.99']);
  assert.deepEqual(nameAndPrice('AI app 1,999'), { name: 'AI app', amount: 1999, currency: 'INR' });
  assert.deepEqual(nameAndPrice('songs $9.99'), { name: 'Songs', amount: 9.99, currency: 'USD' });
  assert.deepEqual(['iPhone 1,29,900', 'eBook 499', 'gym 2499', 'e-book 499', 'जिम 2499'].map((t) => nameAndPrice(t).name), ['iPhone', 'eBook', 'Gym', 'E-book', 'जिम']);
  for (const t of ['Room 24', 'We left at 700', 'Total 252', 'I paid 500', 'What is 1999', 'EMI on 500000', '20 percent off 1500', 'Gym 2499 a month', 'Hello', 'Tea 40\nToast 60']) assert.notEqual(intent(t), 'priced', t);
});
