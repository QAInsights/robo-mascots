import type { Robot } from '../../src/index.ts';

type Parts = Pick<Robot, 'screws' | 'dots' | 'pill' | 'slot'>;

/** Screws, speaker and light strip for mascots whose package definition leaves them out, so every detail switch applies to every mascot. */
const EXTRA: Record<string, Parts> = {
    Bell: { screws: [[52, 156], [148, 156]], pill: [86, 66, 28, 6] },
    Dome: { screws: [[68, 154], [132, 154]], pill: [80, 52, 40, 6] },
    Leaf: { screws: [[54, 150], [152, 52]], pill: [114, 64, 30, 6, -20] },
    Star: { screws: [[66, 150], [134, 150]], pill: [86, 68, 28, 6] },
    Drop: { screws: [[62, 156], [138, 156]], pill: [88, 80, 24, 6] },
    Hex: { screws: [[60, 66], [140, 66]], pill: [84, 56, 32, 6] },
    Shield: { screws: [[48, 56], [152, 56]], pill: [82, 52, 36, 6] },
    Bloom: { screws: [[66, 136], [134, 136]], pill: [86, 62, 28, 6] },
    Capsule: { screws: [[76, 158], [124, 158]], pill: [86, 64, 28, 6] },
    Telly: { screws: [[46, 153], [154, 153]], pill: [120, 149.5, 26, 5] },
    Cog: { screws: [[64, 134], [136, 134]], pill: [86, 60, 28, 6] },
    Cloud: { screws: [[50, 150], [150, 150]], pill: [96, 66, 28, 6] },
    Arc: { dots: [49, 134], slot: [147.5, 110, 7, 28] },
    Crate: { dots: [100, 150] },
    Cam: { dots: [100, 153] },
    Bean: { dots: [103, 154], pill: [89, 71, 28, 6] },
    Comet: { screws: [[60, 116], [44, 138]], dots: [118, 140] },
    Arch: { dots: [96, 151] },
    Block: { dots: [100, 159] },
    Reel: { dots: [86, 150] },
    Pebble: { dots: [108, 154] },
    Kettle: { dots: [79, 150] },
    Cat: { screws: [[80, 158], [120, 158]], dots: [100, 158], pill: [86, 76, 28, 5] },
    Dog: { screws: [[62, 66], [138, 66]], dots: [100, 160], pill: [86, 60, 28, 5] },
    Rabbit: { screws: [[62, 152], [138, 152]], dots: [100, 172], pill: [88, 90, 24, 5] },
    Hamster: { screws: [[72, 70], [128, 70]], dots: [100, 166], pill: [86, 68, 28, 5] },
    Fox: { screws: [[52, 78], [148, 78]], dots: [100, 124], pill: [88, 60, 24, 5] },
    Bear: { screws: [[76, 72], [124, 72]], dots: [100, 165], pill: [86, 66, 28, 5] },
    Owl: { screws: [[56, 68], [144, 68]], dots: [100, 154], pill: [88, 66, 24, 5] },
    Panda: { screws: [[56, 140], [144, 140]], dots: [100, 164], pill: [86, 72, 28, 5] },
    Lion: { screws: [[72, 146], [128, 146]], dots: [100, 156], pill: [88, 76, 24, 5] },
    Peacock: { screws: [[66, 144], [134, 144]], dots: [100, 164], pill: [90, 78, 20, 5] },
};

export const withParts = (robot: Robot): Robot => ({ ...EXTRA[robot.name], ...robot });
