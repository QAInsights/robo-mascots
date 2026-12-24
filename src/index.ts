import { JELLY_BOTS, PLUSH, plushArt } from './toys.js';
export { JELLY_BOTS, PLUSH } from './toys.js';

type Point = readonly [number, number];
type EyeKind = 'single' | 'pair' | 'line' | 'happy' | 'round' | 'wink' | 'tall' | 'sleepy' | 'dots';
type Visor = readonly [number, number, number, number, number];

export type Robot = {
    name: string;
    color: string;
    body: string;
    inset?: string;
    c: Point;
    visor: Visor;
    eyes: EyeKind;
    dots?: Point;
    alt?: string;
    back?: string;
    backDeco?: string;
    deco?: string;
    pill?: readonly [number, number, number, number, number?];
    slot?: readonly [number, number, number, number];
    bar?: readonly [number, number, number, number, number];
    screws?: readonly Point[];
    classic?: boolean;
    /** Use a stitched face instead of a visor, with this thread colour. */
    plushInk?: string;
};

const rr = (x: number, y: number, w: number, h: number, r: number) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const poly = (pts: string) => `<polygon points="${pts}"/>`;
const circ = (cx: number | string, cy: number | string, r: number) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`;
const gearTeeth = (cx: number, cy: number, R: number, n: number) =>
    Array.from({ length: n }, (_, i) =>
        `<rect x="${cx - 13}" y="${cy - R - 12}" width="26" height="26" rx="6" transform="rotate(${(360 / n) * i} ${cx} ${cy})"/>`,
    ).join('');
const scallops = (cx: number, cy: number, R: number, n: number, r: number) =>
    Array.from({ length: n }, (_, i) => {
        const a = (2 * Math.PI * i) / n - Math.PI / 2;
        return circ((cx + R * Math.cos(a)).toFixed(1), (cy + R * Math.sin(a)).toFixed(1), r);
    }).join('');
const starburst = (cx: number, cy: number, outer: number, inner: number, points: number) => {
    const coords = Array.from({ length: points * 2 }, (_, i) => {
        const radius = i % 2 === 0 ? outer : inner;
        const angle = (Math.PI * i) / points - Math.PI / 2;
        return `${(cx + radius * Math.cos(angle)).toFixed(1)},${(cy + radius * Math.sin(angle)).toFixed(1)}`;
    }).join(' ');
    return poly(coords);
};

function mix(hex: string, t: number): string {
    const n = Number.parseInt(hex.slice(1), 16);
    const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
    const f = (c: number) => Math.round(t >= 0 ? c + (255 - c) * t : c * (1 + t));
    return `#${[f(r), f(g), f(b)].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

const INK = '#1C1D24';
const whisk = (x1: number, y1: number, x2: number, y2: number) =>
    `<path d="M${x1},${y1} L${x2},${y2}" stroke="#C9CCD8" stroke-width="2.4" stroke-linecap="round" opacity="0.85"/>`;
const fan = () =>
    Array.from({ length: 7 }, (_, i) => {
        const a = -168 + i * 26;
        return `<ellipse cx="100" cy="62" rx="15" ry="38" transform="rotate(${a + 90} 100 118)"/>`;
    }).join('');
const fanSpots = () =>
    Array.from({ length: 7 }, (_, i) => {
        const a = (-168 + i * 26) * Math.PI / 180;
        const x = 100 + 72 * Math.cos(a);
        const y = 118 + 72 * Math.sin(a);
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9.5" fill="#E9C46A"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="#1460A8"/><circle cx="${(x - 1.5).toFixed(1)}" cy="${(y - 1.5).toFixed(1)}" r="2" fill="#8EE0FF"/>`;
    }).join('');

