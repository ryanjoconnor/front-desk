"""Shared drawing kit for the README graphics in this series of case studies.

Matches ryanjoconnor.com: Hanken Grotesk, paper and ink, one red accent, and the
per-agent card colors from the site's "AI agents I built" section.
"""
import base64
import difflib
import html
import pathlib
import re

HERE = pathlib.Path(__file__).parent
FONT_FILE = HERE / "hanken-latin.woff2"

PAPER = "#f1efea"
PAPER_2 = "#e6e3dc"
INK = "#161616"
INK_SOFT = "#2a2a2a"
MUTED = "#6c6a65"
MUTED_DARK = "#a3a09a"
RED = "#e2462b"
TONE_RED = "#c8391f"
NAVY = "#22305a"
FOREST = "#1f4d3d"
SAND = "#b59a6a"
LILAC = "#6b5a9a"

THEMES = {
    "light": dict(bg=PAPER, panel="#fbfaf7", ink=INK, soft="#3a3936", muted=MUTED, line="rgba(22,22,22,0.14)", node_line="rgba(22,22,22,0.12)", ghost="rgba(22,22,22,0.05)"),
    "dark": dict(bg="#121212", panel="#1f1f1e", ink=PAPER, soft="#d9d6cf", muted=MUTED_DARK, line="rgba(241,239,234,0.16)", node_line="rgba(241,239,234,0.12)", ghost="rgba(241,239,234,0.05)"),
}


def esc(s):
    return html.escape(str(s), quote=True)


def font_face():
    data = base64.b64encode(FONT_FILE.read_bytes()).decode()
    return (
        "@font-face{font-family:'Hanken';font-style:normal;font-weight:100 900;"
        f"src:url(data:font/woff2;base64,{data}) format('woff2');}}"
    )


def svg(width, height, body, *, title, desc, css="", rounded=None, bg=None):
    """A complete SVG document with the font embedded and an accessible title."""
    clip = ""
    bgrect = ""
    if bg:
        r = rounded or 0
        bgrect = f'<rect width="{width}" height="{height}" rx="{r}" fill="{bg}"/>'
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" role="img" aria-labelledby="t d">
<title id="t">{esc(title)}</title>
<desc id="d">{esc(desc)}</desc>
<!-- Type: Hanken Grotesk (c) The Hanken Grotesk Project Authors, SIL Open Font License 1.1. -->
<style>{font_face()}
text{{font-family:'Hanken','Helvetica Neue',Arial,sans-serif;}}
{css}</style>
{clip}{bgrect}
{body}
</svg>
"""


def text(x, y, s, *, size, weight=400, fill, anchor="start", ls=0, opacity=None, cls=None, extra=""):
    o = f' opacity="{opacity}"' if opacity is not None else ""
    c = f' class="{cls}"' if cls else ""
    spacing = f' letter-spacing="{ls}"' if ls else ""
    return (f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{fill}" '
            f'text-anchor="{anchor}"{spacing}{o}{c}{extra}>{esc(s)}</text>')


def lines(x, y, rows, *, size, lh, **kw):
    return "\n".join(text(x, y + i * lh, r, size=size, **kw) for i, r in enumerate(rows))


def grain(id_="grain", opacity=0.07):
    """A film-grain filter, so flat color fields read as paper, not plastic."""
    return f"""<filter id="{id_}" x="0" y="0" width="100%" height="100%">
