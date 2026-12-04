// Tests from Front Desk's suite, with real people and domains replaced. The
// header strings are shaped exactly like the real ones Google wrote on the
// messages these rules were checked against.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  APPROVERS, OWNER, dmarcPassFor, findApproval, missingFacts, ownText, promiseFacts, realSender, requesterMayAsk,
} from "./sent-reply-is-the-approval.mjs";

const msg = (pairs) => ({ payload: { headers: pairs.map(([name, value]) => ({ name, value })) } });

// The assistant's real request arrived through the registration group.
const viaGroupTop =
  "mx.google.com; dkim=pass header.i=@company.example header.s=google; arc=pass (i=3 spf=pass spfdomain=acme.example dkim=pass dkdomain=acme.example dmarc=pass fromdomain=acme.example); spf=pass smtp.mailfrom=registration+x@company.example";
const assistant = msg([
  ["Authentication-Results", viaGroupTop],
  ["From", "'Lee, Jane' via Registration <registration@company.example>"],
  ["X-Original-Sender", "jane@acme.example"],
]);

test("realSender: the person, not the group that relayed them", () => {
  assert.equal(realSender(assistant), "jane@acme.example");
  assert.equal(realSender(msg([["From", "X via Training <training@company.example>"], ["Reply-To", "Pat <pat@acme.example>"]])), "pat@acme.example");
});

test("dmarcPassFor: Google's verdict on the original counts for group mail", () => {
  assert.equal(dmarcPassFor(assistant, "acme.example"), true);
  assert.equal(dmarcPassFor(assistant, "company.example"), false, "the group's own signature says nothing about Jane");
});

test("dmarcPassFor: forgeries fail", () => {
  // GUARDS: a forged colleague's "done, moved you" through a group counting
  // as approval, and a sender writing their own pass header.
  const viaGroup = (top, from = "Ops via Registration <registration@company.example>") =>
    msg([["Authentication-Results", top], ["From", from], ["X-Original-Sender", "ops@company.example"]]);
  // The group re-signs as our domain: the delivery passes, the original failed.
  assert.equal(dmarcPassFor(viaGroup("mx.google.com; arc=pass (i=1 spf=fail dmarc=fail fromdomain=company.example); dmarc=pass (p=NONE) header.from=company.example", "ops@company.example"), "company.example"), false);
  // Rewritten From, no verdict on the original at all.
  assert.equal(dmarcPassFor(viaGroup("mx.google.com; dkim=pass header.i=@company.example; dmarc=pass (p=NONE) header.from=company.example"), "company.example"), false);
  // A broken chain.
  assert.equal(dmarcPassFor(viaGroup("mx.google.com; arc=fail (i=1 dmarc=pass fromdomain=company.example)"), "company.example"), false);
  // A pass header written by the sender sits BELOW Google's.
  const planted = msg([["Authentication-Results", "mx.google.com; dmarc=fail (p=REJECT) header.from=bank.example"], ["Authentication-Results", "mx.google.com; dmarc=pass header.from=bank.example"], ["From", "ceo@bank.example"]]);
  assert.equal(dmarcPassFor(planted, "bank.example"), false);
  // A look-alike domain, and no header at all.
  assert.equal(dmarcPassFor(msg([["Authentication-Results", "mx.google.com; dmarc=pass header.from=acme.example.evil.com"], ["From", "x@acme.example.evil.com"]]), "acme.example"), false);
  assert.equal(dmarcPassFor(msg([["From", "x@acme.example"]]), "acme.example"), false);
});

test("dmarcPassFor: mail delivered straight to us passes on its own verdict", () => {
  const direct = msg([["Authentication-Results", "mx.google.com; dkim=pass header.i=@acme.example; spf=pass smtp.mailfrom=pat@acme.example; dmarc=pass (p=REJECT sp=REJECT dis=NONE) header.from=acme.example"], ["From", "Pat <pat@acme.example>"]]);
  assert.equal(dmarcPassFor(direct, "acme.example"), true);
});

// Stands in for the list of personal-mail domains (Gmail, Yahoo and the like).
const personal = (d) => d === "mail.example";

