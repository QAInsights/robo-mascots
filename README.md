# Rob the Bots

[Pick a bot. Make it yours. Get away with it for free.](https://robots.dosa.dev/)

Choose from 60 SVG mascots, including 22 robots, 12 robot animals, 3 special bots, 11 robot people and 12 squishy toys. Names always pick the same robot or animal. Tiger, Parrot, special bots, people and toys are available in the gallery and Random.

![The 17 robots](docs/sheet.png)

![The original 10 animals](docs/animals.png)

![Tiger](svg/tiger.svg) ![Parrot](svg/parrot.svg)

![The 5 originals](docs/originals.png)

## Installation

```sh
bun add github:QAInsights/robo-mascots
npm install github:QAInsights/robo-mascots
pnpm add github:QAInsights/robo-mascots
```

## Usage

```ts
import { ANIMALS, JELLY_BOTS, PEOPLE, PLUSH, SPECIALS, robotFor, robotSvg } from 'robo-mascots';

const robot = robotFor('OpenAI');
const svg = robotSvg('OpenAI', { size: 48 });
const tiger = robotSvg(ANIMALS.find((animal) => animal.name === 'Tiger')!);
const grandma = robotSvg(PEOPLE.find((p) => p.name === 'Grandma')!);
const mochi = robotSvg(JELLY_BOTS.find((t) => t.name === 'Mochi')!);
const plush = robotSvg(PLUSH.find((t) => t.name === 'Plush Mochi')!);
const prism = robotSvg(SPECIALS.find((r) => r.name === 'Prism')!);
```

`robotFor(name).name` returns the same mascot for a given name every time. `SPECIALS` are gallery-only robots outside that deterministic pool, so adding them does not change existing name mappings.

To animate on hover, focus, or when active:

```ts
import { robotSvg } from 'robo-mascots';
import 'robo-mascots/motion.css';

const svg = robotSvg('OpenAI', { motion: 'hover' });
```

The SVG files are also available directly in `svg/`, with one file per mascot and a full sheet at `svg/sheet.svg`.

## The 60 mascots

| Name | Colour | Face |
| --- | --- | --- |
| Bell | `#F5BF3C` | Single |
| Dome | `#8C7BF2` | Pair |
| Leaf | `#38B865` | Pair |
| Star | `#B85F3E` | Round |
| Drop | `#EC5230` | Line |
| Hex | `#17AFA6` | Happy |
| Shield | `#2F6BE0` | Round |
| Bloom | `#E0478F` | Wink |
| Capsule | `#96C52B` | Tall |
| Telly | `#FF8A1C` | Pair |
| Cog | `#6A7A9C` | Sleepy |
| Cloud | `#F07F96` | Dots |
| Arc | `#4FB3F0` | Pair |
| Crate | `#7A3E8E` | Round |
| Cam | `#2F7A4F` | Pair |
| Bean | `#D8B48A` | Sleepy |
| Comet | `#C2223F` | Line |
| Cat | `#2E3140` | Pair |
| Dog | `#C68A52` | Round |
| Rabbit | `#F5CFDA` | Pair |
| Hamster | `#EBC08A` | Dots |
| Fox | `#E5652E` | Happy |
| Bear | `#6B4A35` | Round |
| Owl | `#2D3E6E` | Round |
| Panda | `#F1F0EC` | Pair |
| Lion | `#E6A93E` | Happy |
| Peacock | `#0F6E8C` | Wink |
| Tiger | `#F78B32` | Round |
| Parrot | `#20B795` | Single |
| Arch | `#5ED3B0` | Single |
| Block | `#4B4FD6` | Pair |
| Reel | `#8A9A3B` | Pair |
| Pebble | `#A08C7D` | Pair |
| Kettle | `#FF7A59` | Line |
| Prism | `#53C7E8` | Single |
| Nova | `#F15D7F` | Happy |
| Echo | `#25B8AA` | Line |
| Man | `#E08A67` | Pair |
| Woman | `#8DBE9E` | Round |
| Girl | `#F0C95E` | Round |
| Boy | `#A996D6` | Pair |
| Baby | `#9ED4E8` | Happy |
| Grandpa | `#7FA6C8` | Happy |
| Grandma | `#C9A0C8` | Sleepy |
| Uncle | `#D9A066` | Pair |
| Aunt | `#6FC0BE` | Wink |
| Sister | `#E7736B` | Happy |
| Brother | `#8FB4E8` | Wink |
| Mochi / Plush Mochi | `#FFAAC4` | Happy |
| Pudding / Plush Pudding | `#FFD574` | Dots |
| Sprout / Plush Sprout | `#84DDAB` | Wink |
| Jelly / Plush Jelly | `#B2A0FF` | Round |
| Toast / Plush Toast | `#E9A66F` | Sleepy |
| Berry / Plush Berry | `#FF7B80` | Pair |

Made for the [Agentic Calendar](https://ai.dosa.dev/calendar/2027).

## License

MIT

## Customizer site

Live at [robots.dosa.dev](https://robots.dosa.dev/). `site/` is a static page for recolouring the mascots, changing eyes or putting an icon on the face, details, motion and backdrop, and downloading them as SVG, PNG, WebP, GIF or ICO (one file, or a zip of several formats and sizes). **Feather Wand pet** downloads a transparent 1536×1872 sprite atlas, a machine-readable manifest and format notes using the exact 8-column × 9-row behavior contract Feather Wand expects. **Apple Watch images** downloads a zip of portrait PNGs sized for Apple Watch models, with instructions for setting one through the Photos watch face. **Apple Watch motion** downloads experimental portrait MOV loops for conversion to Live Photos before using the same watch-face flow.

The **Install on Apple Watch** guide below the download button gives step-by-step Photos setup instructions for image faces and the Live Photo conversion path for experimental motion faces.

Below the preview, **Share** copies an editable link and **Save** adds the design to favourites in this browser. Press `?` or tap **Actions** to view favourites, see shortcuts or turn them off.

The 22 robots and 3 special bots start in **Original** view. Choose **Full robot** below Face icon to customise the top, sides, torso, hands and base of just that robot. Switch back to **Original** to remove the parts. Shared links, favourites and downloads keep the selected view.

| Keys | Action |
| --- | --- |
| `R`, `[`, `]` | Roll a design or move back and forward through the last 10 rolls, including edits. |
| `M`, `C`, `F` | Keep the mascot, colours (body, eyes and backdrop) or face on the next roll. |
| `S`, `V` | Save a favourite in this browser or view, compare and download saved designs. |
| `L` | Copy an editable link. The URL contains the design, not the name you typed. |
| `I` | Download a website icon kit with favicons, Apple touch and app icons, a manifest and HTML tags. |

Random, shared and favourite designs open separately from the gallery. **Back to gallery** restores the gallery settings. **Download gallery** excludes these separate designs.

```sh
cd site
bun install
bun run dev      # local preview
bun run build    # static output in site/dist
```

Pushes to `main` deploy `site/dist` to GitHub Pages. In the repository's Pages settings, Source is "GitHub Actions" and the custom domain is `robots.dosa.dev`; DNS is a `robots` CNAME record pointing to `qainsights.github.io`.
