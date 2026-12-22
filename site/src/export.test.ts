import { expect, test } from 'bun:test';
import { MASCOTS } from '../../src/index.ts';
import { APPLE_WATCH_SIZES, appleWatchReadme } from './export.ts';
import { DEFAULT_EYE_COLOR } from './render.ts';

const robot = MASCOTS.find((candidate) => candidate.name === 'Hex')!;
const job = {
    robot,
    look: {
        color: robot.color, eyes: robot.eyes, eyeColor: DEFAULT_EYE_COLOR, icon: null,
        screws: true, dots: true, light: true, shadow: true, glow: true,
        blink: false, bob: false, look: false, speed: 2.4, backdrop: '#16171A', shape: 'square' as const, padding: 0,
    },
};

test('Apple Watch kit covers portrait screen sizes without duplicates', () => {
    expect(APPLE_WATCH_SIZES.length).toBeGreaterThanOrEqual(9);
    for (const size of APPLE_WATCH_SIZES) {
        expect(size.height).toBeGreaterThan(size.width);
        expect(size.width).toBeGreaterThanOrEqual(272);
        expect(size.height).toBeLessThanOrEqual(514);
    }
    expect(new Set(APPLE_WATCH_SIZES.map(({ width, height }) => `${width}x${height}`)).size).toBe(APPLE_WATCH_SIZES.length);
    expect(APPLE_WATCH_SIZES.map(({ label }) => label)).toContain('ultra-3-4');
    expect(APPLE_WATCH_SIZES.map(({ label }) => label)).toContain('ultra-1-2');
    expect(APPLE_WATCH_SIZES.map(({ label }) => label)).toContain('38mm');
});

test('Apple Watch readme names the model sizes and Photos face setup', () => {
    const readme = appleWatchReadme(job);
    expect(readme).toContain('Apple Watch face kit for Hex');
    expect(readme).toContain('Create Watch Face');
    expect(readme).toContain('ultra-3-4: 422 x 514');
    expect(readme).toContain('ultra-1-2: 410 x 502');
    expect(readme).toContain('42mm-series-10-later: 374 x 446');
    expect(readme).toContain('Black is used when the design has no backdrop');
    expect(readme).toContain('Apple Watch motion requires a Live Photo');
    expect(readme).not.toContain('Photos watch faces use still images');
});
