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
| Round oak table, 120 cm, with a ribbed foot | No table legs between the chairs. It stands below the bamboo lamp |
| Bamboo lamp (your own) | The warmest material in the room, above the place where you sit together |
| Low oak cabinet and sideboard with ribbed doors | Closed storage. The open part in the middle is for books |
| Small coffee table in sand | It repeats the colour of the kitchen on the other side of the room |
| Light armchair at the window | A third seat, light enough to keep the window open |
| Terracotta and cognac in small things | Warm against the blue and the green |
| Black in thin lines only | Frames, cords and screens |

## Keys

| Key | Action |
| --- | --- |
| `W A S D` or arrows, `Shift` | Walk, walk faster. Or click the floor |
| Drag | Look around |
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
| `apartment.json`, `apartment.glb.json` | Room sizes and the 3D model, made by the Blender script |
| `lightmaps/`, `textures/` | Baked light and materials |
| `looks/` | The pictures of the styles |
| `tools/make-thumbnails.mjs` | Makes the pictures in `looks/` again after a change in `STYLES` |
| `tools/fill-floor-light.py` | Adds floor light below the two rugs that you can move |

## A new model from Blender

1. Copy the new `apartment.json`, `apartment.glb.json`, `lightmaps/` and `textures/` over the old ones.
2. In `apartment.json`, set the last number of the Balcony `rect` to `10.606`. The Blender script writes `0.8299`, which is wrong.
3. Run `python tools/fill-floor-light.py`. If the light map has a new size, change the numbers in that file first.
