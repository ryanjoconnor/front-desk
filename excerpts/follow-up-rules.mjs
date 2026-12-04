/**
 * What a follow-up must say, and must never say.
 *
 * Excerpt from Front Desk's production code (the inbox half's lib.mjs).
 * Lightly edited for publication: comments shortened, nothing else. The logic
 * is unchanged.
 *
 * When our email asked a customer for something and two business days pass
 * in silence, Front Desk writes a short follow-up in my voice. The model
 * writes it, from the thread as it was actually sent; these rules decide
 * whether it can go. Two of them carry most of the weight:
 *
 *   - It must name what we are waiting on. A follow-up that asks for nothing
 *     ("still on my radar") is a ping, and pings are refused. The ask is
 *     recorded when our email is drafted, never invented at follow-up time.
 *   - None of the phrases that read as chasing. The same list keeps the
 *     close-out from pointing at the silence.
 *
 * A separate guard (not shown) refuses to send at all if anyone has written
 * on the thread since our message, if a reply is sitting unsent in Drafts, if
 * the person was already followed up today on another thread, or outside
 * business hours in New York.
 */

/** Word cap between the greeting and the sign-off, per stage. */
export const BUMP_WORD_CAP = { 1: 60, 2: 70 };

const BUMP_BANNED = [
  [/\bfollow(?:ing)?[ -]?up\b/i, "follow up"],
  [/\bcheck(?:ing)?[ -]?in\b/i, "checking in"],
  [/\bcircl(?:e|ing) back\b/i, "circling back"],
  [/\bfloat(?:ing)? this\b/i, "float this"],
  [/\bin case you missed\b/i, "in case you missed"],
  [/\bha(?:ve|d)n'?t heard\b/i, "haven't heard"],
  [/\bdidn'?t hear\b/i, "didn't hear"],
  [/\bnot heard\b/i, "not heard"],
  [/\bno response\b/i, "no response"],
  [/\bno reply\b/i, "no reply"],
  [/\bi know you'?re busy\b/i, "I know you're busy"],
  [/\bquick question\b/i, "quick question"],
  [/\bbump(?:ing)? this\b/i, "bumping this"],
  [/\btop of your inbox\b/i, "top of your inbox"],
  [/\breaching out again\b/i, "reaching out again"],
  [/\btouch(?:ing)? base\b/i, "touch base"],
  [/\bany update\b/i, "any update"],
  [/\b(?:gentle|friendly) reminder\b/i, "reminder"],
  [/\bjust wanted to\b/i, "just wanted to"],
  [/\bworth\b/i, "worth"],
  [/\byeah\b/i, "yeah"],
  [/\bper my (?:last|previous)\b/i, "per my last"],
];

// Words that name no ask. "whether they will send the PO" is named by "PO",
// never by "send" or "whether": function words and the verbs every ask shares
// are left out, so a pure ping cannot pass by saying "send" or "know".
const ASK_STOPWORDS = new Set(("a an and are as at be been but by can could did do does for from get got give had has have her his how i if in into is it its just know let lmk me more my no not of on or our out over please send sent she should so some still than that the their them then there they this those to up us was we were what when where whether which who will with would you your yours they'll we'll i'll she's he's one two any all each other back again also about after before").split(/\s+/));

/** The words of an ask that name it: four letters or more, or an acronym like PO, never a stop word. */
export function askWords(ask = "") {
  const out = new Set();
  for (const raw of String(ask).match(/[A-Za-z0-9][A-Za-z0-9'-]*/g) || []) {
    const w = raw.replace(/'s$/i, "");
    const lower = w.toLowerCase();
    if (ASK_STOPWORDS.has(lower)) continue;
    if (/^[A-Z0-9]{2,}$/.test(w) || /^\d+$/.test(w) || lower.length >= 4) out.add(lower);
  }
  return [...out];
}

/**
 * Does a follow-up's text name the ask? True when one of the ask's own words
 * is in it, matched on its first five letters (so "numbers" names "number"
 * and "payment" names "payments"). A pure ping never passes.
 */
export function namesTheAsk(text = "", ask = "") {
  const words = askWords(ask);
  if (!words.length) return false;
  const body = new Set((String(text).toLowerCase().match(/[a-z0-9][a-z0-9'-]*/g) || []).map((w) => w.replace(/'s$/, "")));
  const stem = (w) => (w.length > 5 ? w.slice(0, 5) : w);
  const stems = new Set([...body].map(stem));
  return words.some((w) => body.has(w) || stems.has(stem(w)));
}

/**
 * What is wrong with a follow-up's body, as a list; empty means send it. The
 * greeting and sign-off are my email mechanics; the phrase list is my list of
 * desperation tells; the word cap is what keeps a follow-up short.
 * `codeTokens` and `linkProblemsOf` are passed in from the drafter's shared
 * checks (no discount codes, links only as linked words).
 */
export function bumpBodyProblems(body, { firstName, stage = 1, ask = null, codeTokens = () => [], linkProblemsOf = () => [] } = {}) {
  const problems = [];
  const text = String(body || "").replace(/\r/g, "");
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return ["the body is empty"];
  if (!firstName) problems.push("no first name to greet by: pass --first-name");
  else if (lines[0] !== `Hey ${firstName},`) problems.push(`the first line must be exactly "Hey ${firstName}," (it is "${lines[0]}")`);
  const last = lines[lines.length - 1];
  if (!/^(?:Ryan|-Ry)$/.test(last)) problems.push(`the last line must be "Ryan" or "-Ry" (it is "${last}")`);
  const middle = lines.slice(1, -1).join(" ").replace(/<[^>]+>/g, " ");
  const words = middle.split(/\s+/).filter(Boolean).length;
  const cap = BUMP_WORD_CAP[stage] || BUMP_WORD_CAP[1];
  if (!words) problems.push("there is nothing between the greeting and the sign-off");
  if (words > cap) problems.push(`${words} words between greeting and sign-off; the cap for bump ${stage} is ${cap}`);
  if (text.includes("\u2014") || text.includes("--")) problems.push("an em dash or double hyphen");
  if (text.includes("!")) problems.push("an exclamation point");
  if (text.includes("$")) problems.push("a dollar sign: a bump never quotes a price");
  for (const [re, name] of BUMP_BANNED) if (re.test(middle)) problems.push(`the phrase "${name}" is on the desperation list`);
  // A follow-up names what they owe us, every time, the close-out included.
  if (!ask || !String(ask).trim()) problems.push("no named ask on record: a bump only goes when our email asked them for something we are still waiting on");
  else if (!namesTheAsk(middle, ask)) problems.push(`it does not name what they owe us (${String(ask).trim()}): say it, in a few words`);
  for (const t of codeTokens(text)) problems.push(`a code-shaped token (${t}): a bump never names a discount code`);
  for (const p of linkProblemsOf(text)) problems.push(p);
  return problems;
}
