import { describe, expect, test } from 'bun:test';
import { ANIMALS, JELLY_BOTS, MASCOTS, ORIGINALS, PEOPLE, PLUSH, ROBOTS, SPECIALS, robotFor, robotSvg } from '../src/index.ts';

describe('Rob the Bots', () => {
    test('defines 32 robots with distinct names and colours', () => {
        expect(ROBOTS).toHaveLength(32);
        expect(PEOPLE.map((person) => person.name)).toEqual([
            'Man', 'Woman', 'Girl', 'Boy', 'Baby', 'Grandpa', 'Grandma', 'Uncle', 'Aunt', 'Sister', 'Brother',
        ]);
        expect(PEOPLE).toHaveLength(11);
        expect(MASCOTS).toHaveLength(60);
        expect(ANIMALS).toHaveLength(12);
        expect(ANIMALS.every((animal) => MASCOTS.includes(animal))).toBe(true);
        expect(ANIMALS.filter((animal) => !ROBOTS.includes(animal)).map((animal) => animal.name)).toEqual(['Tiger', 'Parrot']);
        expect(new Set(MASCOTS.map((robot) => robot.name)).size).toBe(MASCOTS.length);
        expect(ORIGINALS).toHaveLength(5);
        expect(SPECIALS.map((robot) => robot.name)).toEqual(['Prism', 'Nova', 'Echo']);
        expect(SPECIALS.every((robot) => !ROBOTS.includes(robot))).toBe(true);
        expect(ROBOTS.slice(-ORIGINALS.length)).toEqual(ORIGINALS);
        expect(new Set(ROBOTS.map((robot) => robot.name)).size).toBe(32);
        expect(new Set(ROBOTS.map((robot) => robot.color)).size).toBe(32);
    });

    test('pairs every jelly bot with a stitched plush face instead of a visor', () => {
        expect(JELLY_BOTS.map((bot) => bot.name)).toEqual(['Mochi', 'Pudding', 'Sprout', 'Jelly', 'Toast', 'Berry']);
        expect(PLUSH).toHaveLength(JELLY_BOTS.length);
        JELLY_BOTS.forEach((bot, i) => {
            const plush = PLUSH[i]!;
            expect(plush.name).toBe(`Plush ${bot.name}`);
            expect(plush.body).toBe(bot.body);
            expect(robotSvg(bot)).toContain('-visor)');
            expect(robotSvg(plush)).not.toContain('-visor)');
            expect(robotSvg(plush)).toContain('stroke-dasharray');
        });
    });

    test('keeps people and toys out of name-based robot selection', () => {
        for (let index = 0; index < 2_000; index += 1) {
            expect(ROBOTS).toContain(robotFor(`people-check-${index}`));
        }
    });

    test('picks a deterministic robot for each name', () => {
        const pinned = new Map([
            ['OpenAI', 'Star'],
            ['Anthropic', 'Rabbit'],
            ['Meta', 'Panda'],
            ['Microsoft', 'Bloom'],
            ['Mistral', 'Owl'],
        ]);

        for (const [name, robot] of pinned) {
            expect(robotFor(name).name).toBe(robot);
            expect(robotFor(name)).toBe(robotFor(name));
        }
    });

    test('uses every robot across more than 1,000 generated names', () => {
        const used = new Set(
            Array.from({ length: 1_500 }, (_, index) => robotFor(`mascot-${index}`).name),
        );
        expect(used.size).toBe(ROBOTS.length);
    });

    test('renders dimensions and uniquely names every local SVG reference', () => {
        for (const robot of MASCOTS) {
            const prefix = `test-${robot.name.toLowerCase()}`;
            const svg = robotSvg(robot, { size: 48, idPrefix: prefix });
            expect(svg).toContain('width="48"');
            expect(svg).toContain('height="48"');

            const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]!);
            const references = [...svg.matchAll(/url\(#([^)]+)\)/g)].map((match) => match[1]!);
            expect(ids.length).toBeGreaterThan(0);
            expect(ids.every((id) => id.startsWith(prefix))).toBe(true);
            expect(new Set(ids).size).toBe(ids.length);
            expect(references.every((reference) => ids.includes(reference))).toBe(true);
            expect(svg).toContain('viewBox="0 0 200 200"');
            expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
            expect(svg).toContain(`data-robo="${robot.name.toLowerCase()}"`);
            expect(svg).not.toMatch(/[ \t]+$/m);
        }
    });

    test('keeps every eye style within every robot visor', () => {
        const kinds = ['single', 'pair', 'line', 'happy', 'round', 'wink', 'tall', 'sleepy', 'dots'] as const;

        for (const robot of MASCOTS) {
            const [vx, , vw] = robot.visor;
            for (const eyes of kinds) {
                const svg = robotSvg({ ...robot, eyes }, { idPrefix: `fit-${robot.name.toLowerCase()}-${eyes}` });
                const markup = svg.match(/<g class="rb-eyes">([\s\S]*)<\/g>\s*<\/svg>/)?.[1] ?? '';
                const extents: number[] = [];

                for (const match of markup.matchAll(/<rect\b[^>]*\bx="([^"]+)"[^>]*\bwidth="([^"]+)"/g)) {
                    extents.push(Number(match[1]), Number(match[1]) + Number(match[2]));
                }
                for (const match of markup.matchAll(/<circle\b[^>]*\bcx="([^"]+)"[^>]*\br="([^"]+)"/g)) {
                    extents.push(Number(match[1]) - Number(match[2]), Number(match[1]) + Number(match[2]));
                }
                for (const match of markup.matchAll(/<path\b[^>]*\bd="([^"]+)"[^>]*>/g)) {
                    const arc = match[1]!.match(/^M(-?[\d.]+),[-\d.]+ Q[-\d.]+,[-\d.]+ (-?[\d.]+),[-\d.]+$/);
                    if (!arc) continue;
                    const strokeWidth = Number(match[0].match(/\bstroke-width="([^"]+)"/)?.[1]);
                    extents.push(
                        Number(arc[1]) - strokeWidth / 2,
                        Number(arc[2]) + strokeWidth / 2,
                    );
                }

                expect(extents.length, `${robot.name} ${eyes} should render horizontal geometry`).toBeGreaterThan(0);
                expect(Math.min(...extents), `${robot.name} ${eyes} left extent`).toBeGreaterThanOrEqual(vx);
                expect(Math.max(...extents), `${robot.name} ${eyes} right extent`).toBeLessThanOrEqual(vx + vw);
            }
        }
    });

    test('renders classic pill, slot, bar, and screw details inside the light group', () => {
        for (const robot of ORIGINALS) {
            const prefix = `test-${robot.name.toLowerCase()}`;
            const svg = robotSvg(robot, { idPrefix: prefix });
            const light = svg.match(/<g class="rb-light">(.*?)<\/g>/s)?.[1] ?? '';

            expect(robot.classic).toBe(true);
            if (robot.pill) expect(light).toContain(`filter="url(#${prefix}-soft)"`);
            if (robot.slot) expect(light).toContain(`filter="url(#${prefix}-soft)"`);
            if (robot.bar) expect(light).toContain(`filter="url(#${prefix}-soft)"`);
            for (const [x, y] of robot.screws ?? []) {
                expect(light).toContain(`cx="${x}" cy="${y}" r="3.6"`);
                expect(light).toContain(`cx="${x - 0.8}" cy="${y - 0.8}" r="1.2"`);
                expect(light).toContain('opacity="0.7"');
            }
        }
    });

    test('uses a title for named artwork and hides untitled artwork from assistive technology', () => {
        const titled = robotSvg('OpenAI', { title: 'OpenAI robot' });
        expect(titled).toContain('role="img"');
        expect(titled).toContain('<title>OpenAI robot</title>');
        expect(titled).not.toContain('aria-hidden="true"');

        const decorative = robotSvg('OpenAI');
        expect(decorative).toContain('aria-hidden="true" focusable="false"');
        expect(decorative).not.toContain('<title>');
    });

    test('sets the requested motion attribute', () => {
        expect(robotSvg('OpenAI', { motion: 'hover' })).toContain('data-robo-motion="hover"');
        expect(robotSvg('OpenAI')).toContain('data-robo-motion="off"');
    });
});
