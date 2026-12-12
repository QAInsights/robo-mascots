import { describe, expect, test } from 'bun:test';
import { MASCOTS, PLUSH } from '../../src/index.ts';
import { defaultParts, partKeys, partOptions, supportsParts } from './full-robot.ts';
import { DEFAULT_EYE_COLOR, grey, mascotSvg, mix, pose, type Look } from './render.ts';

const robot = (name: string) => MASCOTS.find((r) => r.name === name)!;
const base = (name: string): Look => ({
    color: robot(name).color, eyes: robot(name).eyes, eyeColor: DEFAULT_EYE_COLOR, icon: null,
    screws: true, dots: true, light: true, shadow: true, glow: true,
    blink: false, bob: false, look: false, speed: 2.4, backdrop: null, shape: 'square', padding: 0,
});
const count = (text: string, needle: string) => text.split(needle).length - 1;

test('parts are opt-in and render only on the 22 robot shapes', () => {
    expect(MASCOTS.filter(r => supportsParts(r.name))).toHaveLength(22);
    for (const r of MASCOTS) {
        const opts = { size: 200, id: 'a' };
        const head = mascotSvg(r, base(r.name), opts);
        const full = mascotSvg(r, { ...base(r.name), parts: defaultParts }, opts);
        if (!supportsParts(r.name)) {
            expect(full).toBe(head);
            continue;
        }
        expect(full).not.toBe(head);
        expect(mascotSvg(r, base(r.name), opts)).toBe(head);
        for (const key of partKeys) {
            const choices = partOptions[key].map(value =>
                mascotSvg(r, { ...base(r.name), parts: { ...defaultParts, [key]: value } }, opts));
            expect(new Set(choices).size).toBe(choices.length);
        }
    }
});

test('full robot motion keeps the icon and body together but the backdrop outside', () => {
    const look: Look = { ...base('Hex'), parts: defaultParts, color: '#888888', icon: 'rocket', blink: true,
        bob: true, look: true, eyeColor: '#FF8899', backdrop: '#ABCDEF', padding: 0.1, shadow: false };
    for (const mode of [{ animate: true }, { frame: 0.48 }]) {
        const svg = mascotSvg(robot('Hex'), look, { size: 256, id: 'x', ...mode });
        expect(count(svg, '<g')).toBe(count(svg, '</g>'));
        expect(svg.indexOf('fill="#ABCDEF"')).toBeLessThan(svg.indexOf('class="rb-body"'));
        expect(svg).toContain('stroke="#FF8899"');
        expect(svg).not.toContain('#FFAF39');
        expect(svg).not.toContain('<ellipse cx="100" cy="289"');
        expect(svg).toContain(mode.animate ? '@keyframes x-bob' : 'scale(1 0.100)');
    }
});


test('wheels roll without slipping: rotation always equals travel over radius', () => {
    const look: Look = { ...base('Hex'), parts: { ...defaultParts, base: 'Wheels' }, bob: true };
    const radius = 17;
    for (const t of [0, 0.1, 0.2, 0.3, 0.45, 0.5, 0.62, 0.8, 0.95, 1]) {
        const at = pose(look, robot('Hex'), t);
        // Rolling constraint: theta (radians) = x / r at every instant, with no independent spin.
        expect(at.spin * Math.PI / 180 * radius).toBeCloseTo(at.x, 5);
        expect(at.y).toBe(0);
    }
    // No drive or spin without the Wheels base, or with Bob off.
    expect(pose({ ...look, parts: defaultParts }, robot('Hex'), 0.35).spin).toBe(0);
    expect(pose({ ...look, bob: false }, robot('Hex'), 0.35).spin).toBe(0);
    expect(pose({ ...look, bob: false }, robot('Hex'), 0.35).x).toBe(0);
    // The loop ends where it starts, so the animation is seamless.
    const start = pose(look, robot('Hex'), 0);
    const end = pose(look, robot('Hex'), 1);
    expect(end.x).toBeCloseTo(start.x, 5);
    expect(end.spin).toBeCloseTo(start.spin, 5);
});

