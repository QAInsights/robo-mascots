# Robo Mascots

32 mascots as SVG: 22 robots and 10 robot animals, each with its own shape, colour and face. Pass any name and you always get the same robot.

![The 17 robots](docs/sheet.png)

![The 10 animals](docs/animals.png)

![The 5 originals](docs/originals.png)

## Installation

```sh
bun add github:QAInsights/robo-mascots
npm install github:QAInsights/robo-mascots
pnpm add github:QAInsights/robo-mascots
```

## Usage

```ts
import { robotFor, robotSvg } from 'robo-mascots';

const robot = robotFor('OpenAI');
const svg = robotSvg('OpenAI', { size: 48 });
```

`robotFor(name).name` returns the same mascot for a given name every time.

To animate on hover, focus, or when active:

```ts
import { robotSvg } from 'robo-mascots';
import 'robo-mascots/motion.css';

const svg = robotSvg('OpenAI', { motion: 'hover' });
```

The SVG files are also available directly in `svg/`, with one file per mascot and a full sheet at `svg/sheet.svg`.

## The 32 mascots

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
| Arch | `#5ED3B0` | Single |
| Block | `#4B4FD6` | Pair |
| Reel | `#8A9A3B` | Pair |
| Pebble | `#A08C7D` | Pair |
| Kettle | `#FF7A59` | Line |

Made for the [Agentic Calendar](https://ai.dosa.dev/calendar/2027).

## License

MIT

The emoji stickers on the site are [Twemoji](https://github.com/jdecked/twemoji) artwork, licensed CC-BY 4.0. A download that includes one needs that credit.

## Customizer site

Live at [robots.dosa.dev](https://robots.dosa.dev/). `site/` is a static page for recolouring the mascots, changing eyes, details, motion and backdrop, and downloading them as SVG, PNG, WebP, GIF or ICO (one file, or a zip of several formats and sizes).

```sh
cd site
bun install
bun run dev      # local preview
bun run build    # static output in site/dist
```

Pushes to `main` deploy `site/dist` to GitHub Pages. In the repository's Pages settings, Source is "GitHub Actions" and the custom domain is `robots.dosa.dev`; DNS is a `robots` CNAME record pointing to `qainsights.github.io`.