const BASE_ROBOTS: Robot[] = [
    { name: 'Bell', color: '#F5BF3C', body: '<path d="M60,150 C60,92 70,50 100,46 C130,50 140,92 140,150 L162,162 L38,162 Z"/>' + circ(100, 38, 9), inset: '<path d="M60,150 C60,92 70,50 100,46 C130,50 140,92 140,150 L162,162 L38,162 Z"/>', c: [100, 108], visor: [68, 86, 64, 46, 18], eyes: 'single', dots: [100, 146] },
    { name: 'Dome', color: '#8C7BF2', body: '<path d="M22,112 A78,72 0 0 1 178,112 Z"/>' + rr(56, 100, 88, 66, 22), inset: '<path d="M22,112 A78,72 0 0 1 178,112 Z"/>', c: [100, 90], visor: [46, 70, 108, 46, 20], eyes: 'pair', dots: [100, 140] },
    { name: 'Leaf', color: '#38B865', body: '<path d="M38,162 C38,82 88,40 170,34 C166,112 124,162 38,162 Z"/>', c: [104, 100], visor: [58, 84, 82, 48, 20], eyes: 'pair', dots: [92, 148] },
    { name: 'Star', color: '#B85F3E', body: poly('100.0,24.0 131.7,64.3 179.9,82.0 151.4,124.7 149.4,176.0 100.0,162.0 50.6,176.0 48.6,124.7 20.1,82.0 68.3,64.3'), c: [100, 108], visor: [64, 86, 72, 40, 16], eyes: 'round', dots: [100, 140] },
    { name: 'Drop', color: '#EC5230', body: '<path d="M100,28 C130,68 162,98 162,124 A62,62 0 0 1 38,124 C38,98 70,68 100,28 Z"/>', c: [100, 120], visor: [58, 100, 84, 50, 22], eyes: 'line', dots: [100, 166] },
    { name: 'Hex', color: '#17AFA6', body: poly('100,30 162,66 162,138 100,174 38,138 38,66'), c: [100, 102], visor: [52, 80, 96, 50, 18], eyes: 'happy', dots: [100, 146] },
    { name: 'Shield', color: '#2F6BE0', body: '<path d="M36,44 L164,44 L164,104 C164,140 136,162 100,174 C64,162 36,140 36,104 Z"/>', c: [100, 104], visor: [50, 70, 100, 54, 20], eyes: 'round', dots: [100, 140] },
    { name: 'Bloom', color: '#E0478F', body: circ(100, 104, 58) + scallops(100, 104, 58, 9, 22), inset: circ(100, 104, 60), c: [100, 104], visor: [58, 82, 84, 46, 20], eyes: 'wink', dots: [100, 142] },
    { name: 'Capsule', color: '#96C52B', body: rr(56, 50, 88, 124, 44) + '<rect x="96" y="26" width="8" height="30" rx="4"/>' + circ(100, 24, 9), inset: rr(56, 50, 88, 124, 44), c: [100, 112], visor: [66, 80, 68, 70, 26], eyes: 'tall', dots: [100, 160] },
    { name: 'Telly', color: '#FF8A1C', body: rr(30, 62, 140, 100, 22) + '<path d="M80,64 L60,30" stroke-width="7"/><path d="M120,64 L144,26" stroke-width="7"/>' + circ(60, 28, 8) + circ(144, 24, 8) + rr(52, 158, 22, 14, 5) + rr(126, 158, 22, 14, 5), inset: rr(30, 62, 140, 100, 22), c: [100, 112], visor: [44, 76, 112, 64, 18], eyes: 'pair', dots: [100, 152] },
    { name: 'Cog', color: '#6A7A9C', body: circ(100, 102, 60) + gearTeeth(100, 102, 60, 8), inset: circ(100, 102, 60), c: [100, 102], visor: [56, 80, 88, 44, 20], eyes: 'sleepy', dots: [100, 138] },
    { name: 'Cloud', color: '#F07F96', body: circ(70, 112, 40) + circ(110, 90, 46) + circ(148, 118, 32) + rr(36, 112, 128, 52, 26), inset: rr(36, 100, 128, 64, 30), c: [100, 120], visor: [60, 92, 92, 48, 20], eyes: 'dots', dots: [100, 152] },
    { name: 'Arc', color: '#4FB3F0', body: '<path d="M30,170 L30,100 A70,70 0 0 1 170,100 L170,170 L132,170 L132,124 A32,32 0 0 0 68,124 L68,170 Z"/>', c: [100, 100], visor: [64, 46, 72, 38, 17], eyes: 'pair', screws: [[49, 156], [151, 156]] },
    { name: 'Crate', color: '#7A3E8E', body: rr(36, 50, 128, 112, 18) + rr(20, 86, 20, 38, 7) + rr(160, 86, 20, 38, 7), inset: rr(36, 50, 128, 112, 18), c: [100, 106], visor: [52, 76, 96, 56, 18], eyes: 'round', pill: [78, 60, 44, 7], screws: [[50, 148], [150, 148]] },
    { name: 'Cam', color: '#2F7A4F', body: rr(28, 66, 144, 94, 20) + rr(110, 40, 48, 32, 10), inset: rr(28, 66, 144, 94, 20), c: [100, 113], visor: [44, 82, 112, 58, 20], eyes: 'pair', pill: [120, 50, 28, 6], screws: [[42, 150], [158, 150]] },
    { name: 'Bean', color: '#D8B48A', body: '<path d="M40,98 C40,52 84,40 104,62 C124,40 168,52 166,100 C164,148 128,166 102,166 C72,166 40,146 40,98 Z"/>', c: [103, 108], visor: [56, 88, 94, 50, 20], eyes: 'sleepy', screws: [[62, 152], [144, 152]] },
    { name: 'Comet', color: '#C2223F', body: circ(118, 98, 54) + '<path d="M80,72 C52,92 36,128 22,168 C54,144 78,132 94,132 Z"/>', inset: circ(118, 98, 54), c: [118, 98], visor: [82, 72, 72, 52, 22], eyes: 'line', pill: [104, 54, 28, 6] },
];

