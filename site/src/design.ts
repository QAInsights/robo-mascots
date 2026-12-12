import { MASCOTS } from '../../src/index.ts';
import type { Job } from './export.ts';
import { ICONS } from './icons.ts';
import { EYE_KINDS, isHex, type EyeKind } from './render.ts';

// Keep this order stable: the same keys are used in links and browser storage.
const flags = ['screws', 'dots', 'light', 'shadow', 'glow', 'blink', 'bob', 'look'] as const;

export function designKey({ robot, look }: Job): string {
    return [
        'v1', robot.name, look.color.slice(1).toUpperCase(), look.eyes, look.icon ?? '',
        look.eyeColor.slice(1).toUpperCase(), flags.map((key) => Number(look[key])).join(''),
        Math.round(look.speed * 5), look.backdrop?.slice(1).toUpperCase() ?? '', look.shape,
        Math.round(look.padding * 100),
    ].join('.');
}

export function parseDesign(key: unknown): Job | null {
    if (typeof key !== 'string' || key.length > 150) return null;
    const parts = key.split('.');
    if (parts.length !== 11 || parts[0] !== 'v1') return null;
    const [, name, body, eyes, icon, eye, bits, ticks, bg, shape, pad] = parts;
    const robot = MASCOTS.find((candidate) => candidate.name === name);
    if (!robot || !EYE_KINDS.includes(eyes as EyeKind) || (icon && !ICONS.some((item) => item.name === icon))) return null;
    if (!isHex(`#${body}`) || !isHex(`#${eye}`) || (bg && !isHex(`#${bg}`))) return null;
    if (shape !== 'square' && shape !== 'rounded' && shape !== 'circle') return null;
    if (!/^[01]{8}$/.test(bits) || !/^\d{1,2}$/.test(ticks) || !/^\d{1,2}$/.test(pad)) return null;
    if (+ticks < 6 || +ticks > 20 || +pad > 25) return null;
    const effects = Object.fromEntries(flags.map((flag, i) => [flag, bits[i] === '1'])) as Record<typeof flags[number], boolean>;
    return {
        robot,
        look: {
            ...effects, color: `#${body}`, eyes: eyes as EyeKind, icon: icon || null, eyeColor: `#${eye}`,
            speed: +ticks / 5, backdrop: bg ? `#${bg}` : null, shape, padding: +pad / 100,
        },
    };
}

export function applyLocks(current: Job, roll: Job, locks: string[]): Job {
    const look = { ...roll.look };
    if (locks.includes('colours')) {
        look.color = current.look.color;
        look.eyeColor = current.look.eyeColor;
        look.backdrop = current.look.backdrop;
    }
    if (locks.includes('face')) {
        look.eyes = current.look.eyes;
        look.icon = current.look.icon;
    }
    return { robot: locks.includes('mascot') ? current.robot : roll.robot, look };
}

export class RollHistory {
    private rolls: Job[] = [];

    add(job: Job) {
        this.rolls.push(job);
        if (this.rolls.length > 10) this.rolls.shift();
    }

    navigation(active: Job | null) {
        const index = active ? this.rolls.indexOf(active) : -1;
        return {
            position: index + 1,
            total: this.rolls.length,
            previous: index < 0 ? this.rolls.at(-1) : this.rolls[index - 1],
            next: index < 0 ? undefined : this.rolls[index + 1],
        };
    }
}
