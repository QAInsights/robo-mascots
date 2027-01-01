import '@fontsource-variable/onest';
import './style.css';
import { ANIMALS, JELLY_BOTS, MASCOTS, PEOPLE, PLUSH, ROBOTS, SPECIALS, robotFor, type Robot } from '../../src/index.ts';
import { stitchedEyes } from '../../src/toys.ts';
import { applyLocks, RollHistory } from './design.ts';
import { appleWatchKit, buildFiles, canEncodeWebp, exportSvg, faviconUrl, fileCount, save, websiteKit, type Format, type Job, type OutFile } from './export.ts';
import { defaultParts, partKeys, partOptions, supportsParts, type RobotParts } from './full-robot.ts';
import { ICONS } from './icons.ts';
import { initLibrary } from './library.ts';
import { initShortcuts } from './shortcuts.ts';
import { DEFAULT_EYE_COLOR, EYE_KINDS, grey, hasMotion, isHex, mascotSvg, mix, slug, type EyeKind, type Look, type Shape } from './render.ts';
import { createTelemetry, formatBotsCount, formatBotsLabel, type TelemetryAction } from './telemetry.ts';

const BODY_COLORS = ['#F5BF3C', '#FF8A1C', '#EC5230', '#E0478F', '#8C7BF2', '#2F6BE0', '#4FB3F0', '#17AFA6', '#38B865', '#6A7A9C', '#2E3140', '#F1F0EC'];
const EYE_COLORS = [DEFAULT_EYE_COLOR, '#FFFFFF', '#FFC940', '#5CF08A', '#FF6FA8', '#FF5A47'];
type Edit = Partial<Pick<Look, 'color' | 'eyes' | 'icon' | 'parts'>>;
type Shared = Omit<Look, keyof Edit>;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const form = $<HTMLFormElement>('studio');
const editor = document.querySelector<HTMLElement>('.editor')!;
const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
const picked = (name: string) => (form.elements.namedItem(name) as RadioNodeList).value;
// RadioNodeList.value cannot uncheck a group, so sync each input explicitly.
const syncRadios = (name: string, value: string, host?: HTMLElement) => {
    (host ?? form).querySelectorAll<HTMLInputElement>(`input[name="${name}"]`).forEach((input) => { input.checked = input.value === value; });
};
const checked = (name: string) => [...form.querySelectorAll<HTMLInputElement>(`input[name="${name}"]:checked`)].map((input) => input.value);

const mobile = matchMedia('(width < 980px)');
const compactPreview = matchMedia('(width < 980px) or (height < 560px)');
function updateCompactPreview() {
    editor.classList.toggle('compact', compactPreview.matches && $('stage').getBoundingClientRect().bottom < 85);
}
const editorObserver = new ResizeObserver(updateCompactPreview);
editorObserver.observe(editor);
window.addEventListener('resize', updateCompactPreview);
window.addEventListener('scroll', updateCompactPreview, { passive: true });

function showEditor() {
    const eyesBottom = $('eyes').getBoundingClientRect().bottom;
    if (!mobile.matches && compactPreview.matches) {
        const previewVisible = editor.classList.contains('compact') || $('stage').getBoundingClientRect().top >= 0;
        const toolsBottom = editor.querySelector('.preview-tools')!.getBoundingClientRect().bottom;
        if (!previewVisible || $('colors').firstElementChild!.getBoundingClientRect().top < toolsBottom || eyesBottom > innerHeight) {
            editor.querySelector('.controls')!.scrollIntoView({ block: 'start' });
        }
    } else if (mobile.matches || editor.getBoundingClientRect().top < 0 || eyesBottom > innerHeight) {
        editor.scrollIntoView({ block: 'start' });
    }
}

const edits = new Map<string, Edit>();
const lastParts = new WeakMap<Robot | Job, RobotParts>();
let selected: Robot = MASCOTS.find((robot) => robot.name === 'Hex') ?? MASCOTS[0]!;
const rolls = new RollHistory();
let draft: Job | null = null;
let saved: { shared: Shared; customBackdrop: string } | null = null;
// An empty selection keeps each gallery mascot's original eye colour.
let eyeColor = '';
let paused = false;
let busy = false;
let serial = 0;
let faviconTicket = 0;
let lastEyeRowKey = '';