const NAMED_ANIMALS: Robot[] = [
    {
        name: 'Cat', color: '#2E3140', body: rr(42, 70, 116, 96, 44) + poly('46,96 52,32 94,66') + poly('154,96 148,32 106,66'), inset: rr(42, 70, 116, 96, 44), c: [100, 118],
        deco: `<polygon points="60,80 60,50 82,68" fill="#F28FB0" stroke="#F28FB0" stroke-width="4" stroke-linejoin="round" opacity="0.9"/><polygon points="140,80 140,50 118,68" fill="#F28FB0" stroke="#F28FB0" stroke-width="4" stroke-linejoin="round" opacity="0.9"/><path d="M94,142 L106,142 L100,149 Z" fill="#F28FB0" stroke="#F28FB0" stroke-width="3" stroke-linejoin="round"/>` + whisk(70, 146, 32, 140) + whisk(70, 153, 34, 158) + whisk(130, 146, 168, 140) + whisk(130, 153, 166, 158),
        visor: [58, 92, 84, 40, 18], eyes: 'pair',
    },
    {
        name: 'Dog', color: '#C68A52', alt: '#7E5232', back: '<path d="M60,58 C32,56 22,100 30,132 C36,150 58,146 64,124 Z"/><path d="M140,58 C168,56 178,100 170,132 C164,150 142,146 136,124 Z"/>', body: rr(50, 52, 100, 114, 44), c: [100, 108],
        deco: `<ellipse cx="100" cy="146" rx="30" ry="20" fill="${mix('#C68A52', 0.45)}"/><rect x="89" y="129" width="22" height="14" rx="7" fill="${INK}"/><rect x="93" y="131" width="8" height="4" rx="2" fill="#FFFFFF" opacity="0.35"/><path d="M92,152 Q100,158 108,152" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
        visor: [60, 76, 80, 44, 18], eyes: 'round',
    },
    {
        name: 'Rabbit', color: '#F5CFDA', body: circ(100, 126, 52) + rr(62, 16, 28, 86, 14) + rr(110, 16, 28, 86, 14), inset: circ(100, 126, 52), c: [100, 126],
        deco: `<rect x="69" y="26" width="14" height="62" rx="7" fill="#EE8AA8"/><rect x="117" y="26" width="14" height="62" rx="7" fill="#EE8AA8"/><ellipse cx="100" cy="150" rx="7" ry="5" fill="#E06A90"/><rect x="94" y="156" width="12" height="11" rx="3" fill="#FFFFFF" stroke="${mix('#F5CFDA', -0.25)}" stroke-width="1.4"/><path d="M100,156 L100,167" stroke="${mix('#F5CFDA', -0.25)}" stroke-width="1.4"/>`,
        visor: [60, 102, 80, 40, 18], eyes: 'pair',
    },
    {
        name: 'Hamster', color: '#EBC08A', body: circ(100, 112, 62) + circ(52, 60, 17) + circ(148, 60, 17), inset: circ(100, 112, 62), c: [100, 112],
        deco: `<circle cx="52" cy="60" r="9" fill="#F2A7B5"/><circle cx="148" cy="60" r="9" fill="#F2A7B5"/><ellipse cx="100" cy="150" rx="40" ry="22" fill="#FFF3E2"/><ellipse cx="62" cy="138" rx="12" ry="8" fill="#F49CAE" opacity="0.6"/><ellipse cx="138" cy="138" rx="12" ry="8" fill="#F49CAE" opacity="0.6"/><circle cx="100" cy="140" r="5" fill="#E06A90"/><path d="M92,148 Q100,154 108,148" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`,
        visor: [62, 86, 76, 40, 18], eyes: 'dots',
    },
    {
        name: 'Fox', color: '#E5652E', body: '<path d="M40,66 L60,26 L86,62 L114,62 L140,26 L160,66 C166,106 138,146 100,170 C62,146 34,106 40,66 Z"/>', c: [100, 98],
        deco: `<polygon points="54,62 61,40 74,58" fill="${mix('#E5652E', -0.5)}" stroke="${mix('#E5652E', -0.5)}" stroke-width="4" stroke-linejoin="round"/><polygon points="146,62 139,40 126,58" fill="${mix('#E5652E', -0.5)}" stroke="${mix('#E5652E', -0.5)}" stroke-width="4" stroke-linejoin="round"/><path d="M46,108 C70,114 90,128 100,166 C110,128 130,114 154,108 C148,136 126,158 100,170 C74,158 52,136 46,108 Z" fill="#FFF4EA"/><ellipse cx="100" cy="160" rx="7" ry="5" fill="${INK}"/>`,
        visor: [58, 72, 84, 40, 18], eyes: 'happy',
    },
    {
        name: 'Bear', color: '#6B4A35', body: circ(100, 112, 58) + circ(50, 62, 21) + circ(150, 62, 21), inset: circ(100, 112, 58), c: [100, 112],
        deco: `<circle cx="50" cy="62" r="10" fill="${mix('#6B4A35', 0.35)}"/><circle cx="150" cy="62" r="10" fill="${mix('#6B4A35', 0.35)}"/><ellipse cx="100" cy="146" rx="27" ry="18" fill="${mix('#6B4A35', 0.45)}"/><ellipse cx="100" cy="139" rx="10" ry="6.5" fill="${INK}"/><path d="M100,145 L100,152 M92,153 Q100,158 108,153" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`,
        visor: [58, 84, 84, 42, 18], eyes: 'round',
    },
    {
        name: 'Owl', color: '#2D3E6E', body: '<path d="M44,56 L72,74 L100,66 L128,74 L156,56 L154,120 C154,152 130,172 100,172 C70,172 46,152 46,120 Z"/>', c: [100, 116],
        deco: [138, 150, 162].map((y, i) => [-1, 1].map((d) => `<path d="M${100 + d * 14 - 8 + (i % 2) * d * 6},${y} q8,6 16,0" fill="none" stroke="${mix('#2D3E6E', 0.4)}" stroke-width="2.4" stroke-linecap="round"/>`).join('')).join('') + `<polygon points="93,132 107,132 100,144" fill="#F5BF3C" stroke="#F5BF3C" stroke-width="3" stroke-linejoin="round"/>`,
        visor: [50, 80, 100, 46, 23], eyes: 'round',
    },
    {
        name: 'Panda', color: '#F1F0EC', alt: '#24252D', back: circ(52, 62, 20) + circ(148, 62, 20), body: circ(100, 114, 58), c: [100, 114],
        deco: `<ellipse cx="72" cy="112" rx="27" ry="21" transform="rotate(-22 72 112)" fill="#24252D"/><ellipse cx="128" cy="112" rx="27" ry="21" transform="rotate(22 128 112)" fill="#24252D"/><ellipse cx="100" cy="142" rx="9" ry="6" fill="#24252D"/><path d="M100,147 L100,152 M93,154 Q100,159 107,154" fill="none" stroke="#24252D" stroke-width="2.6" stroke-linecap="round"/>`,
        visor: [68, 96, 64, 30, 14], eyes: 'pair',
    },
    {
        name: 'Lion', color: '#E6A93E', alt: '#A9561A', back: circ(100, 110, 62) + scallops(100, 110, 64, 12, 17), body: circ(100, 112, 50), c: [100, 112],
        deco: `<ellipse cx="100" cy="142" rx="24" ry="15" fill="${mix('#E6A93E', 0.45)}"/><polygon points="92,132 108,132 100,140" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M100,141 L100,147 M93,149 Q100,153 107,149" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`,
        visor: [64, 90, 72, 36, 16], eyes: 'happy',
    },
    {
        name: 'Peacock', color: '#0F6E8C', alt: '#1F8F62', back: fan(), backDeco: fanSpots(), body: '<path d="M100,62 C130,62 144,94 144,126 C144,156 124,174 100,174 C76,174 56,156 56,126 C56,94 70,62 100,62 Z"/>', c: [100, 122],
        deco: [[86, 36], [100, 30], [114, 36]].map(([x, y]) => `<path d="M100,62 L${x},${y + 6}" stroke="${mix('#0F6E8C', -0.2)}" stroke-width="2.4"/><circle cx="${x}" cy="${y}" r="5" fill="#E9C46A"/><circle cx="${x}" cy="${y}" r="2.6" fill="#1460A8"/>`).join('') + `<polygon points="94,140 106,140 100,151" fill="#E9C46A" stroke="#E9C46A" stroke-width="3" stroke-linejoin="round"/>`,
        visor: [66, 94, 68, 40, 18], eyes: 'wink',
    },
];

