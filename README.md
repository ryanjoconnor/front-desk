<img src="assets/hero.svg" width="100%" alt="Front Desk: answers customer email, then does what the reply promised. A reply Ryan sent promises a seat move; within ten minutes Front Desk moves the seat, checks the platform shows it, and notes it on the HubSpot deal.">

Front Desk is the customer ops team for Superintelligent's training business, run by agents. I built it because training customers ask about everything at once: pricing for 12 people, an invoice their AP team can file, a seat sent to the wrong address, a cohort that no longer works. The answers live in four different systems, and most of them end with a change someone has to make after the email goes out. That's exactly where things fell through. The low point: one buyer was told three times in nineteen days that an invoice was on its way, and it never existed.

So now Front Desk reads every customer email and website enquiry, drafts my reply, and then does what the reply promised: the invoice, the seat move, the access extension, the follow-up. I still approve and send every reply. It handles everything around that, so nothing we promise depends on someone remembering. And every miss along the way became a rule, most of them enforced in code ([the full log](docs/rules-from-failures.md)).

<img src="assets/timeline.svg" alt="A timeline from July to December 2026: every failure became a rule, and most are enforced in code. It starts with six weeks in which nobody noticed the first version had died." width="100%">

<br>

## How it works

Every thread follows the same path, and only one step is mine: the send. [Name Tag](https://github.com/ryanjoconnor/name-tag) runs first, so when someone writes from a Gmail address, Front Desk still knows who they are and where they work.

<img src="assets/flow.svg" alt="Eight steps: read, gather, decide, draft, a person sends it, act, verify, follow up. Sending is the only human step and counts as the approval. Decide can also escalate to Ryan's digest or skip with a reason." width="100%">

| Step | What happens |
|---|---|
| **Read everything first** | One packet per thread: who the person is, their company, their orders and seats, every email with them, and live payment status from Stripe. Prices and dates come straight from the registration site's code, so it can never quote a number the site doesn't charge. |
| **Decide, and leave a record** | Every thread ends as a drafted reply, an escalation for me, or a skip with a reason. Nothing gets quietly dropped. |
| **Do what the reply promised** | When I send a reply that promises a change, the send is the approval. Within 10 minutes the change is made in the training platform, checked, and noted on the HubSpot deal. |
| **Close the loop** | Escalations stay in my digest until they're done. When we're waiting on a customer, it follows up after two business days, closes out politely two days later, then stops. |

[Everything it reads and does](docs/how-it-works.md).

<br>

## Let it act, but only on what you approved

Most "AI writes your email" tools stop at the draft. The real work is everything the email promised, so Front Desk treats my send as the approval and does the rest. Before it drafts a promise, it confirms the request really came from that person and that they're allowed to ask. After I send, it checks that the email that actually went out names the change. [How that check works](excerpts/sent-reply-is-the-approval.mjs).

| Front Desk handles it | Always comes to me |
|---|---|
| Creating and sending invoices, and [it can't promise one that doesn't exist](excerpts/never-promise-an-invoice.mjs) | Refunds and credits |
| Reissuing expired invoices | Cancelling an invoice outright |
| Paid-invoice PDFs with the buyer's company and tax details | Discounts beyond the standing rule |
| Discount codes for buyers who qualify | Program switches |
| Fixing an attendee's email, moving a seat, extending access | Logins, merges and deletes |
| Follow-ups on business days only ([the rules](excerpts/follow-up-rules.mjs) and [the calendar](excerpts/business-days.mjs)) | Every reply to a customer, until I send it |

Two rules it never breaks: payment details only ever come from the customer's own Stripe invoice, and prices, dates and button names are read from their source every time, never from memory.

<br>

## The bottom line

Anyone can get AI to draft an email. Front Desk exists for what comes after: the invoice, the seat move, the follow-up nobody remembers to send. I approve the send, and it makes sure what I said actually happens.

The [excerpts](excerpts/) are lightly edited copies of the production code and run on their own (`npm test`). Front Desk itself depends on our Gmail, HubSpot, Stripe and training platform, so it won't run as-is.
