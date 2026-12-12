import { robotSvg, type Robot } from '../../src/index.ts';
import { ICONS } from './icons.ts';
import { withParts } from './parts.ts';
import { fullRobotArt, supportsParts, type RobotParts } from './full-robot.ts';

export type EyeKind = Robot['eyes'];
export const EYE_KINDS: readonly EyeKind[] = ['pair', 'single', 'round', 'tall', 'dots', 'line', 'happy', 'wink', 'sleepy'];
export const DEFAULT_EYE_COLOR = '#32BFFF';

export type Shape = 'square' | 'rounded' | 'circle';

export type Look = {
    parts?: RobotParts;
    color: string;
    eyes: EyeKind;
    eyeColor: string;
    /** Name of an icon shown on the face screen in place of the eyes. */
    icon: string | null;
    screws: boolean;
    dots: boolean;
    light: boolean;
    shadow: boolean;
    glow: boolean;
    blink: boolean;
    bob: boolean;
    look: boolean;
    /** Seconds per animation loop. */
    speed: number;
    backdrop: string | null;
    shape: Shape;
    /** Fraction of the mascot's width added on every side, 0 to 0.25. */
    padding: number;
};

export type RenderOptions = {
    size: number;
    id: string;
    title?: string;
    /** Embed looping CSS animation in the SVG. */
    animate?: boolean;
    /** Render one still of the loop at this position (0 to 1) instead. */
    frame?: number;
};

const BOB = 6;

export const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const isHex = (value: string) => /^#[0-9a-f]{6}$/i.test(value);
export const hasMotion = (look: Look) => look.blink || look.bob || look.look;

export function mix(hex: string, t: number): string {
    const n = Number.parseInt(hex.slice(1), 16);
    const f = (c: number) => Math.round(t >= 0 ? c + (255 - c) * t : c * (1 + t));
    return `#${[n >> 16, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, '0')).join('')}`;
}

export function grey(hex: string): string {
    const n = Number.parseInt(hex.slice(1), 16);
    const l = Math.round(0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255));
    return `#${l.toString(16).padStart(2, '0').repeat(3)}`;
}

/** Trim colours inside a mascot's decorations are tints of its body colour; move them to the new colour. */
function retint(markup: string | undefined, from: string, to: string): string | undefined {
    if (!markup) return markup;
    const map = new Map<string, string>();
    for (let step = -18; step <= 18; step += 1) {
        const t = step / 20;
        map.set(mix(from, t).toLowerCase(), mix(to, t));
    }
    return markup.replace(/#[0-9a-f]{6}\b/gi, (hex) => map.get(hex.toLowerCase()) ?? hex);
}

const isGrey = (hex: string) => hex.slice(1, 3) === hex.slice(3, 5) && hex.slice(3, 5) === hex.slice(5, 7);
const greyAll = (markup: string | undefined) => markup?.replace(/#[0-9a-f]{6}\b/gi, grey);

function styled(base: Robot, look: Look): Robot {
    const robot = withParts(base);
    const recolor = look.color.toLowerCase() !== robot.color.toLowerCase();
    // A grey body means a monochrome mascot: ears, manes and tails lose their own colours too.
    const mono = recolor && isGrey(look.color.toLowerCase());
    return {
        ...robot,
        color: look.color,
        eyes: look.eyes,
        plushInk: robot.plushInk ? look.eyeColor : undefined,
        alt: mono && robot.alt ? grey(robot.alt) : robot.alt,
        backDeco: mono ? greyAll(robot.backDeco) : robot.backDeco,
        deco: mono ? greyAll(retint(robot.deco, robot.color, look.color)) : recolor ? retint(robot.deco, robot.color, look.color) : robot.deco,
        screws: look.screws ? robot.screws : undefined,
        dots: look.dots ? robot.dots : undefined,
        pill: look.light ? robot.pill : undefined,
        slot: look.light ? robot.slot : undefined,
        bar: look.light ? robot.bar : undefined,
    };
}

const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
const between = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));

