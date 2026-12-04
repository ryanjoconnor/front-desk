"""Front Desk README graphics: hero, stats strip, how-it-works flow."""
import pathlib
import sys
from kit import *  # noqa: F403

OUT = sys.argv[1] if len(sys.argv) > 1 else str(pathlib.Path(__file__).resolve().parent.parent / "assets")
CARD = "#262625"  # the site's Front Desk card: charcoal

REDUCED = "@media (prefers-reduced-motion: reduce){.anim{animation:none!important;opacity:1!important;transform:none!important}.dot{display:none}}"


def hero():
    css = (
        ".row{opacity:0;animation:rise .7s cubic-bezier(.16,1,.3,1) forwards}"
        ".r1{animation-delay:.5s}.r2{animation-delay:1.1s}.r3{animation-delay:1.7s}"
        "@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}"
        ".sent{animation:pulse 2.4s ease-in-out .2s 2}"
        "@keyframes pulse{50%{opacity:.55}}"
    )
    p = PAPER
    b = []
    # right: the reply as sent, and what happened next
    x, y, w = 648, 72, 560
    b.append(f"<rect x='{x}' y='{y}' width='{w}' height='238' rx='18' fill='{p}'/>")
    b.append(f"<circle cx='{x+40}' cy='{y+44}' r='18' fill='{INK}'/>")
    b.append(text(x + 40, y + 50, "RO", size=13, weight=700, fill=p, anchor="middle", ls=.6))
    b.append(text(x + 72, y + 40, "Re: Moving Sam to the March cohort", size=20, weight=600, fill=INK, ls=-.2))
    b.append(text(x + 72, y + 64, "Ryan O'Connor to Morgan Lee", size=15, weight=500, fill=MUTED))
    b.append(f"<line x1='{x+24}' y1='{y+88}' x2='{x+w-24}' y2='{y+88}' stroke='{INK}' stroke-opacity='.10'/>")
    b.append(lines(x + 24, y + 124, ["Hey Morgan, done: Sam moves to the March 2", "cohort, and the welcome email is on its way."], size=19, lh=29, weight=400, fill="#2b2a28"))
    b.append(f"<g class='sent anim'><rect x='{x+24}' y='{y+180}' width='132' height='32' rx='16' fill='{RED}'/>")
    b.append(text(x + 90, y + 201, "SENT BY RYAN", size=12.5, weight=700, fill=p, anchor="middle", ls=1.4) + "</g>")
    b.append(text(x + 170, y + 201, "10:42 AM · the send is the approval", size=14.5, weight=500, fill=MUTED))
    b.append(text(x, 362, "WHAT FRONT DESK DID NEXT, ON ITS OWN", size=13.5, weight=700, fill=p, ls=2.2, opacity=.55))
    b.append(f"<line x1='{x+14}' y1='398' x2='{x+14}' y2='512' stroke='{p}' stroke-opacity='.18' stroke-dasharray='3 5'/>")
    steps = [
        ("Moved Sam to the March 2 cohort in the platform", "10:49"),
        ("Checked the platform really shows the change", "10:49"),
        ("Noted it on the HubSpot deal, closed the loop", "10:50"),
    ]
    for i, (label, t) in enumerate(steps):
        yy = 398 + i * 57
        b.append(f"<g class='row r{i+1} anim'>")
        b.append(f"<rect x='{x-4}' y='{yy-22}' width='{w+4}' height='44' rx='12' fill='{p}' fill-opacity='.05'/>")
        b.append(check_icon(x + 14, yy, 12, ring=RED, tick=p))
        b.append(text(x + 40, yy + 6.5, label, size=17.5, weight=500, fill=p, opacity=.92))
        b.append(text(x + w - 16, yy + 6.5, t, size=15, weight=500, fill=p, opacity=.5, anchor="end"))
        b.append("</g>")
    return agent_hero(card=CARD, eyebrow_fill=RED, label="CUSTOMERS", name="Front Desk",
                      subtitle=["Answers customer email, then does", "what the reply promised."], numeral="01",
                      right="\n".join(b), css=css,
                      title="Front Desk: answers customer email, then does what the reply promised.",
                      desc="A reply sent by Ryan promising a seat move, followed by three actions Front Desk took on its own within ten minutes: it moved the seat, checked the platform shows it, and noted it on the HubSpot deal.")


