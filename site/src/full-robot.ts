export const partOptions = {
    top: ['None', 'Beacon', 'Twin', 'Rotor'],
    sides: ['None', 'Pods', 'Fins', 'Rings'],
    torso: ['Pilot', 'Utility', 'Orb'],
    hands: ['Claws', 'Mitts', 'Wave'],
    base: ['Boots', 'Wheels', 'Hover'],
} as const;

export type RobotParts = { [K in keyof typeof partOptions]: typeof partOptions[K][number] };
export const defaultParts: RobotParts = { top: 'Twin', sides: 'Pods', torso: 'Pilot', hands: 'Wave', base: 'Boots' };
export const partKeys = Object.keys(partOptions) as (keyof RobotParts)[];

// Mounts in each head's original 200-unit drawing, before fitting the assembled robot.
type Mounts = [top: number, left: number, right: number, sidesY: number];
const mounts: Record<string, Mounts> = {
    Bell: [42, 58, 142, 109], Dome: [36, 21, 179, 88], Leaf: [48, 45, 155, 101],
    Star: [21, 30, 170, 96], Drop: [25, 36, 164, 118], Hex: [26, 34, 166, 104],
    Shield: [40, 32, 168, 94], Bloom: [21, 20, 180, 94], Capsule: [46, 52, 148, 110],
    Telly: [58, 26, 174, 108], Cog: [26, 25, 175, 102], Cloud: [40, 29, 181, 114],
    Arc: [26, 26, 174, 98], Crate: [46, 32, 168, 105], Cam: [61, 24, 176, 110],
    Bean: [54, 37, 169, 107], Comet: [43, 64, 174, 92], Arch: [40, 48, 172, 98],
    Block: [30, 30, 170, 109], Reel: [40, 24, 183, 103], Pebble: [40, 36, 175, 105],
    Kettle: [43, 18, 187, 100],
};

export const supportsParts = (name: string) => Object.hasOwn(mounts, name);

const ink = '#1C2635', metal = '#63758A', ivory = '#E6EDF5', ice = '#88E9FF', amber = '#FFAF39';
const group = (transform: string, art: string) => `<g transform="${transform}">${art}</g>`;
const mirror = (art: string) => group('translate(200 0) scale(-1 1)', art);
const pair = (art: string) => art + mirror(art);
const rect = (x: number, y: number, w: number, h: number, radius: number, fill: string) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}"/>`;
const dot = (x: number, y: number, radius: number, fill: string) =>
    `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}"/>`;