// Rolling without slipping: rotation in degrees equals distance over radius, in the same art units.
const WHEEL_RADIUS = 17;
const DRIVE_REACH = 42;
const drive = (t: number) => DRIVE_REACH * (ease(between(t, 0.2, 0.45)) - ease(between(t, 0.55, 0.8)));
const spin = (x: number) => x / WHEEL_RADIUS * 180 / Math.PI;
export const rolling = (look: Look) => !!look.parts && look.parts.base === 'Wheels';

// Part motions are all seamless over the loop: sine cycles end where they start, and the rotor turns whole revolutions.
const rotorTurn = (t: number) => 720 * t;
const waveTurn = (t: number) => 20 * Math.sin(4 * Math.PI * t);
const clawTurn = (t: number) => 12 * (1 - Math.cos(4 * Math.PI * t)) / 2;

/** Where each moving part is at position t (0 to 1) of the loop. */
export function pose(look: Look, robot: Robot, t: number) {
    const reach = robot.visor[2] * 0.07;
    const glance = ease(between(t, 0.72, 0.84)) - ease(between(t, 0.18, 0.28)) + 2 * ease(between(t, 0.44, 0.56)) - 2 * ease(between(t, 0.72, 0.84));
    const rolls = rolling(look) && look.bob;
    const x = rolls ? drive(t) : 0;
    const moving = !!look.parts && look.bob;
    return {
        y: look.bob && !rolls ? -BOB * ease(1 - Math.abs(2 * t - 1)) : 0,
        blink: look.blink ? 1 - 0.9 * (1 - Math.min(1, Math.abs(t - 0.48) / 0.04)) : 1,
        glance: look.look ? reach * glance : 0,
        x,
        spin: rolls ? spin(x) : 0,
        rotor: moving && look.parts?.top === 'Rotor' ? rotorTurn(t) : 0,
        wave: moving && look.parts?.hands === 'Wave' ? waveTurn(t) : 0,
        claw: moving && look.parts?.hands === 'Claws' ? clawTurn(t) : 0,
    };
}

