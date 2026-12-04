# Every rule came from a real miss

Front Desk was not designed up front and then built. It was built, put in front of real customers, and corrected every time it fell short, usually within the day. This is that log, oldest first. Customer and colleague details are left out; the dates, the counts and the rules are real.

Rules marked **(in code)** are enforced by the program itself: the draft is refused, or the action cannot happen, until the rule is met. The rest are written instructions the model follows on every run.

---

**31 July. The first version died and nobody noticed.**
A cloud routine started triaging the training inbox on 28 July and stopped three days later. Six weeks passed before anyone looked: 80 threads untriaged, 22 with no reply from us at all, some two months old.
*Rule now:* Front Desk runs as scheduled jobs on a machine that holds its credentials, and a quiet run is never taken as proof the job is alive; the run count is.

**8 September. Real leads behind test noise.**
Three real website enquiries had waited up to eight days behind fourteen internal test submissions.
*Rule now:* the website half reads submissions straight from HubSpot's API, not from the notification email, and filters internal test traffic out **(in code)**.

**9 September. Told two buyers a cohort was closed while the site was still selling it.**
The bot read prices and dates from a local copy of the site's code that was four commits behind production.
*Rule now:* prices and cohort dates are read from the production branch of the site's source, and every run prints which version it read **(in code)**.

**9 September. A Gmail label hid customer replies forever.**
"Handled" was a label, and Gmail keeps a label on the whole thread, so when a customer wrote back the thread stayed hidden. Sixteen threads were in that state, one of them a live request to switch programs.
*Rule now:* a thread counts as handled only at the message it was handled at. Any new message brings it back **(in code)**.

**9 September. A header rule dropped three handovers.**
"A colleague spoke last, so skip it" silently dropped three threads where the colleague was handing the customer over, one of them titled "URGENT: Not able to sign up, already paid for".
*Rule now:* the tooling reports who said what, and the model reads the body and decides. A colleague handling a thread and a colleague handing it over look identical in the headers and different in the text.

**10 September. The wrong inbox.**
Only training@ was watched, but our lifecycle emails go out from registration@, so that is where customers hit reply. 26 threads in 90 days were invisible, 8 of them customers still waiting. billing@ was worse: 21 threads, 11 with no reply.
*Rule now:* every group inbox is read, and each reply knows which door it came through.

**17 September. A safety rule that stopped a customer paying.**
A blanket ban on banking paperwork left a customer's accounts payable specialist without the W-9 and payment form they needed to pay a five-figure invoice.
*Rule now:* the payment rule. Payment details only ever come from the customer's own Stripe invoice; tax forms and company facts are drafted freely; anything else is mine. Every draft is checked against it **(in code)**.

**23 September. An escalation that was forgotten.**
A customer wrote that promised credits never reached their card. The bot saw it within the hour, correctly refused to answer a refund question, and flagged it, but recorded it as handled, so it was never mentioned again. They chased, the same thing happened, and they got a reply twelve days after first writing.
*Rule now:* an escalation is a record with memory. It heads every digest until it is resolved, and the digest is built by the program so the list cannot be left out **(in code)**.

**23 September. One customer, 49 digests.**
A lead the bot correctly parked came back on every run: 49 digests in ten days about one customer, and the one that mattered was buried.
*Rule now:* a parked lead returns only when the customer writes again, or after three days with no reply from me **(in code)**.

**23 September. A garbled subject line for two weeks.**
A digest composed by hand put a long dash in the email subject, and every digest arrived with mangled characters for two weeks.
*Rule now:* the digest goes out only through the program, which encodes its headers **(in code)**.

**30 September. Told three times an invoice was coming.**
A buyer asked for an invoice. Over nineteen days they were told it would arrive from Stripe, then that it had not been issued yet, then that it had not gone out yet. None existed.
*Rule now:* Front Desk creates and sends the invoice, then drafts the reply that points to it, and a draft that says an invoice is coming is refused **(in code)**. [The guard](../excerpts/never-promise-an-invoice.mjs).

