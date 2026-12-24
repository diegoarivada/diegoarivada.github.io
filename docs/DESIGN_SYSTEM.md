# Design system

One set of tokens shared by diegoarivada.dev and the UltroBot dashboard.

## Color

| Token | Light | Dark | Use |
|---|---|---|---|
| `--blue` | `#0a66c2` | `#6394f8` | Links, primary accents |
| `--red` | `#e63946` | `#f0717f` | Second accent, security |
| `--navy` | `#1d3557` | | Text on light, robot outline |
| `--ok` | `#2a9d8f` | | Online, done |
| `--warn` | `#e9a23b` | | In progress |
| `--bg` | `#f4f6fb` | `#0b1220` | Page |
| `--card` | `#ffffff` | `#131c2e` | Cards |
| `--muted` | `#5c6b80` | `#9fb0c8` | Secondary text |
| `--grad` | blue → red, 120° | | The logo only |

All text pairs meet WCAG AA (4.5:1 body, 3:1 large).

## Type

Rubik, self-hosted, variable 300–900. Page titles 34–46 px at weight 600, section titles 26–34 px, body 16 px at 1.6 line height. No labels above headings.

## Shape and depth

Radius 12 px on boxes, 8 px on buttons and inputs. No shadows on content and nothing lifts on hover.

## Components

Top bar, status pill, flat navy page header, button (light, ghost, solid, outline), feature list (open columns), rows (name left, story right), gallery, feed row, pipeline step.

Since December 23, 2026: no blurry color blobs, gradient text, icon tiles, or emoji in headings. Text sits on the page. Use a box (`.card`) only for one contained thing, like a game, and `.card.open` for everything else.

Icons are inline SVG in the Lucide style (ISC license), stroke 2, 18–22 px. No icon font, no CDN.

## The robot

One inline SVG used three ways: 24 px in the status pill, 170 px in the home tile, and large in the UltroBot hero. The state lives on `<html>` as `awake` or `asleep`, so CSS handles everything.

| State | Eyes | Antenna | Body | Extras |
|---|---|---|---|---|
| Awake | Teal, blink every 4.5 s, glance left and right | Pulsing teal glow | Still | Daylight gradient |
| Asleep | Closed arcs | Dim gray | Breathes every 4 s | Three Zzz float up, stars twinkle, moon |

## Motion

Durations 150–300 ms for UI, 2–16 s loops for ambient motion. `prefers-reduced-motion: reduce` turns all of it off.
