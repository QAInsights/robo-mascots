import { BufferTarget, CanvasSource, MovOutputFormat, Output, Quality, canEncodeVideo } from 'mediabunny';
import { APPLE_WATCH_SIZES, watchCanvas, type Job, type OutFile, type WatchSize } from './export.ts';
import { hasMotion, slug, type Look } from './render.ts';

export const WATCH_MOTION_FPS = 15;
export const WATCH_MOTION_SUPPORT_ERROR = 'Apple Watch motion videos need a browser with H.264 video encoding support.';

export function appleWatchMotionFrameCount(look: Look): number {
    return hasMotion(look) ? Math.max(2, Math.round(look.speed * WATCH_MOTION_FPS)) : WATCH_MOTION_FPS;
}

export async function canEncodeAppleWatchMotion(): Promise<boolean> {
    try {
        return await canEncodeVideo('avc', {
            width: 422,
            height: 514,
            frameRate: WATCH_MOTION_FPS,
            quality: new Quality('high'),
        });
    } catch {
        return false;
    }
}

async function watchMotion(job: Job, size: WatchSize): Promise<Uint8Array> {
    const frames = appleWatchMotionFrameCount(job.look);
    const output = new Output({
        format: new MovOutputFormat(),
        target: new BufferTarget(),
    });
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const source = new CanvasSource(canvas, {
        codec: 'avc',
        quality: new Quality('high'),
        keyFrameInterval: Math.max(1, job.look.speed),
    });
    output.addVideoTrack(source, { frameRate: WATCH_MOTION_FPS });
    await output.start();
    for (let index = 0; index < frames; index += 1) {
        await watchCanvas(job, size, index / frames, canvas);
        await source.add(index / WATCH_MOTION_FPS, 1 / WATCH_MOTION_FPS);
    }
    source.close();
    await output.finalize();
    if (!output.target.buffer) throw new Error('Could not encode Apple Watch motion video');
    return new Uint8Array(output.target.buffer);
}

export function appleWatchMotionReadme(job: Job): string {
    const sizes = APPLE_WATCH_SIZES.map(({ width, height, label }) => `- ${label}: ${width} x ${height}`).join('\n');
    return `Experimental Apple Watch motion kit for ${job.robot.name}

These H.264 MOV files are source videos for creating Live Photos. A raw MOV cannot be used directly as a watch face, and this download does not create a Live Photo.

1. Unzip this download on your iPhone, or send the MOV files to it.
2. Convert the video that matches your watch to a Live Photo with a video-to-Live-Photo converter you trust. One free option is the Actions app's Make Live Photo from Video shortcut action.
3. Open the resulting Live Photo in Photos.
4. Tap Share, then choose Create Watch Face.
5. Choose the Photos face, adjust the image if your iPhone offers cropping, then tap Add.

Included sizes:
${sizes}

The loop length follows the loop length control in Rob the Bots. The selected backdrop colour fills the whole rectangular video canvas. Black is used when the design has no backdrop. The square, rounded and circle shape choices do not apply to these watch videos. On supported watchOS versions, Live Photo motion plays when the watch face appears rather than looping continuously.
`;
}

export async function appleWatchMotionKit(job: Job, onProgress?: (done: number, total: number) => void): Promise<OutFile[]> {
    if (!(await canEncodeAppleWatchMotion())) throw new Error(WATCH_MOTION_SUPPORT_ERROR);
    const name = slug(job.robot.name);
    const files: OutFile[] = [];
    const frames = appleWatchMotionFrameCount(job.look);
    const total = frames * APPLE_WATCH_SIZES.length;
    let done = 0;
    for (const size of APPLE_WATCH_SIZES) {
        files.push({
            name: `${name}-apple-watch-motion-${size.width}x${size.height}-${size.label}.mov`,
            data: await watchMotion(job, size),
        });
        done += frames;
        onProgress?.(done, total);
    }
    files.push({ name: 'README.txt', data: new TextEncoder().encode(appleWatchMotionReadme(job)) });
    return files;
}
