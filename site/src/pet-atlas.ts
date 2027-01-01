import { designKey } from './design.ts';
import type { Job, OutFile } from './export.ts';
import { supportsParts, type RobotParts } from './full-robot.ts';
import { mascotSvg, type Look } from './render.ts';
import { drawSvg } from './svg-canvas.ts';

export const PET_COLUMNS = 8;
export const PET_ROWS = 9;
export const PET_CELL_WIDTH = 192;
export const PET_CELL_HEIGHT = 208;
export const PET_ATLAS_WIDTH = PET_COLUMNS * PET_CELL_WIDTH;
export const PET_ATLAS_HEIGHT = PET_ROWS * PET_CELL_HEIGHT;
const BASELINE_Y = 198;

export type PetStateKey =
    | 'IDLE'
    | 'RUNNING_RIGHT'
    | 'RUNNING_LEFT'
    | 'WAVING'
    | 'JUMPING'
    | 'FAILED'
    | 'WAITING'
    | 'RUNNING'
    | 'REVIEW';

export type PetStateSpec = {
    key: PetStateKey;
    row: number;
    frames: number;
    loops: boolean;
    plays: string;
};

/** Feather Wand's row order and expected frame counts. */
export const PET_STATES: readonly PetStateSpec[] = [
    { key: 'IDLE', row: 0, frames: 6, loops: true, plays: 'Resting between runs' },
    { key: 'RUNNING_RIGHT', row: 1, frames: 8, loops: true, plays: 'Moving right while work runs' },
    { key: 'RUNNING_LEFT', row: 2, frames: 8, loops: true, plays: 'Moving left while work runs' },
    { key: 'WAVING', row: 3, frames: 4, loops: false, plays: 'Celebrating a clean run' },
    { key: 'JUMPING', row: 4, frames: 5, loops: false, plays: 'Excited when work starts' },
    { key: 'FAILED', row: 5, frames: 8, loops: false, plays: 'Reacting to a sampler failure' },
    { key: 'WAITING', row: 6, frames: 6, loops: true, plays: 'Waiting for progress' },
    { key: 'RUNNING', row: 7, frames: 6, loops: true, plays: 'Working while a test runs' },
    { key: 'REVIEW', row: 8, frames: 6, loops: true, plays: 'Reviewing results' },
];

export type PetFramePose = {
    phase: number;
    dx: number;
    dy: number;
    rotate: number;
    scaleX: number;
    scaleY: number;
    mirror: boolean;
    eyes?: Look['eyes'];
    hands?: RobotParts['hands'];
    overlay?: 'alert' | 'sleep' | 'scan' | 'speed';
};

const pose = (
    phase: number,
    dx = 0,
    dy = 0,
    rotate = 0,
    scaleX = 1,
    scaleY = 1,
    rest: Partial<PetFramePose> = {},
): PetFramePose => ({ phase, dx, dy, rotate, scaleX, scaleY, mirror: false, ...rest });

const runningRight = [0, 1 / 7, 2 / 7, 3 / 7, 4 / 7, 5 / 7, 6 / 7, 1].map((phase, index) => {
    const stride = Math.sin(Math.PI * 2 * phase);
    return pose(
        phase,
        index === 7 ? 0 : stride * 1.5,
        index === 7 ? 0 : -Math.abs(stride) * 4,
        3 + stride * 2,
        1,
        1 - Math.abs(stride) * 0.025,
        { overlay: 'speed' },
    );
});

const running = [0, 1 / 5, 2 / 5, 3 / 5, 4 / 5, 1].map((phase) => {
    const stride = Math.sin(Math.PI * 2 * phase);
    return pose(
        phase,
        0,
        -Math.abs(stride) * 4,
        stride * 2.5,
        1,
        1 - Math.abs(stride) * 0.025,
        { overlay: 'speed' },
    );
});

