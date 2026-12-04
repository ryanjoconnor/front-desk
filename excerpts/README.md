# The excerpts

Four pieces of Front Desk's production code, each with the tests that guard it. They need nothing installed: Node 20 or later, then `npm test` from the top of the repo.

| File | What it decides | Why it exists |
|---|---|---|
| [never-promise-an-invoice.mjs](never-promise-an-invoice.mjs) | Whether a draft says an invoice is coming instead of attaching one | A buyer was told an invoice was "coming" three times in 19 days while none existed |
| [sent-reply-is-the-approval.mjs](sent-reply-is-the-approval.mjs) | Whether a sent reply approves the seat change it promises, and whether the person asking may ask | A promised address fix was never made, and the buyer's welcome emails bounced on the day the course started |
| [follow-up-rules.mjs](follow-up-rules.mjs) | Whether a follow-up may go: it must name what we are waiting on, and none of the phrases that read as chasing | Early follow-ups asked for nothing ("still on my radar") |
| [business-days.mjs](business-days.mjs) | When a follow-up is due and when it may be sent, in New York time | A fixed UTC offset is wrong half the year, and Thanksgiving is not a business day |

## What is edited

These are copies of the production code, not rewrites. Our real addresses are replaced with `company.example` ones, helpers each file imports from elsewhere are inlined so it runs on its own, comments are shortened, and the tests' customer details are invented. The logic is unchanged.

Each test says, in a `GUARDS:` comment, the real failure it exists to catch. That is the rule for every test in Front Desk: if nobody can say what a test guards, it goes.

## What is not here

Everything that touches a real system: Gmail, HubSpot, Stripe, the training platform, the scheduled jobs and the prompts. The [design write-up](../docs/how-it-works.md) covers those, and [the failure log](../docs/rules-from-failures.md) covers why each rule exists.
