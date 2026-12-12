import type { Robot } from './index.js';

const rounded = 'stroke-linecap="round" stroke-linejoin="round"';
const blush = '<ellipse cx="58" cy="125" rx="10" ry="5" fill="#F67082" opacity=".67"/><ellipse cx="142" cy="125" rx="10" ry="5" fill="#F67082" opacity=".67"/>';

function toy(name: string, color: string, eyes: Robot['eyes'], outline: string, trim: string): Robot {
    return {
        name, color, eyes, body: `<path d="${outline}"/>`, deco: `<g ${rounded}>${trim}</g>${blush}`,
        c: [100, 106], visor: [53, 85, 94, 36, 18], dots: [100, 137], screws: [[63, 79], [137, 79]], pill: [87, 74, 26, 5],
    };
}

export const JELLY_BOTS: readonly Robot[] = [
    toy('Mochi', '#FFAAC4', 'happy',
        'M21 126 C21 89 52 43 100 43 C148 43 179 89 179 126 C179 159 146 167 100 167 C54 167 21 159 21 126Z',
        '<path d="M65 69Q74 60 91 59" stroke="white" stroke-width="7" opacity=".6" fill="none"/>'),
    toy('Pudding', '#FFD574', 'dots',
        'M27 134L47 64Q53 40 100 40Q147 40 153 64L173 134C187 177 13 177 27 134Z',
        '<path d="M43 75Q46 35 100 35Q154 35 157 75Q143 67 140 76Q133 87 126 73Q121 65 107 71Q82 77 72 69Q60 65 58 77Q49 89 43 75" fill="#B8613D"/>'
        + '<ellipse cx="100" cy="52" rx="48" ry="17" fill="#D58652"/><path d="M65 50Q74 45 87 45" stroke="white" stroke-width="5" opacity=".55" fill="none"/>'),
    toy('Sprout', '#84DDAB', 'wink',
        'M36 120 C28 81 49 53 100 53 C151 53 172 81 164 120 C158 155 144 169 100 169 C56 169 42 155 36 120Z',
        '<path d="M100 60Q96 48 104 34" stroke="#428C5B" stroke-width="8" fill="none"/><path d="M99 43Q65 50 58 21Q90 16 99 43" fill="#56B978"/><path d="M99 44Q106 10 145 16Q137 49 99 44" fill="#A2DE68"/>'),
    toy('Jelly', '#B2A0FF', 'round',
        'M27 119C27 64 58 33 100 33C142 33 173 64 173 119C190 146 162 177 143 153Q126 183 101 158Q76 183 56 153C35 176 9 144 27 119Z',
        '<ellipse cx="71" cy="61" rx="15" ry="7" transform="rotate(-30 71 61)" fill="#FFFFFF" opacity=".6"/><circle cx="130" cy="58" r="7" fill="#FFFFFF" opacity=".35"/>'),
    toy('Toast', '#E9A66F', 'sleepy',
        'M38 83C6 49 56 27 100 27C144 27 194 49 162 83L162 145Q162 168 139 168H61Q38 168 38 145Z',
        '<path d="M45 78C23 53 63 36 100 36C137 36 177 53 155 78L155 143Q155 159 138 159H62Q45 159 45 143Z" fill="#FFE7B9"/>'
        + '<g transform="rotate(-12 100 53)"><rect x="80" y="43" width="39" height="24" rx="7" fill="#FFC638"/><rect x="80" y="41" width="39" height="21" rx="7" fill="#FFE56C"/></g>'),
    toy('Berry', '#FF7B80', 'pair',
        'M32 91C26 48 57 33 100 42C143 33 174 48 168 91C157 139 123 174 100 174C77 174 43 139 32 91Z',
        '<path d="M100 51Q78 70 55 58L76 41L57 27Q85 21 99 34Q114 16 143 25L124 42L145 58Q118 66 100 51" fill="#76C67B"/><path d="M99 41L106 21" stroke="#69A35B" stroke-width="8"/>'
        + '<path d="M50 74l2 4M149 74l-2 4M75 140l2 4M125 140l-2 4M100 155v4" stroke="#FFE8AF" stroke-width="4"/>'),
];

const PLUSH_INK = '#412739';
export const PLUSH: readonly Robot[] = JELLY_BOTS.map((bot): Robot => ({
    ...bot, name: `Plush ${bot.name}`, plushInk: PLUSH_INK,
    deco: `${bot.deco}<path d="M91 114Q100 126 109 114" stroke="${PLUSH_INK}" stroke-width="4.5" stroke-linecap="round" fill="none"/>`,
    visor: [53, 84, 94, 32, 16], screws: [[60, 84], [140, 84]], pill: [90, 78, 20, 4],
}));

export const stitchedEyes: Record<Robot['eyes'], string> = {
    pair: '<rect x="70" y="95" width="8" height="14" rx="4"/><rect x="122" y="95" width="8" height="14" rx="4"/>',
    single: '<circle cx="100" cy="100" r="9"/>',
    round: '<circle cx="74" cy="101" r="8"/><circle cx="126" cy="101" r="8"/>',
    tall: '<rect x="77" y="91" width="9" height="20" rx="4.5"/><rect x="114" y="91" width="9" height="20" rx="4.5"/>',
    dots: '<circle cx="74" cy="102" r="6"/><circle cx="126" cy="102" r="6"/>',
    line: '<rect x="78" y="100" width="44" height="7" rx="3.5"/>',
    happy: '<path d="M65,106 Q75,91 85,106" fill="none" stroke="currentColor" stroke-width="8"/><path d="M115,106 Q125,91 135,106" fill="none" stroke="currentColor" stroke-width="8"/>',
    wink: '<rect x="70" y="95" width="8" height="14" rx="4"/><path d="M118 97l12 8h-12" fill="none" stroke="currentColor" stroke-width="7"/>',
    sleepy: '<path d="M65,99 Q75,112 85,99" fill="none" stroke="currentColor" stroke-width="8"/><path d="M115,99 Q125,112 135,99" fill="none" stroke="currentColor" stroke-width="8"/>',
};

export function plushArt(robot: Robot, id: string, details: string, ink: string): string {
    const eyes = `<g color="${ink}" fill="currentColor" ${rounded}>${stitchedEyes[robot.eyes]}</g>`;
    return `<defs>
            <radialGradient id="${id}-fabric" cx="40%" cy="25%" r="78%"><stop stop-color="white" stop-opacity=".5"/><stop offset=".65" stop-color="white" stop-opacity=".06"/><stop offset="1" stop-color="#5F223E" stop-opacity=".22"/></radialGradient>
            <filter id="${id}-glow" x="-75%" y="-150%" width="250%" height="400%"><feGaussianBlur stdDeviation="4"/></filter>
            <filter id="${id}-shadow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
        </defs>
        <g class="rb-body">
            <g fill="#000" opacity=".3" transform="translate(0 8)" filter="url(#${id}-shadow)">${robot.body}</g>
            <g fill="${robot.color}">${robot.body}</g>
            <g fill="url(#${id}-fabric)">${robot.body}</g>
            <g transform="translate(8 8) scale(.92)" stroke="white" stroke-width="2.3" stroke-dasharray="4 6" stroke-linecap="round" opacity=".55" fill="none">${robot.body}</g>
            ${robot.deco ?? ''}
            <g class="rb-light" opacity=".45">${details}</g>
        </g>
            <g class="rb-eyes">
                <g filter="url(#${id}-glow)" opacity=".25">${eyes}</g>
                ${eyes}
            </g>`;
}