function readShared(): Shared {
    const backdrop = picked('backdrop');
    return {
        eyeColor,
        screws: field('screws').checked,
        dots: field('dots').checked,
        light: field('light').checked,
        shadow: field('shadow').checked,
        glow: field('glow').checked,
        blink: field('blink').checked,
        bob: field('bob').checked,
        look: field('look').checked,
        speed: Number(field('speed').value),
        backdrop: backdrop === 'none' ? null : backdrop === 'custom' ? field('backdropColor').value : backdrop,
        shape: picked('shape') as Shape,
        padding: Number(field('padding').value) / 100,
    };
}

function writeShared(shared: Shared) {
    eyeColor = shared.eyeColor;
    field('screws').checked = shared.screws;
    field('dots').checked = shared.dots;
    field('light').checked = shared.light;
    field('shadow').checked = shared.shadow;
    field('glow').checked = shared.glow;
    field('blink').checked = shared.blink;
    field('bob').checked = shared.bob;
    field('look').checked = shared.look;
    field('speed').value = shared.speed.toFixed(1);
    const backdrop = shared.backdrop === null
        ? 'none'
        : shared.backdrop === '#16171A' || shared.backdrop === '#F4F5F6'
            ? shared.backdrop
            : 'custom';
    form.querySelector<HTMLInputElement>(`input[name="backdrop"][value="${backdrop}"]`)!.checked = true;
    if (backdrop === 'custom') field('backdropColor').value = shared.backdrop!;
    form.querySelector<HTMLInputElement>(`input[name="shape"][value="${shared.shape}"]`)!.checked = true;
    field('padding').value = String(Math.round(shared.padding * 100));
}

function randomItem<T>(items: readonly T[]): T {
    return items[Math.floor(Math.random() * items.length)]!;
}

function openDraft(job: Job) {
    saved ??= { shared: readShared(), customBackdrop: field('backdropColor').value };
    draft = job;
    writeShared(job.look);
    paused = false;
    renderEditor();
    renderPreview();
    renderDownload();
}

function randomize() {
    const alternatives = MASCOTS.filter((robot) => robot.name !== stageRobot().name);
    const robot = randomItem(alternatives.length ? alternatives : MASCOTS);
    const backdrop = randomItem([null, '#16171A', '#F4F5F6', 'custom'] as const);
    const look: Look = {
        color: randomItem(BODY_COLORS),
        eyes: randomItem(EYE_KINDS),
        icon: Math.random() < 1 / 3 ? randomItem(ICONS).name : null,
        eyeColor: randomItem(EYE_COLORS),
        screws: Math.random() < 0.5,
        dots: Math.random() < 0.5,
        light: Math.random() < 0.5,
        shadow: Math.random() < 0.5,
        glow: Math.random() < 0.5,
        blink: Math.random() < 0.5,
        bob: Math.random() < 0.5,
        look: Math.random() < 0.5,
        speed: (6 + Math.floor(Math.random() * 15)) / 5,
        backdrop: backdrop === 'custom' ? randomItem(BODY_COLORS) : backdrop,
        shape: randomItem<Shape>(['square', 'rounded', 'circle']),
        padding: Math.floor(Math.random() * 26) / 100,
    };
    const job = applyLocks(stageJob(), { robot, look }, checked('lock'));
    rolls.add(job);
    openDraft(job);
}

function paletteColor(robot: Robot): string {
    const palette = picked('palette');
    if (palette === 'soft') return mix(robot.color, 0.45);
    if (palette === 'mono') return grey(robot.color);
    if (palette === 'one') return field('oneColor').value;
    return robot.color;
}

function lookFor(robot: Robot): Look {
    const edit = edits.get(robot.name);
    const shared = saved?.shared ?? readShared();
    return {
        color: edit?.color ?? paletteColor(robot),
        eyes: edit?.eyes ?? robot.eyes,
        icon: edit?.icon ?? null,
        parts: edit?.parts,
        ...shared,
        eyeColor: shared.eyeColor || robot.plushInk || DEFAULT_EYE_COLOR,
    };
}

const stageRobot = () => draft?.robot ?? selected;
const stageLook = () => draft?.look ?? lookFor(selected);
const stageJob = (): Job => ({ robot: stageRobot(), look: stageLook() });

function sizes(): number[] {
    const custom = field('customSize');
    const extra = custom.value && custom.validity.valid ? [Number(custom.value)] : [];
    return [...new Set([...checked('size').map(Number), ...extra])].sort((a, b) => a - b);
}

