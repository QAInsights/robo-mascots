import { describe, expect, test } from 'bun:test';
import { ORIGINALS, ROBOTS, robotFor, robotSvg } from '../src/index.ts';

describe('robo mascots', () => {
    test('defines 32 robots with distinct names and colours', () => {
        expect(ROBOTS).toHaveLength(32);
        expect(ORIGINALS).toHaveLength(5);
        expect(ROBOTS.slice(-ORIGINALS.length)).toEqual(ORIGINALS);
        expect(new Set(ROBOTS.map((robot) => robot.name)).size).toBe(32);
        expect(new Set(ROBOTS.map((robot) => robot.color)).size).toBe(32);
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
        for (const robot of ROBOTS) {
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
