/**
 * Never promise an invoice. Make it, then say where it is.
 *
 * Excerpt from Front Desk's production code (the inbox half's lib.mjs).
 * Lightly edited for publication: comments shortened, nothing else. The logic
 * is unchanged.
 *
 * Why it exists: a buyer asked for an invoice and, over nineteen days, was
 * told it would arrive from Stripe, then that it had not been issued yet, then
 * that it had not gone out yet. None existed. Front Desk can create and send
 * invoices itself, so a reply that describes a future invoice is always wrong.
 * Every draft runs through this before it is created; any phrase found means
 * the draft is refused and nothing touches Gmail.
 *
 * Checked against 90 days of real sent mail before it shipped: it flagged the
 * three emails above and nothing else.
 */

const FUTURE_INVOICE = [
  /\b(?:you'?ll|you will|you should)\s+(?:receive|get|see)\s+(?:the|an|your|a)\s+(?:\w+\s+)?invoice\b/i,
  /\b(?:i'?ll|i will|we'?ll|we will|i'?m going to|we'?re going to)\s+(?:send|issue|reissue|re-issue|resend|email|create|generate|raise|prepare|get)\s+(?:you\s+)?(?:the|an|your|a)\s+(?:\w+\s+){0,2}invoice\b/i,
  /\binvoice\b[^.\n]{0,60}\b(?:is|will be)\s+(?:coming|on (?:its|the) way|forthcoming|to follow)\b/i,
  /\binvoice\b[^.\n]{0,40}\b(?:has not|hasn'?t|have not|haven'?t|was not|wasn'?t)\s+(?:yet\s+)?(?:gone out|been (?:sent|issued|created|generated))/i,
  /\binvoice\b[^.\n]{0,40}\bwill\s+(?:be\s+)?(?:sent|issued|emailed|follow|arrive|go out|come)\b/i,
  /\b(?:once|when|before|after)\s+(?:the|your|an)\s+invoice\s+(?:is\s+(?:sent|issued|out|ready|created)|goes out|has gone out)/i,
];

/** The phrases in a draft that promise a future invoice. Empty means the draft is fine. */
export function promisedInvoicePhrases(body) {
  const text = String(body || "");
  const found = [];
  for (const re of FUTURE_INVOICE) {
    const m = text.match(re);
    if (m) found.push(m[0].replace(/\s+/g, " ").trim());
  }
  return found;
}
