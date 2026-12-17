export type TelemetryAction = 'download' | 'kit' | 'gallery' | 'favourites' | 'copy_svg' | 'share';

export interface TelemetryOptions {
    endpoint?: string;
    fetchImpl?: typeof fetch;
    cooldownMs?: number;
    now?: () => number;
    onTotal?: (total: number) => void;
}

const DEFAULT_ENDPOINT = 'https://robots-api.dosa.dev';
const DEFAULT_COOLDOWN_MS = 5000;
const numberFormat = new Intl.NumberFormat('en-US');

export function resolveTelemetryEndpoint(): string {
    const configured = import.meta.env?.VITE_TELEMETRY_URL;
    if (typeof configured === 'string') return configured.trim().replace(/\/+$/, '');
    return DEFAULT_ENDPOINT;
}

export function formatBotsCount(total: number): string {
    return numberFormat.format(Math.max(0, Math.floor(total)));
}

export function formatBotsLabel(total: number): string {
    return total === 1 ? 'bot created' : 'bots created';
}

export function createTelemetry(options: TelemetryOptions = {}) {
    const endpoint = (options.endpoint ?? resolveTelemetryEndpoint()).replace(/\/+$/, '');
    const fetchImpl = options.fetchImpl ?? ((...args: Parameters<typeof fetch>) => fetch(...args));
    const cooldownMs = options.cooldownMs ?? DEFAULT_COOLDOWN_MS;
    const now = options.now ?? Date.now;
    const recent = new Map<string, number>();
    let currentTotal: number | null = null;

    function publish(total: number) {
        if (!Number.isFinite(total) || total < 0) return;
        const clean = Math.floor(total);
        if (currentTotal !== null && clean < currentTotal) return;
        currentTotal = clean;
        options.onTotal?.(clean);
    }

    async function load(): Promise<number | null> {
        if (!endpoint) return null;
        try {
            const response = await fetchImpl(`${endpoint}/api/stats`, {
                method: 'GET',
                headers: { Accept: 'application/json' },
            });
            if (!response.ok) return null;
            const data = (await response.json()) as { total?: unknown };
            if (typeof data.total === 'number' && Number.isFinite(data.total) && data.total >= 0) {
                publish(data.total);
                return Math.floor(data.total);
            }
        } catch {
            // Telemetry is best-effort and must never disrupt the studio.
        }
        return null;
    }

    async function track(action: TelemetryAction, mascot?: string): Promise<number | null> {
        if (!endpoint) return null;
        const key = `${action}:${mascot ?? ''}`;
        const timestamp = now();
        const previous = recent.get(key);
        if (previous !== undefined && timestamp - previous < cooldownMs) {
            return currentTotal;
        }
        recent.set(key, timestamp);

        try {
            const response = await fetchImpl(`${endpoint}/api/events`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(mascot ? { action, mascot } : { action }),
                keepalive: true,
            });
            if (!response.ok) return currentTotal;
            const data = (await response.json()) as { total?: unknown };
            if (typeof data.total === 'number' && Number.isFinite(data.total) && data.total >= 0) {
                publish(data.total);
                return Math.floor(data.total);
            }
        } catch {
            // Telemetry is best-effort and must never disrupt the studio.
        }
        return currentTotal;
    }

    return {
        load,
        track,
        total: () => currentTotal,
    };
}
