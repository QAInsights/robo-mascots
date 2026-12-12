import '@fontsource-variable/onest';
import './style.css';
import { MASCOTS, PEOPLE, ROBOTS, robotFor, type Robot } from '../../src/index.ts';
import { buildFiles, canEncodeWebp, exportSvg, faviconUrl, fileCount, save, type Format, type Job } from './export.ts';
import { ICONS } from './icons.ts';
import { DEFAULT_EYE_COLOR, EYE_KINDS, grey, hasMotion, isHex, mascotSvg, mix, slug, type EyeKind, type Look, type Shape } from './render.ts';

const ANIMALS = new Set(['Cat', 'Dog', 'Rabbit', 'Hamster', 'Fox', 'Bear', 'Owl', 'Panda', 'Lion', 'Peacock']);
const BODY_COLORS = ['#F5BF3C', '#FF8A1C', '#EC5230', '#E0478F', '#8C7BF2', '#2F6BE0', '#4FB3F0', '#17AFA6', '#38B865', '#6A7A9C', '#2E3140', '#F1F0EC'];
const EYE_COLORS = [DEFAULT_EYE_COLOR, '#FFFFFF', '#FFC940', '#5CF08A', '#FF6FA8', '#FF5A47'];

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const form = $<HTMLFormElement>('studio');
const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
const picked = (name: string) => (form.elements.namedItem(name) as RadioNodeList).value;
const checked = (name: string) => [...form.querySelectorAll<HTMLInputElement>(`input[name="${name}"]:checked`)].map((input) => input.value);

const edits = new Map<string, { color?: string; eyes?: EyeKind; icon?: string | null }>();
const rolls = new Map<string, { color: string; eyes: EyeKind; icon: string | null }>();
let selected: Robot = MASCOTS.find((robot) => robot.name === 'Hex') ?? MASCOTS[0]!;
let eyeColor = DEFAULT_EYE_COLOR;
let paused = false;
let busy = false;
let serial = 0;
let faviconTicket = 0;
let lastPalette = picked('palette');

function randomItem<T>(items: readonly T[]): T {
    return items[Math.floor(Math.random() * items.length)]!;
}

function reroll() {
    for (const robot of MASCOTS) {
        rolls.set(robot.name, {
            color: BODY_COLORS[Math.floor(Math.random() * BODY_COLORS.length)]!,
            eyes: EYE_KINDS[Math.floor(Math.random() * EYE_KINDS.length)]!,
            icon: Math.floor(Math.random() * 3) === 0 ? randomItem(ICONS).name : null,
        });
    }
}

function rollShared() {
    eyeColor = randomItem(EYE_COLORS);
    for (const name of ['screws', 'dots', 'light', 'shadow', 'glow', 'blink', 'bob', 'look']) {
        field(name).checked = Math.random() < 0.5;
    }
    field('speed').value = ((6 + Math.floor(Math.random() * 15)) / 5).toFixed(1);

    const backdrop = randomItem(['none', '#16171A', '#F4F5F6', 'custom']);
    form.querySelector<HTMLInputElement>(`input[name="backdrop"][value="${backdrop}"]`)!.checked = true;
    if (backdrop === 'custom') field('backdropColor').value = randomItem(BODY_COLORS);

    const shape = randomItem(['square', 'rounded', 'circle']);
    form.querySelector<HTMLInputElement>(`input[name="shape"][value="${shape}"]`)!.checked = true;
    field('padding').value = String(Math.floor(Math.random() * 26));
}

function clearPaletteEdits(clearEyes = false) {
    for (const edit of edits.values()) {
        delete edit.color;
        if (clearEyes) {
            delete edit.eyes;
            delete edit.icon;
        }
    }
}

function rollAll() {
    reroll();
    rollShared();
    clearPaletteEdits(true);
    const alternatives = MASCOTS.filter((robot) => robot.name !== selected.name);
    selected = randomItem(alternatives.length ? alternatives : MASCOTS);
    paused = false;
    renderAll();
}

function paletteColor(robot: Robot): string {
    const palette = picked('palette');
    if (palette === 'soft') return mix(robot.color, 0.45);
    if (palette === 'mono') return grey(robot.color);
    if (palette === 'one') return field('oneColor').value;
    if (palette === 'random') return rolls.get(robot.name)?.color ?? robot.color;
    return robot.color;
}

