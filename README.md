<img src="assets/hero.svg" width="100%" alt="Front Desk: answers customer email, then does what the reply promised. A reply Ryan sent promises a seat move; within ten minutes Front Desk moves the seat, checks the platform shows it, and notes it on the HubSpot deal.">

Front Desk runs customer operations for Superintelligent's training business. It reads every customer email and every website enquiry, pulls what HubSpot, Stripe and our training platform know about the person, drafts the reply in my voice, and then does what the reply said: it creates the invoice, reissues the one that expired, moves the seat, extends the access, and follows up when we are the ones waiting.

A person still approves and sends every reply to a customer. Front Desk does everything around that, and nothing it promises is left to memory.

> **Published as a reference, not a package.** Front Desk is in production and depends on our Gmail, HubSpot, Stripe and training platform, so it will not run as-is. The [excerpts](excerpts/) do run on their own: `npm test`.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://github.com/ryanjoconnor/front-desk/raw/main/assets/stats-dark.svg">
  <img src="assets/stats-light.svg" alt="11 systems connected, 4 scheduled jobs, 361 tests each naming the failure it guards, 406 inbox threads handled, 65 of 72 escalations raised and closed." width="100%">
</picture>

<details>
<summary><b>The 11 systems, and the rest of the numbers</b></summary>

| | |
|---|---|
| **Running since** | September 2026, every business day |
| **Systems connected** | 11: Gmail (six inboxes), HubSpot, Stripe, our training platform, our registration site, the site's own source code, the training platform's admin docs, the EU VAT database, ProPublica's nonprofit records, DocSend, and Clay through [Name Tag](#what-feeds-it) |
| **Scheduled jobs** | 4: website replies and inbox triage eight times a day each, follow-through and my digest replies every 10 minutes |
| **Code** | About 9,200 lines and 361 automated tests, each test naming the real failure it guards |
| **Changes** | 79 since 9 September 2026 |
| **On its records (December 2026)** | 406 inbox threads handled, 35 website leads answered, 72 escalations raised (65 closed), 79 customer conversations tracked |

</details>

## The problem it solves

Training customers write in about everything at once: which program, what it costs for 12 people, an invoice their AP team can file, a seat that went to the wrong address, a cohort that no longer works, a procurement portal, a refund. The answers live in four systems, and most of them end in a change someone has to make after the email goes out.

Before Front Desk, that is where things fell through. The first automated version died three days after launch and nobody noticed for six weeks, by which point 80 threads were untriaged and 22 had no reply from us at all. Website leads sat for up to eight days behind test submissions. Customers replied to an address nobody watched. One buyer was told three times in nineteen days that an invoice was on its way, and none existed. Every one of those is now a rule, and most of the rules are enforced in code: [the full log](docs/rules-from-failures.md).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://github.com/ryanjoconnor/front-desk/raw/main/assets/timeline-dark.svg">
  <img src="assets/timeline-light.svg" alt="A timeline from July to December 2026: 24 failures, each now a rule, 17 of them enforced in code. It starts with six weeks in which nobody noticed the first version had died." width="100%">
</picture>

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://github.com/ryanjoconnor/front-desk/raw/main/assets/flow-dark.svg">
  <img src="assets/flow-light.svg" alt="Eight steps: read, gather, decide, draft, a person sends it, act, verify, follow up. Sending is the only human step and counts as the approval. Decide can also escalate to Ryan's digest or skip with a reason." width="100%">
</picture>

**It reads everything first.** For each thread it builds one packet: who the person is, their company, every form they filled in, the pages they clicked, their orders and who sits in each seat, every email exchanged with them in any thread, and live payment status from Stripe. Prices and cohort dates come from the registration site's production source code, never from a copy, so Front Desk can never quote a number the site does not charge. The packet shapes the reply and is never quoted in it: nobody gets an email that says "I saw you were on the pricing page".

**It decides, and leaves a record.** Every thread ends in exactly one of: a drafted reply, an escalation for me, or a skip with a reason. Nothing is read and quietly dropped.