// Add new animals outside the fixed name picker to preserve existing avatars.
const EXTRA_ANIMALS: Robot[] = [
    {
        name: 'Tiger', color: '#F78B32', alt: INK,
        back: circ(49, 55, 22) + circ(151, 55, 22),
        backDeco: `<g fill="#FFF1D9">${circ(49, 55, 15)}${circ(151, 55, 15)}</g>`,
        body: rr(33, 43, 134, 128, 57), c: [100, 107],
        deco: `<g fill="${INK}">
            <path d="M92,39 Q100,91 108,39 Z M69,43 Q74,40 82,40 L87,61 Q75,54 69,43 Z M131,43 Q126,40 118,40 L113,61 Q125,54 131,43 Z"/>
            <path d="M32,83 Q42,86 50,95 Q39,95 31,92 Z M30,109 Q41,107 50,110 Q41,117 30,120 Z"/>
            <path d="M168,83 Q158,86 150,95 Q161,95 169,92 Z M170,109 Q159,107 150,110 Q159,117 170,120 Z"/>
        </g>
        <path d="M41,127 Q63,137 82,126 Q100,120 118,126 Q137,137 159,127 Q144,157 116,158 Q100,164 84,158 Q56,157 41,127 Z" fill="#FFF1D9"/>
        <path d="M91,133 Q100,130 109,133 Q100,150 91,133 Z" fill="${INK}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M100,140 V146 M88,147 Q94,153 100,146 Q106,153 112,147" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
        <g fill="${INK}" opacity="0.55">${circ(69, 140, 1.8)}${circ(77, 144, 1.8)}${circ(131, 140, 1.8)}${circ(123, 144, 1.8)}</g>`,
        visor: [58, 82, 84, 42, 19], eyes: 'round',
    },
    {
        name: 'Parrot', color: '#20B795', alt: '#145389',
        back: '<path d="M92,133 Q71,170 19,176 Q28,156 71,124 Z"/>',
        backDeco: `<path d="M39,149 Q62,122 92,133 Q76,161 19,176 Z" fill="#2A92D1"/>
        <path d="M51,145 L87,136 Q79,159 32,163 Z" fill="#0F70AC"/>
        <path d="M138,57 Q179,53 186,91 Q192,116 166,133 Q172,101 138,101 Z" fill="#F43D37"/>
        <path d="M138,57 Q178,53 186,91 Q165,82 140,100 Z" fill="#FF8541"/>
        <path d="M157,64 Q170,68 175,78" stroke="#FFDC91" fill="none" stroke-width="4" stroke-linecap="round"/>
        <path d="M138,94 Q153,106 163,106 Q157,125 131,116" fill="#342536"/>`,
        body: '<path d="M47,102 Q48,64 76,46 Q68,38 49,38 Q60,26 86,32 Q79,23 66,20 Q95,13 111,35 Q149,37 149,80 V105 C149,141 126,163 93,163 Q42,163 47,102 Z"/>',
        inset: rr(48, 38, 101, 125, 50), c: [100, 102],
        deco: `<path d="M92,80 C92,49 136,41 149,63 L150,99 Q142,124 111,122 Q86,116 92,80" fill="#FFF6DD"/>
        <path d="M103,106 l18,4 M107,113 l10,2" fill="none" stroke="#EE7956" stroke-width="2.6" stroke-linecap="round"/>
        <g transform="translate(-5 4)">
            <path d="M70,88 C42,94 46,116 24,150 Q96,152 100,112 Q100,87 70,88 Z" fill="#104C81"/>
            <path d="M69,90 C47,97 45,122 24,143 Q78,145 94,111 Q96,88 69,90" fill="#108BBA"/>
            <path d="M68,84 C46,86 43,113 33,127 Q83,132 97,105 Q97,80 68,84" fill="#9BDA47"/>
            <path d="M66,83 Q48,88 43,110 Q70,120 94,100 Q94,79 66,83" fill="#E3ED57"/>
            <circle cx="73" cy="99" r="17" fill="#0D606B"/>
            <circle cx="73" cy="99" r="13" fill="#163443"/>
            <circle cx="73" cy="99" r="8" fill="#49D2BF"/>
            <circle cx="73" cy="99" r="4" fill="#E2FFED"/>
        </g>
        <path d="M55,67 Q62,52 78,49" stroke="#C2F8AC" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".55"/>
        <g stroke="#FFAD2D" stroke-width="8" stroke-linecap="round"><path d="M85,161 v7 M94,162 v8 M116,158 v7 M125,155 v7"/></g>`,
        visor: [95, 57, 49, 43, 21], eyes: 'single',
    },
];

export const ANIMALS: readonly Robot[] = [...NAMED_ANIMALS, ...EXTRA_ANIMALS];

