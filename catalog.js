// The furniture that you can choose, the ready-made styles, the colour palettes and the posters. Data only: furniture.js makes the
// shapes and studio.js uses both.
//
// Plan coordinates: x east, y north, z up, in metres. Every piece in CATALOG has its front towards -y; ORIGINAL holds the
// direction that the piece of the model faces.
import { sofa, woodSofa, pouf, tableRound, tableNest, tableRect, chairShell, chairWood, chairCord, deskChair, raceChair, rug, cabinet, bookcase, nightstand, bed,
  lampTripod, lampSlim, lampArc, lampTable, lampUplight, lampNymo, loungeCorner, pendantBamboo, deskAlex, pcTower, speaker, displates, giraffe, vases, basket, kentia, pachira, olive, snake, monstera, calathea, pilea, fern, catStep, catTree, litterBox, feeder, towels } from './furniture.js';

const FABRICS = [['Oat', '#cfc5b4'], ['Ivory', '#e6dfd2'], ['Sand', '#b3a594'], ['Sage', '#929c83'], ['Olive', '#66694b'], ['Terracotta', '#a9634a'], ['Rust', '#b4542b'],
  ['Ochre', '#b98d4a'], ['Dusty blue', '#7f929e'], ['Teal', '#1f5a5c'], ['Plum', '#6d3148'], ['Navy', '#33425a'], ['Grey', '#8b8a87'], ['Charcoal', '#454547']];
const LEATHERS = [['Dark blue', '#2c374d'], ['Black', '#232325'], ['Cognac', '#8f5230'], ['Dark brown', '#46301f'], ['Olive', '#4c4f38'], ['Stone', '#a89a87']];
const WOODS = [['Light oak', '#dfc094'], ['Natural oak', '#bd9468'], ['Bamboo', '#f0d4a6'], ['Walnut', '#7a5238'], ['Acacia', '#9b6a43'], ['White', '#f1eee8'], ['Black', '#302d2a']];
const METALS = [['Black', '#262628'], ['Grey', '#4a4b4d'], ['Brass', '#b8935a'], ['White', '#eeece6']];
export const TONES = { fabric: FABRICS, leather: LEATHERS, wood: WOODS, metal: METALS };

