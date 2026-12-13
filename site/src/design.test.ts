import { expect, test } from 'bun:test';
import { MASCOTS } from '../../src/index.ts';
import { applyLocks, designKey, parseDesign, RollHistory } from './design.ts';
import type { Job } from './export.ts';
import { defaultParts, partKeys, partOptions } from './full-robot.ts';
import { mascotSvg } from './render.ts';

const design = (index: number): Job => ({
    robot: MASCOTS[index]!,
    look: {
        color: MASCOTS[index]!.color, eyes: MASCOTS[index]!.eyes, icon: 'heart', eyeColor: '#FF6FA8',
        screws: true, dots: false, light: false, shadow: true, glow: false,
        blink: false, bob: true, look: true, speed: 1.6, backdrop: '#123456', shape: 'circle', padding: 0.17,
    },
});

test('history keeps the last ten rolls, including edits, separately from gallery or saved designs', () => {
    const history = new RollHistory();
    const jobs = Array.from({ length: 11 }, (_, i) => design(i));
    jobs.forEach((job) => history.add(job));
    jobs[5].look.icon = 'rocket';
    expect(history.navigation(jobs[1])).toEqual({ position: 1, total: 10, previous: undefined, next: jobs[2] });
    expect(history.navigation(jobs[6]).previous?.look.icon).toBe('rocket');
    expect(history.navigation(jobs[4]).next).toBe(jobs[5]);
    expect(history.navigation(null).previous).toBe(jobs[10]);
    expect(history.navigation(design(5)).position).toBe(0);
    expect(history.navigation(jobs[10]).next).toBeUndefined();
});

test('locks copy only selected properties, leaving effects free to change', () => {
    const current = design(0);
    const roll = design(1);
    Object.assign(roll.look, { icon: null, eyeColor: '#FFFFFF', backdrop: null, glow: true });
    expect(applyLocks(current, roll, [])).toEqual(roll);
    expect(applyLocks(current, roll, ['mascot'])).toEqual({ ...roll, robot: current.robot });
    expect(applyLocks(current, roll, ['face']).look).toEqual({ ...roll.look, eyes: 'single', icon: 'heart' });
    const locked = applyLocks(current, roll, ['mascot', 'colours', 'face']);
    expect(locked.look).toEqual({ ...current.look, glow: true });
    locked.look.color = '#FFFFFF';
    expect(current.look.color).not.toBe(locked.look.color);
});

test('editable links round-trip every mascot and every supported slider step', () => {
    MASCOTS.forEach((_, index) => {
        const job = design(index);
        job.look.speed = (6 + index % 15) / 5;
        job.look.padding = (index % 26) / 100;
        if (index % 2) Object.assign(job.look, { icon: null, backdrop: null });
        const restored = parseDesign(designKey(job));
        expect(restored).toEqual(job);
        expect(restored?.robot).toBe(job.robot);
    });
});

test('a custom blue body stays blue after sharing with pink eyes', () => {
    const job = design(0);
    job.look.color = '#32bfff';
    const copy = parseDesign(designKey(job))!;
    const render = ({ robot, look }: Job) => mascotSvg(robot, look, { size: 64, id: 'test' });
    expect(render(copy)).toBe(render(job));
});

test('full robots round-trip separately from unchanged original links and favourites', () => {
    const job = design(0);
    const original = 'v1.Bell.F5BF3C.single.heart.FF6FA8.10010011.8.123456.circle.17';
    expect(designKey(job)).toBe(original);
    expect(parseDesign(original)).toEqual(job);
    for (const part of partKeys) {
        for (const value of partOptions[part]) {
            job.look.parts = { ...defaultParts, [part]: value };
            const key = designKey(job);
            expect(key).not.toBe(original);
            expect(parseDesign(key)).toEqual(job);
        }
    }
    const key = designKey(job);
    for (const bad of [key.replace('Bell', 'Dog'), key.replace('v2', 'v1'), key.replace('Twin', 'Pilot'), key + '.extra', key.slice(0, -1)]) {
        expect(parseDesign(bad)).toBeNull();
    }
    for (const name of ['Prism', 'Nova', 'Echo']) {
        const special = design(MASCOTS.findIndex((robot) => robot.name === name));
        special.look.parts = defaultParts;
        expect(parseDesign(designKey(special))).toEqual(special);
    }
});

test('only a locked mascot carries its opted-in body into a new roll', () => {
    const current = design(0);
    current.look.parts = defaultParts;
    expect(applyLocks(current, design(1), []).look.parts).toBeUndefined();
    const locked = applyLocks(current, design(1), ['mascot']);
    expect(locked.robot).toBe(current.robot);
    expect(locked.look.parts).toEqual(defaultParts);
});

test('plush favourites survive URL encoding and remain distinct from their jelly bots', () => {
    const job = design(MASCOTS.findIndex((robot) => robot.name === 'Plush Toast'));
    const url = new URL('https://robots.dosa.dev/');
    url.hash = 'design=' + designKey(job);
    const key = url.hash.slice('#design='.length);
    expect(key).toBe(designKey(job));
    expect(parseDesign(key)).toEqual(job);
    expect(parseDesign(key.replace('Plush%20Toast', 'Toast'))?.robot.name).toBe('Toast');
});

test('invalid design data cannot set arbitrary colours, names or form values', () => {
    const key = designKey(design(0));
    for (const bad of [null, 1, [], {}, key + '.extra', key.replace('v1', 'v2'), key.replace('Bell', 'Unknown'),
        key.replace('heart', 'zzz'), key.replace('123456', 'invalid'), key.replace('circle', 'bad'),
        key.replace('single', 'bad'), key.replace('.8.', '.0.'), key.replace('.17', '.26')]) {
        expect(parseDesign(bad)).toBeNull();
    }
});