export const ORIGINALS: readonly Robot[] = [
    { name: 'Arch', color: '#5ED3B0', classic: true, body: '<path d="M52,100 A58,58 0 0 1 168,100 L168,128 L140,128 L140,160 L24,160 L24,132 L52,132 Z"/>', c: [104, 110], visor: [80, 76, 62, 58, 18], eyes: 'single', pill: [93, 60, 36, 7], screws: [[36, 148], [158, 116]] },
    { name: 'Block', color: '#4B4FD6', classic: true, body: poly('38,48 62,48 62,34 138,34 138,48 162,48 166,52 166,138 140,168 60,168 34,138 34,52'), c: [100, 104], visor: [46, 82, 108, 62, 22], eyes: 'pair', pill: [72, 60, 56, 9], screws: [[48, 58], [152, 58]] },
    { name: 'Reel', color: '#8A9A3B', classic: true, body: poly('26,52 146,40 148,78 180,54 176,150 148,124 150,160 30,166'), c: [96, 104], visor: [38, 74, 96, 58, 20], eyes: 'pair', slot: [140, 86, 7, 34], screws: [[36, 64]] },
    { name: 'Pebble', color: '#A08C7D', classic: true, body: '<path d="M40,84 C40,52 70,44 110,44 C150,44 172,60 172,98 C172,138 154,162 110,163 C64,164 38,142 40,84 Z"/>', c: [106, 104], visor: [56, 82, 100, 58, 20], eyes: 'pair', pill: [78, 62, 46, 7, -6], screws: [[50, 128], [162, 112]] },
    { name: 'Kettle', color: '#FF7A59', classic: true, body: '<path d="M78,44 C112,44 122,70 150,80 L182,92 Q190,100 182,108 L150,120 C122,130 112,156 78,156 A56,56 0 0 1 78,44 Z"/>', c: [96, 100], visor: [42, 64, 74, 72, 28], eyes: 'line', bar: [122, 95, 46, 7, -8], screws: [[176, 100]] },
];

const prismBody = poly('100,24 154,56 168,116 132,170 68,170 32,116 46,56');
const echoBody = rr(43, 42, 114, 130, 38);

// Gallery-only robots. Keep them out of ROBOTS so existing name-to-robot mappings never change.
export const SPECIALS: readonly Robot[] = [
    {
        name: 'Prism', color: '#53C7E8', body: prismBody, inset: prismBody, c: [100, 103], visor: [58, 78, 84, 46, 18], eyes: 'single',
        deco: `<g fill="none" stroke="${mix('#53C7E8', 0.8)}" stroke-width="2" opacity="0.5" stroke-linejoin="round">`
            + '<path d="M100,24 L82,78 L68,170"/><path d="M100,24 L118,78 L132,170"/><path d="M46,56 L82,78 L32,116"/><path d="M154,56 L118,78 L168,116"/>'
            + '</g>'
            + '<polygon points="100,24 154,56 118,78" fill="#FFFFFF" opacity="0.16"/>'
            + '<polygon points="46,56 82,78 32,116" fill="#FFFFFF" opacity="0.1"/>'
            + '<circle cx="145" cy="54" r="3" fill="#FFFFFF" opacity="0.8"/><path d="M145,45v18M136,54h18" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.75"/>',
        pill: [78, 54, 44, 7, -12],
    },
    {
        name: 'Nova', color: '#F15D7F', alt: '#7434B8', back: starburst(100, 104, 82, 64, 12),
        backDeco: `<g fill="#FFD36E" opacity="0.9">${circ(35, 48, 3)}${circ(165, 48, 3)}${circ(29, 137, 2.6)}${circ(171, 137, 2.6)}</g>`,
        body: circ(100, 104, 56), inset: circ(100, 104, 56), c: [100, 104], visor: [58, 78, 84, 44, 19], eyes: 'happy',
        deco: `<circle cx="100" cy="143" r="19" fill="${mix('#F15D7F', -0.3)}"/>`
            + '<circle cx="100" cy="143" r="14" fill="#FFD36E"/>'
            + '<circle cx="100" cy="143" r="8" fill="#FFF4BC"/>'
            + '<g fill="#FFF4BC"><path d="M60,140 l3,7 7,3 -7,3 -3,7 -3,-7 -7,-3 7,-3Z"/><path d="M142,134 l2,5 5,2 -5,2 -2,5 -2,-5 -5,-2 5,-2Z"/></g>',
    },
    {
        name: 'Echo', color: '#25B8AA', alt: '#176B72', back: rr(25, 76, 25, 60, 12) + rr(150, 76, 25, 60, 12),
        body: echoBody, inset: echoBody, c: [100, 106], visor: [58, 64, 84, 44, 18], eyes: 'line',
        deco: `<g fill="none" stroke="${mix('#25B8AA', -0.4)}" stroke-linecap="round">`
            + '<circle cx="100" cy="141" r="24" stroke-width="5"/>'
            + '<circle cx="100" cy="141" r="14" stroke-width="4" opacity="0.75"/>'
            + '</g>'
            + `<circle cx="100" cy="141" r="6" fill="${mix('#25B8AA', 0.45)}"/>`
            + '<g fill="#D9FFF8" opacity="0.78"><rect x="75" y="119" width="5" height="12" rx="2.5"/><rect x="85" y="115" width="5" height="16" rx="2.5"/><rect x="95" y="111" width="5" height="20" rx="2.5"/><rect x="105" y="115" width="5" height="16" rx="2.5"/><rect x="115" y="119" width="5" height="12" rx="2.5"/></g>'
            + '<path d="M30,91 C22,99 22,113 30,121 M170,91 C178,99 178,113 170,121" fill="none" stroke="#7CF4E5" stroke-width="3" stroke-linecap="round" opacity="0.75"/>',
        pill: [79, 50, 42, 6],
    },
];

export const ROBOTS: readonly Robot[] = [...BASE_ROBOTS, ...NAMED_ANIMALS, ...ORIGINALS];

const PEOPLE_INK = '#2A2B33';
const PEOPLE_BROWN = '#5B3B2A';
const PEOPLE_GREY = '#D3D6DC';
const PEOPLE_AUBURN = '#8A4B2E';
const peoplePath = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
const adultHead = rr(50, 52, 100, 110, 46) + circ(45, 112, 9) + circ(155, 112, 9);
const childHead = rr(52, 60, 96, 100, 46) + circ(45, 116, 9) + circ(155, 116, 9);
const adultVisor: Robot['visor'] = [60, 84, 80, 42, 19];
const childVisor: Robot['visor'] = [62, 92, 76, 40, 18];
const capFringe = (y0 = 98, top = 42) =>
    `M46,${y0} C44,56 70,${top} 102,${top} C134,${top} 158,58 154,${y0} C146,80 132,70 112,68 C92,74 70,72 56,82 Z`;
