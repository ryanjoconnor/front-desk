// Tests from Front Desk's suite, with the customer's details removed. The
// known-bad cases are the three real emails the buyer received while no
// invoice existed; the known-good one is the reply sent once it did.
import { test } from "node:test";
import assert from "node:assert/strict";
import { promisedInvoicePhrases } from "./never-promise-an-invoice.mjs";

test("all three emails that described an invoice instead of sending one are caught", () => {
  const first = "Thanks for writing in. You'll receive the invoice from Stripe in a separate email for your one seat.";
  const second = "On the invoice, it has not been issued yet, and that one is on us. It states the start date, so once you tell me which one you'd like, I'll send it from Stripe straight away.";
  const third = "The invoice has not gone out yet. Once it is, you will get it directly from Stripe. If you have a PO number on your end, send it over and I will get it added before the invoice goes out.";
  for (const bad of [first, second, third]) assert.ok(promisedInvoicePhrases(bad).length > 0, bad);
});

test("the common ways of saying it are caught", () => {
  for (const bad of [
    "I'll send you an invoice today.",
    "We will issue the corrected invoice tomorrow.",
    "The invoice is on its way.",
    "Your invoice will be sent by Stripe shortly.",
    "I'll reissue the invoice against the October cohort.",
    "When the invoice is ready you can pay by wire.",
  ]) assert.ok(promisedInvoicePhrases(bad).length > 0, bad);
});

test("a reply about an invoice that EXISTS passes", () => {
  const good = [
    "Hey Alex,",
    "The invoice went to you from Stripe a few minutes ago: invoice ABCD1234-0001, registration number SI-AAAA-BBBB.",
    "It has our company details on page 1 and the bank details for the wire on page 2. Please put ABCD1234-0001 in the payment reference.",
    "Your invoice will be marked paid as soon as the wire lands.",
  ].join("\n");
  assert.deepEqual(promisedInvoicePhrases(good), []);
  // An offer to someone who has not bought yet is not a promise.
  assert.deepEqual(promisedInvoicePhrases("Reply here if you need an invoice for internal approvals."), []);
  assert.deepEqual(promisedInvoicePhrases(""), []);
});
