# Next round: wishes of 2026-12-16 (evening)

To be merged into `HANDOVER.md` when that exists. Nothing here is built yet. "Advice" is Claude's, not yet approved by the user.

| # | Wish (user) | Where it is made |
| --- | --- | --- |
| 1 | Study: more light, indirect only: one light in each corner, no overhead light, no desk lamp | Studio |
| 1b | Bedroom: the user's own lamp, IKEA JAKOBSBYN smoked glass with a spiral bulb | Model or studio |
| 1c | Living room: the user's own floor lamp, IKEA NYMÖ / SKAFTET black and brass, next to the sofa (place is advice) | Studio |
| 2 | Living room: curtains less see-through | Studio |
| 3 | Balcony: no tiles, wooden decking like IKEA RUNNEN acacia; a real bench | Blender model, bench in the studio |
| 4 | Dining table feels a bit crowded | Studio |
| 5 | Kitchen as in the Superkeukens order | Blender model |

**No baking yet (user, 2026-12-16): these are notes for later.**

Order of work: 2, 4 and 1 first (studio only, no bake). Then 3 and 5 together in `liendenhof-renovation/apartment.py`: quick
preview, approval, one full bake, then "A new model from Blender" in the README.

## 1. Study light
- Decided (user, 2026-12-16): indirect light only, **no overhead light**, one light in each corner. The desk lamp goes.
- Now: `add_home_lamp4` (desk lamp, right of the screens) is the only lamp you see. In the evening the rest of the room stays dark.
- Lamps for the corners (IKEA, chosen with the user on 2026-12-16; prices of that day). Positions are plan metres, tried in a preview:
  - Window side, desk wall: TÅGARP uplight, black with a white bowl, 180 cm, foot 21 cm, EUR 9.99, at (3.36, 7.98).
  - Window side, cat tree: a second TÅGARP at (5.88, 7.20), between the cat tree and the opening to the living room. Behind the cat
    tree there is no room: the cats' steps and the curtain are there. The lamp is light (2.6 kg packed), so keep the jump route free.
  - Door side, desk wall: BÖJA table lamp, woven bamboo, 40 cm, EUR 34.99, on top of the bookcase at (3.35, 4.62). Same look as the dining lamp.
  - Door side, wardrobe: ORMANÄS LED strip, 4 m, EUR 29.99, on top, a little back from the edge. Buy this last: reviews are mixed
    (3.5 of 5, pairing and dimming) and the page says "last chance".
  - Bulbs: KAJPLATS E27 1521 lumen (EUR 12.99, wireless dimming) with a BILRESA remote.
