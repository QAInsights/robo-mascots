import { Database } from 'bun:sqlite';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'bun:test';
import {
    handleRequest,
    type D1Database,
    type D1PreparedStatement,
    type D1Result,
    type Env,
} from './index.ts';

const MIGRATION_SQL = readFileSync(
    join(import.meta.dir, '..', 'migrations', '0001_init.sql'),
    'utf8',
);

function createTestDb(): D1Database {
    const sqlite = new Database(':memory:');
    sqlite.exec(MIGRATION_SQL);

    function prepare(query: string): D1PreparedStatement {
        let params: unknown[] = [];
        const statement: D1PreparedStatement = {
            bind(...values: unknown[]) {
                params = values;
                return statement;
            },
            async first<T = Record<string, unknown>>() {
                const row = sqlite.query(query).get(...(params as [])) as T | null;
                return row ?? null;
            },
            async all<T = Record<string, unknown>>() {
                const results = sqlite.query(query).all(...(params as [])) as T[];
                return { results, success: true };
            },
            async run() {
                sqlite.query(query).run(...(params as []));
                return { results: [], success: true };
            },
        };
        return statement;
    }

    return {
        prepare,
        async batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
            const results: D1Result<T>[] = [];
            for (const stmt of statements) {
                results.push(await stmt.all<T>());
            }
            return results;
        },
    };
}

function makeEnv(overrides: Partial<Env> = {}): Env {
    return {
        DB: createTestDb(),
        ALLOWED_ORIGINS: 'https://robots.dosa.dev',
        ...overrides,
    };
}

describe('robo-mascots telemetry worker', () => {
    test('health endpoint returns ok', async () => {
        const res = await handleRequest(new Request('https://robots-api.dosa.dev/health'), makeEnv());
        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ ok: true });
    });

    test('GET /api/stats starts at 0 and increments after POST /api/events', async () => {
        const env = makeEnv();

        const initial = await handleRequest(
            new Request('https://robots-api.dosa.dev/api/stats', {
                headers: { Origin: 'https://robots.dosa.dev' },
            }),
            env,
        );
        expect(initial.status).toBe(200);
        expect(initial.headers.get('Access-Control-Allow-Origin')).toBe('https://robots.dosa.dev');
        expect(await initial.json()).toEqual({ total: 0 });

        const post1 = await handleRequest(
            new Request('https://robots-api.dosa.dev/api/events', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Origin: 'https://robots.dosa.dev',
                },
                body: JSON.stringify({ action: 'download', mascot: 'volt' }),
            }),
            env,
        );
        expect(post1.status).toBe(200);
        expect(await post1.json()).toEqual({ total: 1 });

        const post2 = await handleRequest(
            new Request('https://robots-api.dosa.dev/api/events', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Origin: 'https://robots.dosa.dev',
                },
                body: JSON.stringify({ action: 'copy_svg', mascot: 'volt' }),
            }),
            env,
        );
        expect(post2.status).toBe(200);
        expect(await post2.json()).toEqual({ total: 2 });

        const detail = await handleRequest(
            new Request('https://robots-api.dosa.dev/api/stats?detail=1'),
            env,
        );
        expect(detail.status).toBe(200);
        expect(await detail.json()).toEqual({
            total: 2,
            byAction: { download: 1, copy_svg: 1 },
            topMascots: [{ mascot: 'volt', count: 2 }],
        });
    });

    test('rejects invalid action and disallowed origin', async () => {
        const env = makeEnv();

        const badOrigin = await handleRequest(
            new Request('https://robots-api.dosa.dev/api/events', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Origin: 'https://evil.example',
                },
                body: JSON.stringify({ action: 'download' }),
            }),
            env,
        );
        expect(badOrigin.status).toBe(403);

        const badAction = await handleRequest(
            new Request('https://robots-api.dosa.dev/api/events', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Origin: 'https://robots.dosa.dev',
                },
                body: JSON.stringify({ action: 'spam' }),
            }),
            env,
        );
        expect(badAction.status).toBe(400);

        const oversized = await handleRequest(
            new Request('https://robots-api.dosa.dev/api/events', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Origin: 'https://robots.dosa.dev',
                },
                body: JSON.stringify({ action: 'download', mascot: 'a'.repeat(1024) }),
            }),
            env,
        );
        expect(oversized.status).toBe(413);
    });

    test('enforces rate limiter when configured', async () => {
        let calls = 0;
        const env = makeEnv({
            WRITE_LIMITER: {
                async limit() {
                    calls += 1;
                    return { success: calls <= 1 };
                },
            },
        });

        const first = await handleRequest(
            new Request('https://robots-api.dosa.dev/api/events', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Origin: 'https://robots.dosa.dev',
                    'CF-Connecting-IP': '203.0.113.10',
                },
                body: JSON.stringify({ action: 'share', mascot: 'blip' }),
            }),
            env,
        );
        expect(first.status).toBe(200);

        const second = await handleRequest(
            new Request('https://robots-api.dosa.dev/api/events', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Origin: 'https://robots.dosa.dev',
                    'CF-Connecting-IP': '203.0.113.10',
                },
                body: JSON.stringify({ action: 'share', mascot: 'blip' }),
            }),
            env,
        );
        expect(second.status).toBe(429);
    });

    test('handles CORS preflight OPTIONS', async () => {
        const env = makeEnv();
        const ok = await handleRequest(
            new Request('https://robots-api.dosa.dev/api/events', {
                method: 'OPTIONS',
                headers: { Origin: 'https://robots.dosa.dev' },
            }),
            env,
        );
        expect(ok.status).toBe(204);
        expect(ok.headers.get('Access-Control-Allow-Origin')).toBe('https://robots.dosa.dev');

        const denied = await handleRequest(
            new Request('https://robots-api.dosa.dev/api/events', {
                method: 'OPTIONS',
                headers: { Origin: 'https://other.example' },
            }),
            env,
        );
        expect(denied.status).toBe(403);
    });
});