def stats(theme):
    t = THEMES[theme]
    W, H = 1200, 190
    items = [
        ("11", None, ["systems connected"]),
        ("4", None, ["scheduled jobs"]),
        ("361", None, ["tests, each naming", "the failure it guards"]),
        ("406", None, ["inbox threads", "handled"]),
        ("65", "/72", ["escalations raised", "and closed"]),
    ]
    b = []
    cw, gap = 216, 30
    for i, (big, small, label) in enumerate(items):
        x = i * (cw + gap) + 6
        b.append(f"<line x1='{x}' y1='12' x2='{x+cw}' y2='12' stroke='{t['ink']}' stroke-opacity='.85' stroke-width='2'/>")
        if i == 0:
            b.append(f"<line x1='{x}' y1='12' x2='{x+40}' y2='12' stroke='{RED}' stroke-width='4'/>")
        b.append(f"<text x='{x}' y='92' font-size='66' font-weight='600' fill='{t['ink']}' letter-spacing='-2.5'>{esc(big)}"
                 + (f"<tspan font-size='34' fill='{t['muted']}' letter-spacing='-0.5'>{esc(small)}</tspan>" if small else "") + "</text>")
        b.append(lines(x, 130, label, size=18, lh=25, weight=500, fill=t["muted"]))
    return svg(W, H, "\n".join(b),
               title="Front Desk at a glance",
               desc="11 systems connected, 4 scheduled jobs, 361 tests each naming the failure it guards, 406 inbox threads handled, 65 of 72 escalations raised and closed.")


