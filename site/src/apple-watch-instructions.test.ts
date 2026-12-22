import { expect, test } from 'bun:test';
import { readFile } from 'node:fs/promises';

async function page(): Promise<string> {
    return readFile(new URL('../index.html', import.meta.url), 'utf8');
}

test('Apple Watch guide explains image face setup', async () => {
    const html = await page();
    expect(html).toContain('<summary>Install on Apple Watch</summary>');
    expect(html).toContain('Download <strong>Apple Watch images</strong>');
    expect(html).toContain('Open the PNG in Photos');
    expect(html).toContain('Tap Share, then Create Watch Face');
    expect(html).toContain('Choose the Photos face');
});

test('Apple Watch guide explains the motion conversion boundary', async () => {
    const html = await page();
    expect(html).toContain('Download <strong>Apple Watch motion</strong>');
    expect(html).toContain('Convert it to a Live Photo');
    expect(html).toContain('Make Live Photo from Video');
    expect(html).toContain('Open the Live Photo in Photos');
    expect(html).toContain('does not loop continuously');
});