export const CATALOG = {   // type: { label, variants: { key: [name, tone, default colour, build] } }
  sofa: { label: 'Sofa', variants: {
    leather: ['2-seat leather · 200 cm', 'leather', 'Dark blue', (b, c) => sofa(b, c, { w: 2.0, d: 0.9, seats: 2, skin: 'leather', pillows: ['#ddd2bd', '#919b7e', '#b98a5e'], plaid: '#d8ccb6' })],
    three: ['3-seat · 220 cm', 'fabric', 'Oat', (b, c) => sofa(b, c, { w: 2.2 })],
    two: ['2-seat · 170 cm', 'fabric', 'Sage', (b, c) => sofa(b, c, { w: 1.7, seats: 2 })],
    wood: ['Wooden frame · 200 cm', 'fabric', 'Rust', (b, c) => woodSofa(b, c, { w: 2.0, seats: 2 })],
    four: ['Wide · 260 cm', 'fabric', 'Grey', (b, c) => sofa(b, c, { w: 2.6, d: 1.0 })],
    corner_left: ['Chaise left · 260 × 160 cm', 'fabric', 'Oat', (b, c) => sofa(b, c, { w: 2.6, chaise: 'left' })],
    corner_right: ['Chaise right · 260 × 160 cm', 'fabric', 'Oat', (b, c) => sofa(b, c, { w: 2.6, chaise: 'right' })] } },
  lounge: { label: 'Lounge sofa', variants: {   // low seats for the balcony
    corner: ['Low corner, acacia · 225 × 162 cm', 'fabric', 'Oat', (b, c) => loungeCorner(b, c)],
    corner_right: ['Low corner, acacia, corner right · 225 × 162 cm', 'fabric', 'Oat', (b, c) => loungeCorner(b, c, { right: true })],
    two: ['2-seat, acacia · 162 × 92 cm', 'fabric', 'Oat', (b, c) => woodSofa(b, c, { w: 1.62, d: 0.92, seats: 2, timber: '#9b6a43' })] } },
  armchair: { label: 'Armchair', variants: {
    oak: ['Oak frame · 70 cm', 'fabric', 'Ivory', (b, c) => woodSofa(b, c, { w: 0.7, d: 0.78, seats: 1, timber: '#dfc094' })],
    lounge: ['Armchair · 85 cm', 'fabric', 'Terracotta', (b, c) => sofa(b, c, { w: 0.85, d: 0.85, arm: 0.14, seats: 1 })],
    wood: ['Dark wood frame · 72 cm', 'fabric', 'Olive', (b, c) => woodSofa(b, c, { w: 0.72, d: 0.78, seats: 1 })],
    pouf: ['Pouf · Ø 50 cm', 'fabric', 'Ochre', pouf] } },
  coffee: { label: 'Coffee table', variants: {
    nest: ['Set of two · Ø 78 + 46 cm', 'wood', 'Light oak', tableNest],
    round: ['Round · Ø 80 cm', 'wood', 'Light oak', (b, c) => tableRound(b, c, { d: 0.8, h: 0.4, foot: 'three' })],
    drum: ['Ribbed drum · Ø 70 cm', 'wood', 'Walnut', (b, c) => tableRound(b, c, { d: 0.7, h: 0.35, foot: 'drum' })],
    rect: ['Rectangle · 110 × 60 cm', 'wood', 'Natural oak', (b, c) => tableRect(b, c, { w: 1.1, d: 0.6, h: 0.4, frame: 'metal' })],
    low: ['Low, outdoor · 60 × 60 cm', 'wood', 'Acacia', (b, c) => tableRect(b, c, { w: 0.6, d: 0.6, h: 0.32 })],
    side: ['Side table · Ø 45 cm', 'wood', 'Black', (b, c) => tableRound(b, c, { d: 0.45, h: 0.5, foot: 'pedestal' })] } },
  dining: { label: 'Dining table', variants: {
    round: ['Round, ribbed foot · Ø 120 cm', 'wood', 'Light oak', (b, c) => tableRound(b, c, { d: 1.2, h: 0.75, decor: 'dining' })],
    round3: ['Round, three legs · Ø 120 cm', 'wood', 'Light oak', (b, c) => tableRound(b, c, { d: 1.2, h: 0.75, foot: 'three' })],
    r140: ['Rectangle · 140 × 80 cm', 'wood', 'Natural oak', (b, c) => tableRect(b, c, { w: 1.4, d: 0.8, h: 0.75 })],
    r160: ['Rectangle · 160 × 85 cm', 'wood', 'Walnut', (b, c) => tableRect(b, c, { w: 1.6, d: 0.85, h: 0.75 })],
    r180: ['Rectangle · 180 × 90 cm', 'wood', 'Light oak', (b, c) => tableRect(b, c, { w: 1.8, d: 0.9, h: 0.75, frame: 'metal' })] } },
  chair: { label: 'Dining chair', variants: {
    cord: ['Oak with cord seat', 'wood', 'Light oak', chairCord],
    shell: ['Upholstered', 'fabric', 'Sage', chairShell],
    wood: ['Wood, spindle back', 'wood', 'Light oak', chairWood] } },
  rug: { label: 'Rug', variants: {
    wool: ['Wool · 170 × 240 cm', 'fabric', 'Ivory', (b, c) => rug(b, c, { w: 2.4, d: 1.7, fringe: true })],
    r160: ['160 × 230 cm', 'fabric', 'Ivory', (b, c) => rug(b, c, { w: 2.3, d: 1.6 })],
    r200: ['200 × 300 cm', 'fabric', 'Oat', (b, c) => rug(b, c, { w: 3.0, d: 2.0 })],
    runner: ['120 × 180 cm', 'fabric', 'Oat', (b, c) => rug(b, c, { w: 1.8, d: 1.2 })],
    round: ['Round · Ø 200 cm', 'fabric', 'Terracotta', (b, c) => rug(b, c, { w: 2.0, d: 2.0, round: true })],
    arcs: ['Arcs · 170 × 240 cm', '', '', (b) => rug(b, '#c8a37c', { w: 2.4, d: 1.7, pattern: 'arcs' })],
    diamonds: ['Diamonds · 200 × 300 cm', '', '', (b) => rug(b, '#a8323a', { w: 3.0, d: 2.0, pattern: 'diamonds' })],
    lines: ['Lines · 170 × 240 cm', '', '', (b) => rug(b, '#e9e2d4', { w: 2.4, d: 1.7, pattern: 'lines' })] } },
  media: { label: 'TV cabinet', variants: {
    games: ['160 cm · 65-inch TV, console', 'wood', 'Light oak', (b, c) => cabinet(b, c, { w: 1.6, tv: 65, games: true })],
    games55: ['160 cm · 55-inch TV, console', 'wood', 'Light oak', (b, c) => cabinet(b, c, { w: 1.6, tv: 55, games: true })],
    tv55: ['160 cm · 55-inch TV', 'wood', 'Natural oak', (b, c) => cabinet(b, c, { w: 1.6, tv: 55 })],
    tv65: ['180 cm · 65-inch TV', 'wood', 'Walnut', (b, c) => cabinet(b, c, { w: 1.8, tv: 65 })],
    plain: ['160 cm · no TV', 'wood', 'Light oak', (b, c) => cabinet(b, c, { w: 1.6 })] } },
  sideboard: { label: 'Sideboard', variants: {
    niche: ['Doors and open shelf · 145 cm', 'wood', 'Light oak', (b, c) => cabinet(b, c, { w: 1.45, h: 0.78, niche: true })],
    closed: ['Doors · 160 cm', 'wood', 'Light oak', (b, c) => cabinet(b, c, { w: 1.6, h: 0.75, style: true })],
    high: ['High cabinet · 90 × 140 cm', 'wood', 'Light oak', (b, c) => cabinet(b, c, { w: 0.9, h: 1.4 })] } },
  bookcase: { label: 'Bookcase', variants: {
    tall: ['80 × 200 cm', 'wood', 'Light oak', (b, c) => bookcase(b, c, { w: 0.8, h: 2.0 })],
    low: ['80 × 120 cm', 'wood', 'Light oak', (b, c) => bookcase(b, c, { w: 0.8, h: 1.2, legs: 0.12 })],
    wide: ['120 × 110 cm', 'wood', 'White', (b, c) => bookcase(b, c, { w: 1.2, h: 1.1 })] } },
  bed: { label: 'Bed', variants: {
    w160: ['160 × 200 cm · wood', 'wood', 'Natural oak', (b, c) => bed(b, c, { w: 1.6, head: 'wood' })],
    w140: ['140 × 200 cm · wood', 'wood', 'Light oak', (b, c) => bed(b, c, { w: 1.4, head: 'wood' })],
    f160: ['160 × 200 cm · upholstered', 'fabric', 'Oat', (b, c) => bed(b, c, { w: 1.6 })],
    f180: ['180 × 200 cm · upholstered', 'fabric', 'Sage', (b, c) => bed(b, c, { w: 1.8 })] } },
  nightstand: { label: 'Nightstand', variants: {
    drawer: ['Drawer · 45 × 38 cm', 'wood', 'Light oak', nightstand],
    round: ['Round, ribbed · Ø 40 cm', 'wood', 'Walnut', (b, c) => tableRound(b, c, { d: 0.4, h: 0.5, foot: 'drum' })] } },
  pendant: { label: 'Pendant lamp', variants: {
    bamboo: ['Woven bamboo · Ø 50 cm', 'wood', 'Bamboo', pendantBamboo] } },
  lamp: { label: 'Floor lamp', variants: {
    slim: ['Slim, linen shade · 155 cm', 'wood', 'Light oak', lampSlim],
    tripod: ['Tripod · 150 cm', 'wood', 'Natural oak', lampTripod],
    arc: ['Arc · 185 cm', 'wood', 'Black', lampArc],
    nymo: ['Black shade, brass inside, brass foot · 163 cm', '', '', lampNymo],
    uplight: ['Uplight, white bowl · 180 cm', 'metal', 'Black', lampUplight] } },
  tablelamp: { label: 'Table lamp', variants: {   // these stand on the piece below them
    ceramic: ['Ceramic, linen shade · 42 cm', 'fabric', 'Sand', (b, c) => lampTable(b, c, 'ceramic')],
    paper: ['Paper globe · 32 cm', 'wood', 'Light oak', (b, c) => lampTable(b, c, 'paper')],
    desk: ['Desk lamp · 43 cm', 'wood', 'Black', (b, c) => lampTable(b, c, 'desk')],
    clamp: ['Clamp lamp, spring arm · 45 cm', 'metal', 'Grey', (b, c) => lampTable(b, c, 'clamp')] } },
  desk: { label: 'Desk', variants: {
    alex: ['White drawer unit · 220 × 80 cm', 'wood', 'Light oak', (b, c) => deskAlex(b, c)],
    alex200: ['White drawer unit · 200 × 80 cm', 'wood', 'Light oak', (b, c) => deskAlex(b, c, { w: 2.0 })],
    d140: ['140 × 70 cm', 'wood', 'Light oak', (b, c) => tableRect(b, c, { w: 1.4, d: 0.7, h: 0.74, frame: 'metal' })],
    d160: ['160 × 80 cm', 'wood', 'Walnut', (b, c) => tableRect(b, c, { w: 1.6, d: 0.8, h: 0.74, frame: 'metal' })] } },
  deskchair: { label: 'Desk chair', variants: {
    race: ['Gaming chair, black', 'fabric', 'Grey', raceChair],
    task: ['On wheels', 'fabric', 'Charcoal', deskChair] } },
  cattree: { label: 'Cat tree', variants: {
    tall: ['Oak and sisal, with a cave · 120 cm', 'wood', 'Light oak', (b, c) => catTree(b, c)],
    window: ['Round bed on a post · 85 cm', 'wood', 'Light oak', (b, c) => catTree(b, c, { kind: 'window' })],
    post: ['Scratching post · 75 cm', 'wood', 'Light oak', (b, c) => catTree(b, c, { kind: 'post' })] } },
  catstep: { label: 'Cat step', variants: {   // on a wall: drag it along the wall, also up and down
    small: ['Step · 32 cm', 'wood', 'Light oak', (b, c) => catStep(b, c)],
    wide: ['Shelf · 60 cm', 'wood', 'Light oak', (b, c) => catStep(b, c, { w: 0.6, d: 0.28 })],
    long: ['Walkway · 130 cm', 'wood', 'Light oak', (b, c) => catStep(b, c, { w: 1.3, d: 0.26 })] } },
  catcare: { label: 'Cat supplies', variants: {
    litter: ['Litter box in a cabinet · 80 cm', 'wood', 'Light oak', (b, c) => litterBox(b, c)],
    food: ['Food and water · 46 cm', 'wood', 'Light oak', (b, c) => feeder(b, c)] } },
  decor: { label: 'Decoration', variants: {
    towels: ['Towels on a rail · 62 cm', 'fabric', 'Sage', (b, c) => towels(b, c)],
    giraffe: ['Wooden giraffe · 90 cm', 'wood', 'Natural oak', (b, c) => giraffe(b, c)],
    giraffe70: ['Wooden giraffe · 70 cm', 'wood', 'Natural oak', (b, c) => giraffe(b, c, { h: 0.7 })],
    pc: ['PC tower · Lancool 216', 'wood', 'Black', pcTower],
    speaker: ['Bookshelf speaker · 29 cm', '', '', speaker],
    displates: ['Two metal prints · 32 × 45 cm', '', '', displates],
    vases: ['Vases with branches', 'fabric', 'Sage', vases],
    basket: ['Basket with a blanket', 'fabric', 'Oat', basket] } },
  plant: { label: 'Plant', variants: {   // the tone is the colour of the pot
    kentia: ['Kentia palm · 180 cm', 'fabric', 'Sand', kentia],
    pachira: ['Money tree · 120 cm', 'fabric', 'Ivory', pachira],
    olive: ['Olive tree · 155 cm', 'fabric', 'Terracotta', olive],
    monstera: ['Monstera · 115 cm', 'fabric', 'Oat', monstera],
    snake: ['Snake plant · 90 cm', 'fabric', 'Charcoal', snake],
    calathea: ['Calathea, small · 40 cm', 'fabric', 'Sage', calathea],   // the small ones stand on the piece below them
    pilea: ['Pilea, small · 30 cm', 'fabric', 'Terracotta', pilea],
    fern: ['Fern, small · 35 cm', 'fabric', 'Ivory', fern] } },
};
// the original pieces: their type and the direction of their front (degrees; 0 = towards -y, 90 = towards +x)
export const ORIGINAL = { sofa: ['sofa', -90], rug: ['rug', 0], coffee_table: ['coffee', 0], sideboard: ['media', 90], dining_table: ['dining', 0],
  chair1: ['chair', 180], chair2: ['chair', 0], chair3: ['chair', 180], chair4: ['chair', 0], floor_lamp: ['lamp', -90],
  bed: ['bed', 90], nightstand1: ['nightstand', 90], nightstand2: ['nightstand', 90], desk: ['desk', 90], office_chair: ['deskchair', -90], plant_big: ['plant', 0], plant_small: ['plant', 0],
  plant_kitchen: ['plant', 0], cat_tree: ['cattree', -90],
  ...Object.fromEntries(['step1', 'step2', 'step3', 'step4', 'step5', 'step6'].map((k) => [k, ['catstep', -90]])), pendant: ['pendant', 0], rug_bedroom: ['rug', 90], rug_study: ['rug', 90] };