const formats = () => checked('format') as Format[];
const still = (robot: Robot, size: number, look = lookFor(robot)) => mascotSvg(robot, look, { size, id: `m${serial++}` });

function swatches(host: HTMLElement, group: string, colors: readonly string[], current: string, custom: HTMLInputElement, fallback = current) {
    const match = colors.find((color) => color.toLowerCase() === current.toLowerCase());
    const key = colors.join('|');
    if (host.dataset.key !== key) {
        host.dataset.key = key;
        host.innerHTML = [...new Set(colors)].map((color) =>
            `<label class="swatch" style="--c:${color}"><input type="radio" name="${group}" value="${color}"><span class="sr">${color}</span></label>`,
        ).join('');
    }
    syncRadios(group, match ?? '', host);
    custom.value = (current || fallback).toLowerCase();
    custom.classList.toggle('on', !!current && !match);
}

function eyeIcon(kind: EyeKind): string {
    if (stageRobot().plushInk) {
        return `<svg viewBox="52 79 96 44" fill="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${stitchedEyes[kind]}</svg>`;
    }
    const sample = { ...ROBOTS.find((robot) => robot.name === 'Crate')!, eyes: kind };
    const [x, y, w, h] = sample.visor;
    const look = { ...stageLook(), parts: undefined, color: '#3A3D47', eyes: kind, icon: null, backdrop: null, padding: 0 };
    return mascotSvg(sample, look, { size: 40, id: `m${serial++}` })
        .replace('viewBox="0 0 200 200"', `viewBox="${x - 8} ${y - 8} ${w + 16} ${h + 16}"`);
}

// Tiles are keyed by everything a static tile shows; unchanged tiles are never rebuilt.
const tileKeys = new Map<string, string>();
function tileKey(robot: Robot): string {
    const look = lookFor(robot);
    return JSON.stringify([look.color, look.eyes, look.icon, look.parts, look.eyeColor,
        look.screws, look.dots, look.light, look.shadow, look.glow, look.backdrop, look.shape, look.padding]);
}

function fillTile(robot: Robot) {
    const tile = form.querySelector<HTMLElement>(`.tile[data-name="${robot.name}"]`);
    if (!tile) return;
    tileKeys.set(robot.name, tileKey(robot));
    tile.innerHTML = `${still(robot, 104)}<span>${robot.name}</span>`;
}

function syncTiles() {
    for (const robot of MASCOTS) {
        if (tileKeys.get(robot.name) !== tileKey(robot)) fillTile(robot);
        form.querySelector<HTMLElement>(`.tile[data-name="${robot.name}"]`)?.setAttribute('aria-pressed', String(robot === selected));
    }
}

function renderGallery() {
    if (!form.querySelector('.tile')) {
        const groups: [string, readonly Robot[]][] = [
            ['robots', ROBOTS.filter((robot) => !ANIMALS.includes(robot))],
            ['animals', ANIMALS],
            ['special-bots', SPECIALS],
            ['people', PEOPLE], ['jelly-bots', JELLY_BOTS], ['plush', PLUSH],
        ];
        for (const [id, robots] of groups) {
            $(id).innerHTML = robots.map((robot) =>
                `<button type="button" class="tile" data-name="${robot.name}" aria-pressed="${robot === selected}"><span>${robot.name}</span></button>`).join('');
        }
        // Fill artwork progressively so the first paint is not blocked by SVG builds.
        const queue = [...MASCOTS];
        const step = () => {
            for (const robot of queue.splice(0, 12)) {
                if (tileKeys.get(robot.name) !== tileKey(robot)) fillTile(robot);
            }
            if (queue.length) requestAnimationFrame(step);
        };
        step();
        return;
    }
    syncTiles();
}

// Gallery re-renders are throttled: a dragged slider repaints the stage every frame, the tiles follow shortly after.
let galleryTimer = 0;
let galleryAgain = false;
function queueGallery() {
    if (galleryTimer) {
        galleryAgain = true;
        return;
    }
    renderGallery();
    galleryTimer = window.setTimeout(() => {
        galleryTimer = 0;
        if (galleryAgain) {
            galleryAgain = false;
            queueGallery();
        }
    }, 120);
}

async function renderFavicon() {
    const ticket = ++faviconTicket;
    try {
        const url = await faviconUrl(stageRobot(), stageLook());
        if (ticket !== faviconTicket) return;
        const [icon, ...duplicates] = [...document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]')];
        if (!icon) return;
        duplicates.forEach((duplicate) => duplicate.remove());
        icon.type = 'image/png';
        icon.href = url;
        icon.removeAttribute('sizes');
    } catch {}
}

