# ☕ Critter Grounds

A cozy, first-person barista game starring critters — tortoises, emus, bullfrogs, macaws, crows, chinchillas, rats, chickens, cows, foxes, ball pythons, highland cows and otters. Built as an installable PWA for iPhone. No build step, no dependencies: plain HTML, CSS and JavaScript modules.

## Play / install on iPhone

1. Open the GitHub Pages URL for this repo in **Safari** on your iPhone.
2. Tap **Share → Add to Home Screen**.
3. Launch it from your home screen: it runs full-screen and works offline.

## How it plays

| Station | What you do |
|---|---|
| 🧾 Counter | Take orders. Each becomes a ticket on the rail up top. |
| ⚙️ Grind | Hold to grind to **18g**, rub the puck to stir (WDT), hold to tamp and release in the green zone. Use the grind dial to dial in. |
| ☕ Brew | Lock in a puck, start the shot, stop at **~36g**. A shot that runs under 25s means grind finer; over 32s means grind coarser. The beans change every day. |
| 🥛 Milk | Aerate while the milk is cold to build foam (lots for a cappuccino, less for a latte, barely any for a flat white), roll it to make it silky, and stop at 60–65°C. |
| 🎨 Build | Mug → syrup → shots → water/milk → toppings → pastry → serve. Pouring milk opens a latte-art canvas: hold still to grow a blob, drag to draw. Customers ask for a heart, tulip, paw print, rosetta or swan. |
| 🥐 Bake | Bake pastries and pull them out in the golden zone. |
| 🧽 Sink | Scrub mugs and pitchers. You run out if you don't. |

Everything runs in real time, so shots keep pulling and pastries keep baking while you work at another station. Scores cover accuracy, espresso quality, milk texture and temperature, latte art, pastry and speed, and better scores earn bigger tips.

### Upgrades (between days)
- **Gear:** 2nd and 3rd grinder, grind-by-weight (auto dose and auto dial-in), calibrated and auto tamper, 2- and 3-group machines, volumetric shots, 2nd steam wand, auto milk steamer, oven and double-deck oven, dishwasher, more mugs and pitchers.
- **Menu:** flat white, cortado, mocha, oat and almond milk, syrups, toppings, muffins, cookies and cinnamon rolls.
- **Latte art classes:** tulip, paw print, rosetta and swan.
- **Staff:** hire critters, assign each to *Orders, Dishes, Puck Prep, Shots, Milk* or *Baking*, and train them up. They're paid a daily wage.
- **Decor:** improves patience and tips.

Progress saves at the end of each day.

## Develop

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

When you change files, bump `VERSION` in `sw.js` so installed copies pick up the update.

Fan project inspired by the kinds of animals at Alveus Sanctuary. Not affiliated with it.
