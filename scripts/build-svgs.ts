import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MASCOTS, robotSvg } from '../src/index.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const svgDir = join(root, 'svg');
const slug = (name: string) =>
    name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const escapeXml = (value: string) =>
    value.replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&apos;',
    })[character]!);

await mkdir(svgDir, { recursive: true });

for (const robot of MASCOTS) {
    const name = slug(robot.name);
    const svg = robotSvg(robot, { size: 200, idPrefix: `robo-${name}`, title: `${robot.name} robot` });
    await writeFile(join(svgDir, `${name}.svg`), `${svg}\n`);
}

const columns = 6;
const tileWidth = 220;
const tileHeight = 250;
const iconSize = 180;
const width = columns * tileWidth;
const height = Math.ceil(MASCOTS.length / columns) * tileHeight;
const tiles = MASCOTS.map((robot, index) => {
    const x = (index % columns) * tileWidth;
    const y = Math.floor(index / columns) * tileHeight;
    const svg = robotSvg(robot, {
        size: iconSize,
        idPrefix: `sheet-${slug(robot.name)}`,
        title: `${robot.name} robot`,
    }).replace('<svg ', `<svg x="${x + (tileWidth - iconSize) / 2}" y="${y + 8}" `);
    return `${svg}<text x="${x + tileWidth / 2}" y="${y + 222}" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="18" font-weight="600" text-anchor="middle">${escapeXml(robot.name)}</text>`;
}).join('\n');

const sheet = `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
<rect width="${width}" height="${height}" fill="#222327"/>
${tiles}
</svg>
`;

await writeFile(join(svgDir, 'sheet.svg'), sheet);