function renderPreview() {
    library.refresh();
    const robot = stageRobot();
    const look = stageLook();
    const moving = hasMotion(look);
    $('stage').innerHTML = mascotSvg(robot, look, { size: 232, id: `m${serial++}`, animate: !paused });
    $('mini').innerHTML = mascotSvg(robot, look, { size: 60, id: 'mini-mascot', animate: !paused });
    $('stage').classList.toggle('checker', !look.backdrop);
    for (const size of [64, 32, 16]) $(`s${size}`).innerHTML = still(robot, size, look);
    $('pause').hidden = !moving;
    $('pause').textContent = paused ? 'Play' : 'Pause';
    renderFavicon();
}

$('robot-parts').innerHTML = partKeys.map((key) => `
    <span id="l-${key}">${key[0].toUpperCase() + key.slice(1)}</span>
    <div class="chips" role="radiogroup" aria-labelledby="l-${key}">
        ${partOptions[key].map(value => `<label class="chip"><input type="radio" name="${key}" value="${value}"><span>${value}</span></label>`).join('')}
    </div>`).join('');

function renderEditor() {
    const robot = stageRobot();
    const look = stageLook();
    $('mascot-name').textContent = robot.name;
    $('mascot-hex').textContent = look.color.toUpperCase();
    $('reset').hidden = !draft && !edits.has(selected.name);
    $('reset').textContent = draft ? 'Back to gallery' : 'Reset';
    $('scope').textContent = draft ? 'This mascot' : 'All mascots';
    $('robot-builder').hidden = !supportsParts(robot.name);
    $('robot-parts').hidden = !look.parts;
    (form.elements.namedItem('robotView') as RadioNodeList).value = look.parts ? 'full' : 'original';
    if (look.parts) {
        for (const key of partKeys) (form.elements.namedItem(key) as RadioNodeList).value = look.parts[key];
    }
    const { position, total, previous, next } = rolls.navigation(draft);
    $('position').textContent = position ? `${position} / ${total}` : '';
    $<HTMLButtonElement>('previous').disabled = !previous;
    $<HTMLButtonElement>('next').disabled = !next;
    swatches($('colors'), 'color', [paletteColor(robot), ...BODY_COLORS], look.color, $<HTMLInputElement>('color-custom'));
    const original = robot.plushInk ?? DEFAULT_EYE_COLOR;
    $('original-eyes').hidden = !!draft;
    $<HTMLInputElement>('eye-default').checked = !eyeColor;
    $<HTMLInputElement>('eye-default').disabled = !!draft;
    swatches($('eye-colors'), 'eyeColor', draft ? [original, ...EYE_COLORS] : EYE_COLORS, eyeColor, $<HTMLInputElement>('eye-custom'), original);
    // Picker artwork is cached; only the radios' state is synced on every render.
    const eyeRowKey = JSON.stringify([robot.plushInk ?? '', look.eyeColor, look.glow, look.screws, look.dots, look.light]);
    if (eyeRowKey !== lastEyeRowKey) {
        lastEyeRowKey = eyeRowKey;
        $('eyes').innerHTML = EYE_KINDS.map((kind) =>
            `<label class="eye" title="${kind}"><input type="radio" name="eyes" value="${kind}"><span class="sr">${kind}</span>${eyeIcon(kind)}</label>`,
        ).join('');
    }
    syncRadios('eyes', look.icon ? '' : look.eyes);
    if (!$('icons').firstElementChild) {
        $('icons').innerHTML = ICONS.map(({ name, art }) =>
            `<label class="eye" title="${name}"><input type="radio" name="icon" value="${name}"><span class="sr">${name}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art}</svg></label>`,
        ).join('');
    }
    syncRadios('icon', look.icon ?? '');
}