def flow(theme):
    t = THEMES[theme]
    W, H = 1200, 724
    panel = PAPER if theme == "light" else "#161616"
    node = t["panel"] if theme == "light" else "#222221"
    # The loop plays as a sequence: each step lights up in turn, the run waits
    # at Send (the one human step), then the rest follow. SMIL, not CSS motion,
    # because it runs inside an <img> in every browser GitHub supports.
    css = "@media (prefers-reduced-motion: reduce){.lit{display:none}}"
    cols = [64, 340, 616, 892]
    cw, ch = 244, 140
    r1, r2 = 216, 508
    nodes = [
        (cols[0], r1, "01", "Read", ["Six inboxes and the", "website form, every run"]),
        (cols[1], r1, "02", "Gather", ["HubSpot, Stripe, the order,", "live prices from site code"]),
        (cols[2], r1, "03", "Decide", ["Reply, escalate or skip.", "Never a silent drop."]),
        (cols[3], r1, "04", "Draft", ["In my voice, checked by", "guards before it exists"]),
        (cols[3], r2, "05", "Send", ["A person sends it.", "The send is the approval."]),
        (cols[2], r2, "06", "Act", ["Invoice, reissue, seat", "move, access extension"]),
        (cols[1], r2, "07", "Verify", ["Done only when HubSpot", "shows the change"]),
        (cols[0], r2, "08", "Follow up", ["Two business days, and", "it names what we need"]),
    ]
    b = ["<defs><filter id='lift' x='-10%' y='-10%' width='120%' height='130%'><feDropShadow dx='0' dy='6' stdDeviation='9' flood-color='#161616' flood-opacity='.07'/></filter></defs>",
         f"<rect width='{W}' height='{H}' rx='24' fill='{panel}'/>",
         f"<rect x='.5' y='.5' width='{W-1}' height='{H-1}' rx='24' fill='none' stroke='{t['ink']}' stroke-opacity='.08'/>"]
    b.append(text(64, 76, "EIGHT STEPS, ONE PERSON", size=15, weight=700, fill=RED, ls=2.4))
    b.append(text(62, 128, "One human step. Everything around it, automated.", size=38, weight=600, fill=t["ink"], ls=-1))
    # connectors (drawn first, so the travelling dot slips under each card)
    line = t["ink"]
    def arrow(x1, y1, x2, y2):
        return (f"<line x1='{x1}' y1='{y1}' x2='{x2}' y2='{y2}' stroke='{line}' stroke-opacity='.35' stroke-width='2'/>")
    def head(x, y, d):
        pts = {"r": f"{x},{y} {x-9},{y-6} {x-9},{y+6}", "l": f"{x},{y} {x+9},{y-6} {x+9},{y+6}", "d": f"{x},{y} {x-6},{y-9} {x+6},{y-9}"}[d]
        return f"<polygon points='{pts}' fill='{line}' fill-opacity='.55'/>"
    for i in range(3):
        x1, x2 = cols[i] + cw, cols[i + 1]
        b.append(arrow(x1, r1 + 70, x2 - 2, r1 + 70)); b.append(head(x2, r1 + 70, "r"))
    b.append(arrow(cols[3] + cw / 2, r1 + ch, cols[3] + cw / 2, r2 - 2)); b.append(head(cols[3] + cw / 2, r2, "d"))
    for i in (3, 2, 1):
        x1, x2 = cols[i], cols[i - 1] + cw
        b.append(arrow(x1, r2 + 70, x2 + 2, r2 + 70)); b.append(head(x2, r2 + 70, "l"))
    # branches out of Decide: kept left of the Draft-to-Send connector
    bx = cols[2]
    px, pw = bx - 140, 384
    b.append(f"<path d='M{bx+60} {r1+ch} V{r1+ch+40}' stroke='{line}' stroke-opacity='.35' stroke-width='2' stroke-dasharray='4 5' fill='none'/>")
    for j, label in enumerate(["Needs me: escalated, kept in my digest", "Not ours: skipped, with a reason"]):
        py = r1 + ch + 40 + j * 46
        b.append(f"<rect x='{px}' y='{py}' width='{pw}' height='36' rx='18' fill='{t['ghost']}' stroke='{line}' stroke-opacity='.22' stroke-dasharray='4 4'/>")
        b.append(text(px + 20, py + 23.5, label, size=15.5, weight=500, fill=t["soft"]))
    for (x, y, num, name, body) in nodes:
        human = num == "05"
        fill = RED if human else node
        ink = PAPER if human else t["ink"]
        sub = PAPER if human else t["soft"]
        stroke = "" if human else f" stroke='{t['ink']}' stroke-opacity='.10'"
        shadow = " filter='url(#lift)'" if theme == "light" else ""
        b.append(f"<rect x='{x}' y='{y}' width='{cw}' height='{ch}' rx='16' fill='{fill}'{stroke}{shadow}/>")
        b.append(text(x + 22, y + 34, num, size=14, weight=700, fill=ink, ls=1.6, opacity=.55 if not human else .8))
        if human:
            b.append(text(x + cw - 20, y + 34, "ONLY HUMAN STEP", size=12, weight=700, fill=PAPER, ls=1.6, anchor="end", opacity=.9))
        b.append(text(x + 22, y + 70, name, size=27, weight=600, fill=ink, ls=-.6))
        b.append(lines(x + 22, y + 100, body, size=16.5, lh=23, weight=500, fill=sub, opacity=.95))
    b.append(lit_sequence(nodes, cols, cw, ch, r1, r2, t))
    b.append(text(64, H - 40, "Every thread ends in a reply, an escalation or a recorded skip, and every promise closes only when the system of record shows it.",
                  size=16, weight=500, fill=t["muted"]))
    return svg(W, H, "\n".join(b), css=css,
               title="How Front Desk works: one human step, everything around it automated",
               desc="Eight steps. 1 Read six inboxes and the website form. 2 Gather HubSpot, Stripe, the order and live prices. 3 Decide: reply, escalate or skip; escalations stay in Ryan's digest, skips carry a reason. 4 Draft in Ryan's voice, checked by guards. 5 A person sends it: the only human step, and the send is the approval. 6 Act: invoice, reissue, seat move, access extension. 7 Verify: done only when HubSpot shows the change. 8 Follow up after two business days, naming what is needed.")



