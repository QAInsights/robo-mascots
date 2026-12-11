import { describe, expect, test } from 'bun:test';
import { ROBOTS } from '../../src/index.ts';
import { EMOJI_MASCOTS } from './emoji.ts';
import { DEFAULT_EYE_COLOR, grey, hasMotion, mascotSvg, mix, pose, type Look } from './render.ts';

const robot = (name: string) => ROBOTS.find((r) => r.name === name)!;
const base = (name: string): Look => ({
    color: robot(name).color, eyes: robot(name).eyes, eyeColor: DEFAULT_EYE_COLOR,
    screws: true, dots: true, light: true, shadow: true, glow: true,
    blink: false, bob: false, look: false, speed: 2.4, backdrop: null, shape: 'square', padding: 0,
});
const count = (text: string, needle: string) => text.split(needle).length - 1;

describe('mascotSvg', () => {
    test('keeps open and close tags balanced for every mascot and option', () => {
        for (const r of ROBOTS) {
            const look: Look = { ...base(r.name), shadow: false, glow: false, eyeColor: '#FFB020', backdrop: '#101010', shape: 'circle', padding: 0.1, blink: true, bob: true, look: true };
            for (const svg of [mascotSvg(r, look, { size: 64, id: 'a', animate: true }), mascotSvg(r, look, { size: 64, id: 'a', frame: 0.48 })]) {
                expect(count(svg, '<g')).toBe(count(svg, '</g>'));
                expect(svg.trimEnd().endsWith('</svg>')).toBe(true);
            }
        }
    });

    test('recolours the body and the trim derived from it', () => {
        const fox = robot('Fox');
        const svg = mascotSvg(fox, { ...base('Fox'), color: '#3366CC' }, { size: 64, id: 'a' });
        expect(svg).toContain('stop-color="#3366CC"');
        expect(svg).not.toContain(mix(fox.color, -0.5));
        expect(svg).toContain(mix('#3366CC', -0.5));
    });

    test('drops details that are switched off', () => {
        const on = mascotSvg(robot('Arch'), base('Arch'), { size: 64, id: 'a' });
        const off = mascotSvg(robot('Arch'), { ...base('Arch'), screws: false, light: false, shadow: false, glow: false }, { size: 64, id: 'a' });
        expect(on).toContain('filter="url(#a-shadow)"');
        expect(off).not.toContain('filter="url(#a-shadow)"');
        expect(off).not.toContain('filter="url(#a-glow)"');
        expect(count(off, '<circle')).toBeLessThan(count(on, '<circle'));
    });

    test('adds padding and a backdrop', () => {
        const svg = mascotSvg(robot('Hex'), { ...base('Hex'), padding: 0.1, backdrop: '#FFFFFF', shape: 'circle' }, { size: 64, id: 'a' });
        expect(svg).toContain('viewBox="-20 -20 240 240"');
        expect(svg).toContain('<rect x="-20" y="-20" width="240" height="240" rx="120" fill="#FFFFFF"/>');
    });

    test('embeds animation only when asked, guarded by the motion preference', () => {
        const look = { ...base('Hex'), blink: true, bob: true };
        expect(mascotSvg(robot('Hex'), look, { size: 64, id: 'a' })).not.toContain('<style>');
        const animated = mascotSvg(robot('Hex'), look, { size: 64, id: 'a', animate: true });
        expect(animated).toContain('prefers-reduced-motion:no-preference');
        expect(animated).toContain('@keyframes a-bob');
        expect(animated).toContain('@keyframes a-blink');
        expect(animated).not.toContain('a-look');
    });

    test('a loop starts and ends in the resting pose', () => {
        const look = { ...base('Hex'), blink: true, bob: true, look: true };
        for (const t of [0, 1]) {
            const at = pose(look, robot('Hex'), t);
            expect(Math.abs(at.x)).toBeLessThan(1e-9);
            expect(Math.abs(at.y)).toBeLessThan(1e-9);
            expect(at.blink).toBe(1);
        }
        expect(pose(look, robot('Hex'), 0.5).y).toBeCloseTo(-6);
        expect(pose(look, robot('Hex'), 0.48).blink).toBeCloseTo(0.1);
    });
});

test('grey keeps lightness order', () => {
    expect(grey('#FFFFFF')).toBe('#ffffff');
    expect(grey('#000000')).toBe('#000000');
});

test('a grey body greys the parts that have their own colour', () => {
    for (const name of ['Dog', 'Lion', 'Peacock']) {
        const r = robot(name);
        const svg = mascotSvg(r, { ...base(name), color: grey(r.color) }, { size: 100, id: 'g' });
        expect(svg.toLowerCase()).not.toContain(r.alt!.toLowerCase());
        expect(svg.toLowerCase()).not.toContain(mix(r.alt!, 0.18));
        expect(svg.toLowerCase()).toContain(mix(grey(r.alt!), 0.18));
    }
});

test('trim follows a custom grey body', () => {
    const svg = mascotSvg(robot('Fox'), { ...base('Fox'), color: '#333333' }, { size: 100, id: 'g' });
    expect(svg).toContain(mix('#333333', -0.5));
    expect(svg).not.toContain(grey(mix(robot('Fox').color, -0.5)));
});

test('every detail switch changes every mascot', () => {
    for (const r of ROBOTS) {
        const on = mascotSvg(r, base(r.name), { size: 64, id: 'a' });
        for (const key of ['screws', 'dots', 'light', 'shadow', 'glow'] as const) {
            expect(mascotSvg(r, { ...base(r.name), [key]: false }, { size: 64, id: 'a' }), `${r.name} ${key}`).not.toBe(on);
        }
    }
});

test('an emoji mascot takes backdrop, padding and bob, and ignores blink and look', () => {
    const rocket = EMOJI_MASCOTS.find((m) => m.name === 'Rocket')!;
    const look: Look = { ...base('Hex'), blink: true, look: true };
    expect(hasMotion(look, rocket)).toBe(false);
    expect(mascotSvg(rocket, look, { size: 64, id: 'a', animate: true })).not.toContain('<style>');
    const moving = mascotSvg(rocket, { ...look, bob: true, backdrop: '#101010', padding: 0.1 }, { size: 64, id: 'a', animate: true });
    expect(moving).toContain('viewBox="-20 -20 240 240"');
    expect(moving).toContain('fill="#101010"');
    expect(moving).toContain('@keyframes a-bob');
    expect(moving).not.toContain('a-blink');
    const frame = mascotSvg(rocket, { ...look, bob: true }, { size: 64, id: 'a', frame: 0.5 });
    expect(frame).toContain('<g class="rb-body" transform="translate(0 -6.00)">');
    for (const svg of [moving, frame]) expect(count(svg, '<g')).toBe(count(svg, '</g>'));
});

test('emoji mascots do not share a name with a robot', () => {
    const names = [...ROBOTS, ...EMOJI_MASCOTS].map((m) => m.name.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
});
