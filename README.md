# Num Pang Rush — Phnom Penh Street Kitchen

A tactile, golden-hour Phnom Penh street-food cooking game built with **TypeScript, React 19, Vite, HTML5 Canvas, painted WebP art, Web Audio foley, and modular CSS**.

---

## Local Development & Build

**Prerequisites:** Node.js 18+ (20/22 recommended)

```bash
npm install
npm run dev
```

To type-check and build the production bundle in `dist/`:

```bash
npm run lint
npm run build
npm run preview
```

---

## Features

- **Golden-Hour Street Cart Scene**: First-person painted teak counter divided seamlessly across Grill, Cutting Board, and Drinks & Steamer stations, set against an animated Phnom Penh golden-hour street backdrop.
- **10 Phnom Penh Regulars**: Expressive painted portraits with idle animation, favorite orders, VIP returning-regular tips, live checklists, and reaction lines.
- **6 Authentic Cambodian Recipes**:
  - `Classic Num Pang` (`នំប៉័ងសាច់ជ្រូក`, Day 1)
  - `Phnom Penh Iced Milk Coffee` (`កាហ្វេទឹកដោះគោទឹកកក`, Day 1)
  - `Kampot Iced Lime Tea` (`តែក្រូចឆ្មារទឹកកក`, Day 1)
  - `Kampot Mango Sticky Rice` (`បាយដំណើបស្វាយ`, Day 2)
  - `Grilled Pork & Egg Rice` (`បាយសាច់ជ្រូក`, Day 3)
  - `Royal Special Num Pang` (`នំប៉័ងប៉ាតេពិសេស`, Day 4)
- **Tactile Cooking & Craft Grading**: Charcoal pork grilling with honey-lemongrass glaze, baguette slicing & pâté spreading, fresh produce chopping, cloth-sock iced coffee & lime tea pouring, bamboo rice steaming, main-ingredient serve validation, and non-blocking grade/tip feedback.
- **Bilingual UI (English / ខ្មែរ) & Player Onboarding**: Instant English/Khmer switch for instructions and buttons, 3-step illustrated How to Play guide, live next-step guide, live Day Goal & 1★/2★/3★ targets HUD, mid-shift auto-save (`Continue Shift`), and responsive phone portrait, phone landscape, and desktop layouts.

---

## Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `G` | Place marinated lemongrass pork on the charcoal grill |
| `C` | Brew dark-roast coffee & amber red tea in the brass kettle |
| `S` | Steam or scoop warm rice from the bamboo steamer (Day 2+) |
| `Space` | Ring the brass service bell to serve a ready order |
| `P` | Pause / Resume shift |
| `Esc` | Close modal, dismiss dish intro, or pause / resume |

---

## Project Structure

```text
num-pang-rush/
├── index.html                           # Vite entry HTML (Fraunces, Plus Jakarta Sans, Noto Sans Khmer)
├── metadata.json                        # App metadata
├── package.json                         # Scripts & dependencies
├── tsconfig.json                        # TypeScript configuration
├── vite.config.ts                       # Vite configuration
├── README.md                            # Project documentation
└── src/
    ├── main.tsx                         # React root mount
    ├── App.tsx                          # Game shell, top HUD, star-goal popover, shortcuts & state wiring
    ├── index.css                        # Global CSS entrypoint importing modular stylesheets
    ├── types/
    │   └── game.ts                      # Core TypeScript domain, station, shift & save types
    ├── data/
    │   ├── culinaryCatalog.ts           # 6 recipes, 10 modifiers, 10 regulars, upgrades, badges & save helpers
    │   ├── counterHotspots.ts           # Normalized hotspot coordinates for the 3 counter plates
    │   ├── customerPortraits.ts         # Customer portrait asset registry
    │   ├── foodArtAssets.ts             # Painted food & drink WebP asset registry
    │   └── i18n.ts                      # English & Khmer UI strings and live guide translations
    ├── engine/
    │   ├── craftEvaluator.ts            # Main-ingredient validation, grading, loss reasons & tip scoring
    │   └── nextStepGuide.ts             # Contextual single-step glowing kitchen guide
    ├── hooks/
    │   ├── useAssembly.ts               # Cutting board, prep pans, chopping, pâté & wrapping state
    │   ├── useCustomers.ts              # Customer queue, serving, grade feedback & shift persistence
    │   ├── useDrinks.ts                 # Brass kettle, glass pouring, lime & bamboo steamer state
    │   ├── useGameLoop.ts               # ~31Hz simulation tick loop
    │   └── useGrill.ts                  # Charcoal brazier, glaze, skillet, fan & resting rack state
    ├── audio/
    │   └── soundEngine.ts               # Procedural Web Audio kitchen & street foley synthesizer
    ├── assets/images/                   # Compressed WebP hero, street, 3 counter plates, 10 portraits & 13 dish sprites
    ├── styles/
    │   ├── tokens.css                   # Palette, typography & elevation variables
    │   ├── layout.css                   # Responsive desktop, mobile portrait & phone landscape layout
    │   ├── counter.css                  # Customer counter, order cards, checklist drawer & serve feedback
    │   ├── stations.css                 # Grill, board & drinks interactive counter hotspots
    │   └── modals.css                   # Title screen, How to Play, Pause, Receipt, Shop, Codex & Badges
    └── components/
        ├── CustomerCounter.tsx          # Order cards, checklist drawer, serve buttons, feedback & bell
        ├── CustomerPortrait.tsx         # Animated painted customer portrait renderer
        ├── StreetBackdropCanvas.tsx     # Golden-hour Phnom Penh street canvas with parallax traffic
        ├── GrillStation.tsx             # Charcoal brazier, pork tray, glaze, skillet, fan & resting rack
        ├── CuttingAssemblyStation.tsx   # Prep pans, chopping block, cutting board, sauces & kraft paper
        ├── DrinkSteamerStation.tsx      # Brass kettle, spout pours, glass coaster, lime & bamboo steamer
        ├── PaintedFoodArt.tsx           # Layered WebP food, grill & drink renderers
        ├── FoodArtSvg.tsx               # Custom SVG icons for badges, upgrades, steps & chopping produce
        └── Modals.tsx                   # Title, How to Play, Dish Intro, Pause, Receipt, Shop, Codex & Badges
```
