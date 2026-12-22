import { zipSync } from 'fflate';
import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import type { Robot } from '../../src/index.ts';
import { supportsParts } from './full-robot.ts';
import { hasMotion, mascotSvg, slug, type Look } from './render.ts';

export type Format = 'svg' | 'png' | 'webp' | 'gif' | 'ico';
export type Job = { robot: Robot; look: Look };
export type OutFile = { name: string; data: Uint8Array };

const GIF_FPS = 15;
const ICO_SIZES = [16, 32, 48];
const WATCH_BACKGROUND = '#000000';
const WATCH_FILL_WIDTH = 0.9;
const WATCH_CENTER_Y = 0.6;
const WATCH_FULL_ROBOT_SCALE = 1.22;

export type WatchSize = { width: number; height: number; label: string };
export const APPLE_WATCH_SIZES: readonly WatchSize[] = [
    { width: 422, height: 514, label: 'ultra-3-4' },
    { width: 410, height: 502, label: 'ultra-1-2' },
    { width: 416, height: 496, label: '46mm' },
    { width: 396, height: 484, label: '45mm' },
    { width: 368, height: 448, label: '44mm' },
    { width: 374, height: 446, label: '42mm-series-10-later' },
    { width: 352, height: 430, label: '41mm' },
    { width: 324, height: 394, label: '40mm' },
    { width: 312, height: 390, label: '42mm-series-1-3' },
    { width: 272, height: 340, label: '38mm' },
];

export const canEncodeWebp = () => document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp');

/** How many files one mascot produces for these choices. */
export function fileCount(formats: readonly Format[], sizes: readonly number[]): number {
    return formats.reduce((total, format) => total + (format === 'svg' || format === 'ico' ? 1 : sizes.length), 0);
}

export function exportSvg({ robot, look }: Job): string {
    const name = slug(robot.name);
    return `${mascotSvg(robot, look, { size: 200, id: `robo-${name}`, title: `${robot.name} robot`, animate: true })}\n`;
}

async function draw(svg: string, size: number): Promise<CanvasRenderingContext2D> {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const context = canvas.getContext('2d', { willReadFrequently: true })!;
        context.drawImage(image, 0, 0, size, size);
        return context;
    } finally {
        URL.revokeObjectURL(url);
    }
}

export async function faviconUrl(robot: Robot, look: Look, size = 64): Promise<string> {
    const context = await draw(mascotSvg(robot, look, { size, id: 'fav' }), size);
    return context.canvas.toDataURL('image/png');
}

async function raster(job: Job, size: number, type: 'image/png' | 'image/webp'): Promise<Uint8Array> {
    const context = await draw(mascotSvg(job.robot, job.look, { size, id: 'x' }), size);
    const blob = await new Promise<Blob | null>((resolve) => context.canvas.toBlob(resolve, type, 0.92));
    if (!blob) throw new Error(`Could not encode ${type}`);
    return new Uint8Array(await blob.arrayBuffer());
}

export async function watchCanvas(
    job: Job,
    { width, height }: WatchSize,
    frame = 0,
    canvas = document.createElement('canvas'),
): Promise<CanvasRenderingContext2D> {
    const fullRobot = job.look.parts && supportsParts(job.robot.name);
    const side = Math.round(width * WATCH_FILL_WIDTH * (fullRobot ? WATCH_FULL_ROBOT_SCALE : 1));
    const artLook = { ...job.look, backdrop: null };
    const art = await draw(mascotSvg(job.robot, artLook, { size: side, id: 'watch', frame }), side);
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d')!;
    context.fillStyle = job.look.backdrop ?? WATCH_BACKGROUND;
    context.fillRect(0, 0, width, height);
    context.drawImage(art.canvas, (width - side) / 2, height * WATCH_CENTER_Y - side / 2, side, side);
    return context;
}