- Optional: the inverted lamp behind the left monitor (the user's first idea), as a glow behind the screens.
- Build: new variants `tagarp`, `boja` (and `nymo`, see 1c). Two changes are needed in `index.html`: pieces can only stand on something lower than
  1.3 m (`p[5] < 1.3`), the bookcase is 2.0 m; and the lamp shader lights all sides, so an uplight needs its own term: light on the
  ceiling above the lamp, and a soft bounce from there.
- The baked light still has a soft ceiling light in the middle of the study (`SPOTS` in `apartment.py`), without a lamp. Take it out with
  the next bake, otherwise the evening looks brighter than these four lamps.
- https://www.ikea.com/nl/nl/p/tagarp-staande-uplight-zwart-wit-20404095/
- https://www.ikea.com/nl/nl/p/boja-tafellamp-bamboe-handgemaakt-60152279/
- https://www.ikea.com/nl/nl/p/ormanas-led-strip-smart-draadloos-dimbaar-gekleurd-en-wit-spectrum-40497395/

## 1b. Bedroom lamp
- The user has the IKEA JAKOBSBYN in smoked glass with a spiral bulb: a round glass globe, 30 cm wide, 25 cm high. It replaces the
  paper globe in the model (`Paper lantern` in `apartment.py`). The bulb must be visible through the glass.

## 1c. Living-room floor lamp
- The user has the IKEA NYMÖ / SKAFTET floor lamp: black perforated shade with a brass inside, brass foot, 163 cm high, shade 44 cm, foot 29 cm.
- Advice: next to the sofa at (10.02, 9.38), in place of the linen floor lamp (`floor_lamp`). It repeats the black frames and gives a pattern on the
  green wall. It also fits in the study between the desk and the window, but its shade also throws light down, next to the screens.
- https://www.ikea.com/nl/nl/p/nymo-skaftet-staande-lamp-zwart-messing-messing-s39319686/

## 2. Living-room curtains
- `index.html`, `opacity: 0.6` at `c.id === 'living'`. Tried 0.88: the window is almost gone. Advice: about 0.8, so you see light
  and shapes but no detail. Also raise `shade` of `living` a little (1.0 now; the blackout ones have 3.0).

## 3. Balcony
- Model size 2.98 x 1.86 m (5.5 m2). RUNNEN acacia: 30 x 30 x 2 cm, 9 tiles = 0.81 m2 = EUR 17.99 (page read 2026-12-16).
  Needs 7 packs, about EUR 126, and a cut strip of about 6 cm. Measure first.
- IKEA asks for a flat, hard base and stain once or twice a year. Buyers report fading after 1-2 years.
- Check before the tiles go: are they the VvE's, and do they protect a waterproof layer? The balcony door opens outwards, so check
  the final floor height against the door and the sill.
- Bench now: an L-shaped block of 1.95 x 1.45 m, baked into the model (`Lounge ...` in `apartment.py`).
- The user prefers a low lounge sofa (2026-12-16, "i guess").
- Advice: IKEA NÄMMARÖ 2-seater of 162 cm with the beige Frösön/Duvholmen cushions, EUR 413.88 (EUR 219.96 without). 162 x 92 cm,
  87 cm high, seat 43 cm high with cushions. Same stained acacia as the decking. Below the study window; it leaves about 94 cm of depth in
  front and 136 cm beside it towards the door. Plus a small low table. The back comes 2 cm above the sill (85 cm).
- Build: take the lounge and the pavers out of the bake, decking as the new floor, bench as a movable studio piece.

## 4. Dining table
- Cause: the table stands 15 cm from the wall, so four chairs share the open side. They are 65 cm apart and 56 cm wide. The basket
  and the food place for the cats stand in the same corner.
- The user needs four chairs (2026-12-16).
- Advice: keep the 120 cm table, 16 cm further from the wall, with a chair at each diagonal: centre (9.36, 5.80), radius 0.70, angles
  225, 135, 315, 45. The chairs are then 98 cm apart. Previewed with four chairs. The two at the wall are tighter to get into
  (31 cm between table and wall). A table of 110 cm gave little extra.
- The basket and the food place leave this corner. Still to find: a good new place for both, not in front of the opening to the study.
- Warning for previews: `gone: ['chair4']` does not work while `swap` still holds `chair4`; take it out of both.

## 5. Kitchen: model now -> final order (11 December 2026)
| Part | Model now | Order |
| --- | --- | --- |
| Fronts | zandgrijs (default) | zand ultramat (Nobilia 969); grip channels and plinth also in sand |
| Worktop | Rossa Nova, height 96 cm | ceramic Mahal Mist, 3 cm rounded edge, height 97.2 cm |
| Hob | 83 cm with extraction | 60 cm induction, no extraction, in a 90 cm cabinet next to the duct box (4 cm filler) |
| Hood | none | built into the 90 cm wall cabinet above the hob, recirculation |
| Back wall, base | two blocks of drawers | filler 4, 90 (2 drawers), corner 123.5 with a door |
| Sink side, base | about 40, sink 60, dishwasher 60 | corner, 30 (2 drawers), sink 60 with a door, dishwasher 60, panel |
| Sink | undermount 50 x 40 | stainless steel, flush, 54 x 44 |
| Tap | Quooker Flex, stainless | the same |
| Wall cabinets | 85 high (148-233), equal doors | 72 high, top 231, so from about 159. Back wall: filler 4, 90, 60, corner 65. Sink side: corner 65, 30, 60, 60, panel |
| Tall cabinets | 123 wide, top 233, grip 3 | filler 5, oven 60, grip 2.5, fridge-freezer 60, panel 1.6; top 231 |
| Oven | 58 cm high | compact, 45 cm niche, black |
| Light below the wall cabinets | LED strips | 5 round spots (3 + 2) |

- `zand` and `mahal_mist` are already options: make them the default. The rest is new geometry.
- The shop still measures on site, so sizes can shift by a few cm. The backsplash tiles are not in the order.

## Open questions for the user
1. Dining: is the layout with the chairs at the diagonals right? (Proposed with a picture, not answered yet.)

## Also
- `open-studio.cmd` does not start on a PC where `python` is only the Microsoft Store shortcut.
