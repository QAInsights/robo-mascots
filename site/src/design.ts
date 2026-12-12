import type { Job } from './export.ts';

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
