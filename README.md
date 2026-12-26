<p align="center">
  <img src="docs/logo.svg" width="96" alt="The Red Pen mark, a red circle drawn by hand" />
</p>

<h1 align="center">Red Pen</h1>

<p align="center"><b>Your money deserves a second look.</b></p>

<p align="center">
  Check bills, understand charges and make smarter money decisions.<br/>
  Built end to end on Sarvam for the <b>Save More Money</b> track.
</p>

<p align="center">
  <a href="https://red-pen-chi.vercel.app"><b>Open the live app →</b></a> ·
  <a href="#try-it-in-60-seconds">Try it in 60 seconds</a> ·
  <a href="#how-sarvam-is-used">How Sarvam is used</a> ·
  <a href="#architecture">Architecture</a>
</p>

<p align="center">
  <img alt="Sarvam 105B" src="https://img.shields.io/badge/Sarvam_105B-writes_and_explains-0B3A2F" />
  <img alt="Token Factory" src="https://img.shields.io/badge/Token_Factory-reads_photos-0B3A2F" />
  <img alt="Bulbul and Saaras" src="https://img.shields.io/badge/Bulbul_%2B_Saaras-talks_and_listens-C8102E" />
  <img alt="Voice Agents" src="https://img.shields.io/badge/Voice_Agents-practice_calls-C8102E" />
  <img alt="Cowork" src="https://img.shields.io/badge/Cowork-monthly_plan-C8102E" />
</p>
<p align="center">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-no_framework-F7DF1E?logo=javascript&logoColor=black" />
  <img alt="Node 20.12 or later" src="https://img.shields.io/badge/Node-20.12+-5FA04E?logo=nodedotjs&logoColor=white" />
  <img alt="Nothing to install" src="https://img.shields.io/badge/packages_to_install-0-0B3A2F" />
  <img alt="149 tests passing" src="https://img.shields.io/badge/tests-149_passing-0B3A2F" />
  <img alt="Runs on Vercel" src="https://img.shields.io/badge/Vercel-live-000000?logo=vercel&logoColor=white" />
</p>

<p align="center">
  <a href="https://red-pen-chi.vercel.app"><img src="docs/home.jpg" alt="The front page: Your money deserves a second look. One box to ask a question, paste a bill or add a photo, with a red pen beside it" /></a>
</p>

<p align="center">
  <img src="docs/showcase.jpg" alt="Red Pen on a phone: the front page, a sum worked out in the chat, a finding with what was charged and what it should be, the activity page, and wait a day" />
</p>

> Red Pen helps you ask the right questions about a bill. It isn't a bank, a lawyer or a financial adviser, and it can't see or move your money.

## The problem

Almost everything is paid online now, and almost nobody reads the bill. A fee shows up at checkout. A membership gets added. A sum is wrong. Each one is small, so nobody fights it, and it happens again next week.

Getting the money back is worse. You have to find the mistake, know what to say, and say it to a stranger, often in a language that isn't yours.

## What Red Pen does

A family of four books Bengaluru to Goa. The bill says **₹37,848.30**. It should say **₹29,295.00**. Red Pen finds the ₹8,553.30, shows you why, and gets it off the bill.

![Bills drawn as the things they are: a boarding pass, a cab receipt, a hospital bill, a phone bill, a cart, till rolls and a hotel folio, each with one line circled](docs/bills.jpg)

### One box for everything

Type a question, paste a bill, speak, or add a photo. Plain code decides where it goes, so "hello" is never read as a bill and a sum is never guessed.

> **You:** What is the EMI on 5 lakh at 10% for 3 years?<br/>
> **Red Pen:** You'd pay about ₹16,133.59 a month. Over 3 years, that is ₹80,809.37 in interest.

Sarvam 105B only picks out the numbers you said. [`figure.js`](public/js/figure.js) does the sum and shows every step. If a number is missing, it asks for it.

### Findings you can check yourself

<table>
  <tr><td width="210"><b>Three kinds</b></td><td width="628">A wrong sum, a charge worth questioning, or something good to know. A question is never called an error.</td></tr>
  <tr><td width="210"><b>Side by side</b></td><td width="628">What was charged, what it should be, and the difference. If only you can know, it says so.</td></tr>
  <tr><td width="210"><b>The evidence</b></td><td width="628">The line on the bill, how sure it is, the rule with its source, and the day that source was last read.</td></tr>
  <tr><td width="210"><b>The next step</b></td><td width="628">What to untick before you pay. A message or a formal complaint letter if you already did.</td></tr>
  <tr><td width="210"><b>What it couldn't check</b></td><td width="628">Always listed, also when nothing was found.</td></tr>
</table>

### Savings that are real

