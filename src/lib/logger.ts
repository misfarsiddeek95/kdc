const SENSITIVE = /token|secret|password|authorization|cookie|email|phone|first|last|name|notes|message/i;

function redact(value: unknown, depth = 0): unknown {
  if (depth > 4 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, SENSITIVE.test(k) ? '[redacted]' : redact(v, depth + 1)]));
}

type Level = 'info' | 'warn' | 'error';
function log(level: Level, event: string, data: Record<string, unknown> = {}) {
  const line = JSON.stringify({ level, event, time: new Date().toISOString(), ...(redact(data) as object) });
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.info(line);
}

export const logger = {
  info: (e: string, d?: Record<string, unknown>) => log('info', e, d),
  warn: (e: string, d?: Record<string, unknown>) => log('warn', e, d),
  error: (e: string, d?: Record<string, unknown>) => log('error', e, d),
};