function motionCss(id: string, look: Look, robot: Robot): string {
    const reach = (robot.visor[2] * 0.07).toFixed(1);
    const loop = `${look.speed}s infinite`;
    const rules: string[] = [];
    if (look.bob) {
        if (rolling(look)) {
            // One curve drives both rules, so wheel rotation and travel never slip apart.
            const steps = [0, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 1];
            const move = steps.map((t) => `${t * 100}%{translate:${drive(t).toFixed(1)}px 0}`).join('');
            const turn = steps.map((t) => `${t * 100}%{rotate:${spin(drive(t)).toFixed(1)}deg}`).join('');
            // The eyes live outside .rb-body in robotSvg, so .rb-bob must travel with it.
            rules.push(`#${id} :is(.rb-body,.rb-bob){animation:${id}-drive ${loop} ease-in-out}`);
            rules.push(`@keyframes ${id}-drive{${move}}`);
            rules.push(`#${id} .rb-wheel{transform-box:fill-box;transform-origin:center;animation:${id}-spin ${loop} ease-in-out}`);
            rules.push(`@keyframes ${id}-spin{${turn}}`);
        } else {
            rules.push(`#${id} :is(.rb-body,.rb-bob){animation:${id}-bob ${loop} ease-in-out}`);
            rules.push(`@keyframes ${id}-bob{50%{translate:0 -${BOB}px}}`);
        }
    }
    if (look.parts && look.bob) {
        // Pivot-centred parts rotate about their local origin; the curves match pose() exactly.
        const origin = 'transform-origin:0 0;';
        const sample = (fn: (t: number) => number) => [0, 0.0625, 0.125, 0.1875, 0.25, 0.3125, 0.375, 0.4375, 0.5, 0.5625, 0.625, 0.6875, 0.75, 0.8125, 0.875, 0.9375, 1]
            .map((t) => `${t * 100}%{rotate:${fn(t).toFixed(1)}deg}`).join('');
        if (look.parts.top === 'Rotor') {
            rules.push(`#${id} .rb-rotor{${origin}animation:${id}-rotor ${look.speed}s infinite linear}`);
            rules.push(`@keyframes ${id}-rotor{0%{rotate:0deg}100%{rotate:720deg}}`);
        }
        if (look.parts.hands === 'Wave') {
            rules.push(`#${id} .rb-wave{${origin}animation:${id}-wave ${loop} ease-in-out}`);
            rules.push(`@keyframes ${id}-wave{${sample(waveTurn)}}`);
        }
        if (look.parts.hands === 'Claws') {
            // Pincers mirror one another: the left rotates negative while the right rotates positive.
            rules.push(`#${id} .rb-claw-l{${origin}animation:${id}-clawl ${loop} ease-in-out}`);
            rules.push(`#${id} .rb-claw-r{${origin}animation:${id}-clawr ${loop} ease-in-out}`);
            rules.push(`@keyframes ${id}-clawl{${sample((t) => -clawTurn(t))}}`);
            rules.push(`@keyframes ${id}-clawr{${sample(clawTurn)}}`);
        }
    }
    if (look.look) {
        rules.push(`#${id} .rb-look{animation:${id}-look ${loop} ease-in-out}`);
        rules.push(`@keyframes ${id}-look{0%,18%,84%,100%{translate:0 0}28%,44%{translate:-${reach}px 0}56%,72%{translate:${reach}px 0}}`);
    }
    if (look.blink) {
        rules.push(`#${id} .rb-eyes{transform-box:fill-box;transform-origin:center;animation:${id}-blink ${loop}}`);
        rules.push(`@keyframes ${id}-blink{0%,44%,52%,100%{transform:scaleY(1)}48%{transform:scaleY(.1)}}`);
    }
    return `<style>@media (prefers-reduced-motion:no-preference){${rules.join('')}}</style>`;
}

/** The eyes group with an icon in it, built like the package's eyes so glow, eye colour and motion apply unchanged. */
function iconFace(art: string, [vx, vy, vw, vh]: Robot['visor'], id: string, ink?: string): string {
    const side = Math.min(vw * 0.8, vh * 0.82);
    const scale = side / 24;
    const place = `transform="translate(${(vx + vw / 2 - side / 2).toFixed(1)} ${(vy + vh / 2 - side / 2).toFixed(1)}) scale(${scale.toFixed(3)})" fill="none" stroke-width="${(Math.max(5, side * 0.09) / scale).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"`;
    return `<g class="rb-eyes">
                <g filter="url(#${id}-glow)" opacity="${ink ? 0.25 : 0.9}"><g ${place} stroke="${ink ?? '#32BFFF'}">${art}</g></g>
                <g ${place} stroke="${ink ?? '#D4F7FF'}">${art}</g>
            </g>`;
}