**30 September. A draft counted as a reply.**
A thread was marked "already replied" while the reply was still sitting in Drafts.
*Rule now:* a thread is answered only when a reply is sent. Any draft waiting a day or more is listed in the digest **(in code)**.

**1 October. A suggestion and a hope.**
A buyer asked which course fit. The draft recommended one, priced it and stopped, leaving the buying to them.
*Rule now:* a buying question ends on a link to the register page, pre-filled for what was recommended, or the draft states why not and the digest shows that reason **(in code)**.

**1 October. Never read like we are watching.**
*Rule now:* site visits, clicks and enrichment shape a reply and are never cited in it. The reply only refers to what the person gave us.

**8 October. An invoice for money already collected.**
A buyer who had paid by card needed an invoice with the company's legal name and tax number. The first answer created a second Stripe invoice marked "paid outside Stripe", which a finance team could pay again.
*Rule now:* nothing is created in Stripe. Front Desk builds its own paid-invoice PDF from Stripe's record of the payment, checks EU VAT numbers against the EU database, reads back the PDF it printed, and records it on the deal only once it has actually been sent **(in code)**.

**12 October. A promise that nobody kept.**
A buyer mistyped their own email at checkout. Their assistant asked for the fix, the reply promising it was sent, and nothing changed: both welcome emails bounced, and the course roster still had the wrong address the day their cohort started. Two other changes had failed the same way.
*Rule now:* a sent reply is the approval. Within ten minutes Front Desk makes the change it promised, and the item closes only when HubSpot shows it **(in code)**. [How the approval is checked](../excerpts/sent-reply-is-the-approval.mjs).

**14 October. A reply nobody saw.**
A buyer answered a reply to their website enquiry, and neither half of Front Desk was watching that thread.
*Rule now:* every conversation we start is tracked across both halves. A reply gets a drafted response, and silence after we asked for something gets a follow-up after two business days **(in code)**.

**14 October. A procurement system said paid; Stripe said nothing.**
A customer's procurement system marked an invoice paid while Stripe had received nothing, and both notices were skipped as routine.
*Rule now:* every payment or purchase-order notice is checked against the order, and a mismatch is an escalation.

**15 October. Mail sent to me directly.**
In 30 days, 41 threads from outside reached me with no group address on them. Twenty were about training, three customers were still waiting, one for 13 days, and a colleague's request never made it into HubSpot before the cohort closed.
*Rule now:* Front Desk reads my inbox too. Machine mail is sorted out on its headers before anything is read: 563 of 708 messages in the month measured **(in code)**.

**15 October. Follow-ups that asked for nothing.**
*Rule now:* a follow-up goes out only when our email asked them for something we are still waiting on, and it has to name it. "Still on my radar" is refused **(in code)**. [The rules](../excerpts/follow-up-rules.mjs).

**15 October. Taking a customer's word over the headers.**
A customer wrote that a colleague of ours was not on the email. The colleague was, in Cc. The run believed the customer, flagged a dropped handover that never happened, and drafted over the colleague.
*Rule now:* who is on a thread comes from the headers, never from what someone says about it.

**19 October. A dead link, resent.**
An accounts payable clerk wrote that their invoice link had expired. The draft gave them the same link and asked them to say if it still did not work. They were right: Stripe had closed it five days earlier.
*Rule now:* Front Desk reads the invoice live in Stripe before sending a link, and an expired one is reissued as a numbered revision, the old one voided **(in code)**.

**30 November. A button that does not exist.**
A reply told a team admin to click "Invite people". The button is called "Add people".
*Rule now:* the steps come from the training platform's own admin guide, and the drafter refuses the button names that do not exist **(in code)**.

**1 December. Escalating a question whose answer is always yes.**
A learner asked for more time with the materials, and it went to me as a decision. It is not one.
*Rule now:* Front Desk grants a 90-day extension itself, in the training platform, and names the new last day in the reply.