def lit_sequence(nodes, cols, cw, ch, r1, r2, t):
    """Overlays that light each step in order, hold at Send, then reset."""
    T, fade, draw = 15.0, 0.25, 0.45
    off_at, off_end = 13.0, 13.6
    k = lambda sec: f"{sec / T:.4f}"
    anim = lambda attr, values, times: (f"<animate attributeName='{attr}' dur='{T}s' repeatCount='indefinite' "
                                        f"values='{values}' keyTimes='{';'.join(times)}'/>")
    on_off = lambda s0, ramp: anim("opacity", "0;0;1;1;0;0", ["0", k(s0), k(s0 + ramp), k(off_at), k(off_end), "1"])
    # connector geometry between consecutive steps, in the order the run takes
    conns = []
    for i in range(3):
        conns.append((cols[i] + cw, r1 + 70, cols[i + 1] - 2, r1 + 70))
    conns.append((cols[3] + cw / 2, r1 + ch, cols[3] + cw / 2, r2 - 2))
    for i in (3, 2, 1):
        conns.append((cols[i], r2 + 70, cols[i - 1] + cw + 2, r2 + 70))
    out = ["<g class='lit'>"]
    s = 0.4
    for i, (x, y, num, name, body) in enumerate(nodes):
        human = num == "05"
        if human:
            out.append(f"<rect x='{x-7}' y='{y-7}' width='{cw+14}' height='{ch+14}' rx='22' fill='none' stroke='{RED}' stroke-width='2' opacity='0'>"
                       + on_off(s, fade) + "</rect>")
            out.append(f"<rect x='{x-7}' y='{y-7}' width='{cw+14}' height='{ch+14}' rx='22' fill='{RED}' opacity='0'>"
                       + anim("opacity", "0;0;.16;0;0", ["0", k(s), k(s + .2), k(s + 1.4), "1"]) + "</rect>")
        else:
            out.append(f"<rect x='{x}' y='{y}' width='{cw}' height='{ch}' rx='16' fill='none' stroke='{RED}' stroke-width='2.5' opacity='0'>"
                       + on_off(s, fade) + "</rect>")
            out.append(f"<text x='{x+22}' y='{y+34}' font-size='14' font-weight='700' fill='{RED}' letter-spacing='1.6' opacity='0'>{num}"
                       + on_off(s, fade) + "</text>")
        dwell = 2.4 if human else 0.8
        if i < len(conns):
            x1, y1, x2, y2 = conns[i]
            L = abs(x2 - x1) + abs(y2 - y1)
            c0 = s + dwell
            out.append(f"<line x1='{x1}' y1='{y1}' x2='{x2}' y2='{y2}' stroke='{RED}' stroke-width='2.5' "
                       f"stroke-dasharray='{L:.0f} {L:.0f}' stroke-dashoffset='{L:.0f}' opacity='0'>"
                       + anim("stroke-dashoffset", f"{L:.0f};{L:.0f};0;0", ["0", k(c0), k(c0 + draw), "1"])
                       + on_off(c0, 0.01) + "</line>")
            s = c0 + draw
    out.append("</g>")
    return "\n".join(out)

def failures(md_path):
    """(date, title, in_code) for each dated entry in the failure log."""
    import datetime, re
    text_ = open(md_path).read()
    out = []
    parts = re.split(r"\n(?=\*\*\d{1,2} [A-Z][a-z]+\. )", text_)
    for p in parts:
        m = re.match(r"\*\*(\d{1,2}) ([A-Z][a-z]+)\. ([^*]+)\*\*", p)
        if not m:
            continue
        d = datetime.datetime.strptime(f"{m[1]} {m[2]} 2026", "%d %B %Y").date()
        rule = p[p.find("Rule now"):] if "Rule now" in p else ""
        out.append((d, m[3].strip(), "(in code)" in rule))
    return out