function renderDownload() {
    const robot = stageRobot();
    const look = stageLook();
    const chosen = formats();
    const chosenSizes = sizes();
    const count = fileCount(chosen, chosenSizes);
    const needsSize = chosen.some((format) => format === 'png' || format === 'webp' || format === 'gif');
    const moving = hasMotion(look);

    field('oneColor').hidden = picked('palette') !== 'one';
    field('backdropColor').hidden = picked('backdrop') !== 'custom';
    form.querySelectorAll<HTMLElement>('[data-when="motion"]').forEach((node) => { node.hidden = !moving; });
    form.querySelectorAll<HTMLElement>('[data-when="backdrop"]').forEach((node) => { node.hidden = !look.backdrop; });
    $('speed-out').textContent = `${Number(field('speed').value).toFixed(1)} s`;
    $('padding-out').textContent = `${field('padding').value}%`;

    let hint = '';
    if (!chosen.length) hint = 'Pick at least one format.';
    else if (needsSize && !chosenSizes.length) hint = 'Pick a size for PNG, WebP or GIF.';
    else if (chosen.includes('gif') && !look.backdrop) hint = 'GIF edges are jagged on a transparent background. Add a backdrop for clean edges.';
    else if (moving && !chosen.includes('svg') && !chosen.includes('gif')) hint = 'Motion is saved in SVG and GIF only.';
    $('hint').textContent = hint;
    $('hint').hidden = !hint;

    if (busy) return;
    const ready = count > 0 && !(needsSize && !chosenSizes.length);
    const name = slug(robot.name);
    const only = count === 1 ? (chosen[0] === 'svg' || chosen[0] === 'ico' ? `${name}.${chosen[0]}` : `${name}-${chosenSizes[0]}.${chosen[0]}`) : '';
    $<HTMLButtonElement>('download').disabled = !ready;
    $('download').textContent = only ? `Download ${only}` : count ? `Download ${count} files` : 'Download';
    $<HTMLButtonElement>('download-all').disabled = !ready;
    $('download-all').textContent = `Download gallery (${MASCOTS.length})`;
    $<HTMLButtonElement>('copy').disabled = false;
}

const robotTricks = [
    'translateY(-52%) scale(0.98, 1.04)',
    'translate(-9%, -33%) rotate(-14deg)',
    'translate(10%, -40%) rotate(12deg)',
];