const line = (d: string, width: number, stroke: string) =>
    `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;

function antenna(top: RobotParts['top'], paint: string, light: string, rise: number) {
    const tip = dot(0, 0, 10, '#C1661C') + dot(0, -1, 9, amber) + dot(-2, -4, 3, '#FFF4BC');
    const mount = rect(83, -7, 34, 20, 8, ink) + rect(87, -5, 26, 7, 3, metal);
    switch (top) {
        case 'None': return '';
        case 'Beacon': return line('M100 0v-30', 9, ink) + line('M99 0v-30', 3, metal) + group('translate(100 -31)', tip) + mount;
        case 'Twin': return pair(line(`M86 24L60 ${-18 - rise}`, 8, ink) + line(`M85 24L59 ${-18 - rise}`, 2, metal) + group(`translate(60 ${-18 - rise})`, tip));
        case 'Rotor': {
            const blade = `<path d="M0 0Q-54 -23 -54 -3Q-54 12 0 2" fill="${paint}"/>` + line('M-46 -5Q-41 -8 -22 -4', 2, light);
            const blades = group('rotate(-10)', blade + group('scale(-1 1)', blade) + tip);
            return line(`M100 0v${-22 - rise}`, 8, ink) + `<g transform="translate(100 ${-19 - rise})"><g class="rb-rotor">${blades}</g></g>` + mount;
        }
    }
}

function side(type: RobotParts['sides'], paint: string, dark: string, light: string) {
    switch (type) {
        case 'None': return '';
        case 'Pods': return rect(-19, -26, 30, 52, 10, ink) + rect(-25, -18, 13, 36, 6, metal)
            + rect(-16, -22, 20, 44, 7, paint) + rect(-12, -13, 5, 26, 2.5, ice) + rect(-23, -11, 3, 17, 1, ivory);
        case 'Fins': return line('M5 14L-14 -6L-23 -45L4 -24Z', 7, dark) + `<path d="M5 12L-14 -6L-23 -45L4 -24Z" fill="${paint}"/>`
            + line('M-19 -36L-13 -13', 3, light) + dot(-3, 3, 12, ink) + dot(-3, 3, 7, amber) + dot(-5, 1, 3, '#FFF6CE');
        case 'Rings': return dot(0, 0, 24, ink) + dot(0, 0, 19, metal) + dot(0, 0, 15, ink) + dot(0, 0, 10, ice) + dot(0, 0, 6, dark);
    }
}

function torso(type: RobotParts['torso'], paint: string, dark: string, light: string) {
    const core = dot(100, 208, 19, dark) + dot(100, 208, 16, ink) + dot(100, 208, 11, metal)
        + dot(100, 208, 8, ice) + dot(98, 205, 3, ivory);
    switch (type) {
        case 'Pilot': return rect(51, 165, 98, 81, 28, dark) + rect(51, 165, 98, 75, 27, paint)
            + line('M60 193Q60 176 80 175H120Q140 176 140 193', 3, light) + core + pair(dot(67, 219, 3, dark) + dot(67, 218, 1.5, light));
        case 'Utility': return rect(48, 170, 104, 76, 15, ink) + rect(48, 167, 104, 71, 15, paint)
            + rect(58, 182, 84, 45, 10, dark) + rect(61, 184, 78, 40, 9, ink)
            + [ice, amber, ice].map((colour, i) => rect(70, 192 + i * 10, 32, 5, 2.5, metal) + dot(124, 194 + i * 10, 3.5, colour)).join('');
        case 'Orb': return dot(100, 204, 46, dark) + dot(100, 201, 45, paint) + line('M62 204Q100 216 138 204', 5, dark) + core;
    }
}

function arms(type: RobotParts['hands'], paint: string, dark: string, light: string) {
    const joint = dot(46, 192, 17, ink) + dot(46, 192, 13, paint) + dot(46, 192, 7, dark) + dot(46, 192, 4, ivory);
    const arm = line('M46 192Q25 199 25 222', 17, ink) + line('M46 192Q25 199 25 222', 10, metal)
        + rect(12, 212, 26, 16, 5, paint) + rect(15, 216, 20, 4, 2, light) + joint;
    const mitt = rect(7, 225, 33, 32, 14, dark) + rect(7, 225, 33, 28, 13, paint) + dot(37, 239, 7, paint) + line('M14 236Q15 231 22 231', 3, light);
    // Articulating parts are centred on their pivot inside a positioning group, so rotation about the local origin is the anatomical hinge.
    const pincer = (side: number) => line(`M0 -4Q${13 * side} 0 ${15 * side} 15`, 9, ink) + line(`M${2 * side} -2Q${11 * side} 2 ${12 * side} 13`, 2, ivory);
    const claw = `<g transform="translate(25 243)">` + rect(-8, -14, 16, 12, 5, paint)
        + `<g class="rb-claw-l">${pincer(-1)}</g><g class="rb-claw-r">${pincer(1)}</g></g>`;
    const waveHand = `<g transform="translate(-16 172)"><g class="rb-wave">`
        + line('M0 4L0 -6', 13, ink) + line('M0 4L0 -6', 6, metal)
        + rect(-12, -9, 24, 17, 6, paint) + rect(-15, -35, 30, 30, 12, paint) + dot(13, -21, 6, dark)
        + line('M-8 -29v-11M0 -29v-15M8 -29v-11', 6, ivory)
        + '</g></g>';
    switch (type) {
        case 'Claws': return pair(arm + claw);
        case 'Mitts': return pair(arm + mitt);
        case 'Wave': return arm + mitt + mirror(line('M46 192Q5 202 -16 175', 14, ink) + line('M46 192Q5 202 -16 175', 7, metal)
            + waveHand + joint);
    }
}

function base(type: RobotParts['base'], paint: string, light: string) {
    switch (type) {
        case 'Boots': return pair(rect(64, 233, 25, 45, 10, ink) + rect(68, 247, 17, 17, 5, metal)
            + rect(49, 265, 46, 23, 8, ink) + rect(49, 261, 46, 20, 8, paint) + rect(55, 267, 19, 4, 2, light));
        case 'Wheels': {
            const wheel = rect(-13, -17, 26, 34, 10, metal) + rect(-7, -12, 14, 24, 6, paint)
                + rect(-3, -6, 6, 12, 3, ice) + line('M0 -6v12M-6 0h12', 2.2, ink);
            return rect(59, 230, 82, 37, 12, ink) + pair(rect(38, 243, 39, 46, 15, ink))
                + `<g transform="translate(57 266)"><g class="rb-wheel">${wheel}</g></g>`
                + `<g transform="translate(143 266)"><g class="rb-wheel">${wheel}</g></g>`
                + rect(76, 249, 48, 9, 4, metal);
        }
        case 'Hover': return rect(67, 233, 66, 24, 10, ink) + rect(60, 249, 80, 10, 5, metal)
            + rect(66, 255, 68, 6, 3, ice) + rect(75, 269, 50, 4, 2, '#46BDF5') + rect(88, 280, 24, 3, 1.5, '#46BDF5');
    }
}

export function fullRobotArt(name: string, parts: RobotParts, id: string, dark: string, light: string, shadow: boolean) {
    const [top, left, right, y] = mounts[name];
    const paint = `url(#${id}-body)`;
    const attachment = side(parts.sides, paint, dark, light);
    const rise = name === 'Cam' ? 25 : name === 'Leaf' ? 15 : 0;
    return (shadow ? `<ellipse cx="100" cy="289" rx="69" ry="6" opacity=".15" fill="${ink}"/>` : '')
        + rect(75, 136, 50, 44, 12, ink) + base(parts.base, paint, light)
        + arms(parts.hands, paint, dark, light) + torso(parts.torso, paint, dark, light)
        + group(`translate(0 ${top})`, antenna(parts.top, paint, light, rise))
        + group(`translate(${left} ${y})`, attachment) + group(`translate(${right} ${y}) scale(-1 1)`, attachment);
}
