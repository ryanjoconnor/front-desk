# The graphics

Every image in this repo's README is an SVG drawn by the code in this folder. That keeps them sharp at any size, lets them follow GitHub's light and dark mode, and means they can be rebuilt when the numbers change rather than redrawn by hand.

From the top of the repo, with Python 3 and nothing to install:

```
python3 graphics/build.py
```

It rewrites everything in `assets/`.

| File | What it is |
|---|---|
| `kit.py` | The shared drawing kit: colors, type, the header card, the stat strip. The same file in every case study. |
| `build.py` | This repo's graphics. |
| `hanken-latin.woff2` | The typeface, Hanken Grotesk, embedded in each SVG so it renders the same everywhere. |
| `OFL.txt` | The typeface's license, the SIL Open Font License. |