function playRobotTrick(figure: HTMLElement) {
    const image = figure.querySelector('svg')!;
    // Pick up repeated taps at the current pose, even halfway through a jump.
    const pose = getComputedStyle(image).transform;
    for (const animation of image.getAnimations()) {
        if (!(animation instanceof CSSAnimation)) animation.cancel();
    }
    const trick = matchMedia('(prefers-reduced-motion: reduce)').matches
        ? image.animate({ opacity: [1, 0.6, 1] }, 280)
        : image.animate([
            { transform: pose, easing: 'ease-out' },
            { transform: pose === 'none' ? 'scale(1.04, 0.89)' : pose, offset: 0.07, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
            { transform: randomItem(robotTricks), offset: 0.37, easing: 'ease-in' },
            { transform: 'scale(1.1, 0.86)', offset: 0.68, easing: 'ease-out' },
            { transform: 'translateY(-5%) scale(0.98, 1.03)', offset: 0.84, easing: 'ease-in-out' },
            { transform: 'none' },
        ], 560);
    figure.style.zIndex = '18';
    trick.onfinish = () => { figure.style.zIndex = ''; };
}

// Place the toys in two uneven stacks, measured in percent of the footer width.
// Zero tilt marks an upright robot. Shuffle the artwork within this arrangement.
const meadowSlots: [left: number, lift: number, size: number, tilt: number, kind?: 'animal'][] = [
    // Left pile
    [5.2, 1, 7.3, 0], [10.3, 6.6, 7.3, -16], [11, 0.8, 7.9, 14, 'animal'],
    [15.6, 14, 7.1, 15], [16.8, 5.9, 7.5, 0], [17.4, 0.7, 7.8, -16, 'animal'],
    [23.4, 1.2, 7.7, 0], [29.3, 0.9, 7.4, 23],
    // Right pile
    [41.6, 0.9, 7.1, 0], [47.1, 6.2, 7.4, -12, 'animal'], [48, 0.8, 8.1, 13],
    [53.8, 6.6, 8.5, 18], [54.7, 1, 7.7, -13, 'animal'], [61, 1.2, 7.6, 0],
    [67.6, 0.7, 8.2, 14], [68.3, 6.4, 7.5, -22], [74.3, 0.9, 7.8, -18, 'animal'],
    [75.2, 6.3, 7.6, 26], [80.8, 1.1, 7.6, 0], [87.4, 0.8, 8.2, 17, 'animal'],
    [88.2, 6.5, 7.3, -15], [94, 0.9, 7.5, 0],
];

function takeRandom<T>(items: T[]): T {
    return items.splice(Math.floor(Math.random() * items.length), 1)[0];
}

function renderRobotPile() {
    const pile = $('robot-pile');
    const robots = ROBOTS.filter(robot => supportsParts(robot.name));
    const animals = [...ANIMALS];
    const poses = ['wave', 'wave', 'hop', 'walk', 'walk', 'walk', 'walk'];
    // Cycle through the blinkable expressions so neighbours have different faces.
    const expressions = EYE_KINDS.filter(kind => kind !== 'line');
    let face = Math.floor(Math.random() * expressions.length);

    for (const [left, lift, size, tilt, kind] of meadowSlots) {
        const robot = takeRandom(kind === 'animal' ? animals : robots);
        const pose = tilt === 0 ? takeRandom(poses) : 'head';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = pose;
        button.setAttribute('aria-label', `Play a trick with ${robot.name}`);
        button.style.setProperty('--left', `${left}%`);
        button.style.setProperty('--lift', String(lift));
        button.style.setProperty('--size', String(size));
        button.style.setProperty('--delay', `${-Math.random() * 6}s`);
        button.style.setProperty('--pace', `${1.65 + Math.random() * 0.8}s`);
        button.style.setProperty('--interval', `${2.6 + Math.random() * 1.6}s`);

        const figure = document.createElement('span');
        figure.style.rotate = `${tilt}deg`;
        const look: Look = {
            ...lookFor(robot), backdrop: null, padding: 0, shadow: false, parts: undefined,
            eyes: kind === 'animal' ? robot.eyes : expressions[face++ % expressions.length],
            eyeColor: randomItem(EYE_COLORS),
        };
        if (pose !== 'head') {
            look.parts = {
                top: randomItem(partOptions.top),
                sides: randomItem(partOptions.sides),
                torso: randomItem(partOptions.torso),
                hands: pose === 'wave' ? 'Wave' : randomItem(['Claws', 'Mitts'] as const),
                base: 'Boots',
            };
        }
        figure.innerHTML = mascotSvg(robot, look, { id: `pile-${robot.name}`, size: 128 });
        button.append(figure);
        // Touch browsers can delay :active until the finger lifts.
        button.addEventListener('pointerdown', (event) => {
            if (event.pointerType !== 'touch' || !event.isPrimary) return;
            button.setPointerCapture(event.pointerId);
            button.classList.add('held');
        });
        button.addEventListener('lostpointercapture', () => button.classList.remove('held'));
        button.addEventListener('click', () => playRobotTrick(figure));
        pile.append(button);
    }

    const pause = $('pause-robots');
    pause.hidden = false;
    pause.addEventListener('click', () => {
        const stopped = pile.classList.toggle('paused');
        pause.textContent = stopped ? 'Play robots' : 'Pause robots';
    });
}

function renderSnippet() {
    const name = $<HTMLInputElement>('name').value.trim() || 'Ada';
    $('snippet').textContent = [
        'npm install github:QAInsights/robo-mascots',
        '',
        "import { robotSvg } from 'robo-mascots';",
        '',
        `avatar.innerHTML = robotSvg(${JSON.stringify(name)}, { size: 64 });`,
    ].join('\n');
}

function renderAll() {
    renderGallery();
    renderEditor();
    renderPreview();
    renderDownload();
}

function leaveDraft() {
    if (!saved) return;
    library.clearLink();
    writeShared(saved.shared);
    field('backdropColor').value = saved.customBackdrop;
    saved = null;
    draft = null;
    paused = false;
}

function select(robot: Robot) {
    leaveDraft();
    selected = robot;
    paused = false;
    renderAll();
}

function edit(change: Edit) {
    if (draft) draft.look = { ...draft.look, ...change };
    else edits.set(selected.name, { ...edits.get(selected.name), ...change });
}

form.addEventListener('submit', (event) => event.preventDefault());

// Input events can fire faster than frames during drags; heavy rendering is coalesced into one render per frame.
let frameQueued = false;
function queueFrame() {
    if (frameQueued) return;
    frameQueued = true;
    requestAnimationFrame(() => {
        frameQueued = false;
        renderEditor();
        renderPreview();
        renderDownload();
    });
}

form.addEventListener('input', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.name === 'lock' || input.id === 'shortcuts') return;
    if (input.name === 'robotView') {
        const source = draft ?? selected;
        const parts = stageLook().parts;
        if (parts) lastParts.set(source, parts);
        edit({ parts: input.value === 'full' ? lastParts.get(source) ?? defaultParts : undefined });
    } else if (input.closest('#robot-parts')) {
        const parts = stageLook().parts;
        if (parts) edit({ parts: { ...parts, [input.name]: input.value } });
    } else if (input.name === 'color' || input.id === 'color-custom') edit({ color: input.value });
    else if (input.name === 'eyes') edit({ eyes: input.value as EyeKind, icon: null });
    else if (input.name === 'icon') edit({ icon: input.value });
    else if (input.name === 'eyeColor' || input.id === 'eye-custom') eyeColor = input.value;
    else if (input.name === 'palette' || input.name === 'oneColor') {
        edits.forEach((value) => delete value.color);
    }

    if (input.name === 'format' || input.name === 'size' || input.name === 'customSize') {
        renderDownload();
        return;
    }
    // Dragging a native colour picker fires continuously; keep it open by not replacing it.
    const dragging = input.id === 'color-custom' || input.id === 'eye-custom';
    if (draft) draft.look = { ...draft.look, ...readShared() };
    if (!draft || input.name === 'palette' || input.name === 'oneColor') queueGallery();
    if (dragging) {
        $('mascot-hex').textContent = stageLook().color.toUpperCase();
        $('reset').hidden = !draft && !edits.has(selected.name);
        input.classList.add('on');
        input.closest('.swatches')?.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach((radio) => { radio.checked = false; });
    }
    queueFrame();
});

