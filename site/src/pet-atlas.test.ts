import { describe, expect, test } from 'bun:test';
import { readFile } from 'node:fs/promises';
import { MASCOTS } from '../../src/index.ts';
import { defaultParts } from './full-robot.ts';
import {
    PET_ATLAS_HEIGHT,
    PET_ATLAS_WIDTH,
    PET_CELL_HEIGHT,
    PET_CELL_WIDTH,
    PET_BASELINE_Y,
    PET_COLUMNS,
    PET_ROWS,
    PET_STATES,
    featherWandManifest,
    featherWandReadme,
    applyPetPartPose,
    petArtScale,
    petFrameLook,
    petFramePose,
    petStateSpec,
    transformedPetArtBounds,
} from './pet-atlas.ts';
import { DEFAULT_EYE_COLOR, type Look } from './render.ts';

const robot = MASCOTS.find((candidate) => candidate.name === 'Hex')!;
const look: Look = {
    color: robot.color, eyes: robot.eyes, eyeColor: DEFAULT_EYE_COLOR, icon: null,
    screws: true, dots: true, light: true, shadow: true, glow: true,
    blink: false, bob: false, look: false, speed: 2.4, backdrop: '#101010', shape: 'circle', padding: 0.2,
    parts: { ...defaultParts, hands: 'Claws' },
};
const job = { robot, look };

