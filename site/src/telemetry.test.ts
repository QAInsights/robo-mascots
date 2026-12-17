import { describe, expect, test } from 'bun:test';
import { createTelemetry, formatBotsCount, formatBotsLabel } from './telemetry.ts';

describe('site telemetry client', () => {
    test('formats counts and singular/plural labels', () => {
        expect(formatBotsCount(1)).toBe('1');
        expect(formatBotsCount(1240)).toBe('1,240');
        expect(formatBotsLabel(1)).toBe('bot created');
        expect(formatBotsLabel(0)).toBe('bots created');
        expect(formatBotsLabel(1240)).toBe('bots created');
    });

    test('loads initial total and updates after tracking an event', async () => {
        const totals: number[] = [];
        const calls: Array<{ url: string; method?: string; body?: string }> = [];
        let serverTotal = 41;

        const telemetry = createTelemetry({
            endpoint: 'https://robots-api.dosa.dev',
            onTotal: (t) => totals.push(t),
            fetchImpl: (async (input: RequestInfo | URL, init?: RequestInit) => {
                const url = String(input);
                calls.push({ url, method: init?.method, body: typeof init?.body === 'string' ? init.body : undefined });
                if (init?.method === 'POST') serverTotal += 1;
                return new Response(JSON.stringify({ total: serverTotal }), {
                    status: 200,
                    headers: { 'Content-Type': 'application/json' },
                });
            }) as typeof fetch,
        });

        expect(await telemetry.load()).toBe(41);
        expect(await telemetry.track('download', 'volt')).toBe(42);
        expect(totals).toEqual([41, 42]);
        expect(calls).toEqual([
            { url: 'https://robots-api.dosa.dev/api/stats', method: 'GET', body: undefined },
            {
                url: 'https://robots-api.dosa.dev/api/events',
                method: 'POST',
                body: JSON.stringify({ action: 'download', mascot: 'volt' }),
            },
        ]);
    });

    test('deduplicates rapid identical events within cooldown window', async () => {
        let clock = 1000;
        let posts = 0;

        const telemetry = createTelemetry({
            endpoint: 'https://robots-api.dosa.dev',
            cooldownMs: 5000,
            now: () => clock,
            fetchImpl: (async () => {
                posts += 1;
                return new Response(JSON.stringify({ total: posts }), { status: 200 });
            }) as typeof fetch,
        });

        await telemetry.track('copy_svg', 'volt');
        clock += 1000;
        await telemetry.track('copy_svg', 'volt');
        expect(posts).toBe(1);

        // Different action for same mascot is allowed immediately
        await telemetry.track('download', 'volt');
        expect(posts).toBe(2);

        // Same action after cooldown expires is allowed again
        clock += 5000;
        await telemetry.track('copy_svg', 'volt');
        expect(posts).toBe(3);
    });

    test('fails silently when endpoint is unreachable', async () => {
        const totals: number[] = [];
        const telemetry = createTelemetry({
            endpoint: 'https://robots-api.dosa.dev',
            onTotal: (t) => totals.push(t),
            fetchImpl: (async () => {
                throw new Error('offline');
            }) as typeof fetch,
        });

        expect(await telemetry.load()).toBeNull();
        expect(await telemetry.track('download', 'volt')).toBeNull();
        expect(totals).toEqual([]);
    });
});