$('randomize').addEventListener('click', () => {
    randomize();
    showEditor();
});
$('roll').addEventListener('click', randomize);
for (const direction of ['previous', 'next'] as const) {
    $(direction).addEventListener('click', () => {
        const job = rolls.navigation(draft)[direction];
        if (job) openDraft(job);
    });
}

$('studio').addEventListener('click', (event) => {
    const tile = (event.target as HTMLElement).closest<HTMLElement>('.tile');
    const robot = tile && MASCOTS.find((candidate) => candidate.name === tile.dataset.name);
    if (!robot) return;
    select(robot);
    form.querySelector<HTMLElement>(`.tile[data-name="${robot.name}"]`)?.focus();
    if (!mobile.matches) showEditor();
});

$('reset').addEventListener('click', () => {
    if (draft) {
        leaveDraft();
        renderAll();
        return;
    }
    lastParts.delete(selected);
    edits.delete(selected.name);
    renderAll();
});

$('pause').addEventListener('click', () => {
    paused = !paused;
    renderPreview();
});

$('name').addEventListener('input', () => {
    const name = $<HTMLInputElement>('name').value.trim();
    renderSnippet();
    if (!name) {
        $('name-result').textContent = '';
        return;
    }
    const robot = robotFor(name);
    $('name-result').textContent = `“${name}” always gets ${robot.name}.`;
    select(robot);
});

const telemetry = createTelemetry({
    onTotal: (total) => {
        if (total <= 0) return;
        $('bots-total').textContent = formatBotsCount(total);
        $('bots-label').textContent = formatBotsLabel(total);
        $('bots-cta').hidden = false;
    },
});
$('bots-cta').addEventListener('click', (event) => {
    event.preventDefault();
    const studio = $('studio');
    studio.scrollIntoView({ behavior: 'smooth', block: 'start' });
    studio.querySelector<HTMLElement>('.tile[aria-pressed="true"], button, input')?.focus({ preventScroll: true });
});

