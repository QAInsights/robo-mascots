import { expect, test } from 'bun:test';
import { MASCOTS } from '../../src/index.ts';
import { applyLocks, RollHistory } from './design.ts';
import type { Job } from './export.ts';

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