async function watchRaster(job: Job, size: WatchSize): Promise<Uint8Array> {
    const context = await watchCanvas(job, size);
    const blob = await new Promise<Blob | null>((resolve) => context.canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Could not encode Apple Watch PNG');
    return new Uint8Array(await blob.arrayBuffer());
}

export function appleWatchReadme(job: Job): string {
    const sizes = APPLE_WATCH_SIZES.map(({ width, height, label }) => `- ${label}: ${width} x ${height}`).join('\n');
    return `Apple Watch face kit for ${job.robot.name}

Set one of these still images as a Photos watch face:

1. Unzip this download on your iPhone, or send the PNG files to it.
2. Open the image that matches your watch in Photos.
3. Tap Share, then choose Create Watch Face.
4. Choose the Photos face, adjust the image if your iPhone offers cropping, then tap Add.

Included sizes:
${sizes}

The selected backdrop colour fills the whole rectangular watch canvas. Black is used when the design has no backdrop. The square, rounded and circle shape choices do not apply to these watch images. These PNG files are still images. Apple Watch motion requires a Live Photo, which this kit does not create.
`;
}

export async function appleWatchKit(job: Job): Promise<OutFile[]> {
    const name = slug(job.robot.name);
    const files: OutFile[] = [];
    for (const size of APPLE_WATCH_SIZES) {
        files.push({
            name: `${name}-apple-watch-${size.width}x${size.height}-${size.label}.png`,
            data: await watchRaster(job, size),
        });
    }
    files.push({ name: 'README.txt', data: new TextEncoder().encode(appleWatchReadme(job)) });
    return files;
}

async function gif(job: Job, size: number): Promise<Uint8Array> {
    const frames = hasMotion(job.look) ? Math.max(2, Math.round(job.look.speed * GIF_FPS)) : 1;
    const encoder = GIFEncoder();
    let palette: number[][] | undefined;
    let transparentIndex = -1;
    for (let i = 0; i < frames; i += 1) {
        const svg = mascotSvg(job.robot, job.look, { size, id: 'x', frame: i / frames });
        const { data } = (await draw(svg, size)).getImageData(0, 0, size, size);
        if (!palette) {
            palette = quantize(data, 256, { format: 'rgba4444', oneBitAlpha: true });
            transparentIndex = palette.findIndex((colour) => colour[3] === 0);
        }
        encoder.writeFrame(applyPalette(data, palette, 'rgba4444'), size, size, {
            palette: i === 0 ? palette : undefined,
            delay: Math.round(1000 / GIF_FPS),
            transparent: transparentIndex >= 0,
            transparentIndex: Math.max(0, transparentIndex),
            dispose: transparentIndex >= 0 ? 2 : 0,
            repeat: 0,
        });
    }
    encoder.finish();
    return encoder.bytes();
}

function ico(pngs: Uint8Array[]): Uint8Array {
    const header = 6 + 16 * pngs.length;
    const out = new Uint8Array(header + pngs.reduce((total, png) => total + png.length, 0));
    const view = new DataView(out.buffer);
    view.setUint16(2, 1, true);
    view.setUint16(4, pngs.length, true);
    let offset = header;
    pngs.forEach((png, i) => {
        const entry = 6 + 16 * i;
        out[entry] = out[entry + 1] = ICO_SIZES[i]!;
        view.setUint16(entry + 4, 1, true);
        view.setUint16(entry + 6, 32, true);
        view.setUint32(entry + 8, png.length, true);
        view.setUint32(entry + 12, offset, true);
        out.set(png, offset);
        offset += png.length;
    });
    return out;
}

export async function websiteKit(job: Job): Promise<OutFile[]> {
    const png = (size: number) => raster(job, size, 'image/png');
    const icons = [192, 512].map((size) => ({
        src: `icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png',
    }));
    const manifest = {
        name: job.robot.name, short_name: job.robot.name, icons,
        start_url: './', display: 'standalone', theme_color: job.look.color,
        background_color: job.look.backdrop ?? '#FFFFFF',
    };
    const tags = `<!-- Copy the icons and manifest to your site root. Edit the manifest name, then add these tags to <head>. -->
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="${job.look.color}">
`;
    const encoder = new TextEncoder();
    return [
        { name: 'favicon.ico', data: ico(await Promise.all(ICO_SIZES.map(png))) },
        { name: 'favicon.svg', data: encoder.encode(mascotSvg(job.robot, job.look, { size: 200, id: 'favicon' })) },
        { name: 'apple-touch-icon.png', data: await png(180) },
        { name: 'icon-192.png', data: await png(192) },
        { name: 'icon-512.png', data: await png(512) },
        { name: 'site.webmanifest', data: encoder.encode(JSON.stringify(manifest, null, 2)) },
        { name: 'head.html', data: encoder.encode(tags) },
    ];
}

export async function buildFiles(
    jobs: readonly Job[],
    formats: readonly Format[],
    sizes: readonly number[],
    onProgress: (done: number, total: number) => void,
): Promise<OutFile[]> {
    const total = jobs.length * fileCount(formats, sizes);
    const files: OutFile[] = [];
    const add = (name: string, data: Uint8Array) => {
        files.push({ name, data });
        onProgress(files.length, total);
    };
    const occurrences = new Map<string, number>();
    for (const job of jobs) {
        const name = slug(job.robot.name);
        const number = (occurrences.get(name) ?? 0) + 1;
        occurrences.set(name, number);
        const folder = number === 1 ? name : `${name}-${number}`;
        const prefix = jobs.length > 1 ? `${folder}/` : '';
        for (const format of formats) {
            if (format === 'svg') add(`${prefix}${name}.svg`, new TextEncoder().encode(exportSvg(job)));
            if (format === 'ico') {
                const pngs: Uint8Array[] = [];
                for (const size of ICO_SIZES) pngs.push(await raster(job, size, 'image/png'));
                add(`${prefix}${name}.ico`, ico(pngs));
            }
            if (format === 'png' || format === 'webp' || format === 'gif') {
                for (const size of sizes) {
                    const data = format === 'gif' ? await gif(job, size) : await raster(job, size, `image/${format}`);
                    add(`${prefix}${name}-${size}.${format}`, data);
                }
            }
            // Let the progress text paint between files.
            await new Promise((resolve) => setTimeout(resolve));
        }
    }
    return files;
}

const MIME: Record<string, string> = {
    svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon', txt: 'text/plain', zip: 'application/zip',
};

export function save(files: readonly OutFile[], zipName: string): void {
    if (!files.length) return;
    const single = files.length === 1 ? files[0]! : undefined;
    const name = single ? single.name : `${zipName}.zip`;
    const data = single ? single.data : zipSync(Object.fromEntries(files.map((file) => [file.name, file.data])));
    const url = URL.createObjectURL(new Blob([data as BlobPart], { type: MIME[name.split('.').pop()!] }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