def timeline(theme, md_path):
    import datetime
    t = THEMES[theme]
    W, H = 1200, 470
    items = failures(md_path)
    n, coded = len(items), sum(1 for i in items if i[2])
    start, end = datetime.date(2026, 7, 24), datetime.date(2026, 12, 6)
    x0, x1, axis = 70, 1130, 352
    X = lambda d: x0 + (d - start).days / (end - start).days * (x1 - x0)
    b = []
    b.append(text(64, 64, "EVERY RULE CAME FROM A REAL MISS", size=15, weight=700, fill=RED, ls=2.4))
    b.append(f"<text x='62' y='114' font-size='38' font-weight='600' fill='{t['ink']}' letter-spacing='-1'>{n} failures, {n} rules."
             f"<tspan fill='{t['muted']}'> {coded} enforced in code.</tspan></text>")
    # axis and months
    b.append(f"<line x1='{x0}' y1='{axis}' x2='{x1}' y2='{axis}' stroke='{t['ink']}' stroke-opacity='.35' stroke-width='1.5'/>")
    for mth, name in [(8, "Aug"), (9, "Sep"), (10, "Oct"), (11, "Nov"), (12, "Dec")]:
        x = X(datetime.date(2026, mth, 1))
        b.append(f"<line x1='{x}' y1='{axis-6}' x2='{x}' y2='{axis+6}' stroke='{t['ink']}' stroke-opacity='.35' stroke-width='1.5'/>")
        b.append(text(x, axis + 30, name, size=15, weight=600, fill=t["muted"], anchor="middle", ls=.5))
    # the six silent weeks
    a, z = X(datetime.date(2026, 7, 31)) + 12, X(datetime.date(2026, 9, 8)) - 12
    b.append(f"<path d='M{a} {axis-18} V{axis-28} H{z} V{axis-18}' fill='none' stroke='{t['muted']}' stroke-width='1.5' stroke-dasharray='3 4'/>")
    b.append(text((a + z) / 2, axis - 40, "six weeks before anyone looked", size=15, weight=500, fill=t["muted"], anchor="middle"))
    # dots: each takes the lowest level where no other dot sits within reach
    placed, pos = [], {}
    for d, title, code in sorted(items):
        x = X(d)
        k = 0
        while any(lvl == k and abs(px - x) < 19 for px, lvl in placed):
            k += 1
        placed.append((x, k))
        y = axis - 18 - k * 21
        top = pos.get(d)
        pos[d] = (x, min(y, top[1]) if top else y)
        if code:
            b.append(f"<circle cx='{x:.1f}' cy='{y}' r='8.5' fill='{RED}'/>")
        else:
            b.append(f"<circle cx='{x:.1f}' cy='{y}' r='7.5' fill='{t['bg'] if theme=='dark' else PAPER}' stroke='{t['ink']}' stroke-opacity='.75' stroke-width='2'/>")
    # call-outs: (date, text, label y, anchor)
    calls = [
        (datetime.date(2026, 7, 31), ["Jul 31", "The first version died", "and nobody noticed"], 196, "start"),
        (datetime.date(2026, 9, 30), ["Sep 30", "Told three times that", "an invoice was coming"], 170, "end"),
        (datetime.date(2026, 10, 15), ["Oct 15", "Follow-ups that", "asked for nothing"], 170, "start"),
        (datetime.date(2026, 12, 1), ["Dec 1", "Escalating a question whose", "answer is always yes"], 196, "end"),
    ]
    for d, rows, ly, anchor in calls:
        x, top = pos[d]
        b.append(f"<line x1='{x:.1f}' y1='{top-14}' x2='{x:.1f}' y2='{ly+50}' stroke='{t['ink']}' stroke-opacity='.3' stroke-width='1.2'/>")
        tx = x + (10 if anchor == "start" else -10)
        b.append(text(tx, ly, rows[0], size=14, weight=700, fill=RED, ls=1, anchor=anchor))
        b.append(lines(tx, ly + 24, rows[1:], size=16.5, lh=22, weight=500, fill=t["ink"], anchor=anchor))
    # legend
    ly = H - 34
    b.append(f"<circle cx='76' cy='{ly-5}' r='7.5' fill='{RED}'/>")
    b.append(text(92, ly, "rule enforced in code", size=15, weight=500, fill=t["muted"]))
    b.append(f"<circle cx='276' cy='{ly-5}' r='6.5' fill='none' stroke='{t['ink']}' stroke-opacity='.75' stroke-width='2'/>")
    b.append(text(292, ly, "rule written into the instructions", size=15, weight=500, fill=t["muted"]))
    b.append(text(W - 64, ly, "Jul 31 to Dec 1, 2026", size=15, weight=500, fill=t["muted"], anchor="end"))
    return svg(W, H, "\n".join(b),
               title=f"{n} failures, {n} rules, {coded} enforced in code",
               desc="A timeline from July to December 2026 with one dot per failure that became a rule. " +
                    " ".join(f"{d:%b %-d}: {title}{' (in code)' if c else ''}." for d, title, c in items))


if __name__ == "__main__":
    log = sys.argv[2] if len(sys.argv) > 2 else str(pathlib.Path(__file__).resolve().parent.parent / "docs" / "rules-from-failures.md")
    write(f"{OUT}/hero.svg", hero())
    for th in ("light", "dark"):
        write(f"{OUT}/stats-{th}.svg", stats(th))
        write(f"{OUT}/flow-{th}.svg", flow(th))
        write(f"{OUT}/timeline-{th}.svg", timeline(th, log))
    print("wrote", OUT)
