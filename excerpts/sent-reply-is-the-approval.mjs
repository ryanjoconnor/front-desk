/**
 * A sent reply is the approval.
 *
 * Excerpt from Front Desk's production code (the inbox half's lib.mjs).
 * Lightly edited for publication: our real addresses are replaced with
 * example ones, helpers it imports are inlined, and comments are shortened.
 * The logic is unchanged.
 *
 * Why it exists: a buyer mistyped their own email at checkout. Their assistant
 * asked for the fix, the reply promising it was sent, and nothing changed:
 * both welcome emails bounced and the course roster still had the wrong
 * address the day their cohort started.
 *
 * Now a reply that promises a seat change carries the change with it. When
 * the reply is SENT, a job that runs every ten minutes makes the change in
 * the training platform. These functions decide whether it may:
 *
 *   - before the draft: is the request really from who it says
 *     (dmarcPassFor), and are they allowed to ask for this (requesterMayAsk)?
 *   - after the send: did someone we trust send a reply, and does the reply
 *     itself, not the quoted history under it, name the change (findApproval)?
 */

// Who may approve by sending. Production lists our real addresses.
export const OWNER = "owner@company.example";
export const APPROVERS = new Set([OWNER, "ops@company.example", "trainer@company.example"]);

// Our group inboxes. Mail relayed through them arrives "from" the group.
export const INBOX_ADDRESSES = ["training@company.example", "registration@company.example", "billing@company.example"];

// ----- small helpers (inlined from elsewhere in the file) -----

export function headers(msg) {
  const h = {};
  for (const x of msg.payload?.headers || []) h[x.name.toLowerCase()] = x.value;
  return h;
}

/** Every value of one header, top first. Authentication-Results repeats. */
export function headerValues(msg, name) {
  const n = name.toLowerCase();
  return (msg?.payload?.headers || []).filter((x) => x.name.toLowerCase() === n).map((x) => x.value);
}

/** The bare address out of a `Display Name <a@b.c>` header value. */
export function addrOf(s = "") {
  const m = s.match(/<([^>]+)>/);
  return (m ? m[1] : s).trim().toLowerCase();
}

export const domainOf = (email = "") => String(email).split("@").pop().toLowerCase();

const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// ----- who really sent it, and did Google confirm it -----

/**
 * Who really wrote a message. Mail through a group arrives From the group
 * ("Jane via Registration <registration@...>"); the person is in
 * X-Original-Sender, or Reply-To.
 */
export function realSender(msg) {
  const h = headers(msg);
  const original = addrOf(h["x-original-sender"] || "");
  if (original.includes("@")) return original;
  const from = addrOf(h.from || "");
  if (INBOX_ADDRESSES.includes(from) && h["reply-to"]) return addrOf(h["reply-to"]);
  return from;
}

/**
 * Google's own verdict, on delivery to us, that a message really came from
 * `domain`. Only the TOP Authentication-Results header counts: Google adds it
 * on delivery, and any header below it could have been written by the sender.
 *
 * Mail through one of our groups is judged ONLY by the verdict Google
 * recorded when the group received the original, inside
 * `arc=pass (... dmarc=pass fromdomain=X)`. The delivery's own `dmarc=pass`
 * is worthless there: the group re-signs as our domain, so a forged colleague
 * address sent to a group would pass it. No verdict on the original, or a
 * failed one, is a fail. Mail delivered straight to us is judged by its own
 * `dmarc=pass header.from=X`, and only when the From header is the real
 * sender.
 */
export function dmarcPassFor(msg, domain) {
  const top = headerValues(msg, "Authentication-Results")[0] || "";
  if (!/^\s*mx\.google\.com\s*;/i.test(top) || !domain) return false;
  const d = escapeRe(domain.toLowerCase());
  const original = (top.match(/\barc=pass\s*\(([^)]*)\)/i) || [])[1] || "";
  if (/\bdmarc=\w+/i.test(original)) return new RegExp(`\\bdmarc=pass\\s+fromdomain=${d}(?![\\w.-])`, "i").test(original);
  if (headerValues(msg, "X-Original-Sender").length) return false;
  if (addrOf(headers(msg).from || "") !== realSender(msg)) return false;
  return new RegExp(`(?:^|;)\\s*dmarc=pass\\b[^;]*\\bheader\\.from=${d}(?![\\w.-])`, "i").test(top);
}