const kidFringe = 'M48,102 C46,64 72,50 100,50 C128,50 154,64 152,102 C142,84 122,76 100,78 C78,76 58,84 48,102 Z';
const auntCurls = Array.from({ length: 13 }, (_, i) => {
    const a = (2 * Math.PI * i) / 13 - Math.PI / 2;
    return circ((100 + 58 * Math.cos(a)).toFixed(1), (104 + 56 * Math.sin(a)).toFixed(1), 17);
}).join('');
const person = (
    name: string,
    color: string,
    body: string,
    visor: Robot['visor'],
    eyes: Robot['eyes'],
    rest: Partial<Robot> = {},
): Robot => ({ name, color, body, inset: body, c: [100, 108], visor, eyes, ...rest });

export const PEOPLE: readonly Robot[] = [
    person('Man', '#E08A67', adultHead, adultVisor, 'pair', {
        deco: peoplePath(capFringe(), PEOPLE_INK), dots: [100, 146],
    }),
    person('Woman', '#8DBE9E', adultHead, adultVisor, 'round', {
        alt: PEOPLE_BROWN,
        back: '<path d="M36,104 C34,48 66,34 100,34 C134,34 166,48 164,104 L166,164 Q150,176 136,164 L64,164 Q50,176 34,164 Z"/>',
        deco: peoplePath('M46,96 C44,56 70,42 102,42 C134,42 158,58 154,96 C140,72 112,64 90,62 C74,70 58,80 46,96 Z', PEOPLE_BROWN),
        dots: [100, 146],
    }),
    person('Girl', '#F0C95E', childHead, childVisor, 'round', {
        alt: PEOPLE_INK, back: circ(52, 62, 20) + circ(148, 62, 20),
        deco: peoplePath(kidFringe, PEOPLE_INK), dots: [100, 146],
    }),
    person('Boy', '#A996D6', childHead, childVisor, 'pair', {
        deco: peoplePath('M48,102 C46,64 72,50 100,50 C128,50 154,64 152,102 L142,84 L130,92 L120,78 L106,90 L94,76 L82,90 L68,80 L58,92 Z', PEOPLE_AUBURN),
        dots: [100, 146],
    }),
    person('Baby', '#9ED4E8', circ(100, 116, 50) + circ(45, 118, 9) + circ(155, 118, 9), [66, 98, 68, 36, 16], 'happy', {
        deco: `<path d="M100,70 C90,58 100,46 112,52 C120,58 112,68 104,64" fill="none" stroke="${PEOPLE_INK}" stroke-width="5" stroke-linecap="round"/><g fill="#FFFFFF" opacity="0.28">${circ(70, 140, 8)}${circ(130, 140, 8)}</g>`,
        dots: [100, 150],
    }),
    person('Grandpa', '#7FA6C8', adultHead, adultVisor, 'happy', {
        deco: peoplePath('M42,108 C40,84 46,70 58,64 C60,80 58,94 56,108 Z', PEOPLE_GREY)
            + peoplePath('M158,108 C160,84 154,70 142,64 C140,80 142,94 144,108 Z', PEOPLE_GREY)
            + peoplePath('M78,144 C86,134 96,136 100,140 C104,136 114,134 122,144 C112,150 104,148 100,145 C96,148 88,150 78,144 Z', PEOPLE_GREY),
    }),
    person('Grandma', '#C9A0C8', adultHead, adultVisor, 'sleepy', {
        alt: PEOPLE_GREY, back: circ(100, 38, 19) + circ(44, 98, 14) + circ(156, 98, 14),
        deco: peoplePath('M46,100 C42,56 70,44 100,44 C130,44 158,56 154,100 C146,78 124,70 100,72 C76,70 54,78 46,100 Z', PEOPLE_GREY),
        dots: [100, 146],
    }),
    person('Uncle', '#D9A066', adultHead, adultVisor, 'pair', {
        deco: peoplePath('M46,92 L46,60 Q46,44 62,44 L138,44 Q154,44 154,60 L154,92 C144,76 122,72 100,72 C78,72 56,76 46,92 Z', PEOPLE_BROWN)
            + peoplePath('M48,122 C50,152 72,170 100,170 C128,170 150,152 152,122 C142,140 124,150 100,150 C76,150 58,140 48,122 Z', PEOPLE_BROWN),
    }),
    person('Aunt', '#6FC0BE', adultHead, adultVisor, 'wink', {
        alt: PEOPLE_INK, back: auntCurls, deco: peoplePath(capFringe(94, 40), PEOPLE_INK), dots: [100, 146],
    }),
    person('Sister', '#E7736B', childHead, childVisor, 'happy', {
        alt: PEOPLE_AUBURN, back: rr(36, 96, 20, 64, 10) + rr(144, 96, 20, 64, 10),
        deco: peoplePath(kidFringe, PEOPLE_AUBURN) + `<g fill="#F0C95E">${circ(46, 162, 6)}${circ(154, 162, 6)}</g>`,
        dots: [100, 146],
    }),
    person('Brother', '#8FB4E8', childHead, childVisor, 'wink', {
        deco: peoplePath('M46,96 C44,58 72,46 100,46 C128,46 156,58 154,96 Z', '#E7736B')
            + peoplePath('M120,90 L170,90 Q180,96 170,102 L120,100 Z', '#C85A53')
            + `<g fill="#C85A53">${circ(100, 46, 5)}</g>`,
        dots: [100, 146],
    }),
];

export const MASCOTS: readonly Robot[] = [...ROBOTS, ...SPECIALS, ...PEOPLE, ...JELLY_BOTS, ...PLUSH, ...EXTRA_ANIMALS];

function hashName(name: string): number {
    let hash = 0x811c9dc5;
    for (let i = 0; i < name.length; i += 1) {
        hash ^= name.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }
    return hash >>> 0;
}

