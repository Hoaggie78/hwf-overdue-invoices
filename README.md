# Overdue Invoices

**Get paid for work you've already done. Every Monday: a list of who owes you, a polite reminder drafted for each customer, and the short list of people to call.**

A free Google Sheet for trades (HVAC, plumbing, electrical), landscapers, consultants and any small business that sends invoices. Bring in your open invoices from QuickBooks, Jobber, Square or Wave (or type them), and every Monday it sorts them into 15, 30 and 60+ days overdue, drafts **one** friendly email per customer in Gmail for you to check and send, and emails you who to phone.

*Made by [Hoagie Work Force](https://hoagieworkforce.com), hands-on AI and automation help for small businesses in Humboldt County, California. The businesses and invoices in this guide are made up.*

---

## Contents

1. [The problem this fixes](#1-the-problem-this-fixes)
2. [Try this first (free, 2 minutes)](#2-try-this-first-free-2-minutes)
3. [What it does (and doesn't do)](#3-what-it-does-and-doesnt-do)
4. [What you'll see](#4-what-youll-see)
5. [Before you start](#5-before-you-start)
6. [Set it up, step by step](#6-set-it-up-step-by-step)
7. [Every Monday](#7-every-monday)
8. [Exports it understands](#8-exports-it-understands)
9. [If something goes wrong](#9-if-something-goes-wrong)
10. [Questions people ask](#10-questions-people-ask)
11. [Safety and privacy](#11-safety-and-privacy)
12. [Ask Claude or ChatGPT for help](#12-ask-claude-or-chatgpt-for-help)
13. [Want it done for you?](#13-want-it-done-for-you)
14. [For builders](#14-for-builders)

---

## 1. The problem this fixes

- Citing QuickBooks data, Housecall Pro says **nearly 3 in 5 small businesses have invoices more than 30 days overdue**. ([Housecall Pro](https://housecallpro.com/resources/how-to-collect-unpaid-invoices))
- Most overdue invoices in the trades aren't disputes. They sit because **nobody owns the job of following up**. ([US Tech Automations](https://ustechautomations.com/resources/blog/hvac-stop-overdue-invoices-sitting-unpaid-without-followup-2026))

Chasing money feels awkward, so it slides, and the longer an invoice sits, the harder it is to collect. **This sheet makes following up a five-minute Monday habit.**

---

## 2. Try this first (free, 2 minutes)

Your invoicing program may already send reminders, **switched off by default**. Turn them on before you do anything else:

- **QuickBooks Online:** ⚙ (top right) → **Account and settings** → **Sales** → **Reminders** → turn on automatic invoice reminders.
- **Jobber, Square, Wave:** search their help for **"invoice reminders"**. All three can send them.

If that's enough, great. Use this sheet when you want **one** email per customer instead of one per invoice, wording that sounds like you, a call list, and a weekly picture of who owes what.

---

## 3. What it does (and doesn't do)

**It does:**

- Read an **open invoices export** from QuickBooks, Jobber, Square, Wave or most other programs. It finds the header row, skips totals, and skips paid, void and draft invoices.
- Keep one **Invoices** list. Each new export **updates** balances by invoice number, **keeps** your notes and pauses, **adds** new invoices, and sets invoices that dropped out of the export (paid or voided) to a 0 balance with a note.
- Show an **Overdue** tab, most overdue first:

  | Days overdue | Step | Color |
  |---|---|---|
  | 1–14 | Overdue (no email yet) | white |
  | **15+** | Friendly reminder | yellow |
  | **30+** | Second reminder | pink |
  | **60+** | Final reminder + **call them** | red |

  You choose the days on Settings.
- **Every Monday at 8:**
  - **one email per customer** listing **all** their overdue invoices and the total, at the highest step reached
  - **saved in your Gmail Drafts** to check and send, or sent automatically if you choose
  - each invoice gets each step **once**
  - a **summary to you**: total overdue, the amount at each step, **who to call** (with phone numbers), what was drafted, and customers with no email on file
- Use **your wording**. The three emails are on the **Templates** tab, ready for you to change.
- **Pause** any invoice (payment plan, dispute) with one "yes".

**It doesn't:**

- Connect to QuickBooks or Jobber directly. You bring in an export (two minutes). See [section 13](#13-want-it-done-for-you) to automate that.
- Mark invoices paid in your invoicing program, add late fees or interest, or send anything to collections.
- Send texts.
- Cost anything.

---

## 4. What you'll see

**Overdue** (sample HVAC company, Dec 3):

| Customer | Invoice # | Due date | Days overdue | Balance due | Step |
|---|---|---|---|---|---|
| Harbor View Apartments | 1041 | 2026-09-29 | 65 | $2,480.00 | **Final reminder + call** |
| Dana Ortiz | 1052 | 2026-11-01 | 32 | $640.00 | **Second reminder** |
| Dana Ortiz | 1058 | 2026-11-13 | 20 | $185.00 | Friendly reminder |
| Redwood Cafe | 1060 | 2026-11-15 | 18 | $575.00 | Friendly reminder |
| Sam Lee | 1066 | 2026-11-25 | 8 | $320.00 | Overdue (8 days) |

**Dana's reminder draft** (one email for both invoices):

> **Second reminder: $825.00 past due**
>
> Hi Dana,
>
> We haven't received payment yet for:
>
> - Invoice #1052, due November 1, 2026: $640.00
> - Invoice #1058, due November 13, 2026: $185.00
>
> Total: $825.00
>
> Pay online with the link on your invoice, or mail a check to 123 Main St, Eureka CA 95501.
>
> Could you let us know when we can expect it? If there's a problem with the work or the invoice, reply and we'll sort it out.
>
> Thank you,
> Sample Heating & Air

**Your Monday summary:**

> **Monday overdue list: $4,200.00**
>
> Overdue as of December 3, 2026: $4,200.00 on 5 invoices.
>
> 1-14 days: $320.00 (1) · 15-29 days: $760.00 (2) · 30-59 days: $640.00 (1) · 60+ days: $2,480.00 (1)
>
> Call these customers this week:
> - Harbor View Apartments: $2,480.00, 65 days

---

## 5. Before you start

- [ ] **A Google account** (the Gmail you send invoices from is best, so replies come back to you).
- [ ] **Your open invoices:** an export from your invoicing program, or a list you can type (customer, email, invoice #, due date, amount owed).
- [ ] **How customers pay you:** a payment link, or your mailing address for checks.
- [ ] **About 15 minutes.**

No coding. Every step says exactly what to click.

---

## 6. Set it up, step by step

1. Go to **[sheets.new](https://sheets.new)** and name it **Overdue invoices**.
2. Click **Extensions → Apps Script**. Click in the code, press **Ctrl+A** (**⌘+A** on a Mac) and delete it.
3. Open **[OverdueInvoices.gs](dist/OverdueInvoices.gs)**, click **Copy raw file** (two squares, top right), paste it in, and click **Save**.
4. Close that tab and **reload the sheet**. An **Overdue invoices** menu appears next to **Help**.
5. Click **Overdue invoices → Set up (first time)**:
   1. **Authorisation required** → **OK** → pick your Google account.
   2. **"Google hasn't verified this app"** → **Advanced** → **Go to … (unsafe)**. It's your own script; see [section 11](#11-safety-and-privacy).
   3. Tick **Select all**, click **Continue**, then **Overdue invoices → Set up (first time)** again.
6. **Settings tab:**
   - your business name and email
   - **How to pay** (your payment link or mailing address)
   - the reminder days (15, 30, 60 to start)
   - **Reminder emails: Draft** to start
7. **Templates tab:** read the three emails and change any words so they sound like you. Keep the `{words in braces}`.
8. **Bring in your invoices:**
   1. Export your **open / unpaid** invoices (see [section 8](#8-exports-it-understands)).
   2. Click the **Import** tab, then **File → Import → Upload**, choose the file, pick **Replace current sheet**, and click **Import data**.
   3. Click **Overdue invoices → Bring in the Import tab**.

**Want to see it first?** Click **Overdue invoices → Load sample invoices (demo)**.

---

## 7. Every Monday

1. **Bring in a fresh export** (step 8 above) so paid invoices drop off. About two minutes.
2. Open **Gmail → Drafts**. Read each reminder, change anything you like, and click **Send**.
3. Call the customers on your summary's **call list**.
4. Customer on a payment plan? Put **yes** in **Pause reminders?** and a note.

---

## 8. Exports it understands

It looks for these column names (any capitals or punctuation). It needs a **customer**, a **due date or invoice date**, and an **amount or balance**.

| What | Column names it recognizes |
|---|---|
| Invoice number | Invoice, Invoice #, Invoice number, Invoice ID, Num, No, Number |
| Customer | Customer, Customer name, Client, Client name, Name, Bill to, Company |
| Email | Email, Customer email, Client email, Billing email |
| Phone | Phone, Customer phone, Client phone, Phone number, Mobile |
| Invoice date | Invoice date, Issued date, Issue date, Date, Transaction date |
| Due date | Due date, Due, Payment due, Date due |
| Amount | Amount, Total, Invoice total, Invoice amount |
| Still owed | Open balance, Balance, Balance due, Amount due, Outstanding, Unpaid |
| Status | Status, Invoice status (paid, void and draft lines are skipped) |

**Where to export:**

- **QuickBooks Online:** **Reports** → search **Open Invoices** → **Export** (the arrow icon) → **Export to Excel**. Add the **Email** column with **Customize** if you want emails filled in.
- **Jobber, Square, Wave:** export your invoices list as CSV, filtered to unpaid or overdue if you can.

No due date in your export? It uses the invoice date plus your terms (Settings, 30 days to start). Column named something else? Rename the header on the Import tab to one above.

---

## 9. If something goes wrong

| What you see | What it means | What to do |
|---|---|---|
| "Couldn't find the column names" | The headers don't match the list in section 8. | Rename a header (for example to **Customer**, **Due date**, **Open balance**) and bring it in again. |
| "No balance column" | The export has only invoice totals. | Export **open** or **unpaid** invoices only. |
| An invoice you were paid for is still listed | It's still in your export, or you didn't bring in a new one. | Bring in a fresh export, or set **Balance due** to 0. |
| No reminder drafts | Reminder emails is Off, the customer has no email, or no invoice reached a new step. | Check Settings; add the email; use **Make reminders now** to test. |
| A customer got a reminder while on a payment plan | The invoice wasn't paused. | **Pause reminders? = yes**. |
| A due date is months off (for example January instead of November) | Your sheet reads dates day-first (UK or another locale), but US exports write them month-first. | **File → Settings → Locale: United States**, then bring in the export again. |
| No **Overdue invoices** menu | Not reloaded, or the script wasn't saved. | Reload; check Extensions → Apps Script. |
| "Script … experienced an error" right after another menu item | Google was still finishing the first one. | Wait 30 seconds and choose the menu item again. |
| "Google hasn't verified this app" | Normal for your own script. | **Advanced → Go to … (unsafe)**, tick **Select all**, **Continue**. |

Still stuck? Email **contact@hoagieworkforce.com** or call or text **(707) 502-2302**.

---

## 10. Questions people ask

**Does it cost anything?** No.

**Will my customers get spammed?** No. One email per customer at each step (15, 30, 60 days), even if they have several invoices, and only after you've read the draft unless you switch to Send.

**Can I make the emails sound like me?** Yes. Edit the **Templates** tab, or ask the free Claude or ChatGPT helper to rewrite them from a couple of your own emails ([section 12](#12-ask-claude-or-chatgpt-for-help)).

**Do I have to use QuickBooks?** No. Any export with the columns in section 8 works, or type invoices straight into the Invoices tab.

**Does it add late fees?** No. Whether you can charge them depends on your contract and local law.

---

## 11. Safety and privacy

- **Everything stays in your Google account.** Hoagie Work Force can't see it.
- **Reminders start as drafts**, so nothing reaches a customer until you've read it.
- **What the script can do:** read and write this sheet, write Gmail drafts (or send, if you choose), email you the summary, and run once a week. You can read every line in [`dist/OverdueInvoices.gs`](dist/OverdueInvoices.gs).
- **Why Google says "unverified":** Google only verifies apps published for the public. A script you paste into your own sheet never is.
- Disputes, small claims or liens: talk to your attorney or your county court's self-help center.

---

## 12. Ask Claude or ChatGPT for help

Add the free **Overdue Invoices helper** to Claude or ChatGPT. It **rewrites the three reminder emails in your voice** from a couple of emails you've written, writes a calm script for calling a 60-day customer, reads your export and tells you which columns to rename, and drafts payment-plan confirmations. Two-minute instructions: **[ai/README.md](ai/README.md)**.

---

## 13. Want it done for you?

**Hoagie Work Force** can pull invoices straight from QuickBooks or Jobber every week (no export), add text reminders, and have AI draft each reminder in your voice for you to approve.

It's an **HWF-101 "Take a chore off your plate"** job: a fixed price agreed in writing first, with 30 days of free fixes.

**[Book a free session](https://hoagieworkforce.com/#contact)** · call or text **(707) 502-2302** · **contact@hoagieworkforce.com**

---

## 14. For builders

| File | What it does |
|---|---|
| `src/Core.js` | Export reading (header detection, column synonyms, totals and paid lines skipped), merge by invoice number, overdue steps, one-email-per-customer reminder plan with once-per-step keys, the Monday summary. Unit-tested. |
| `src/Sheet.js` | Menu, tabs, Templates, `onEdit` refresh, the Monday 8 a.m. trigger, Gmail drafts (or send), sent-keys in Script Properties. |
| `src/Sample.js` | A made-up QuickBooks-style Open Invoices export dated relative to today. |
| `dist/OverdueInvoices.gs` | The one file to paste (`npm run bundle`). |
| `ai/` | Claude skill and ChatGPT GPT (`npm run build-ai`). |

```sh
npm test
```

Issues and pull requests are welcome.

## License

[MIT](LICENSE): free for anyone to use, change and share, including in a business.