<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" result="n"/>
<feColorMatrix type="saturate" values="0" in="n" result="g"/>
<feComponentTransfer in="g"><feFuncA type="linear" slope="{opacity}"/></feComponentTransfer>
</filter>"""


def check_icon(cx, cy, r, *, ring, tick):
    return (f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{ring}"/>'
            f'<path d="M{cx - r * 0.42} {cy + r * 0.02} L{cx - r * 0.1} {cy + r * 0.34} L{cx + r * 0.45} {cy - r * 0.3}" '
            f'fill="none" stroke="{tick}" stroke-width="{r * 0.22:.2f}" stroke-linecap="round" stroke-linejoin="round"/>')


def write(path, content):
    path = pathlib.Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content)
    return path


_TOK = re.compile(r"""(#[0-9a-fA-F]{3,8}\b|"[^"]*"|'[^']*'|[^\s"'#<>=]+|[<>=]|\s+|.)""", re.S)


def themed(light, dark):
    """One SVG for both of GitHub's themes: the light drawing, which turns into the dark one when the
    viewer is in dark mode (a prefers-color-scheme rule inside the SVG).

    Why one file: GitHub's phone app shows a plain <img> but cannot load the dark source of a
    <picture>, so a light/dark pair broke there. The two drawings must be the same apart from
    fill and stroke colours, and filters the dark one leaves out; anything else stops the build."""
    a, b = _TOK.findall(light), _TOK.findall(dark)
    assert "".join(a) == light and "".join(b) == dark
    out, tags, keys = [], [], {}
    want_name, cur = False, None

    def key(prop, value):
        return keys.setdefault((prop, value), f"d{len(keys) + 1}")

    def emit(tok):
        nonlocal want_name, cur
        out.append(tok)
        if want_name and re.match(r"[A-Za-z]", tok):
            cur = [len(out), set()]
            tags.append(cur)
        want_name = tok == "<"

    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op in ("equal", "replace") and i2 - i1 == j2 - j1:
            for k in range(i2 - i1):
                x, y = a[i1 + k], b[j1 + k]
                if x != y:
                    prop = a[i1 + k - 2]
                    if a[i1 + k - 1] != "=" or prop not in ("fill", "stroke") or cur is None:
                        raise ValueError(f"light and dark differ outside a colour: {x[:40]!r} vs {y[:40]!r}")
                    cur[1].add(key(prop, y.strip("'\"")))
                emit(x)
        elif op == "delete" and re.fullmatch(r"(\s+filter='url\(#[\w-]+\)')+", "".join(a[i1:i2])):
            cur[1].add(key("filter", "none"))
            for x in a[i1:i2]:
                emit(x)
        else:
            raise ValueError(f"light and dark differ in shape: {op} {''.join(a[i1:i2])[:60]!r} vs {''.join(b[j1:j2])[:60]!r}")
    for pos, ks in reversed(tags):
        if ks:
            out.insert(pos, f' data-dk="{" ".join(sorted(ks, key=lambda s: int(s[1:])))}"')
    rules = "".join(f'[data-dk~="{k}"]{{{p}:{v}}}' for (p, v), k in keys.items())
    merged = "".join(out)
    assert merged.count("</style>") == 1
    return merged.replace("</style>", f"@media (prefers-color-scheme: dark){{{rules}}}</style>", 1)


def write_themed(path, draw):
    """Write draw("light") and draw("dark") as one SVG that follows the viewer's theme."""
    return write(path, themed(draw("light"), draw("dark")))


REDUCED_MOTION = ("@media (prefers-reduced-motion: reduce){.anim{animation:none!important;opacity:1!important;"
                  "transform:none!important}.lit{display:none}}")


def agent_hero(*, card, eyebrow_fill, label, name, subtitle, right, css="", title, desc,
               W=1280, H=600, grain_opacity=0.09, name_size=108, fg=PAPER, eyebrow="AI AGENTS I BUILT"):
    """The site's agent-card anatomy on the left, an agent-specific picture on the right.

    `right` is SVG markup drawn in the right-hand half (x from 648). `fg` is the card's
    text colour (paper on the dark cards, ink on the paper one). A `name` given as a
    list of two lines is set smaller, with the subtitle moved down to make room.
    The left-hand text is centred top to bottom, level with the picture beside it."""
    p = fg
    if isinstance(name, list):
        name_y = 226
        sub_y = name_y + round(name_size * 0.94) * (len(name) - 1) + 58
    else:
        name_y, sub_y = 254, 318
    top = 78 - 12                                  # cap height of the eyebrow
    bottom = sub_y + 45 * (len(subtitle) - 1) + 9  # descenders of the subtitle's last line
    dy = round(H / 2 + 6 - (top + bottom) / 2)
    if isinstance(name, list):
        nl = lines(66, name_y + dy, name, size=name_size, lh=round(name_size * 0.94), weight=600, fill=p, ls=-3)
    else:
        nl = text(66, name_y + dy, name, size=name_size, weight=600, fill=p, ls=-3.5)
    b = [f"<defs>{grain(opacity=grain_opacity)}<clipPath id='c'><rect width='{W}' height='{H}' rx='28'/></clipPath></defs>",
         f"<g clip-path='url(#c)'><rect width='{W}' height='{H}' fill='{card}'/><rect width='{W}' height='{H}' filter='url(#grain)'/></g>",
         f"<rect x='.5' y='.5' width='{W-1}' height='{H-1}' rx='28' fill='none' stroke='{p}' stroke-opacity='.10'/>",
         text(72, 78 + dy, eyebrow, size=15, weight=700, fill=eyebrow_fill, ls=2.4),
         text(72, 128 + dy, label, size=17, weight=700, fill=p, ls=2.6, opacity=.82),
         f"<line x1='72' y1='{148 + dy}' x2='552' y2='{148 + dy}' stroke='{p}' stroke-opacity='.28'/>",
         nl,
         lines(72, sub_y + dy, subtitle, size=33, lh=45, weight=400, fill=p, opacity=.74),
         right]
    return svg(W, H, "\n".join(b), css=css + REDUCED_MOTION, title=title, desc=desc)


def stat_strip(theme, items, *, title, desc, W=1200, H=190):
    """A row of big numbers on rules, like the site's stats. items: (big, small_or_None, [label rows])."""
    t = THEMES[theme]
    b = []
    n = len(items)
    gap = 30
    cw = (W - 12 - gap * (n - 1)) / n
    for i, (big, small, label) in enumerate(items):
        x = round(i * (cw + gap) + 6, 1)
        b.append(f"<line x1='{x}' y1='12' x2='{x+cw:.1f}' y2='12' stroke='{t['ink']}' stroke-opacity='.85' stroke-width='2'/>")
        if i == 0:
            b.append(f"<line x1='{x}' y1='12' x2='{x+40}' y2='12' stroke='{RED}' stroke-width='4'/>")
        b.append(f"<text x='{x}' y='92' font-size='66' font-weight='600' fill='{t['ink']}' letter-spacing='-2.5'>{esc(big)}"
                 + (f"<tspan font-size='34' fill='{t['muted']}' letter-spacing='-0.5'>{esc(small)}</tspan>" if small else "") + "</text>")
        b.append(lines(x, 130, label, size=18, lh=25, weight=500, fill=t["muted"]))
    return svg(W, H, "\n".join(b), title=title, desc=desc)