function slug(name: string): string {
    return name
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'robot';
}

function escapeXml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&apos;',
    })[character]!);
}

export function robotFor(name: string): Robot {
    return ROBOTS[hashName(name) % ROBOTS.length]!;
}

type RobotSvgOptions = {
    size?: number;
    idPrefix?: string;
    motion?: 'off' | 'hover';
    title?: string;
};

interface EyeRender {
    markup: string;
    clipPath: string;
}

function eyes(kind: EyeKind, [vx, vy, vw, vh]: Visor, id: string): EyeRender {
    const cx = vx + vw / 2;
    const cy = vy + vh / 2;
    const reach = kind === 'single' ? vh * 0.3
        : kind === 'tall' ? vh * 0.26 + 5
        : kind === 'round' ? vh * 0.54 + 6
        : kind === 'dots' ? vh * 0.17 + 20
        : kind === 'sleepy' ? vh * 0.52 + 7
        : kind === 'happy' ? vh * 0.545 + 8
        : kind === 'wink' ? Math.max(vh * 0.56 + 6, vh * 0.505 + 8)
        : 0;
    const k = reach === 0 ? 1 : Math.min(1, (vw * 0.43) / reach);
    const scaledH = vh * k;
    let shapes = '';
    let strokes = '';
    const sq = (x: number, y: number, w: number, h: number) =>
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(Math.min(w, h) * 0.32).toFixed(1)}"/>`;
    const arc = (x: number, y: number, r: number) =>
        `<path d="M${x - r},${y + r * 0.35} Q${x},${y - r * 1.05} ${x + r},${y + r * 0.35}" fill="none" stroke-linecap="round" stroke-width="${(scaledH * 0.13).toFixed(1)}"/>`;

    if (kind === 'pair') {
        let eh = vh * 0.64;
        let ew = eh * 0.94;
        let gap = vw * 0.05;
        const total = 2 * ew + gap;
        if (total > vw * 0.86) {
            const k = (vw * 0.86) / total;
            ew *= k;
            eh *= k;
            gap *= k;
        }
        shapes = sq(cx - gap / 2 - ew, cy - eh / 2, ew, eh) + sq(cx + gap / 2, cy - eh / 2, ew, eh);
    }
    if (kind === 'single') {
        const e = scaledH * 0.6;
        shapes = sq(cx - e / 2, cy - e / 2, e, e);
    }
    if (kind === 'tall') {
        const w = scaledH * 0.26;
        const eh = scaledH * 0.58;
        shapes = sq(cx - w - 5 * k, cy - eh / 2, w, eh) + sq(cx + 5 * k, cy - eh / 2, w, eh);
    }
    if (kind === 'round') {
        const r = scaledH * 0.27;
        shapes = circ(cx - r - 6 * k, cy, r) + circ(cx + r + 6 * k, cy, r);
    }
    if (kind === 'dots') {
        const r = scaledH * 0.17;
        shapes = circ(cx - 20 * k, cy, r) + circ(cx + 20 * k, cy, r);
    }
    if (kind === 'line') shapes = sq(cx - vw * 0.3, cy + vh * 0.06, vw * 0.5, vh * 0.12);
    if (kind === 'sleepy') {
        const r = scaledH * 0.26;
        const sleepyEye = (x: number) => `<path d="M${x - r},${cy - r * 0.2} A${r},${r} 0 0 0 ${x + r},${cy - r * 0.2} Z"/>`;
        shapes = sleepyEye(cx - r - 7 * k) + sleepyEye(cx + r + 7 * k);
    }
    if (kind === 'happy') {
        const r = scaledH * 0.24;
        strokes = arc(cx - r - 8 * k, cy + 2 * k, r) + arc(cx + r + 8 * k, cy + 2 * k, r);
    }
    if (kind === 'wink') {
        const e = scaledH * 0.56;
        const r = scaledH * 0.22;
        shapes = sq(cx - e - 6 * k, cy - e / 2, e, e);
        strokes = arc(cx + r + 8 * k, cy + 3 * k, r);
    }

    return {
        markup: `
            <g class="rb-eyes">
                <g filter="url(#${id}-glow)" opacity="0.9"><g fill="#32BFFF">${shapes}</g><g stroke="#32BFFF">${strokes}</g></g>
                <g fill="url(#${id}-eye)">${shapes}</g><g stroke="#D4F7FF">${strokes}</g>
                ${shapes ? `<g clip-path="url(#${id}-eyeclip)"><rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="url(#${id}-dots)"/></g>` : ''}
            </g>`,
        clipPath: shapes ? `<clipPath id="${id}-eyeclip">${shapes}</clipPath>` : '',
    };
}

