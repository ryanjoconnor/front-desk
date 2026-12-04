# How Front Desk works

The full inventory: what it reads, what it decides, what it does, and what keeps it safe. The [README](../README.md) is the short version.

## Two halves, one operation

**The website half** answers enquiries from the training programs form. The form notification comes from a no-reply address, so a reply is a fresh email from me, built from the submission read straight from HubSpot's API.

**The inbox half** works the five group inboxes (training, registration, billing, support, accounting) and my own inbox. Once I send a website reply, the inbox half takes that thread over, so a customer's answer is never lost between the two.

Both halves share one price loader, one context builder, one header encoder and one set of guards, so they cannot quote different numbers or follow different rules.

## The jobs

| Job | When | What it does |
|---|---|---|
| Website replies | 8 times a day, 08:10 to 16:20 | New enquiries: read, price, draft, digest |
| Inbox triage | 8 times a day, 08:50 to 16:55, offset from the website runs | Every inbox thread: read, decide, draft or escalate, invoices, follow-ups, digest |
| Follow-through | Every 10 minutes | Makes the seat changes that sent replies promised. No model involved |
| Digest replies | Every 10 minutes | Looks for my reply to the digest, and only then starts a run to carry it out |

The inbox run and the digest-reply run share a lock, so they never write the same records at once.

## What it reads, for every thread

- **The thread itself**, with the real sender of every message. Mail relayed through one of our group inboxes arrives "from" the group, so the person is read from the relay headers instead.
- **The context packet from HubSpot:** name, title and company; company size and industry; every form they filled in; site visits and the order in which they looked at each training; whether they reached the register page; orders, invoices and quotes; when they last opened or clicked our email; the latest notes; and every email exchanged with them, in both directions, across every thread.
- **The order picture:** each program on the order, its cohort and start date, and the names in each seat, read with the registration site's own order logic so the two can never disagree.
- **Stripe, live:** payment status, invoices, receipts and checkout records, read rather than taken from links stored on the deal, because a stored invoice link dies 30 days after its due date.
- **Prices and cohort dates** from the production branch of the registration site's source code, with the version it read printed on every run.
- **The training platform's admin guide**, so the steps it gives a team admin name the buttons that are really there.

The packet shapes the reply and is never cited in it.

## How it decides

Every thread ends in exactly one recorded outcome:

- **Draft:** customers (access, cohorts, attendees, invoices, receipts, certificates, refunds routed correctly), buyers deciding, enterprise and custom asks, procurement and payment paperwork, partners, and colleagues asking me about a customer.
- **Draft and escalate:** anything only I can do or decide, such as a refund, a price or term I have not set, a signature, or a supplier portal. The draft gives the standard answer and the escalation names the decision.
- **Skip with a reason:** a colleague is running the thread, or nothing is asked of us.
- **Ignore with a category:** personal mail, pitches, other businesses, automated mail.

## What it does on its own

**Invoices**
- Creates and sends an invoice when a customer asks for one, through the site's own invoice route, so the HubSpot deal, the order number and the Stripe customer come with it. If the cohort is not chosen yet, it invoices the next one and says it can move at no cost, rather than asking and waiting.
- Refuses to create one when the order is already paid, when a discount was promised (the route cannot apply one), or when an invoice already exists.
- Checks any invoice live in Stripe before sending a link, with one verdict: send it, reissue it, it is paid (send the receipt), or escalate.
- Reissues an expired invoice as a numbered Stripe revision: same order and customer, new number, the old one voided, the deal moved onto the new one.
- Builds a paid-invoice PDF for a buyer who paid by card and needs their company's legal name and tax number on it. It checks every line against the checkout to the cent, checks EU VAT numbers against the EU database, reads back the printed PDF, and records it on the deal once the email has gone out, proved by a fingerprint of the attached file.

**Seats and access**
- Fixes an attendee's email address, moves one person to another cohort, or extends one person's access by 90 days, in the training platform, with HubSpot following.
- Each change is attached to the draft that promises it. Sending the reply approves it, and the follow-through job makes it within ten minutes, checks it, and notes it on the deal.

**Discounts**
- Mints a single-use Stripe code when a buyer asks for a discount and qualifies under the standing rule, after confirming a nonprofit against public records. A code is never named in a reply until it exists in Stripe.

**Follow-ups**
- Tracks every conversation we start. When our email asked the customer for something and two business days pass in silence, it writes a short follow-up in my voice that names what we are waiting on; two business days later, a close-out that leaves the door open; then it stops.
- An out-of-office pauses the sequence for five business days. A bounce closes it and raises an escalation. A purchase, a new form submission or any reply ends it.
- Until I switch sending on, each follow-up is drafted for me to send, edit or delete. Deleting it stops the sequence.

**Escalations and the digest**
- Every escalation gets a permanent tag and stays at the top of the digest until it is resolved. A customer chasing again does not close it; it marks it.
- A promise to change a seat closes only when HubSpot shows the change. A reply sent without the change being made puts it back at the top as "reply sent, not done".
- I reply to the digest by tag, and the digest-reply job carries it out: a seat change, a reply drafted to say what I decided, an invoice, or closing the item. Only replies from my own sent mail count, and the quoted digest underneath is cut off first.
- One inbox digest sits in the mailbox at a time; the previous one is moved to Trash, recoverable, unless I starred it, and anything only it reported carries into the next.

## What keeps it safe

- **A human sends every reply.** Drafts are created on the thread, from me, for me to read.
- **Guards run before anything is created.** A draft is refused if it promises a future invoice, links an invoice the live check did not hand out today, carries a bank number, names a discount code that does not exist, points to a retired page, names a button that does not exist, uses a long dash, or says something is attached when nothing is. Attachments are limited to a short list of approved files and the documents made for that same thread.
- **Changes are checked twice.** Before drafting: Google confirms the sender, the sender is allowed to ask, and the training platform's own dry run accepts the change. After sending: the sent text names the change. Anything the platform refuses, or that stops part way, is never retried and goes to me.
- **Sends cannot double.** The intent to send is recorded before the send, the send is never retried, and a run that dies in between is settled by the next one from what is actually on the thread.
- **Every behavior has an off switch,** and follow-ups and escalations can be stopped from Gmail alone.
- **Credentials never touch the code.** They live on the machine that runs the jobs; the code names which one it needs.