Most money apps add everything up into one happy number. Red Pen keeps five apart, and never adds them together.

| | Counts when |
| --- | --- |
| **Worth questioning** | It was found on a bill. Nobody has agreed to change it yet. |
| **Asked for, not here yet** | You asked for it back and are waiting. |
| **Marked as avoided** | You said it was taken off before you paid. |
| **Confirmed as avoided** | Your bank message shows the lower amount. |
| **Refunded** | You said the money arrived. |

Your savings goal only moves when you put money aside, and not buying something is never counted as saving.

### Plan the month

<table>
  <tr><td width="210"><b>Payday plan</b></td><td width="628">Savings first, then costly debt, then a buffer. Each step has a date.</td></tr>
  <tr><td width="210"><b>Subscriptions</b></td><td width="628">The yearly cost, a cancel message, and a reminder before each renewal. You decide what you use.</td></tr>
  <tr><td width="210"><b>Monthly limit</b></td><td width="628">What's left, when it resets, and a word at 80%.</td></tr>
  <tr><td width="210"><b>Wait a day</b></td><td width="628">Put an unplanned buy on hold, pick a day to decide, and look back at what you chose.</td></tr>
  <tr><td width="210"><b>Savings goal</b></td><td width="628">A target, a date, and what you need to put aside each month.</td></tr>
  <tr><td width="210"><b>Compare</b></td><td width="628">The same order on two apps with every fee, or two pack sizes of the same thing.</td></tr>
  <tr><td width="210"><b>Practise the call</b></td><td width="628">Asha, a support agent, says no until you give her a good reason.</td></tr>
  <tr><td width="210"><b>Your language</b></td><td width="628">97 languages and 167 currencies, each with its own number format.</td></tr>
</table>

### A banknote that is only yours

How responsible are you with money? Eight situations from your own life decide. Pick school, college, a job, a business, daily work, home or retirement, or type any work and Sarvam 105B writes situations from it. The answers and reasons are always fixed ones, so the marking never depends on a model.

![A personal banknote worth 14, with an engraved medallion, a foil strip with seals, a signed promise and a serial number](docs/note.jpg)

<table>
  <tr><td width="210"><b>The medallion</b></td><td width="628">Each answer engraves one band. A careful answer gets fine lines, a careless one leaves a gap.</td></tr>
  <tr><td width="210"><b>The value</b></td><td width="628">Your score out of 16, from spending, saving, borrowing and staying safe from scams.</td></tr>
  <tr><td width="210"><b>The promise</b></td><td width="628">Every banknote carries one. You choose a money habit and sign it with your finger.</td></tr>
  <tr><td width="210"><b>The serial number</b></td><td width="628">Its last digits count the days you kept your promise.</td></tr>
  <tr><td width="210"><b>The foil strip</b></td><td width="628">Twelve seals for things you really did, such as checking a bill or getting money back.</td></tr>
  <tr><td width="210"><b>Spot the overcharge</b></td><td width="628">Three bills against the clock. Strike off what was never ordered, then see the rest under UV light.</td></tr>
</table>

The note is drawn in code from your answers ([`banknote.js`](public/js/banknote.js)). It stays on your device until you save it as a picture.

## Screens

<table>
  <tr>
    <td align="center"><img src="docs/phone-home.jpg" width="250" alt="The front page on a phone" /><br/><sub><b>Home</b><br/>One box for everything</sub></td>
    <td align="center"><img src="docs/phone-sum.jpg" width="250" alt="An EMI worked out in the chat, with every step" /><br/><sub><b>Ask</b><br/>Sums worked out in code</sub></td>
    <td align="center"><img src="docs/phone-finding.jpg" width="250" alt="A finding: charged 11,250, should be 7,500, difference 3,750 rupees" /><br/><sub><b>A finding</b><br/>Charged, should be, difference</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/phone-letter.jpg" width="250" alt="A formal complaint letter, ready to fill in" /><br/><sub><b>Complaint letter</b><br/>Only what the bill shows</sub></td>
    <td align="center"><img src="docs/phone-activity.jpg" width="250" alt="The activity page keeps five kinds of money apart" /><br/><sub><b>Activity</b><br/>Five amounts, never added up</sub></td>
    <td align="center"><img src="docs/phone-wait.jpg" width="250" alt="Things waiting for a day to decide" /><br/><sub><b>Wait a day</b><br/>Then decide</sub></td>
  </tr>
</table>

<details>
<summary><b>See six more screens</b></summary>
<br/>