async function download(
    jobs: Job[],
    zipName: string,
    options: { kit?: boolean; pet?: boolean; watch?: boolean; watchMotion?: boolean; action: TelemetryAction; mascot?: string },
) {
    if (busy) return;
    busy = true;
    const buttons = ['download', 'download-all', 'copy', 'favourites', 'kit', 'pet', 'watch', 'watch-motion'].map((id) => $<HTMLButtonElement>(id));
    buttons.forEach((button) => { button.disabled = true; });
    try {
        let files: OutFile[];
        if (options.kit) files = await websiteKit(jobs[0]!);
        else if (options.watch) files = await appleWatchKit(jobs[0]!);
        else if (options.pet) {
            const { featherWandKit } = await import('./pet-atlas.ts');
            files = await featherWandKit(jobs[0]!, (done, total) => {
                $('download').textContent = `Preparing pet ${Math.round((done / total) * 100)}%`;
            });
        } else if (options.watchMotion) {
            const { appleWatchMotionKit } = await import('./watch-motion.ts');
            files = await appleWatchMotionKit(jobs[0]!, (done, total) => {
                $('download').textContent = `Preparing motion ${Math.round((done / total) * 100)}%`;
            });
        } else {
            files = await buildFiles(jobs, formats(), sizes(), (done, total) => {
                $('download').textContent = `Preparing ${done} of ${total}`;
            });
        }
        save(files, zipName);
        void telemetry.track(options.action, options.mascot);
        $('status').textContent = files.length === 1 ? `Downloaded ${files[0]!.name}` : `Downloaded ${files.length} files as ${zipName}.zip`;
    } catch (error) {
        console.error(error);
        $('notice').textContent = error instanceof Error && error.message.includes('H.264')
            ? error.message
            : 'The download could not be created. Try fewer or smaller sizes.';
        $('notice').hidden = false;
    } finally {
        busy = false;
        $<HTMLButtonElement>('favourites').disabled = false;
        $<HTMLButtonElement>('kit').disabled = false;
        $<HTMLButtonElement>('pet').disabled = false;
        $<HTMLButtonElement>('watch').disabled = false;
        $<HTMLButtonElement>('watch-motion').disabled = false;
        renderDownload();
    }
}

$('download').addEventListener('click', () => {
    const mascot = slug(stageRobot().name);
    void download([stageJob()], mascot, { action: 'download', mascot });
});
$('kit').addEventListener('click', () => {
    const mascot = slug(stageRobot().name);
    void download([stageJob()], `${mascot}-icons`, { kit: true, action: 'kit', mascot });
});
$('pet').addEventListener('click', () => {
    const mascot = slug(stageRobot().name);
    void download([stageJob()], `${mascot}-feather-wand-pet`, { pet: true, action: 'kit', mascot });
});
$('watch').addEventListener('click', () => {
    const mascot = slug(stageRobot().name);
    void download([stageJob()], `${mascot}-apple-watch`, { watch: true, action: 'kit', mascot });
});
$('watch-motion').addEventListener('click', () => {
    const mascot = slug(stageRobot().name);
    void download([stageJob()], `${mascot}-apple-watch-motion`, { watchMotion: true, action: 'kit', mascot });
});
$('download-all').addEventListener('click', () =>
    download(MASCOTS.map((robot) => ({ robot, look: lookFor(robot) })), 'rob-the-bots', { action: 'gallery' }),
);

async function copy(button: HTMLElement, text: string, label: string, onCopied?: () => void) {
    try {
        await navigator.clipboard.writeText(text);
        button.textContent = 'Copied';
        $('status').textContent = `${label} copied`;
        onCopied?.();
    } catch {
        button.textContent = 'Copy failed';
    }
    setTimeout(() => { button.textContent = button.id === 'copy' ? 'Copy SVG' : 'Copy'; }, 1600);
}

$('copy').addEventListener('click', () => {
    const mascot = slug(stageRobot().name);
    void copy($('copy'), exportSvg({ robot: stageRobot(), look: stageLook() }), 'SVG', () => {
        void telemetry.track('copy_svg', mascot);
    });
});
$('copy-code').addEventListener('click', () => copy($('copy-code'), $('snippet').textContent ?? '', 'Code'));

for (const input of [$<HTMLInputElement>('color-custom'), $<HTMLInputElement>('eye-custom')]) {
    input.addEventListener('change', () => { if (isHex(input.value)) renderEditor(); });
}

if (!canEncodeWebp()) form.querySelector<HTMLInputElement>('input[name="format"][value="webp"]')?.closest('label')?.remove();
const library = initLibrary({
    current: stageJob,
    open: openDraft,
    exportSummary: () => {
        if ($<HTMLButtonElement>('download').disabled) return null;
        const types = formats();
        const pixels = types.some((f) => f !== 'svg' && f !== 'ico') ? ` · ${sizes().join(', ')} px` : '';
        return types.join(', ').toUpperCase() + pixels;
    },
    download: (jobs) => void download(jobs, 'robo-favourites', { action: 'favourites' }),
    onShare: () => void telemetry.track('share', slug(stageRobot().name)),
});
$('count').textContent = String(MASCOTS.length);
initShortcuts();
$('copyright-year').textContent = String(new Date().getFullYear());
renderRobotPile();
renderSnippet();
renderAll();
library.openLink();
updateCompactPreview();
void telemetry.load();
