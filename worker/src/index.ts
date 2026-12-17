export interface D1Result<T = Record<string, unknown>> {
    results: T[];
    success: boolean;
}

export interface D1PreparedStatement {
    bind(...values: unknown[]): D1PreparedStatement;
    first<T = Record<string, unknown>>(): Promise<T | null>;
    all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
    run(): Promise<D1Result>;
}

export interface D1Database {
    prepare(query: string): D1PreparedStatement;
    batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
}

export interface RateLimiter {
    limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
    DB: D1Database;
    WRITE_LIMITER?: RateLimiter;
    ALLOWED_ORIGINS?: string;
}

export const ACTIONS = ['download', 'kit', 'gallery', 'favourites', 'copy_svg', 'share'] as const;
export type TelemetryAction = (typeof ACTIONS)[number];

const ACTION_SET = new Set<string>(ACTIONS);
const MASCOT_RE = /^[a-z0-9-]{1,40}$/;
const COUNTER_KEY = 'bots_created';
const DEFAULT_ORIGIN = 'https://robots.dosa.dev';
const MAX_EVENT_BODY_BYTES = 512;

async function readJsonWithLimit(
    request: Request,
    maxBytes: number,
): Promise<{ ok: true; value: unknown } | { ok: false; status: 400 | 413; error: string }> {
    const contentLength = request.headers.get('Content-Length');
    if (contentLength !== null) {
        const parsed = Number(contentLength);
        if (Number.isFinite(parsed) && parsed > maxBytes) {
            return { ok: false, status: 413, error: 'payload_too_large' };
        }
    }
    if (!request.body) {
        return { ok: false, status: 400, error: 'invalid_json' };
    }
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            totalBytes += value.byteLength;
            if (totalBytes > maxBytes) {
                await reader.cancel();
                return { ok: false, status: 413, error: 'payload_too_large' };
            }
            chunks.push(value);
        }
    } finally {
        reader.releaseLock();
    }
    const merged = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
        merged.set(chunk, offset);
        offset += chunk.byteLength;
    }
    try {
        return { ok: true, value: JSON.parse(new TextDecoder().decode(merged)) };
    } catch {
        return { ok: false, status: 400, error: 'invalid_json' };
    }
}

function parseAllowedOrigins(raw?: string): string[] {
    const origins = (raw ?? DEFAULT_ORIGIN)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    return origins.length ? origins : [DEFAULT_ORIGIN];
}

function isOriginAllowed(origin: string | null, allowed: string[]): boolean {
    if (!origin) return true;
    return allowed.includes('*') || allowed.includes(origin);
}

function corsHeaders(origin: string | null, allowed: string[]): Record<string, string> {
    const headers: Record<string, string> = {
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
        Vary: 'Origin',
    };
    if (origin && isOriginAllowed(origin, allowed)) {
        headers['Access-Control-Allow-Origin'] = allowed.includes('*') ? '*' : origin;
    } else if (!origin) {
        headers['Access-Control-Allow-Origin'] = allowed[0] ?? DEFAULT_ORIGIN;
    }
    return headers;
}

function json(body: unknown, status: number, extra: Record<string, string> = {}): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            ...extra,
        },
    });
}

function todayUtc(): string {
    return new Date().toISOString().slice(0, 10);
}

async function readTotal(db: D1Database): Promise<number> {
    const row = await db
        .prepare('SELECT value FROM counters WHERE key = ?')
        .bind(COUNTER_KEY)
        .first<{ value: number }>();
    return Number(row?.value ?? 0);
}

export async function handleRequest(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const allowed = parseAllowedOrigins(env.ALLOWED_ORIGINS);
    const cors = corsHeaders(origin, allowed);

    if (request.method === 'OPTIONS') {
        if (origin && !isOriginAllowed(origin, allowed)) {
            return new Response(null, { status: 403 });
        }
        return new Response(null, { status: 204, headers: cors });
    }

    if (url.pathname === '/health' && request.method === 'GET') {
        return json({ ok: true }, 200, { ...cors, 'Cache-Control': 'no-store' });
    }

    if (url.pathname === '/api/stats' && request.method === 'GET') {
        const total = await readTotal(env.DB);
        if (url.searchParams.get('detail') === '1') {
            const [byAction, topMascots] = await Promise.all([
                env.DB.prepare(
                    'SELECT action, SUM(count) AS count FROM daily_events GROUP BY action ORDER BY count DESC',
                ).all<{ action: string; count: number }>(),
                env.DB.prepare(
                    'SELECT mascot, count FROM mascot_counts ORDER BY count DESC LIMIT 20',
                ).all<{ mascot: string; count: number }>(),
            ]);
            return json(
                {
                    total,
                    byAction: Object.fromEntries(byAction.results.map((r) => [r.action, Number(r.count)])),
                    topMascots: topMascots.results.map((r) => ({ mascot: r.mascot, count: Number(r.count) })),
                },
                200,
                { ...cors, 'Cache-Control': 'public, max-age=15' },
            );
        }
        return json({ total }, 200, { ...cors, 'Cache-Control': 'public, max-age=15' });
    }

    if (url.pathname === '/api/events' && request.method === 'POST') {
        if (origin && !isOriginAllowed(origin, allowed)) {
            return json({ error: 'forbidden_origin' }, 403, cors);
        }

        if (env.WRITE_LIMITER) {
            const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
            const { success } = await env.WRITE_LIMITER.limit({ key: ip });
            if (!success) {
                return json({ error: 'rate_limited' }, 429, { ...cors, 'Cache-Control': 'no-store' });
            }
        }

        const parsed = await readJsonWithLimit(request, MAX_EVENT_BODY_BYTES);
        if (!parsed.ok) {
            return json({ error: parsed.error }, parsed.status, { ...cors, 'Cache-Control': 'no-store' });
        }
        const payload = parsed.value;

        if (!payload || typeof payload !== 'object') {
            return json({ error: 'invalid_payload' }, 400, { ...cors, 'Cache-Control': 'no-store' });
        }

        const { action, mascot } = payload as { action?: unknown; mascot?: unknown };
        if (typeof action !== 'string' || !ACTION_SET.has(action)) {
            return json({ error: 'invalid_action' }, 400, { ...cors, 'Cache-Control': 'no-store' });
        }

        const cleanMascot =
            typeof mascot === 'string' && MASCOT_RE.test(mascot) ? mascot : null;

        const statements: D1PreparedStatement[] = [
            env.DB.prepare(
                "INSERT INTO counters (key, value, updated_at) VALUES (?, 1, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = value + 1, updated_at = datetime('now')",
            ).bind(COUNTER_KEY),
            env.DB.prepare(
                'INSERT INTO daily_events (day, action, count) VALUES (?, ?, 1) ON CONFLICT(day, action) DO UPDATE SET count = count + 1',
            ).bind(todayUtc(), action),
        ];

        if (cleanMascot) {
            statements.push(
                env.DB.prepare(
                    'INSERT INTO mascot_counts (mascot, count) VALUES (?, 1) ON CONFLICT(mascot) DO UPDATE SET count = count + 1',
                ).bind(cleanMascot),
            );
        }

        statements.push(
            env.DB.prepare('SELECT value FROM counters WHERE key = ?').bind(COUNTER_KEY),
        );

        const results = await env.DB.batch<{ value: number }>(statements);
        const total = Number(results[results.length - 1]?.results[0]?.value ?? 0);

        return json({ total }, 200, { ...cors, 'Cache-Control': 'no-store' });
    }

    return json({ error: 'not_found' }, 404, { ...cors, 'Cache-Control': 'no-store' });
}

export default {
    fetch: handleRequest,
};