describe('Feather Wand pet atlas contract', () => {
    test('matches the exact sheet geometry Feather Wand slices', () => {
        expect(PET_COLUMNS).toBe(8);
        expect(PET_ROWS).toBe(9);
        expect(PET_CELL_WIDTH).toBe(192);
        expect(PET_CELL_HEIGHT).toBe(208);
        expect(PET_ATLAS_WIDTH).toBe(1536);
        expect(PET_ATLAS_HEIGHT).toBe(1872);
    });

    test('uses Feather Wand state rows and timing-table frame counts', () => {
        expect(PET_STATES.map((state) => state.key)).toEqual([
            'IDLE', 'RUNNING_RIGHT', 'RUNNING_LEFT', 'WAVING', 'JUMPING', 'FAILED', 'WAITING', 'RUNNING', 'REVIEW',
        ]);
        expect(PET_STATES.map((state) => state.row)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
        expect(Object.fromEntries(PET_STATES.map((state) => [state.key, state.frames]))).toEqual({
            IDLE: 6,
            RUNNING_RIGHT: 8,
            RUNNING_LEFT: 8,
            WAVING: 4,
            JUMPING: 5,
            FAILED: 8,
            WAITING: 6,
            RUNNING: 6,
            REVIEW: 6,
        });
        expect(PET_STATES.map((state) => state.loops)).toEqual([
            true, true, true, false, false, false, true, true, true,
        ]);
    });

    test('every frame pose is finite and inside the animation contract', () => {
        for (const state of PET_STATES) {
            for (let frame = 0; frame < state.frames; frame += 1) {
                const pose = petFramePose(state.key, frame);
                expect(pose.phase).toBeGreaterThanOrEqual(0);
                expect(pose.phase).toBeLessThanOrEqual(1);
                expect(Number.isFinite(pose.dx)).toBe(true);
                expect(Number.isFinite(pose.dy)).toBe(true);
                expect(Math.abs(pose.rotate)).toBeLessThan(10);
                expect(pose.scaleX).toBeGreaterThan(0.8);
                expect(pose.scaleY).toBeGreaterThan(0.8);
                expect(petStateSpec(state.key).frames).toBe(state.frames);
            }
            expect(() => petFramePose(state.key, state.frames)).toThrow(RangeError);
        }
    });

    test('directional rows mirror one another and carry speed cues', () => {
        for (let frame = 0; frame < 8; frame += 1) {
            expect(petFramePose('RUNNING_RIGHT', frame).mirror).toBe(false);
            expect(petFramePose('RUNNING_LEFT', frame).mirror).toBe(true);
            expect(petFramePose('RUNNING_RIGHT', frame).overlay).toBe('speed');
            expect(petFramePose('RUNNING_LEFT', frame).overlay).toBe('speed');
            expect(petFramePose('RUNNING_RIGHT', frame).step).toBeDefined();
            expect(petFramePose('RUNNING_LEFT', frame).step).toBeDefined();
        }
    });

    test('stationary work is visually distinct from directional movement', () => {
        for (let frame = 0; frame < 6; frame += 1) {
            expect(petFramePose('RUNNING', frame).overlay).toBe('work');
            expect(petFramePose('RUNNING', frame).step).toBeDefined();
        }
        expect(Math.abs(petFramePose('RUNNING', 1).step!)).toBeGreaterThan(0.5);
        expect(Math.abs(petFramePose('RUNNING', 1).dy)).toBeGreaterThan(5);
    });

    test('success, failure and review reactions carry explicit cues', () => {
        expect(petFramePose('WAVING', 1).overlay).toBe('celebrate');
        expect(petFramePose('FAILED', 1).eyes).toBe('line');
        expect(petFramePose('FAILED', 1).overlay).toBe('alert');
        expect(petFramePose('REVIEW', 1).overlay).toBe('scan');
    });

    test('leg posing alternates full-body robot boots', () => {
        const svg = '<svg><g class="rb-boot-l">left</g><g class="rb-boot-r">right</g></svg>';
        const posed = applyPetPartPose(svg, { ...petFramePose('RUNNING', 1), step: 1 });
        expect(posed).toContain('rb-boot-l" transform="translate(0 -7.00) rotate(11.00 77 235)"');
        expect(posed).toContain('rb-boot-r" transform="translate(0 0.00) rotate(-11.00 123 235)"');
        expect(applyPetPartPose(svg, petFramePose('IDLE', 0))).toBe(svg);
    });

    test('fit scale keeps tall and wide mascot artwork inside every frame cell', () => {
        const mascotBounds = [
            { left: 41, top: 10, right: 150, bottom: 175 },
            { left: 2, top: 18, right: 190, bottom: 171 },
        ];
        for (const bounds of mascotBounds) {
            const frames = PET_STATES.flatMap((state) => Array.from(
                { length: state.frames },
                (_, frameIndex) => ({ bounds, frame: petFramePose(state.key, frameIndex) }),
            ));
            const anchorX = PET_CELL_WIDTH / 2;
            const anchorY = bounds.bottom;
            const scale = petArtScale(frames, anchorX, anchorY);
            expect(scale).toBeGreaterThan(0.7);
            expect(scale).toBeLessThanOrEqual(1);
            for (const { frame } of frames) {
                const extents = transformedPetArtBounds(bounds, frame, anchorX, anchorY);
                const centerX = PET_CELL_WIDTH / 2 + frame.dx;
                const baseline = PET_BASELINE_Y + frame.dy;
                expect(centerX + extents.left * scale).toBeGreaterThanOrEqual(4);
                expect(centerX + extents.right * scale).toBeLessThanOrEqual(PET_CELL_WIDTH - 4);
                expect(baseline + extents.top * scale).toBeGreaterThanOrEqual(4);
                expect(baseline + extents.bottom * scale).toBeLessThanOrEqual(PET_CELL_HEIGHT - 4);
            }
        }
    });

    test('frame looks are transparent, animated and state aware', () => {
        const idle = petFrameLook(job, 'IDLE', 0);
        expect(idle.backdrop).toBeNull();
        expect(idle.padding).toBe(0);
        expect(idle.shadow).toBe(false);
        expect(idle.blink).toBe(true);
        expect(idle.bob).toBe(true);
        expect(idle.look).toBe(true);

        const waving = petFrameLook(job, 'WAVING', 1);
        expect(waving.eyes).toBe('happy');
        expect(waving.parts?.hands).toBe('Wave');
        expect(waving.parts?.top).toBe(defaultParts.top);

        const waiting = petFrameLook(job, 'WAITING', 1);
        expect(waiting.eyes).toBe('sleepy');
    });

    test('a permanently raised wave arm becomes neutral outside celebration', () => {
        const wavingMascot = { robot, look: { ...look, parts: { ...defaultParts, hands: 'Wave' as const } } };
        expect(petFrameLook(wavingMascot, 'IDLE', 0).parts?.hands).toBe('Mitts');
        expect(petFrameLook(wavingMascot, 'RUNNING', 1).parts?.hands).toBe('Mitts');
        expect(petFrameLook(wavingMascot, 'WAVING', 1).parts?.hands).toBe('Wave');
    });

    test('a face icon stays in charge of the expression', () => {
        const withIcon = { robot, look: { ...look, icon: 'rocket' } };
        expect(petFrameLook(withIcon, 'FAILED', 0).eyes).toBe(look.eyes);
    });

    test('manifest records the machine-readable atlas contract', () => {
        const manifest = JSON.parse(featherWandManifest(job));
        expect(manifest.contract).toBe('feather-wand-pet-atlas');
        expect(manifest.width).toBe(1536);
        expect(manifest.height).toBe(1872);
        expect(manifest.cellWidth).toBe(192);
        expect(manifest.cellHeight).toBe(208);
        expect(manifest.transparent).toBe(true);
        expect(manifest.mascot).toBe('Hex');
        expect(manifest.states).toHaveLength(9);
        expect(manifest.states[0]).toEqual({ state: 'IDLE', row: 0, frames: 6, loops: true });
    });

    test('readme explains the exact sheet and every row', () => {
        const readme = featherWandReadme(job);
        expect(readme).toContain('Feather Wand pet atlas for Hex');
        expect(readme).toContain('1536 x 1872 PNG');
        expect(readme).toContain('192 x 208 pixels');
        for (const state of PET_STATES) {
            expect(readme).toContain(`Row ${state.row}: ${state.key}, ${state.frames} frames`);
        }
    });

    test('the studio offers and explains the Feather Wand pet kit', async () => {
        const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
        expect(html).toContain('id="pet"');
        expect(html).toContain('Feather Wand pet');
        expect(html).toContain('Can I use a mascot as a Feather Wand pet?');
        expect(html).toContain('transparent sprite atlas');
        expect(html).toContain('Feather Wand pet sprite atlas kits');
    });
});