/**
 * May this requester ask for this change?
 *   - Google confirms the sender, always.
 *   - The registered address itself (the buyer, or the person being changed)
 *     may ask for anything, including a move to a personal address.
 *   - Anyone else at the order's company (not a personal domain) may ask, but
 *     an address fix must stay on that company's domain.
 */
export function requesterMayAsk({ requester, authenticated, holder, buyer, change, isPersonalDomain }) {
  const who = String(requester || "").toLowerCase();
  const d = domainOf(who);
  if (!authenticated) return { ok: false, reason: `Google could not confirm that the request really came from ${who} (no DMARC pass for ${d})` };
  if (who === holder || (buyer && who === buyer)) return { ok: true, rule: "the registered address" };
  if (isPersonalDomain(d)) {
    return { ok: false, reason: `${who} is a personal address and is not the one on the order (${[holder, buyer].filter(Boolean).join(" or ")})` };
  }
  const company = [domainOf(holder), domainOf(buyer || holder)];
  if (!company.includes(d)) return { ok: false, reason: `${who} is not at the order's company (${[...new Set(company)].join(", ")})` };
  if (change.kind === "email" && domainOf(change.to) !== d) {
    return { ok: false, reason: `a colleague at ${d} may move the seat only to another ${d} address; a move to ${change.to} has to be asked for from ${holder} itself` };
  }
  return { ok: true, rule: `a colleague at ${d}` };
}

// ----- does the sent reply say the change -----

/**
 * The facts a reply must contain to approve a change, each with the wordings
 * that count: the new address, or the cohort's number, name or start date,
 * or the new last day of access.
 */
export function promiseFacts(spec, cohort = null) {
  if (spec.kind === "email") return [[spec.to]];
  const dayWordings = (iso) => {
    const [, m, d] = iso.split("-").map(Number);
    const month = MONTHS[m - 1];
    return [`${month} ${d}`, `${month.slice(0, 3)} ${d}`, `${month.slice(0, 3)}. ${d}`];
  };
  if (spec.kind === "access") return [dayWordings(spec.lastDay)];
  return [[`Cohort ${cohort.number}`, ...(cohort.name ? [cohort.name] : []), ...dayWordings(cohort.startISO)]];
}

/** The reply's own words: quoted history cut off ("On ... wrote:", "> " lines, an Outlook header block). */
export function ownText(body = "") {
  const text = String(body).replace(/\r/g, "");
  const cuts = [
    text.search(/^On [^\n]*(?:\n[^\n]*)?wrote:\s*$/m),
    text.search(/^-{2,}\s*Original Message/im),
    text.search(/^From: [^\n]+\n(?:Sent|Date): /m),
  ].filter((i) => i >= 0);
  const mine = cuts.length ? text.slice(0, Math.min(...cuts)) : text;
  return mine
    .split("\n")
    .filter((l) => !/^\s*>/.test(l))
    .join("\n");
}

/** The first wording of each fact the text does not contain. "Nov 2" never matches "Nov 20". */
export function missingFacts(text, facts) {
  const flat = String(text).replace(/\s+/g, " ").toLowerCase();
  return facts
    .filter((alts) => !alts.some((a) => new RegExp(`(?<![\\w@.-])${escapeRe(a.toLowerCase())}(?![\\w-]|\\.\\w)`).test(flat)))
    .map((alts) => alts[0]);
}

/**
 * Has an approver SENT a reply on the thread since the draft, and does it say
 * the change? `messages` are [{ id, at, from (real sender), sent, draft,
 * text (ownText), authenticated }]. The owner's replies are trusted by the
 * SENT label (they are in the owner's Sent mail); a colleague's only with
 * Google's DMARC pass, so a forged "done, moved you" counts for nothing. The
 * first approver reply decides:
 *   { approved: { id, from, at } }            it names every fact: act
 *   { replied: { id, from, at, missing } }    it does not: do not act, flag it
 *   null                                      nothing sent yet
 */
export function findApproval(messages, { since, facts, approvers = APPROVERS }) {
  const sorted = [...(messages || [])].sort((a, b) => a.at - b.at);
  for (const m of sorted) {
    if (m.draft || m.at < since || !approvers.has(m.from)) continue;
    const trusted = m.from === OWNER ? Boolean(m.sent) : Boolean(m.authenticated);
    if (!trusted) continue;
    const missing = missingFacts(m.text, facts);
    const at = new Date(m.at).toISOString();
    return missing.length ? { replied: { id: m.id, from: m.from, at, missing } } : { approved: { id: m.id, from: m.from, at } };
  }
  return null;
}
