# Home studio

Walk through the apartment, switch styles, change the furniture and hang your own artwork.
The model, the light and the finishes come from the `liendenhof` project.

Website: https://priedijk.github.io/liendenhof-studio/

## Start on your own PC

Double-click `open-studio.cmd`. It needs Python, and an internet connection for three.js and the fonts.
Your design and your pictures stay in your browser. Nothing is sent to a server.
To move them to another PC or to the website, use the `…` menu: download a backup, then open it there.

## The design

The style **Our design** is the first one. It is calm and natural: light oak, linen and bamboo.

| Piece | Why |
| --- | --- |
| Dark blue leather sofa (your own) | The one strong colour. The sage wall behind it makes it stand out |
| Round oak table, 120 cm, near the green wall, a chair at each diagonal | The route from the kitchen and the hall to the window stays free, and each chair has room. The ribbed foot has no legs between the chairs |
| Bamboo lamp (your own) on a ceiling hook | It hangs above the table. The cord runs from the hook to the existing ceiling point |
| Sliding door in light oak with ribbed glass | Daylight comes through, the desk does not show. It repeats the ribbed oak of the cabinets |
| Wardrobes in grey-beige (IKEA PAX colour) | Close to the linen curtains and the kitchen, so a large cabinet stays quiet |
| Dark olive blackout curtains in the bedroom | One step darker than the green wall. Softer than black |
| Warm white inside doors | The same white as the walls, with black handles |
| Washbasins: ribbed light oak, ivory bowls, mirrors with a band of light | The same oak as the living room. It calms the terracotta tiles |
| Desk of 200 × 80 cm, two screens on one arm, two speakers | Two screens in the middle below the shelves. The PC stands on the right, above the drawer unit |
| Study light: your clamp lamp turned up, and an uplight by the cat tree | Indirect light only, no ceiling light: soft for the screens in the evening |
| Your two metal prints next to the study door | The only free wall of the study, seen from the desk chair. Their red and teal stay out of the calm living room |
| Your NYMÖ floor lamp next to the sofa | Its black shade repeats the thin black frames; its brass is the warm metal of the floor lamps |
| Low acacia corner lounge on the balcony, acacia decking | Room to lie down in the corner. The same warm wood under your feet |
| Palm, money tree, calathea and pilea | Green in each corner. These are usually listed as safe for cats; check the [ASPCA list](https://www.aspca.org/pet-care/animal-poison-control/toxic-and-non-toxic-plants/cat) before you buy |
| Low oak cabinet, and a sideboard in the hall, with ribbed doors | Closed storage. The sideboard is the place for keys and post |
| Small coffee table in sand | It repeats the colour of the kitchen on the other side of the room |
| Light armchair at the window | A third seat, light enough to keep the window open |
| Terracotta and cognac in small things | Warm against the blue and the green |
| TV of 65 inch above a low cabinet with a place for a game console | The sofa is about 3.3 m from the screen. A soft band of light behind the TV is easy on the eyes in the evening |
| Throw, tray, books and ceramics | Lived-in but calm: a few things in the same colours, much free space |
| Cat tree, steps on the wall and a bed at the window | Murphy and Riley get a route up to the high shelf. Light oak and sisal, like the furniture |
| Two litter boxes in oak cabinets, in the hall and in the bathroom; food beside the tall kitchen cabinets | Out of sight, far from the food, and one more place when a cat blocks the other |
| Black in thin lines only | Frames, cords and screens |

### Steps for the cats

You can move each step. Click it, then drag it over a wall, or use the arrows in the panel.
The cats jump at most 70 cm up and about 1 m to the side. The panel says when they cannot get to a step.

## Keys

| Key | Action |
| --- | --- |
| `W A S D` or arrows, `Shift` | Walk, walk faster. Or click the floor |
| Drag | Look around |
| Scroll, or two fingers | Zoom. In the floor plan, the place below the pointer stays there |
| `E` | Open or close a door or the curtains |
| `V`, `P`, `T` | First or third person, floor plan, flat or 3D plan |
| `R` | Redesign: furniture, art and colours |
| `[`, `]`, `Delete` | Turn or remove the selected piece |
| `L`, `C`, `H` | Evening light, photo, hide the controls |
| `Ctrl+Z`, `Ctrl+Y` | Undo, redo |
| `?` | All controls |

## Files

| File | Content |
| --- | --- |
| `index.html` | The walk-through: model, light, doors, cats, paint and finishes |
| `ui.js`, `ui.css` | The buttons, the panels and the keys |
| `views.js`, `avatar.js` | First person, third person and the floor plan; the figure |
| `catalog.js` | Furniture list, styles, palettes and posters (data only) |
| `furniture.js` | The shapes and the materials of the furniture |
| `studio.js` | Replace, recolour, add, artwork, undo, comparison and versions |
| `cats.js` | Murphy and Riley |
| `light.js` | The sun and its shadows, the light of the room on the furniture, the wall texture, the corners and the reflection in the floor, the number of pixels |
| `stock.js`, `stock/` | The cats, the giraffe and the material textures, calculated one time for a fast start |
| `apartment.json`, `apartment.glb.json` | Room sizes and the 3D model, made by the Blender script |
| `lightmaps/`, `textures/` | Baked light and materials |
| `looks/` | The pictures of the styles |
| `tools/make-thumbnails.mjs` | Makes the pictures in `looks/` again after a change in `STYLES` |
| `tools/make-stock.mjs` | Makes `stock/` again after a change in a cat, the giraffe or a material texture |
| `tools/fill-floor-light.py` | Adds floor light below the two rugs that you can move |
| `tools/find-wall-light.mjs`, `tools/fill-wall-light.py` | Take away the black marks on the walls where the cats' steps and the books were fixed before |
| `tools/test/` | The tests; see [HANDOVER.md](HANDOVER.md) |
| `HANDOVER.md`, `NEXT_ROUND.md` | The state of the work, and the wishes for the next round |

## Publish a change

Raise the number in `?v=8` in `index.html` (the import map and `ui.css`). Without that, a browser can mix old and new files for 10 minutes.

## A new model from Blender

1. Copy the new `apartment.json`, `apartment.glb.json`, `lightmaps/` and `textures/` over the old ones.
2. In `apartment.json`, set the last number of the Balcony `rect` to `10.606`. The Blender script writes `0.8299`, which is wrong.
3. Run `python tools/fill-floor-light.py`. If the light map has a new size, change the numbers in that file first.
4. Run `tools/find-wall-light.mjs`, then `tools/fill-wall-light.py`. The first lines of these files show how.