test('wheel frames and CSS keyframes share one motion curve', () => {
    const look: Look = { ...base('Hex'), parts: { ...defaultParts, base: 'Wheels' }, bob: true };
    for (const t of [0.3, 0.62]) {
        const at = pose(look, robot('Hex'), t);
        const svg = mascotSvg(robot('Hex'), look, { size: 200, id: 'w', frame: t });
        expect(svg).toContain(`class="rb-body" transform="translate(${at.x.toFixed(2)} 0.00)"`);
        expect(count(svg, `class="rb-wheel" transform="rotate(${at.spin.toFixed(2)})"`)).toBe(2);
        expect(count(svg, '<g')).toBe(count(svg, '</g>'));
    }
    const animated = mascotSvg(robot('Hex'), look, { size: 200, id: 'w', animate: true });
    const moveKey = (kind: string) => {
        const open = animated.indexOf(`@keyframes w-${kind}{`);
        const block = animated.slice(open, animated.indexOf('}}', open) + 1);
        return Object.fromEntries([...block.matchAll(/(\d+(?:\.\d+)?)%\{(?:translate|rotate):(-?\d+(?:\.\d+)?)/g)].map((k) => [Number(k[1]), Number(k[2])]));
    };
    const positions = moveKey('drive');
    const angles = moveKey('spin');
    // Same percentages in both rules, and every angle is exactly distance / radius at that step.
    expect(Object.keys(positions)).toEqual(Object.keys(angles));
    for (const [percent, x] of Object.entries(positions)) {
        expect(angles[percent] * Math.PI / 180 * 17).toBeCloseTo(x, 1);
    }
    expect(positions[45]).toBeGreaterThan(0);
    expect(positions[100]).toBe(0);
    // The face travels with the rolling body in both render paths (eyes sit outside .rb-body).
    for (const t of [0.3, 0.62]) {
        const at = pose(look, robot('Hex'), t);
        const framed = mascotSvg(robot('Hex'), look, { size: 200, id: 'w', frame: t });
        expect(framed).toContain(`class="rb-bob" transform="translate(${at.x.toFixed(2)} 0.00)"`);
    }
    expect(animated).toContain(':is(.rb-body,.rb-bob){animation:w-drive');
    // Boots and Hover keep the ordinary vertical bob with no spin.
    for (const basePart of ['Boots', 'Hover'] as const) {
        const walking = mascotSvg(robot('Hex'), { ...look, parts: { ...defaultParts, base: basePart } }, { size: 200, id: 'w', animate: true });
        expect(walking).toContain('@keyframes w-bob');
        expect(walking).not.toContain('-spin');
    }
});


test('rotor spins whole turns, wave and claws oscillate, all seamlessly', () => {
    const mk = (parts: Partial<typeof defaultParts>) => ({ ...base('Hex'), parts: { ...defaultParts, ...parts }, bob: true }) as Look;
    // Rotor: continuous spin, exactly two whole turns per loop so the loop is seamless.
    const rotor = mk({ top: 'Rotor', hands: 'Mitts', base: 'Boots' });
    expect(pose(rotor, robot('Hex'), 0).rotor).toBe(0);
    expect(pose(rotor, robot('Hex'), 0.5).rotor).toBe(360);
    expect(pose(rotor, robot('Hex'), 1).rotor % 360).toBe(0);
    // Wave oscillates around zero and returns to rest at the loop boundary.
    const wave = mk({ hands: 'Wave', top: 'Twin' });
    expect(pose(wave, robot('Hex'), 0).wave).toBe(0);
    expect(Math.abs(pose(wave, robot('Hex'), 0.125).wave)).toBeCloseTo(20, 0);
    expect(pose(wave, robot('Hex'), 1).wave).toBeCloseTo(0, 5);
    // Claws open and close mirrored, resting closed at the loop boundary.
    const claw = mk({ hands: 'Claws' });
    expect(pose(claw, robot('Hex'), 0).claw).toBe(0);
    expect(pose(claw, robot('Hex'), 0.25).claw).toBeCloseTo(12, 0);
    expect(pose(claw, robot('Hex'), 1).claw).toBeCloseTo(0, 5);
    // GIF frames carry the articulation with mirrored pincers.
    const t = 0.25;
    const at = pose(claw, robot('Hex'), t);
    const framed = mascotSvg(robot('Hex'), claw, { size: 200, id: 'c', frame: t });
    expect(framed).toContain(`class="rb-claw-l" transform="rotate(${(-at.claw).toFixed(2)})"`);
    expect(framed).toContain(`class="rb-claw-r" transform="rotate(${at.claw.toFixed(2)})"`);
    expect(count(framed, '<g')).toBe(count(framed, '</g>'));
    // The CSS animation negates the left pincer instead of relying on reverse playback.
    const animated = mascotSvg(robot('Hex'), claw, { size: 200, id: 'c', animate: true });
    expect(animated).toContain('@keyframes c-clawl');
    expect(animated).toContain('@keyframes c-clawr');
    expect(animated).not.toContain('reverse');
    // No articulation with Bob off or without parts.
    expect(pose({ ...claw, bob: false }, robot('Hex'), 0.25).claw).toBe(0);
    expect(pose(base('Hex'), robot('Hex'), 0.25).rotor).toBe(0);
});

describe('mascotSvg', () => {
    test('keeps open and close tags balanced for every mascot and option', () => {
        for (const r of MASCOTS) {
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

test('Mono greys plush smiles independently of the eye colour', () => {
    for (const toy of PLUSH) {
        const look = { ...base(toy.name), color: grey(toy.color), eyeColor: '#FF6FA8' };
        const svg = mascotSvg(toy, look, { size: 64, id: 'mono' });
        expect(svg).toContain(`stroke="${grey(toy.plushInk!)}"`);
        expect(svg).not.toContain(`stroke="${toy.plushInk}"`);
        expect(svg).toContain('color="#FF6FA8"');
    }
});

test('every detail switch changes every mascot', () => {
    for (const r of MASCOTS) {
        const on = mascotSvg(r, base(r.name), { size: 64, id: 'a' });
        for (const key of ['screws', 'dots', 'light', 'shadow', 'glow'] as const) {
            expect(mascotSvg(r, { ...base(r.name), [key]: false }, { size: 64, id: 'a' }), `${r.name} ${key}`).not.toBe(on);
        }
    }
});

test('plush eyes use the selected thread colour without recolouring the fabric', () => {
    const name = 'Plush Mochi';
    const look = { ...base(name), color: '#32BFFF', eyeColor: '#284723', blink: true, look: true };
    const svg = mascotSvg(robot(name), look, { size: 64, id: 'plush', frame: 0.48 });
    expect(svg).toContain('fill="#32BFFF"');
    expect(svg).toContain('color="#284723"');
    expect(svg).toContain('scale(1 0.100)');
    expect(svg).not.toContain('-visor');
});

test('an icon takes the place of the eyes on every mascot', () => {
    for (const r of MASCOTS) {
        const eyes = mascotSvg(r, base(r.name), { size: 64, id: 'a' });
        const svg = mascotSvg(r, { ...base(r.name), icon: 'rocket', eyeColor: '#FF5A4D' }, { size: 64, id: 'a' });
        expect(count(svg, 'class="rb-eyes"'), r.name).toBe(1);
        expect(svg, r.name).not.toContain('url(#a-eye)');
        expect(svg, r.name).toContain('stroke="#FF5A4D"');
        expect(count(svg, '<g'), r.name).toBe(count(svg, '</g>'));
        expect(mascotSvg(r, { ...base(r.name), icon: 'no-such-icon' }, { size: 64, id: 'a' }), r.name).toBe(eyes);
        expect(mascotSvg(r, { ...base(r.name), icon: 'rocket', glow: false }, { size: 64, id: 'a' }), r.name).not.toContain('filter="url(#a-glow)"');
        const frame = mascotSvg(r, { ...base(r.name), icon: 'rocket', blink: true }, { size: 64, id: 'a', frame: 0.48 });
        expect(frame, r.name).toContain('scale(1 0.100)');
    }
});
