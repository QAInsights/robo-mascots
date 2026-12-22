import { expect, test } from 'bun:test';
import { MASCOTS } from '../../src/index.ts';
import { DEFAULT_EYE_COLOR } from './render.ts';
import { WATCH_MOTION_FPS, appleWatchMotionFrameCount, appleWatchMotionReadme } from './watch-motion.ts';

const robot = MASCOTS.find((candidate) => candidate.name === 'Hex')!;
const job = {
    robot,
    look: {
        color: robot.color, eyes: robot.eyes, eyeColor: DEFAULT_EYE_COLOR, icon: null,
        screws: true, dots: true, light: true, shadow: true, glow: true,
        blink: true, bob: false, look: false, speed: 2.4, backdrop: '#16171A', shape: 'square' as const, padding: 0,
    },
};

test('Apple Watch motion frame count follows the loop length', () => {
    expect(appleWatchMotionFrameCount(job.look)).toBe(Math.round(2.4 * WATCH_MOTION_FPS));
    expect(appleWatchMotionFrameCount({ ...job.look, blink: false })).toBe(WATCH_MOTION_FPS);
});

test('Apple Watch motion readme explains the Live Photo conversion boundary', () => {
    const readme = appleWatchMotionReadme(job);
    expect(readme).toContain('Experimental Apple Watch motion kit for Hex');
    expect(readme).toContain('H.264 MOV files are source videos');
    expect(readme).toContain('does not create a Live Photo');
    expect(readme).toContain('video-to-Live-Photo converter');
    expect(readme).toContain('Make Live Photo from Video');
    expect(readme).toContain('Create Watch Face');
    expect(readme).toContain('ultra-3-4: 422 x 514');
    expect(readme).toContain('rather than looping continuously');
});