export function robotSvg(nameOrRobot: string | Robot, opts: RobotSvgOptions = {}): string {
    const sourceName = typeof nameOrRobot === 'string' ? nameOrRobot : nameOrRobot.name;
    const robot = typeof nameOrRobot === 'string' ? robotFor(nameOrRobot) : nameOrRobot;
    const size = opts.size ?? 64;
    const id = opts.idPrefix ?? `robo-${slug(sourceName)}`;
    const motion = opts.motion ?? 'off';
    const accessibility = opts.title === undefined
        ? 'aria-hidden="true" focusable="false"'
        : 'role="img"';
    const title = opts.title === undefined ? '' : `<title>${escapeXml(opts.title)}</title>`;
    const [vx, vy, vw, vh, vr] = robot.visor;
    const [cx, cy] = robot.c;
    const bodyPaint = `fill="url(#${id}-body)" stroke="url(#${id}-body)" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"`;
    const inset = robot.inset ?? robot.body;
    const speakerDots = robot.dots
        ? [-9, 0, 9].map((offset) =>
              `<circle cx="${robot.dots![0] + offset}" cy="${robot.dots![1]}" r="2.6" fill="${mix(robot.color, -0.45)}"/>`,
          ).join('')
        : '';
    const soft = robot.classic ? ` filter="url(#${id}-soft)"` : ' opacity="0.9"';
    const screws = (robot.screws ?? [])
        .map(([x, y]) => robot.classic
            ? `<circle cx="${x}" cy="${y}" r="3.6" fill="${mix(robot.color, -0.55)}"/><circle cx="${x - 0.8}" cy="${y - 0.8}" r="1.2" fill="${mix(robot.color, 0.3)}" opacity="0.7"/>`
            : `<circle cx="${x}" cy="${y}" r="3.2" fill="${mix(robot.color, -0.4)}"/><circle cx="${x - 0.8}" cy="${y - 0.8}" r="1.2" fill="${mix(robot.color, 0.4)}"/>`,
        )
        .join('');
    const pill = robot.pill
        ? `<rect x="${robot.pill[0]}" y="${robot.pill[1]}" width="${robot.pill[2]}" height="${robot.pill[3]}" rx="${robot.pill[3] / 2}" fill="#FFFFFF"${soft}${robot.pill[4] ? ` transform="rotate(${robot.pill[4]} ${robot.pill[0] + robot.pill[2] / 2} ${robot.pill[1]})"` : ''}/>`
        : '';
    const slot = robot.slot
        ? `<rect x="${robot.slot[0]}" y="${robot.slot[1]}" width="${robot.slot[2]}" height="${robot.slot[3]}" rx="3.5" fill="#FFFFFF"${soft}/>`
        : '';
    const bar = robot.bar
        ? `<rect x="${robot.bar[0]}" y="${robot.bar[1]}" width="${robot.bar[2]}" height="${robot.bar[3]}" rx="3.5" fill="#FFFFFF"${soft} transform="rotate(${robot.bar[4]} ${robot.bar[0]} ${robot.bar[1]})"/>`
        : '';
    const details = speakerDots + screws + pill + slot + bar;
    const start = `<svg viewBox="0 0 200 200" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" data-robo="${robot.name.toLowerCase()}" data-robo-motion="${motion}" ${accessibility}>
        ${title}`;
    if (robot.plushInk) return `${start}
        ${plushArt(robot, id, details, robot.plushInk)}
    </svg>`.replace(/[ \t]+(?=\r?\n)/g, '');

    const eyeRender = eyes(robot.eyes, robot.visor, id);
    return `${start}
        <defs>
            <linearGradient id="${id}-body" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="${mix(robot.color, 0.22)}"/><stop offset="0.55" stop-color="${robot.color}"/><stop offset="1" stop-color="${mix(robot.color, -0.2)}"/></linearGradient>
            <linearGradient id="${id}-visor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#262A33"/><stop offset="0.5" stop-color="#0B0D12"/><stop offset="1" stop-color="#030405"/></linearGradient>
            <radialGradient id="${id}-eye" cx="0.45" cy="0.42" r="0.7"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.45" stop-color="#E4FAFF"/><stop offset="0.8" stop-color="#8EE0FF"/><stop offset="1" stop-color="#3CB8F5"/></radialGradient>
            <pattern id="${id}-dots" width="3.2" height="3.2" patternUnits="userSpaceOnUse"><circle cx="1.6" cy="1.6" r="0.75" fill="#0A3A5C" opacity="0.28"/></pattern>
            <filter id="${id}-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
            <filter id="${id}-soft" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur in="SourceGraphic" stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
            <filter id="${id}-shadow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
            <linearGradient id="${id}-alt" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="${mix(robot.alt ?? mix(robot.color, -0.3), 0.18)}"/><stop offset="1" stop-color="${mix(robot.alt ?? mix(robot.color, -0.3), -0.18)}"/></linearGradient>
            <clipPath id="${id}-clip">${robot.body}</clipPath>
            ${eyeRender.clipPath}
        </defs>
        <g class="rb-body">
            <g transform="translate(0 6)" fill="#000" stroke="#000" stroke-width="10" stroke-linejoin="round" opacity="0.35" filter="url(#${id}-shadow)">${(robot.back ?? '') + robot.body}</g>
            ${robot.back ? `<g fill="url(#${id}-alt)" stroke="url(#${id}-alt)" stroke-width="10" stroke-linejoin="round" stroke-linecap="round">${robot.back}</g>` : ''}${robot.backDeco ?? ''}
            <g ${bodyPaint}>${robot.body}</g>
            <g fill="none" stroke="${mix(robot.color, -0.32)}" stroke-width="2.4" opacity="0.55" transform="translate(${cx} ${cy}) scale(0.88) translate(${-cx} ${-cy})">${inset}</g>
            <g fill="none" stroke="${mix(robot.color, 0.45)}" stroke-width="1.6" opacity="0.6" transform="translate(${cx} ${cy + 1.6}) scale(0.88) translate(${-cx} ${-cy})">${inset}</g>
            <g clip-path="url(#${id}-clip)"><ellipse cx="${cx - 30}" cy="${cy - 70}" rx="90" ry="40" fill="#FFFFFF" opacity="0.14"/></g>
            ${robot.deco ?? ''}
            <g class="rb-light">${details}</g>
            <rect x="${vx - 6}" y="${vy - 6}" width="${vw + 12}" height="${vh + 12}" rx="${vr + 6}" fill="${mix(robot.color, -0.3)}"/>
            <rect x="${vx - 6}" y="${vy - 6}" width="${vw + 12}" height="${vh + 12}" rx="${vr + 6}" fill="none" stroke="${mix(robot.color, 0.35)}" stroke-width="1.4" opacity="0.7"/>
            <rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" rx="${vr}" fill="url(#${id}-visor)"/>
            <rect x="${vx + vr * 0.6}" y="${vy + 4}" width="${vw * 0.45}" height="${Math.max(4, vh * 0.1)}" rx="3" fill="#FFFFFF" opacity="0.1"/>
        </g>
        ${eyeRender.markup}
    </svg>`.replace(/[ \t]+(?=\r?\n)/g, '');
}