export const SETS = [['chair1', 'chair2', 'chair3', 'chair4'], ['nightstand1', 'nightstand2']];   // replaced together

const each = (ids, o) => Object.fromEntries(ids.map((i) => [i, o]));
const EVERYTHING = ['sofa', 'rug', 'coffee_table', 'sideboard', 'dining_table', 'chair1', 'chair2', 'chair3', 'chair4', 'floor_lamp', 'plant_big', 'plant_small', 'plant_kitchen',
  'bed', 'nightstand1', 'nightstand2', 'desk', 'office_chair', 'cat_tree', 'step1', 'step2', 'step3', 'step4', 'step5', 'step6', 'rug_bedroom', 'rug_study'];
// The ready-made styles. pieces: as in PIECES_KEY; layout: as index.html saves it; prints: the two frames over the sofa;
// paint: a colour for each room; floor: a key of "floors" in apartment.json. A change here needs new pictures in looks/ (README).
const E = -Math.PI / 2;   // the front of an added piece towards the west
const W = Math.PI / 2;   // towards the east
export const STYLES = {
  // The design for this flat: light oak, linen and bamboo with the sand-coloured kitchen, the green walls and the dark blue leather sofa.
  // Ribbed oak fronts come back in the table foot and the bed; black stays in thin lines (frames, cords, screens).
  home: { name: 'Our design',
    pieces: { swap: { sofa: { v: 'leather', c: 'Dark blue' }, coffee_table: { v: 'nest', c: 'Light oak' }, rug: { v: 'wool', c: 'Ivory' }, sideboard: { v: 'games', c: 'Light oak' },
      cat_tree: { v: 'tall', c: 'Light oak' }, ...each(['step1', 'step2', 'step3', 'step5'], { v: 'small', c: 'Light oak' }), step4: { v: 'long', c: 'Light oak' }, step6: { v: 'wide', c: 'Light oak' },
      dining_table: { v: 'round', c: 'Light oak' }, ...each(SETS[0], { v: 'cord', c: 'Light oak' }), pendant: { v: 'bamboo', c: 'Bamboo' }, floor_lamp: { v: 'nymo' },
      bed: { v: 'w160', c: 'Light oak' }, ...each(SETS[1], { v: 'drawer', c: 'Light oak' }), desk: { v: 'alex200', c: 'Light oak' }, office_chair: { v: 'race', c: 'Grey' }, rug_bedroom: { v: 'r160', c: 'Ivory' }, rug_study: { v: 'runner', c: 'Oat' },
      plant_big: { v: 'kentia', c: 'Sand' }, plant_small: { v: 'pachira', c: 'Ivory' }, plant_kitchen: { v: 'calathea', c: 'Sage' } },
      added: [{ id: 'add_home_chair', type: 'armchair', v: 'oak', c: 'Ivory', x: 8.1, y: 9.5, rot: -0.3 },
        { id: 'add_home_side', type: 'sideboard', v: 'niche', c: 'Light oak', x: 5.42, y: 3.79, rot: 0 }, { id: 'add_home_vases', name: 'Vases', type: 'decor', v: 'vases', c: 'Sage', x: 5.0, y: 3.8, rot: 0 }, { id: 'add_home_lamp1', type: 'tablelamp', v: 'ceramic', c: 'Sand', x: 5.95, y: 3.82, rot: 0 },
        { id: 'add_home_giraffe', name: 'Wooden giraffe', type: 'decor', v: 'giraffe', c: 'Natural oak', x: 9.15, y: 9.93, rot: Math.PI }, { id: 'add_home_case', type: 'bookcase', v: 'tall', c: 'Light oak', x: 3.36, y: 4.75, rot: W },
        { id: 'add_home_basket', name: 'Basket', type: 'decor', v: 'basket', c: 'Oat', x: 3.47, y: 8.12, rot: 0 },
        { id: 'add_home_catbed', type: 'cattree', v: 'window', c: 'Light oak', x: 7.3, y: 9.95, rot: 0 }, { id: 'add_home_food', type: 'catcare', v: 'food', c: 'Light oak', x: 9.97, y: 4.27, rot: Math.PI },
        { id: 'add_home_litter', type: 'catcare', v: 'litter', c: 'Light oak', x: 5.76, y: 2.532, rot: Math.PI },
        { id: 'add_home_litter2', type: 'catcare', v: 'litter', c: 'Light oak', x: 8.62, y: 0.57, rot: Math.PI }, { id: 'add_home_pilea', type: 'plant', v: 'pilea', c: 'Terracotta', x: 6.46, y: 7.24, rot: 0 },
        { id: 'add_home_lamp2', type: 'tablelamp', v: 'paper', c: 'Light oak', x: 0.42, y: 4.5, rot: W }, { id: 'add_home_lamp3', type: 'tablelamp', v: 'paper', c: 'Light oak', x: 0.42, y: 6.85, rot: W },
        { id: 'add_home_pc', name: 'PC tower', type: 'decor', v: 'pc', c: 'Black', x: 3.46, y: 7.57, rot: W },
        // the study: indirect light only (user, 2026-12-17): the user's clamp lamp, turned up, at the end of the desk, and one uplight between the cat tree and the opening
        { id: 'add_home_lamp5', type: 'tablelamp', v: 'clamp', c: 'Grey', x: 3.32, y: 5.85, rot: 1.1 }, { id: 'add_home_lamp6', type: 'lamp', v: 'uplight', c: 'Black', x: 5.85, y: 7.18, rot: 0 },
        { id: 'add_home_spk1', name: 'Speaker', type: 'decor', v: 'speaker', x: 3.35, y: 6.11, rot: W }, { id: 'add_home_spk2', name: 'Speaker', type: 'decor', v: 'speaker', x: 3.36, y: 7.32, rot: W },
        // the user's Displates: the one free wall of the study, next to its door, seen from the desk chair; their red and teal stay out of the calm living room
        { id: 'add_home_plates', name: 'Displates', type: 'decor', v: 'displates', x: 5.08, y: 4.14, rot: Math.PI, lift: 0.97 },
        { id: 'add_home_lounge', type: 'lounge', v: 'corner_right', c: 'Oat', x: 4.165, y: 9.57, rot: Math.PI }] },
    // the table stands near the green wall, a chair at each diagonal (user, 2026-12-17): the route from the kitchen and the hall to the window stays free
    layout: { sofa: [9.8, 8.14, 0], coffee_table: [8.55, 8.06, -90], rug: [8.75, 8.12, 90], floor_lamp: [10.02, 9.38, 0], dining_table: [9.36, 5.8, 0], pendant: [9.36, 5.8, 0],
      ...Object.fromEntries([[1, 225], [2, 45], [3, 135], [4, 315]].map(([n, a]) => [`chair${n}`, [9.36 + Math.cos((a * Math.PI) / 180) * 0.7, 5.8 + Math.sin((a * Math.PI) / 180) * 0.7, a + (n % 2 ? 90 : -90)]])),
      desk: [3.61, 6.79, 0], office_chair: [4.46, 6.79, 0] } },
  plan: { name: 'My plan' },
  empty: { name: 'Empty', pieces: { gone: EVERYTHING }, paint: { Living: '#f2f2f0', 'Bedroom 1': '#f2f2f0', Study: '#f2f2f0' } },
  minimalist: { name: 'Minimalist', floor: 'pvc_light', prints: ['lines', 'sun'],
    pieces: { swap: { sofa: { v: 'three', c: 'Ivory' }, coffee_table: { v: 'drum', c: 'Light oak' }, rug: { v: 'r200', c: 'Ivory' }, dining_table: { v: 'r140', c: 'Light oak' },
      ...each(SETS[0], { v: 'wood', c: 'Light oak' }), sideboard: { v: 'tv55', c: 'White' }, floor_lamp: { v: 'tripod', c: 'Light oak' },
      bed: { v: 'f180', c: 'Oat' }, ...each(SETS[1], { v: 'drawer', c: 'White' }) } },
    paint: { Living: '#ece7dd', 'Bedroom 1': '#ece7dd', Study: '#ece7dd' } },
  midcentury: { name: 'Mid-century', floor: 'pvc_oak', prints: ['arches', 'shapes'],
    pieces: { swap: { sofa: { v: 'wood', c: 'Rust' }, coffee_table: { v: 'round', c: 'Walnut' }, rug: { v: 'arcs' }, dining_table: { v: 'round', c: 'Walnut' },
      ...each(SETS[0], { v: 'wood', c: 'Walnut' }), sideboard: { v: 'tv55', c: 'Walnut' }, floor_lamp: { v: 'tripod', c: 'Walnut' },
      bed: { v: 'w160', c: 'Walnut' }, ...each(SETS[1], { v: 'round', c: 'Walnut' }) },
      added: [{ id: 'add_mid_chair', type: 'armchair', v: 'wood', c: 'Olive', x: 8.3, y: 9.35, rot: -0.25 }] },
    paint: { Living: '#d9ccb2', 'Bedroom 1': '#a1a189', Study: '#d9ccb2' } },
  maximalist: { name: 'Maximalist', floor: 'pvc_oak', prints: ['shapes', 'arches'],
    pieces: { swap: { sofa: { v: 'three', c: 'Teal' }, coffee_table: { v: 'drum', c: 'Black' }, rug: { v: 'diamonds' }, dining_table: { v: 'round', c: 'Black' },
      ...each(SETS[0], { v: 'shell', c: 'Ochre' }), sideboard: { v: 'tv65', c: 'Walnut' }, floor_lamp: { v: 'arc', c: 'Black' },
      bed: { v: 'f180', c: 'Plum' }, ...each(SETS[1], { v: 'round', c: 'Black' }) },
      added: [{ id: 'add_max_chair', type: 'armchair', v: 'lounge', c: 'Plum', x: 8.3, y: 9.35, rot: -0.25 }] },
    paint: { Living: '#ddb8aa', 'Bedroom 1': '#33545a', Study: '#c0775a' } },
  livework: { name: 'Live & work', floor: 'pvc_greyed', prints: ['lines', 'arches'],
    pieces: { swap: { sofa: { v: 'two', c: 'Dusty blue' }, coffee_table: { v: 'rect', c: 'Natural oak' }, rug: { v: 'lines' }, sideboard: { v: 'tv55', c: 'Natural oak' } },
      gone: ['dining_table', 'chair2', 'chair3', 'chair4', 'floor_lamp'],
      added: [{ id: 'add_work_desk', type: 'desk', v: 'd160', c: 'Natural oak', x: 9.6, y: 5.41, rot: E },
        { id: 'add_work_case', type: 'bookcase', v: 'tall', c: 'Natural oak', x: 10.1, y: 6.62, rot: E }] },
    layout: { chair1: [9.1, 5.35, -90] },
    paint: { Living: '#8fa3b0', Study: '#ece7dd' } },
};
// Colour palettes: they recolour the furniture that is there, and the walls. Four dots show them in the menu
export const PALETTES = {
  pearl: { name: 'Pearl', dots: ['#e9e6df', '#cfcac0', '#b9a58a', '#8f9a94'], sofa: '#e2ddd3', chair: '#cdc6b9', accent: '#a9aca2', rug: '#ebe7de', bed: '#ded9cf', wood: '#c9b08d', wall: ['#f1efe9', '#eae7e0', '#f1efe9'] },
  linen: { name: 'Linen', dots: ['#d9ccb4', '#b99f7c', '#8d7b5f', '#f0e8d8'], sofa: '#d2c5ad', chair: '#b7a587', accent: '#a0825b', rug: '#e8dfcd', bed: '#cabda4', wood: '#a98258', wall: ['#ece4d4', '#e3d9c6', '#ece4d4'] },
  jewel: { name: 'Jewel', dots: ['#1f5a5c', '#6d3148', '#c0913a', '#2f3d5c'], sofa: '#1f5a5c', chair: '#b98a38', accent: '#6d3148', rug: '#a8505a', bed: '#2f3d5c', wood: '#5a3b2a', wall: ['#dccbb8', '#4d6a6b', '#dccbb8'] },
  ochre: { name: 'Ochre', dots: ['#c2923f', '#e8d5a6', '#7a5a34', '#a7653a'], sofa: '#bd8f43', chair: '#8a6a3f', accent: '#a7653a', rug: '#ead9b2', bed: '#c9a566', wood: '#7d5a3a', wall: ['#efe3c6', '#e6d3a5', '#efe3c6'] },
  lagoon: { name: 'Lagoon', dots: ['#5f8f97', '#a9c4c4', '#2f5a66', '#e3dcc9'], sofa: '#5f8992', chair: '#8fb0b1', accent: '#2f5a66', rug: '#dbe2dc', bed: '#7fa3a6', wood: '#b9976e', wall: ['#dde6e2', '#b4c9c8', '#dde6e2'] },
  clay: { name: 'Clay', dots: ['#b3674b', '#dcae93', '#7d4534', '#eadccd'], sofa: '#ae6a50', chair: '#c98f74', accent: '#7d4534', rug: '#ead6c4', bed: '#c58e76', wood: '#8a5a3c', wall: ['#eedfd1', '#dcb7a0', '#eedfd1'] },
  grove: { name: 'Grove', dots: ['#5b6b4a', '#98a583', '#33452f', '#d8d3b8'], sofa: '#66744f', chair: '#8e9b78', accent: '#3d5138', rug: '#dfdcc6', bed: '#8a9673', wood: '#7a5738', wall: ['#e2e3d1', '#a9b296', '#e2e3d1'] },
  graphite: { name: 'Graphite', dots: ['#44474a', '#8d9092', '#c7c7c4', '#26282a'], sofa: '#55585b', chair: '#3a3c3f', accent: '#8d8f91', rug: '#c4c3bf', bed: '#6c6f72', wood: '#3b3531', wall: ['#dcdcd9', '#9c9fa1', '#dcdcd9'] },
};
// posters for the frames over the sofa, drawn here so that no picture needs a licence
export const POSTERS = {
  arches: ['Arches', (g, w, h) => {
    g.fillStyle = '#20241f'; g.fillRect(0, 0, w, h);
    ['#c9923b', '#e8dcc2', '#b4542b', '#5d6b45'].forEach((c, i) => { const r = w * (0.4 - i * 0.09); g.fillStyle = c; g.beginPath(); g.arc(w / 2, h * 0.5, r, Math.PI, 0); g.lineTo(w / 2 + r, h * 0.9); g.lineTo(w / 2 - r, h * 0.9); g.fill(); }); }],
  sun: ['Sun', (g, w, h) => {
    g.fillStyle = '#efe8db'; g.fillRect(0, 0, w, h); g.fillStyle = '#c98058'; g.beginPath(); g.arc(w * 0.58, h * 0.34, w * 0.2, 0, 7); g.fill();
    ['#cbb89b', '#a89a7d', '#7d7a63'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * (0.6 + i * 0.12) + Math.sin(x / w * 5 + i * 2) * h * 0.04); g.lineTo(w, h); g.fill(); }); }],
  lines: ['Lines', (g, w, h) => {
    g.fillStyle = '#f1ede4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#33302b'; g.lineWidth = w * 0.006;
    for (let i = 0; i < 22; i++) { g.beginPath(); for (let x = w * 0.14; x <= w * 0.86; x += 6) { const t = (x / w - 0.5) * 5; g.lineTo(x, h * (0.22 + i * 0.027) - Math.exp(-t * t) * h * 0.1 * Math.sin(i * 0.5 + 1)); } g.stroke(); } }],
  shapes: ['Shapes', (g, w, h) => {
    g.fillStyle = '#e9d8b8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f5a5c'; g.fillRect(w * 0.12, h * 0.1, w * 0.42, h * 0.36);
    g.fillStyle = '#b4542b'; g.beginPath(); g.arc(w * 0.64, h * 0.42, w * 0.24, 0, 7); g.fill(); g.fillStyle = '#e0a93f'; g.beginPath(); g.arc(w * 0.36, h * 0.9, w * 0.26, Math.PI, 0); g.fill();
    g.fillStyle = '#33302b'; g.fillRect(w * 0.6, h * 0.64, w * 0.26, h * 0.26); }],
  leaves: ['Leaves', (g, w, h) => {
    g.fillStyle = '#eeebdd'; g.fillRect(0, 0, w, h); g.strokeStyle = '#33452f'; g.lineWidth = w * 0.008; g.beginPath(); g.moveTo(w * 0.5, h * 0.92); g.quadraticCurveTo(w * 0.46, h * 0.5, w * 0.54, h * 0.12); g.stroke();
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const y = h * (0.82 - i * 0.078), l = w * (0.33 - Math.abs(i - 3) * 0.025); g.save(); g.translate(w * 0.5, y); g.rotate(s * -0.55); g.fillStyle = (i + s) % 3 ? '#5b6b4a' : '#8e9b78'; g.beginPath(); g.ellipse((s * l) / 2, 0, l / 2, l * 0.17, 0, 0, 7); g.fill(); g.restore(); } }],
  waves: ['Waves', (g, w, h) => {
    ['#e7dfcf', '#b9cdcd', '#7fa3a6', '#4c7d86', '#2f5a66', '#1e3d48'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 7) g.lineTo(x, h * (i * 0.16) + Math.sin(x / w * 6.3 + i * 1.3) * h * 0.035 * (i ? 1 : 0)); g.lineTo(w, h); g.fill(); }); }],
  moon: ['Moon', (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#26343f'); q.addColorStop(1, '#6f7f83'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#efe6d0'; g.beginPath(); g.arc(w * 0.5, h * 0.32, w * 0.19, 0, 7); g.fill();
    ['#4e5f63', '#37474c', '#222e33'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 5) g.lineTo(x, h * (0.62 + i * 0.12) - Math.abs(Math.sin(x / w * (3 + i * 2) + i)) * h * 0.1); g.lineTo(w, h); g.fill(); }); }],
  blocks: ['Blocks', (g, w, h) => {
    g.fillStyle = '#f0ebdf'; g.fillRect(0, 0, w, h); const c = ['#b3674b', '#174d3c', '#c2923f', '#dcae93', '#26282a', '#98a583'];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) { const x = w * (0.14 + i * 0.18), y = h * (0.14 + j * 0.145), s = w * 0.17; g.fillStyle = c[(i * 2 + j * 3) % 6]; g.beginPath(); if ((i + j) % 3 === 0) g.arc(x + s / 2, y + s / 2, s / 2, 0, 7); else if ((i + j) % 3 === 1) { g.moveTo(x, y + s); g.arc(x, y + s, s, -Math.PI / 2, 0); } else g.rect(x, y, s, s); g.fill(); } }],
};
export async function poster(key) {
  const [name, draw] = POSTERS[key], w = 700, h = 1000, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  return { id: `poster:${key}`, kind: 'image', builtin: true, name, w, h, blob: await new Promise((ok) => cv.toBlob(ok, 'image/png')) };
}