<table>
  <tr>
    <td align="center"><img src="docs/phone-payday.jpg" width="250" alt="A payday plan that moves 17,000 rupees first" /><br/><sub><b>Payday plan</b><br/>Savings go first</sub></td>
    <td align="center"><img src="docs/phone-road.jpg" width="250" alt="Dates for clearing a debt and filling a buffer" /><br/><sub><b>Dates</b><br/>Debt first, then a buffer</sub></td>
    <td align="center"><img src="docs/phone-subs.jpg" width="250" alt="Subscriptions with their yearly cost" /><br/><sub><b>Subscriptions</b><br/>Keep or cut</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/phone-compare.jpg" width="250" alt="Two pack sizes compared by price for 100 grams" /><br/><sub><b>Compare</b><br/>Two carts, or two packs</sub></td>
    <td align="center"><img src="docs/phone-practice.jpg" width="250" alt="Practising a refund call" /><br/><sub><b>Practise</b><br/>Call Asha first</sub></td>
    <td align="center"><img src="docs/phone-data.jpg" width="250" alt="The settings page explains where your data goes" /><br/><sub><b>Your data</b><br/>What goes where</sub></td>
  </tr>
</table>

</details>

## What it catches

| Bill | What hides in it | How it's checked |
| --- | --- | --- |
| Flights | Insurance ticked for you, seats charged twice | Dark pattern rules, and arithmetic |
| Food delivery | A membership slipped into the cart, a wrong sum | Dark pattern rules, and arithmetic |
| Phone bill | A paid extra you never agreed to | TRAI's consent rule |
| Cab ride | A tip added before the ride | Aggregator guidelines, clause 14.15 |
| Hospital stay | The same test twice, a pack price ignored | Line by line, right to a detailed bill |
| Restaurant | A service charge | CCPA guidelines, upheld in 2025 |
| Supermarket | More than the printed price, a carry bag | MRP, and a consumer court case |
| Hotels | Fees missing from the first price | FTC and CMA rules, and arithmetic |
| Subscriptions | AI tools, streaming and gyms you forgot | What they cost in a year |

## Try it in 60 seconds