const FRAME_POSES: Record<PetStateKey, readonly PetFramePose[]> = {
    IDLE: [
        pose(0, 0, 0, 0, 1, 1),
        pose(0.14, 0, -1, 0, 1, 1.004),
        pose(0.3, 0, -2, 0, 1.002, 1.008),
        pose(0.48, 0, -2, 0, 1.002, 1.008),
        pose(0.68, 0, -1, 0, 1, 1.004),
        pose(0.88, 0, 0, 0, 1, 1),
    ],
    RUNNING_RIGHT: runningRight,
    RUNNING_LEFT: runningRight.map((frame) => ({ ...frame, mirror: true, rotate: -frame.rotate })),
    WAVING: [
        pose(0, 0, 0, -2, 1, 1, { eyes: 'happy', hands: 'Wave' }),
        pose(0.125, 0, -3, 0, 1, 1.01, { eyes: 'happy', hands: 'Wave' }),
        pose(0.25, 0, -4, 2, 1, 1.01, { eyes: 'happy', hands: 'Wave' }),
        pose(0.375, 0, -2, 0, 1, 1.005, { eyes: 'happy', hands: 'Wave' }),
    ],
    JUMPING: [
        pose(0, 0, 6, 0, 1.08, 0.86, { eyes: 'happy' }),
        pose(0.18, 0, -8, -3, 0.96, 1.08, { eyes: 'happy' }),
        pose(0.36, 0, -24, 0, 1, 1.04, { eyes: 'happy' }),
        pose(0.58, 0, -8, 3, 1.02, 0.98, { eyes: 'happy' }),
        pose(0.82, 0, 3, 0, 1.06, 0.9, { eyes: 'happy' }),
    ],
    FAILED: [-3, 3, -3, 3, -2, 2, -1, 0].map((dx, index) => pose(
        0.08 + index * 0.09,
        dx,
        3,
        dx * 0.8,
        1.01,
        0.94,
        { eyes: 'sleepy', overlay: 'alert' },
    )),
    WAITING: [
        pose(0, 0, 0, -1, 1, 1, { eyes: 'sleepy', overlay: 'sleep' }),
        pose(0.16, 0, 1, -1, 1.002, 0.996, { eyes: 'sleepy', overlay: 'sleep' }),
        pose(0.32, 0, 2, -2, 1.004, 0.992, { eyes: 'sleepy', overlay: 'sleep' }),
        pose(0.48, 0, 2, -2, 1.004, 0.992, { eyes: 'sleepy', overlay: 'sleep' }),
        pose(0.66, 0, 1, -1, 1.002, 0.996, { eyes: 'sleepy', overlay: 'sleep' }),
        pose(0.86, 0, 0, 0, 1, 1, { eyes: 'sleepy', overlay: 'sleep' }),
    ],
    RUNNING: running,
    REVIEW: [0, 0.18, 0.36, 0.54, 0.72, 0.9].map((phase) => pose(
        phase,
        0,
        phase > 0.75 ? -1 : 0,
        Math.sin(Math.PI * 2 * phase) * 1.2,
        1,
        1,
        { overlay: 'scan' },
    )),
};

export function petStateSpec(key: PetStateKey): PetStateSpec {
    return PET_STATES.find((state) => state.key === key)!;
}

export function petFramePose(key: PetStateKey, frame: number): PetFramePose {
    const poses = FRAME_POSES[key];
    const spec = petStateSpec(key);
    if (!Number.isInteger(frame) || frame < 0 || frame >= spec.frames || poses.length !== spec.frames) {
        throw new RangeError(`${key} frame must be an integer from 0 to ${spec.frames - 1}`);
    }
    return poses[frame]!;
}

/** The robot look used for one baked frame: transparent, pet-sized and state-aware. */
export function petFrameLook({ robot, look }: Job, key: PetStateKey, frame: number): Look {
    const framePose = petFramePose(key, frame);
    const artLook: Look = {
        ...look,
        eyes: framePose.eyes && !look.icon ? framePose.eyes : look.eyes,
        shadow: false,
        blink: true,
        bob: true,
        look: true,
        backdrop: null,
        shape: 'square',
        padding: 0,
    };
    if (framePose.hands && artLook.parts && supportsParts(robot.name)) {
        artLook.parts = { ...artLook.parts, hands: framePose.hands };
    }
    return artLook;
}

function drawGroundShadow(context: CanvasRenderingContext2D, x: number, y: number, frame: PetFramePose, enabled: boolean) {
    if (!enabled) return;
    const lift = Math.max(0, -frame.dy);
    const width = Math.max(52, 92 - lift * 1.2);
    const alpha = Math.max(0.08, 0.2 - lift * 0.004);
    context.save();
    context.translate(x, y + 4);
    context.scale(1, 0.18);
    const gradient = context.createRadialGradient(0, 0, 4, 0, 0, width / 2);
    gradient.addColorStop(0, `rgba(0,0,0,${alpha})`);
    gradient.addColorStop(0.72, `rgba(0,0,0,${alpha * 0.45})`);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(0, 0, width / 2, 0, Math.PI * 2);
    context.fill();
    context.restore();
}

