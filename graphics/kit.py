"""Shared drawing kit for the README graphics in this series of case studies.

Matches ryanjoconnor.com: Hanken Grotesk, paper and ink, one red accent, and the
per-agent card colors from the site's "AI agents I built" section.
"""
import base64
import html
import pathlib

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


REDUCED_MOTION = ("@media (prefers-reduced-motion: reduce){.anim{animation:none!important;opacity:1!important;"
                  "transform:none!important}.lit{display:none}}")


def agent_hero(*, card, eyebrow_fill, label, name, subtitle, numeral, right, css="", title, desc,
               W=1280, H=600, grain_opacity=0.09, name_size=108, fg=PAPER, eyebrow="AI AGENTS I BUILT"):
    """The site's agent-card anatomy on the left, an agent-specific picture on the right.

    `right` is SVG markup drawn in the right-hand half (x from 648). `fg` is the card's
    text colour (paper on the dark cards, ink on the paper one). A `name` given as a
    list of two lines is set smaller, with the subtitle moved down to make room."""
    p = fg
    if isinstance(name, list):
        nl = lines(66, 226, name, size=name_size, lh=round(name_size * 0.94), weight=600, fill=p, ls=-3)
        sub_y = 226 + round(name_size * 0.94) * (len(name) - 1) + 58
    else:
        nl = text(66, 254, name, size=name_size, weight=600, fill=p, ls=-3.5)
        sub_y = 318
    b = [f"<defs>{grain(opacity=grain_opacity)}<clipPath id='c'><rect width='{W}' height='{H}' rx='28'/></clipPath></defs>",
         f"<g clip-path='url(#c)'><rect width='{W}' height='{H}' fill='{card}'/><rect width='{W}' height='{H}' filter='url(#grain)'/></g>",
         f"<rect x='.5' y='.5' width='{W-1}' height='{H-1}' rx='28' fill='none' stroke='{p}' stroke-opacity='.10'/>",
         text(72, 78, eyebrow, size=15, weight=700, fill=eyebrow_fill, ls=2.4),
         text(72, 128, label, size=17, weight=700, fill=p, ls=2.6, opacity=.82),
         f"<line x1='72' y1='148' x2='552' y2='148' stroke='{p}' stroke-opacity='.28'/>",
         nl,
         lines(72, sub_y, subtitle, size=33, lh=45, weight=400, fill=p, opacity=.74),
         text(60, 548, numeral, size=156, weight=700, fill=p, ls=-7),
         text(236, 536, "ryanjoconnor.com", size=17, weight=500, fill=p, opacity=.5),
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