1. Open **[red-pen-chi.vercel.app](https://red-pen-chi.vercel.app)** and ask **"What is the EMI on 5 lakh at 10% for 3 years?"**
2. Tap **Open a made-up flight booking**. The pen circles four charges, and one is a sum that is provably wrong.
3. Tick each one off, and watch the total drop by ₹8,553.30.
4. Tap **Already paid** to get the message for support, a formal complaint, and **Practise first → Call Asha**.
5. Open **My money**, then **Payday plan**, change the numbers, and watch the dates move.
6. In the chat, type **"Switch to Tamil"**. The whole site changes language.
7. Open **Who checked this** on any bill to see which Sarvam product did what, and how long it took.

The full walk-through is in the [demo script](docs/demo.md).

## How Sarvam is used

Every model call goes to Sarvam, and every product does real work.

| Product | What it does in Red Pen | Code |
| --- | --- | --- |
| **Sarvam 105B** | Reads text, writes messages and test situations, runs the chat | [`read`](routes/read.js) [`say`](routes/say.js) [`ask`](routes/ask.js) [`chat`](routes/chat.js) [`payday`](routes/payday.js) [`quiz`](routes/quiz.js) |
| **Token Factory** | Reads photos, and writes in languages outside India | [`read`](routes/read.js) [`ui`](routes/ui.js) |
| **Sarvam Prism** | Decides what each charge really is, with a probability | [`read`](routes/read.js) |
| **Document AI** | Reads PDF invoices | [`pdf`](routes/pdf.js) |
| **Dictate** | Turns a spoken bill or payday into clean text | [`dictate`](routes/dictate.js) |
| **Saaras** | Writes your words on screen while you speak, and checks spoken consent | [`hear`](routes/hear.js) [`voicenote`](routes/voicenote.js) |
| **Bulbul** | Speaks for the pen, and reads bills aloud | [`speak`](routes/speak.js) |
| **Sarvam&nbsp;Translate** | Explains each problem in Indian languages | [`words`](routes/words.js) |
| **Voice Agents** | Runs the spoken practice call with Asha | [`call`](routes/call.js) |
| **Content Studio** | Speaks in your own voice, and dubs their voice notes | [`voicenote`](routes/voicenote.js) [`dub`](routes/dub.js) |
| **Cowork** | Plans your month, and uses Red Pen as its tool | [`agents`](lib/agents.js) [`plan`](routes/plan.js) [`mcp`](routes/mcp.js) |

**What is live, and what is a test**

- **The live site** calls the real products.
- **Demo mode**, without a key, shows made-up bills and says so.
- **`npm test`** uses a [stand-in for Sarvam](test/fake-sarvam.js), so it runs anywhere for free. It checks this code, not the models.
- **[`npm run live`](scripts/live.js)** calls the real products with your key and writes down what each one answered.

Below, Cowork checks the flight booking with the Red Pen tool.

![Sarvam Cowork using the Red Pen tool on an earlier version of the flight booking, and listing four charges](docs/cowork.jpg)

**Indian languages:** Hindi, Bangla, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia, Assamese, Urdu, Nepali, Konkani, Maithili, Sanskrit, Sindhi, Kashmiri, Dogri, Bodo, Manipuri and Santali. Bills can be read aloud, and Asha can be called, in the first ten.

## Architecture

```mermaid
flowchart LR
  U([You]) --> W[Red Pen in the browser<br/>your bills stay here]
  W --> A[One server function<br/>keeps the key]
  A --> R[Token Factory, Document AI, Dictate<br/>read the bill]
  R --> P[Prism<br/>names each charge]
  P --> C{{Plain code<br/>does every sum}}
  C --> L[Sarvam 105B, Translate<br/>explain and write]
  L --> V[Bulbul, Content Studio<br/>say it aloud]
  W <-->|live voice| G[Voice Agents<br/>Asha]
  C --> K[Cowork<br/>plans the month]
  K -->|check_bill| C
```

- **Models never do the maths.** Every sum is plain code, in [`check.js`](public/js/check.js), [`figure.js`](public/js/figure.js), [`ledger.js`](public/js/ledger.js), [`money.js`](public/js/money.js) and [`paydaymaths.js`](public/js/paydaymaths.js). A step in the plan only shows if its numbers match.
- **It never makes up an amount.** When the chat says a sum that isn't in your own bills, [`honest.js`](lib/honest.js) drops the sentence.
- **It never makes up a law.** Local rules are a short list with links, for India, the UK, the US, the EU, France, Mexico and Brazil. Each one shows the day its source was last read. Everywhere else it checks the sums and suggests a question to ask.
- **Your voice needs your yes.** You read a consent sentence out loud, and Saaras checks it before anything is made. The recording isn't kept.

## Privacy and limits

| | |
| --- | --- |
| **Stays in your browser** | Checked bills, plans, limits, subscriptions, goals and your promise. There is no account and no database. You can download or delete all of it in Settings. |
| **Goes to Sarvam** | A bill you add, a question you ask, and your voice when you use the microphone. It passes through Red Pen's server on the way. How long Sarvam keeps it is up to Sarvam's own policy. |
| **Written in the server log** | The time, the address that was called and an error code. Never a bill, a question or a key. |
| **Practice calls** | May be recorded in the Voice Agents dashboard of whoever runs the app. |

- It can misread a blurry bill. Tap a line to fix it, and every sum is checked again.
- It can't see the menu, the first price you were shown or what you ordered, so it asks you.
- It can't tell which subscriptions you use. You mark them.
- Clearing your browser clears your history. There is no copy anywhere else.
- Exchange rates come from a daily feed, with their date. Your bank uses its own.

The site sends a strict content security policy, blocks framing, limits calls from one address and only answers its own pages. The headers are in [`vercel.json`](vercel.json).

## Run it locally

```bash
git clone https://github.com/ShambhaviCode/RedPen.git
cd RedPen
cp .env.example .env      # paste your key from https://indus.sarvam.ai/key-management
npm start                 # http://localhost:3000
```

There is nothing to install. Without a key it runs in **demo mode**, with sample bills and any bill you paste as text. On Windows you can double-click `start-windows.bat`.

### Deploy your own

Import the repository at [vercel.com/new](https://vercel.com/new), leave the build settings alone, add your key and deploy.

| Variable | Needed | Turns on |
| --- | --- | --- |
| `SARVAM_API_KEY` | Yes | Everything except the practice call |
| `SARVAM_AGENTS_KEY`, `SARVAM_ORG_ID`, `SARVAM_WORKSPACE_ID`, `SARVAM_AGENT_ID` | No | The spoken practice call with [your voice agent](voice-agent/README.md) |
| `MAX_CALLS_PER_DAY`, `MAX_DUBS_PER_DAY`, `MAX_VOICE_CALLS_PER_DAY` | No | Daily limits that protect your credits |

## Quality

```bash
npm test                  # 149 tests
npm run live              # calls the Sarvam products for real
```

## Documentation

[Three-minute demo script](docs/demo.md) · [Set up the Cowork agent](cowork/README.md) · [Set up the voice agent](voice-agent/README.md)

<sub>The pen is modelled in [three.js](https://github.com/mrdoob/three.js). Red Pen also uses [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), [PDF.js](https://github.com/mozilla/pdf.js) and [ExchangeRate-API](https://www.exchangerate-api.com). Sample bills and companies are made up.</sub>

<p align="center">Built by Shambhavi for the Sarvam Year-End Hackathon</p>