export function mascotSvg(robot: Robot, look: Look, opts: RenderOptions): string {
    const { id } = opts;
    const [, vy, , vh] = robot.visor;
    const parts = supportsParts(robot.name) ? look.parts : undefined;
    const head = styled(robot, look);
    // These silhouettes already include fixed antennae, feet or side pods.
    if (parts && head.inset && ['Telly', 'Capsule', 'Bell', 'Crate'].includes(head.name)) head.body = head.inset;
    let svg = robotSvg(head, { size: opts.size, idPrefix: id, title: opts.title });

    const icon = ICONS.find((candidate) => candidate.name === look.icon);
    if (icon) {
        const [x, y, w, h, r] = robot.visor;
        const face = robot.plushInk
            ? iconFace(icon.art, [x, y - 5, w, h, r], id, look.eyeColor)
            : iconFace(icon.art, robot.visor, id);
        svg = svg.replace(/<g class="rb-eyes">[\s\S]*?\n {12}<\/g>/, () => face);
    }

    const dropped = [look.shadow ? '' : `filter="url(#${id}-shadow)"`, look.glow ? '' : `filter="url(#${id}-glow)"`].filter(Boolean);
    if (dropped.length) {
        svg = svg.split('\n').filter((line) => !dropped.some((marker) => line.includes(marker))).join('\n');
    }

    if (!robot.plushInk && look.eyeColor.toLowerCase() !== DEFAULT_EYE_COLOR.toLowerCase()) {
        const c = look.eyeColor;
        const gradient = `<radialGradient id="${id}-eye" cx="0.45" cy="0.42" r="0.7"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.45" stop-color="${mix(c, 0.85)}"/><stop offset="0.8" stop-color="${mix(c, 0.45)}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
        svg = svg
            .replace(new RegExp(`<radialGradient id="${id}-eye".*?</radialGradient>`), gradient)
            .replaceAll('#32BFFF', c)
            .replaceAll('#D4F7FF', mix(c, 0.8))
            .replaceAll('#0A3A5C', mix(c, -0.7));
    }

    const pad = Math.round(look.padding * 200);
    const side = 200 + pad * 2;
    if (pad) svg = svg.replace('viewBox="0 0 200 200"', `viewBox="${-pad} ${-pad} ${side} ${side}"`);
    if (look.backdrop) {
        const radius = look.shape === 'circle' ? side / 2 : look.shape === 'rounded' ? side * 0.22 : 0;
        svg = svg.replace('<g class="rb-body">', `<rect x="${-pad}" y="${-pad}" width="${side}" height="${side}" rx="${radius}" fill="${look.backdrop}"/>\n        <g class="rb-body">`);
    }

    if (parts) {
        const art = fullRobotArt(robot.name, parts, id, mix(look.color, -0.38), mix(look.color, 0.55), look.shadow);
        // Fit the head, attachments and eyes together, leaving the backdrop at its original size.
        svg = svg.replace('<g class="rb-body">', () =>
            `<g transform="translate(44 25) scale(.56)"><g class="rb-body">${isGrey(look.color) ? greyAll(art) : art}`)
            .replace(/<\/svg>\s*$/, '</g></svg>');
    }
    if (!hasMotion(look) || (!opts.animate && opts.frame === undefined)) return svg;

    svg = svg
        .replace('<g class="rb-eyes">', '<g class="rb-bob"><g class="rb-look"><g class="rb-eyes">')
        .replace(/<\/svg>\s*$/, '</g></g></svg>');

    if (opts.frame === undefined) {
        return svg.replace('<svg ', `<svg id="${id}" `).replace('<defs>', `${motionCss(id, look, robot)}\n        <defs>`);
    }

    const at = pose(look, robot, opts.frame);
    const eyeY = vy + vh * (look.eyes === 'line' && !icon ? 0.62 : 0.5) - (icon && robot.plushInk ? 5 : 0);
    const rotate = (cls: string, deg: number) => `<g class="${cls}" transform="rotate(${deg.toFixed(2)})">`;
    return svg
        .replace('<g class="rb-body">', `<g class="rb-body" transform="translate(${at.x.toFixed(2)} ${at.y.toFixed(2)})">`)
        .replace('<g class="rb-bob">', `<g class="rb-bob" transform="translate(${(at.glance + at.x).toFixed(2)} ${at.y.toFixed(2)})">`)
        .replaceAll('<g class="rb-wheel">', rotate('rb-wheel', at.spin))
        .replaceAll('<g class="rb-rotor">', rotate('rb-rotor', at.rotor))
        .replaceAll('<g class="rb-wave">', rotate('rb-wave', at.wave))
        .replaceAll('<g class="rb-claw-l">', rotate('rb-claw-l', -at.claw))
        .replaceAll('<g class="rb-claw-r">', rotate('rb-claw-r', at.claw))
        .replace('<g class="rb-eyes">', `<g class="rb-eyes" transform="translate(0 ${eyeY}) scale(1 ${at.blink.toFixed(3)}) translate(0 ${-eyeY})">`);
}