function drawAlert(context: CanvasRenderingContext2D, x: number, y: number, frameIndex: number) {
    const pulse = 1 + Math.sin(frameIndex * 1.4) * 0.06;
    context.save();
    context.translate(x + 62, y + 44);
    context.scale(pulse, pulse);
    context.fillStyle = '#E5484D';
    context.strokeStyle = 'rgba(255,255,255,0.82)';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(0, 0, 14, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.fillStyle = '#FFFFFF';
    context.fillRect(-1.8, -7.5, 3.6, 9);
    context.beginPath();
    context.arc(0, 5.8, 2.1, 0, Math.PI * 2);
    context.fill();
    context.restore();
}

function drawSleep(context: CanvasRenderingContext2D, x: number, y: number, frameIndex: number) {
    context.save();
    context.fillStyle = '#8FE8FF';
    context.textBaseline = 'middle';
    context.font = '700 15px system-ui, sans-serif';
    const drift = (frameIndex % 3) * 2;
    const letters = [
        { text: 'z', x: 52, y: 42, size: 13, alpha: 0.45 },
        { text: 'z', x: 64, y: 31 - drift, size: 16, alpha: 0.65 },
        { text: 'Z', x: 79, y: 17 - drift * 1.4, size: 20, alpha: 0.86 },
    ];
    for (const letter of letters) {
        context.globalAlpha = letter.alpha;
        context.font = `800 ${letter.size}px system-ui, sans-serif`;
        context.fillText(letter.text, x + letter.x, y + letter.y);
    }
    context.restore();
}

function drawScan(context: CanvasRenderingContext2D, x: number, y: number, frameIndex: number) {
    const progress = frameIndex / 5;
    const scanY = y + 58 + progress * 112;
    const gradient = context.createLinearGradient(x + 38, scanY, x + 154, scanY);
    gradient.addColorStop(0, 'rgba(80,220,255,0)');
    gradient.addColorStop(0.5, 'rgba(105,235,255,0.72)');
    gradient.addColorStop(1, 'rgba(80,220,255,0)');
    context.save();
    context.strokeStyle = gradient;
    context.lineWidth = 3;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x + 38, scanY);
    context.lineTo(x + 154, scanY);
    context.stroke();
    context.globalAlpha = 0.32;
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(x + 48, scanY);
    context.lineTo(x + 144, scanY);
    context.stroke();
    context.restore();
}

function drawSpeed(context: CanvasRenderingContext2D, x: number, y: number, frame: PetFramePose) {
    const direction = frame.mirror ? 1 : -1;
    context.save();
    context.strokeStyle = 'rgba(130,225,255,0.38)';
    context.lineWidth = 4;
    context.lineCap = 'round';
    const originX = x + (frame.mirror ? 142 : 50);
    for (const [offset, length] of [[64, 28], [88, 38], [112, 24]] as const) {
        context.beginPath();
        context.moveTo(originX, y + offset);
        context.lineTo(originX + direction * length, y + offset - 3);
        context.stroke();
    }
    context.restore();
}

function drawOverlay(
    context: CanvasRenderingContext2D,
    overlay: PetFramePose['overlay'],
    cellX: number,
    cellY: number,
    frame: PetFramePose,
    frameIndex: number,
) {
    if (overlay === 'alert') drawAlert(context, cellX, cellY, frameIndex);
    if (overlay === 'sleep') drawSleep(context, cellX, cellY, frameIndex);
    if (overlay === 'scan') drawScan(context, cellX, cellY, frameIndex);
    if (overlay === 'speed') drawSpeed(context, cellX, cellY, frame);
}

