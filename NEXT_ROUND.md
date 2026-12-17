# Next round (round 9)

Read [HANDOVER.md](HANDOVER.md) first. Round 8 (the wishes of 2026-12-16) is built and published; see "Round 8" there.
"Advice" is Claude's, not yet approved by the user.

## Waiting for the user
- The user will measure each room and make photos (2026-12-17). Photos of the empty flat are in `input/woning/` (not in git:
  people are visible in some).

## Wishes and findings
1. **Study window** (from the photos): the real frame runs almost wall to wall and from the floor to just under the ceiling: three
   columns, an opening sash on the left with a low fixed pane below it, a tall fixed pane in the middle, a tall pane with a
   ventilation grille at the top right, and obscured glass panels below about 0.85 m. The model has `glazing("y", Y(498), Y(488),
   X(258), X(342), 0.85, 2.30, 3)`: 1.90 m wide, a sill at 0.85. Wait for the measurements (width, height, wall left and right,
   height of the lower panels), then ask whether the lower panels stay (they show once the radiator is gone: underfloor heating
   everywhere). Needs a bake. It moves the curtain track and stacks, the end of the desk and the cat-tree corner.
2. **Living-room view**: the photo (September, leaves on) shows a dense tree canopy close to the window; the brick block behind
   shows only a little, on the right. Make the trees denser and closer.
3. **Ceilings**: slab joints in the living room and study, a spray texture in the kitchen, bathroom and hall. Ask whether they are
   made smooth in the renovation before modelling either.
4. **KALLAX** (white, with bamboo boxes): not decided whether it moves along.
5. **White dual monitor arm** on the desk (the studio has a black one).
6. The second litter box stands in the bathroom: the bathroom door must stay ajar, or the door needs a cat flap. Ask.

## Also
- `open-studio.cmd` does not start on a PC where `python` is only the Microsoft Store shortcut.
- The study light map has no ceiling light any more: the evening there is lit only by the two lamps of the studio.