function lookFor(robot: Robot): Look {
    const edit = edits.get(robot.name);
    const random = picked('palette') === 'random';
    const backdrop = picked('backdrop');
    return {
        color: edit?.color ?? paletteColor(robot),
        eyes: edit?.eyes ?? (random ? rolls.get(robot.name)?.eyes : undefined) ?? robot.eyes,
        eyeColor,
        icon: edit?.icon !== undefined ? edit.icon : random ? rolls.get(robot.name)?.icon ?? null : null,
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

function sizes(): number[] {
    const custom = field('customSize');
    const extra = custom.value && custom.validity.valid ? [Number(custom.value)] : [];
    return [...new Set([...checked('size').map(Number), ...extra])].sort((a, b) => a - b);
}

const formats = () => checked('format') as Format[];
const still = (robot: Robot, size: number) => mascotSvg(robot, lookFor(robot), { size, id: `m${serial++}` });

function swatches(host: HTMLElement, group: string, colors: readonly string[], current: string, custom: HTMLInputElement) {
    const match = colors.find((color) => color.toLowerCase() === current.toLowerCase());
    host.innerHTML = [...new Set(colors)].map((color) =>
        `<label class="swatch" style="--c:${color}"><input type="radio" name="${group}" value="${color}"${color === match ? ' checked' : ''}><span class="sr">${color}</span></label>`,
    ).join('');
    custom.value = current.toLowerCase();
    custom.classList.toggle('on', !match);
}

function eyeIcon(kind: EyeKind): string {
    const sample = { ...ROBOTS.find((robot) => robot.name === 'Crate')!, eyes: kind };
    const [x, y, w, h] = sample.visor;
    const look = { ...lookFor(sample), color: '#3A3D47', eyes: kind, eyeColor, icon: null, backdrop: null, padding: 0 };
    return mascotSvg(sample, look, { size: 40, id: `m${serial++}` })
        .replace('viewBox="0 0 200 200"', `viewBox="${x - 8} ${y - 8} ${w + 16} ${h + 16}"`);
}

function renderGallery() {
    const tile = (robot: Robot) =>
        `<button type="button" class="tile" data-name="${robot.name}" aria-pressed="${robot === selected}">${still(robot, 104)}<span>${robot.name}</span></button>`;
    $('robots').innerHTML = ROBOTS.filter((robot) => !ANIMALS.has(robot.name)).map(tile).join('');
    $('animals').innerHTML = ROBOTS.filter((robot) => ANIMALS.has(robot.name)).map(tile).join('');
    $('people').innerHTML = PEOPLE.map(tile).join('');
}

async function renderFavicon() {
    const ticket = ++faviconTicket;
    try {
        const url = await faviconUrl(selected, lookFor(selected));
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
    const look = lookFor(selected);
    const moving = hasMotion(look);
    $('stage').innerHTML = mascotSvg(selected, look, { size: 232, id: `m${serial++}`, animate: !paused });
    $('stage').classList.toggle('checker', !look.backdrop);
    for (const size of [64, 32, 16]) $(`s${size}`).innerHTML = still(selected, size);
    $('pause').hidden = !moving;
    $('pause').textContent = paused ? 'Play' : 'Pause';
    renderFavicon();
}

function renderEditor() {
    const look = lookFor(selected);
    $('mascot-name').textContent = selected.name;
    $('mascot-hex').textContent = look.color.toUpperCase();
    $('reset').hidden = !edits.has(selected.name);
    swatches($('colors'), 'color', [paletteColor(selected), ...BODY_COLORS], look.color, $<HTMLInputElement>('color-custom'));
    swatches($('eye-colors'), 'eyeColor', EYE_COLORS, eyeColor, $<HTMLInputElement>('eye-custom'));
    $('eyes').innerHTML = EYE_KINDS.map((kind) =>
        `<label class="eye" title="${kind}"><input type="radio" name="eyes" value="${kind}"${kind === look.eyes && !look.icon ? ' checked' : ''}><span class="sr">${kind}</span>${eyeIcon(kind)}</label>`,
    ).join('');
    $('icons').innerHTML = ICONS.map(({ name, art }) =>
        `<label class="eye" title="${name}"><input type="radio" name="icon" value="${name}"${name === look.icon ? ' checked' : ''}><span class="sr">${name}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art}</svg></label>`,
    ).join('');
}

function renderDownload() {
    const look = lookFor(selected);
    const chosen = formats();
    const chosenSizes = sizes();
    const count = fileCount(chosen, chosenSizes);
    const needsSize = chosen.some((format) => format === 'png' || format === 'webp' || format === 'gif');
    const moving = hasMotion(look);

    field('oneColor').hidden = picked('palette') !== 'one';
    field('backdropColor').hidden = picked('backdrop') !== 'custom';
    form.querySelectorAll<HTMLElement>('[data-when="motion"]').forEach((node) => { node.hidden = !moving; });
    form.querySelectorAll<HTMLElement>('[data-when="backdrop"]').forEach((node) => { node.hidden = !look.backdrop; });
    $('speed-out').textContent = `${look.speed.toFixed(1)} s`;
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
    const name = slug(selected.name);
    const only = count === 1 ? (chosen[0] === 'svg' || chosen[0] === 'ico' ? `${name}.${chosen[0]}` : `${name}-${chosenSizes[0]}.${chosen[0]}`) : '';
    $<HTMLButtonElement>('download').disabled = !ready;
    $('download').textContent = only ? `Download ${only}` : count ? `Download ${count} files` : 'Download';
    $<HTMLButtonElement>('download-all').disabled = !ready;
    $('download-all').textContent = `Download all ${MASCOTS.length} with these settings`;
    $<HTMLButtonElement>('copy').disabled = false;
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

function select(robot: Robot) {
    selected = robot;
    paused = false;
    renderAll();
}

function edit(change: { color?: string; eyes?: EyeKind; icon?: string | null }) {
    edits.set(selected.name, { ...edits.get(selected.name), ...change });
}

form.addEventListener('submit', (event) => event.preventDefault());

form.addEventListener('input', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.name === 'color' || input.id === 'color-custom') edit({ color: input.value });
    else if (input.name === 'eyes') edit({ eyes: input.value as EyeKind, icon: null });
    else if (input.name === 'icon') edit({ icon: input.value });
    else if (input.name === 'eyeColor' || input.id === 'eye-custom') eyeColor = input.value;
    else if (input.name === 'palette') {
        if (input.value === 'random') {
            rollAll();
            lastPalette = input.value;
            return;
        }
        clearPaletteEdits();
        lastPalette = input.value;
    } else if (input.name === 'oneColor') {
        clearPaletteEdits();
    }

    if (input.name === 'format' || input.name === 'size' || input.name === 'customSize') {
        renderDownload();
        return;
    }
    // Dragging a native colour picker fires continuously; keep it open by not replacing it.
    const dragging = input.id === 'color-custom' || input.id === 'eye-custom';
    renderGallery();
    if (dragging) {
        $('mascot-hex').textContent = lookFor(selected).color.toUpperCase();
        $('reset').hidden = !edits.has(selected.name);
        input.classList.add('on');
        input.closest('.swatches')?.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach((radio) => { radio.checked = false; });
    } else {
        renderEditor();
        // The radio that fired was replaced; keep focus in its group so arrow keys keep working.
        if (input.name === 'color' || input.name === 'eyes' || input.name === 'icon' || input.name === 'eyeColor') {
            form.querySelector<HTMLInputElement>(`input[name="${input.name}"]:checked`)?.focus();
        }
    }
    renderPreview();
    renderDownload();
});

form.querySelector<HTMLInputElement>('input[name="palette"][value="random"]')!.addEventListener('click', () => {
    if (lastPalette === 'random') rollAll();
});

$('studio').addEventListener('click', (event) => {
    const tile = (event.target as HTMLElement).closest<HTMLElement>('.tile');
    const robot = tile && MASCOTS.find((candidate) => candidate.name === tile.dataset.name);
    if (!robot) return;
    select(robot);
    form.querySelector<HTMLElement>(`.tile[data-name="${robot.name}"]`)?.focus();
});

$('reset').addEventListener('click', () => {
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

async function download(robots: readonly Robot[], zipName: string) {
    if (busy) return;
    busy = true;
    const buttons = [$<HTMLButtonElement>('download'), $<HTMLButtonElement>('download-all'), $<HTMLButtonElement>('copy')];
    buttons.forEach((button) => { button.disabled = true; });
    const jobs: Job[] = robots.map((robot) => ({ robot, look: lookFor(robot) }));
    try {
        const files = await buildFiles(jobs, formats(), sizes(), (done, total) => {
            $('download').textContent = `Preparing ${done} of ${total}`;
        });
        save(files, zipName);
        $('status').textContent = files.length === 1 ? `Downloaded ${files[0]!.name}` : `Downloaded ${files.length} files as ${zipName}.zip`;
    } catch (error) {
        console.error(error);
        $('hint').textContent = 'The download could not be created. Try fewer or smaller sizes.';
        $('hint').hidden = false;
    } finally {
        busy = false;
        renderDownload();
    }
}

$('download').addEventListener('click', () => download([selected], slug(selected.name)));
$('download-all').addEventListener('click', () => download(MASCOTS, 'robo-mascots'));

async function copy(button: HTMLElement, text: string, label: string) {
    try {
        await navigator.clipboard.writeText(text);
        button.textContent = 'Copied';
        $('status').textContent = `${label} copied`;
    } catch {
        button.textContent = 'Copy failed';
    }
    setTimeout(() => { button.textContent = button.id === 'copy' ? 'Copy SVG' : 'Copy'; }, 1600);
}

$('copy').addEventListener('click', () => copy($('copy'), exportSvg({ robot: selected, look: lookFor(selected) }), 'SVG'));
$('copy-code').addEventListener('click', () => copy($('copy-code'), $('snippet').textContent ?? '', 'Code'));

for (const input of [$<HTMLInputElement>('color-custom'), $<HTMLInputElement>('eye-custom')]) {
    input.addEventListener('change', () => { if (isHex(input.value)) renderEditor(); });
}

if (!canEncodeWebp()) form.querySelector<HTMLInputElement>('input[name="format"][value="webp"]')?.closest('label')?.remove();
$('count').textContent = String(MASCOTS.length);
renderSnippet();
renderAll();
