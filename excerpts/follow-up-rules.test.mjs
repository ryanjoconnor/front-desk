// Tests from Front Desk's suite. The samples are the follow-ups I approved
// before the feature shipped, with the customer's details changed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { askWords, bumpBodyProblems, namesTheAsk } from "./follow-up-rules.mjs";

// Stand-ins for the drafter's shared checks, which live elsewhere: anything
// shaped like a discount code, and any bare web address.
const codeTokens = (t) => t.match(/\b[A-Z]{3,}\d{2,}\b/g) || [];
const linkProblemsOf = (t) => (/(^|[\s(])https?:\/\//.test(t) ? ["a bare web address: links go in as linked words"] : []);

const SAMPLES = [
  {
    stage: 1, ask: "whether the 8 to 10 includes the three execs, and if the January 11 start works",
    body: "Hey Casey,\n\nStill keen to get the team set. If you can tell me whether the 8 to 10 sits on top of the three execs or includes them, I will send exact numbers for the January 11 start.\n\nRyan",
  },
  {
    stage: 2, ask: "their final numbers for the group",
    body: "Hey Casey,\n\nGoing to step back on this for now. When the final numbers for the group are settled, lmk and I will pick it straight up.\n\nRyan",
  },
  {
    stage: 1, ask: "whether the November cohort works for their team",
    body: "Hey Sam,\n\nOur trainer covered the office hours piece. Once you know whether the November cohort works for your team, send it over and I will get the seats set.\n\nRyan",
  },
  {
    stage: 1, ask: "the PO number",
    body: "Hey Morgan,\n\nThe invoice is ready on our side. If the PO number is still in the works, send it when you have it and I will get it attached.\n\nRyan",
  },
];
const ASK = SAMPLES[0].ask;

test("the approved samples pass; the desperation list, prices, codes, length, and a follow-up with no named ask fail", () => {
  // GUARDS: a follow-up that opens "Just following up" or quotes a price, a
  // guard so strict that the approved samples cannot be sent, and a
  // follow-up that names nothing they owe us.
  const opts = (firstName, stage = 1, ask = ASK) => ({ firstName, stage, ask, codeTokens, linkProblemsOf });
  for (const [i, s] of SAMPLES.entries()) {
    const name = s.body.match(/^Hey (\w+),/)[1];
    assert.deepEqual(bumpBodyProblems(s.body, opts(name, s.stage, s.ask)), [], `sample ${i + 1}`);
  }
  const bad = (body, re, name = "Casey", ask = ASK) =>
    assert.ok(bumpBodyProblems(body, opts(name, 1, ask)).some((p) => re.test(p)), `expected ${re} for ${JSON.stringify(body)}`);
  bad("Hey Casey,\n\nJust following up on my last note.\n\nRyan", /follow up/);
  bad("Hey Casey,\n\nChecking in on this.\n\nRyan", /checking in/);
  bad("Hey Casey,\n\nI haven't heard back, so one more try.\n\nRyan", /haven't heard/);
  bad("Hey Casey,\n\nThis is worth a look.\n\nRyan", /worth/);
  bad("Hey Casey,\n\nStill here!\n\nRyan", /exclamation/);
  bad("Hey Casey,\n\nIt is $100 a seat.\n\nRyan", /dollar/);
  bad("Hey Casey,\n\nUse SAVE15 at checkout.\n\nRyan", /code-shaped/);
  bad("Hey Casey,\n\nSee https://example.com/register for the form.\n\nRyan", /web address/);
  bad("Hi Casey,\n\nStill here.\n\nRyan", /first line/);
  bad("Hey Casey,\n\nStill here.\n\nBest,\nRyan O'Connor", /last line/);
  bad("Hey Casey,\n\nStill here \u2014 ping me.\n\nRyan", /em dash/);
  bad(`Hey Casey,\n\n${"word ".repeat(61)}\n\nRyan`, /cap for bump 1 is 60/);
  // Two samples I removed before launch are refused now: they name nothing.
  bad("Hey Casey,\n\nStill on my radar. Happy to pick this back up whenever it makes sense on your side.\n\nRyan", /does not name what they owe us/);
  bad("Hey Casey,\n\nNo rush on this. If anything in the registration flow needs a human on it, lmk and I will sort it.\n\nRyan", /does not name what they owe us/);
  bad(SAMPLES[0].body, /no named ask on record/, "Casey", null);
});

test("namesTheAsk: the follow-up has to say the thing they owe us, in its own words or close to them", () => {
  // GUARDS: a ping slipping through on a word every email shares ("send",
  // "know", "whether"), and an honest follow-up being refused for saying
  // "numbers" where the ask said "number".
  assert.deepEqual(askWords("the PO number").sort(), ["number", "po"]);
  assert.deepEqual(askWords("whether they will send it back"), []);
  assert.equal(namesTheAsk("If the PO is still in the works, send it over", "the PO number"), true);
  assert.equal(namesTheAsk("When the final numbers are settled, lmk", "their final seat number"), true);
  assert.equal(namesTheAsk("Still on my radar, whenever works", "the PO number"), false);
  assert.equal(namesTheAsk("send it when you know", "whether they will send it"), false, "an ask of only stop words names nothing");
});