test("requesterMayAsk: the rules, on the real cases", () => {
  // GUARDS: a stranger moving someone's paid seat to their own address.
  const base = { authenticated: true, isPersonalDomain: personal };
  const fix = { kind: "email", from: "mlee@acme.example", to: "rlee@acme.example" };
  assert.deepEqual(requesterMayAsk({ ...base, requester: "jane@acme.example", holder: "mlee@acme.example", buyer: "mlee@acme.example", change: fix }), { ok: true, rule: "a colleague at acme.example" });
  // The registered address itself may move its own seat to a personal address.
  const self = { kind: "email", from: "tim@corp.example", to: "tim.personal@mail.example" };
  assert.deepEqual(requesterMayAsk({ ...base, requester: "tim@corp.example", holder: "tim@corp.example", buyer: "tim@corp.example", change: self }), { ok: true, rule: "the registered address" });
  // A colleague may not send the seat to a personal address.
  const boss = requesterMayAsk({ ...base, requester: "boss@corp.example", holder: "tim@corp.example", buyer: "tim@corp.example", change: self });
  assert.equal(boss.ok, false);
  assert.match(boss.reason, /only to another corp\.example address/);
  assert.match(requesterMayAsk({ ...base, requester: "someone@mail.example", holder: "mlee@acme.example", buyer: "mlee@acme.example", change: fix }).reason, /personal address/);
  assert.match(requesterMayAsk({ ...base, requester: "x@other.example", holder: "mlee@acme.example", buyer: "mlee@acme.example", change: fix }).reason, /not at the order's company/);
  assert.match(requesterMayAsk({ ...base, authenticated: false, requester: "mlee@acme.example", holder: "mlee@acme.example", buyer: null, change: fix }).reason, /could not confirm/);
});

test("promiseFacts + missingFacts: the reply must name the change", () => {
  // GUARDS: a reply that does not say the change counting as approval of it.
  assert.deepEqual(missingFacts("we will correct it to rlee@acme.example.", promiseFacts({ kind: "email", to: "rlee@acme.example" })), []);
  assert.deepEqual(missingFacts("we will correct it to xrlee@acme.example", [["rlee@acme.example"]]), ["rlee@acme.example"]);
  const nov = promiseFacts({ kind: "cohort" }, { number: 5, name: null, startISO: "2026-11-02" });
  for (const said of ["moved to Cohort 5", "you start November 2", "the Nov 2 group", "starting Nov. 2"]) assert.deepEqual(missingFacts(said, nov), [], said);
  assert.deepEqual(missingFacts("the Nov 20 group", nov), ["Cohort 5"], "Nov 2 is not Nov 20");
});

test("ownText: a quoted request never counts as the reply saying it", () => {
  // GUARDS: the customer's own email names the new address. A reply that
  // quotes it but drops the promise must not read as approval.
  const reply = "Thanks Jane, we'll look into it.\n\nOn Fri, Oct 9, 2026 at 1:59 PM Lee, Jane <\njane@acme.example> wrote:\n> The right address is rlee@acme.example";
  assert.equal(ownText(reply).includes("rlee@acme.example"), false);
  assert.equal(ownText("ok\n> rlee@acme.example").includes("rlee"), false);
  assert.equal(ownText("ok\n\nFrom: Jane <j@acme.example>\nSent: Friday\nrlee@acme.example").includes("rlee"), false);
  assert.equal(ownText("Got it, corrected to rlee@acme.example"), "Got it, corrected to rlee@acme.example");
});

test("findApproval: drafts, old replies, customers and forged colleagues never approve", () => {
  // GUARDS: acting before the reply is SENT, or on a reply nobody we trust sent.
  const since = 1000;
  const facts = [["rlee@acme.example"]];
  const m = (o) => ({ id: "x", at: 2000, from: OWNER, sent: true, draft: false, text: "moved to rlee@acme.example", authenticated: false, ...o });
  assert.equal(findApproval([m({ draft: true })], { since, facts }), null, "an unsent draft");
  assert.equal(findApproval([m({ at: 500 })], { since, facts }), null, "sent before the draft");
  assert.equal(findApproval([m({ from: "jane@acme.example", authenticated: true })], { since, facts }), null, "the customer");
  assert.equal(findApproval([m({ sent: false })], { since, facts }), null, "the owner's address without the SENT label is not the owner");
  assert.equal(findApproval([m({ from: "ops@company.example", sent: false, authenticated: false })], { since, facts }), null, "a colleague, unconfirmed");
  assert.equal(findApproval([m({ from: "ops@company.example", sent: false, authenticated: true })], { since, facts }).approved.from, "ops@company.example");
  assert.equal(findApproval([m({})], { since, facts }).approved.from, OWNER);
  assert.ok(APPROVERS.has(OWNER));
});

test("findApproval: a sent reply that drops the change is not approval, and says what is missing", () => {
  // GUARDS: the owner editing the promise out of the draft and Front Desk acting anyway.
  const found = findApproval([{ id: "r", at: 2000, from: OWNER, sent: true, draft: false, text: "We'll look into it.", authenticated: false }], { since: 1000, facts: [["rlee@acme.example"]] });
  assert.deepEqual(found.replied.missing, ["rlee@acme.example"]);
  assert.equal(found.approved, undefined);
});