export async function featherWandAtlasPng(
    job: Job,
    onProgress?: (done: number, total: number) => void,
): Promise<Uint8Array> {
    const total = PET_STATES.reduce((count, state) => count + state.frames, 0);
    const canvas = document.createElement('canvas');
    canvas.width = PET_ATLAS_WIDTH;
    canvas.height = PET_ATLAS_HEIGHT;
    const context = canvas.getContext('2d')!;
    let done = 0;

    for (const state of PET_STATES) {
        for (let frameIndex = 0; frameIndex < state.frames; frameIndex += 1) {
            const frame = petFramePose(state.key, frameIndex);
            const artLook = petFrameLook(job, state.key, frameIndex);
            const svg = mascotSvg(job.robot, artLook, {
                size: PET_CELL_WIDTH,
                id: `fw-${state.row}-${frameIndex}`,
                title: `${job.robot.name} ${state.key.toLowerCase().replaceAll('_', ' ')} frame ${frameIndex + 1}`,
                frame: frame.phase,
            });
            const art = (await drawSvg(svg, PET_CELL_WIDTH)).canvas;
            const cellX = frameIndex * PET_CELL_WIDTH;
            const cellY = state.row * PET_CELL_HEIGHT;
            const centerX = cellX + PET_CELL_WIDTH / 2 + frame.dx;
            const baseline = cellY + BASELINE_Y + frame.dy;

            context.save();
            context.beginPath();
            context.rect(cellX, cellY, PET_CELL_WIDTH, PET_CELL_HEIGHT);
            context.clip();
            drawGroundShadow(context, cellX + PET_CELL_WIDTH / 2, cellY + BASELINE_Y, frame, job.look.shadow);
            context.save();
            context.translate(centerX, baseline);
            context.rotate((frame.rotate * Math.PI) / 180);
            context.scale((frame.mirror ? -1 : 1) * frame.scaleX, frame.scaleY);
            context.drawImage(art, -PET_CELL_WIDTH / 2, -PET_CELL_WIDTH);
            context.restore();
            drawOverlay(context, frame.overlay, cellX, cellY, frame, frameIndex);
            context.restore();

            done += 1;
            onProgress?.(done, total);
            await new Promise((resolve) => setTimeout(resolve));
        }
    }

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Could not encode the Feather Wand atlas PNG');
    return new Uint8Array(await blob.arrayBuffer());
}

export function featherWandManifest(job: Job): string {
    return `${JSON.stringify({
        contract: 'feather-wand-pet-atlas',
        version: 1,
        generator: 'robots.dosa.dev',
        mascot: job.robot.name,
        design: designKey(job),
        image: 'spritesheet.png',
        width: PET_ATLAS_WIDTH,
        height: PET_ATLAS_HEIGHT,
        columns: PET_COLUMNS,
        rows: PET_ROWS,
        cellWidth: PET_CELL_WIDTH,
        cellHeight: PET_CELL_HEIGHT,
        transparent: true,
        states: PET_STATES.map((state) => ({
            state: state.key,
            row: state.row,
            frames: state.frames,
            loops: state.loops,
        })),
    }, null, 2)}\n`;
}

export function featherWandReadme(job: Job): string {
    const rows = PET_STATES.map((state) =>
        `- Row ${state.row}: ${state.key}, ${state.frames} frames, ${state.loops ? 'looping' : 'one-shot'}; ${state.plays}`,
    ).join('\n');
    return `Feather Wand pet atlas for ${job.robot.name}

spritesheet.png is a transparent ${PET_ATLAS_WIDTH} x ${PET_ATLAS_HEIGHT} PNG arranged as ${PET_COLUMNS} columns x ${PET_ROWS} rows. Every cell is ${PET_CELL_WIDTH} x ${PET_CELL_HEIGHT} pixels. Frames run left to right; each row is one behavior state. Unused cells stay transparent so Feather Wand can detect the frame count.

Rows:
${rows}

atlas.json records the same contract in machine-readable form, including the editable robots.dosa.dev design key.

This atlas is designed for Feather Wand's custom pet sprite format. It keeps the mascot artwork transparent and uses the exact state order and frame counts Feather Wand expects.
`;
}

export async function featherWandKit(
    job: Job,
    onProgress?: (done: number, total: number) => void,
): Promise<OutFile[]> {
    const encoder = new TextEncoder();
    return [
        { name: 'spritesheet.png', data: await featherWandAtlasPng(job, onProgress) },
        { name: 'atlas.json', data: encoder.encode(featherWandManifest(job)) },
        { name: 'README.txt', data: encoder.encode(featherWandReadme(job)) },
    ];
}