**It acts on what a sent reply promised.** This is the part most "AI drafts your email" tools stop short of. When a reply that promises a change is sent, the send is the approval, and within 10 minutes Front Desk makes the change in the training platform, checks it took, notes it on the HubSpot deal and reports it. Before the promise is even drafted, it confirms through Google that the request really came from that person, that they are allowed to ask, and that the platform will accept the change; after the send, it checks that the email that actually went out names the change. [How that check works](excerpts/sent-reply-is-the-approval.mjs).

**It closes loops.** An escalation stays in my digest until it is done, and a promised change only clears when HubSpot shows it. When our email asked a customer for something and two business days pass, it writes a short follow-up in my voice that names what we are waiting on, then a polite close-out two days later, and then it stops. I answer the digest by tag ("A12: yes, move them to the November cohort") and a job carries it out.

[The full inventory of what it reads and does](docs/how-it-works.md).

## What it does on its own

- **Creates and sends invoices** through the site's own invoice route, so the deal, the order number and the Stripe customer come with it. It is not allowed to say an invoice is coming: [the guard](excerpts/never-promise-an-invoice.mjs).
- **Reissues expired invoices.** It reads the invoice live in Stripe, and when the payment link has lapsed it has Stripe issue a numbered revision, which replaces the old one.
- **Makes paid-invoice PDFs** for buyers who paid by card and need their company's name and tax number on file. It builds them from Stripe's record of the payment, checks EU VAT numbers against the EU database, reads back the PDF it printed, and records it on the deal only once the email has actually gone out.
- **Mints discount codes** in Stripe when a buyer asks and qualifies, and confirms nonprofits against public records first.
- **Changes seats**: an attendee's email fixed, one person moved to another cohort, access extended by 90 days.
- **Follows up** on business days only, New York time, holidays skipped, inside a send window, and never more than once a day to the same person. [The rules a follow-up must pass](excerpts/follow-up-rules.mjs) and [the calendar it keeps](excerpts/business-days.mjs).

## What it will never do

- Send a customer a reply nobody approved. Apart from the invoices customers ask for, which Stripe emails, the only email it composes and sends itself is a short follow-up, and those are drafted for my review until I switch sending on.
- Refunds, credits, cancelling an invoice outright, discounts beyond the standing rule, program switches, logins, merges or deletes. Those go to me.
- Put a bank number in an email. Payment details only ever come from the customer's own Stripe invoice, and the drafter refuses a reply that breaks that.
- Answer from memory. Prices, cohort dates, button names on the platform: each is read from its source at the moment it is used.

## Design choices that carry over to other systems

- **A sent reply is the approval.** The human stays in the loop at exactly one point, the send, and the system does the rest. No approval queue, no second tool to check.
- **A promise closes when the system of record shows it.** Not when the reply goes out, and not when someone says it is done.
- **Escalations have memory.** An item comes back in every digest until it is resolved, so the one email that matters cannot be buried by the forty that do not.
- **The pure logic is separate and tested.** Every function that decides something takes its inputs as arguments, with no network, no files and no clock of its own, and every test names the real failure it guards.
- **Sends are safe by construction.** The intent to send is written down before the send, a send is never retried, and any new message on the thread, from anyone, cancels a follow-up.
- **Everything it does can be stopped.** Each behavior has its own off switch, and the two that touch customers most, follow-ups and escalations, can be stopped from Gmail alone: remove a label, or reply to the digest.

## What feeds it

Name Tag, a separate job that runs twenty minutes before each website run, looks up anyone who reached us from a personal address (Gmail, Yahoo and the like) and adds their employer, title and LinkedIn to HubSpot, so Front Desk knows who it is writing to.

## How I built it

I am not an engineer by training. I designed Front Desk, set every rule in it and reviewed every change, and Claude Code wrote the code under that direction. It grew one rule at a time, and each rule traces back to a real email that showed it was needed: [the dated log](docs/rules-from-failures.md) has all of them.

[The excerpts](excerpts/) are lightly edited copies of the production code: customer and colleague details are replaced, and imports are inlined so each file runs on its own. The logic is unchanged.

The graphics on this page are drawn by code as well, so they rebuild when the numbers change: [graphics/](graphics/).
