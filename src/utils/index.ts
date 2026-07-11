import crypto from 'crypto';

export function generateId(): string {
  return crypto.randomUUID();
}

export function generateRequestId(): string {
  return `req_${crypto.randomBytes(16).toString('hex')}`;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 3) + '...';
}

export function safeJsonParse<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function maskSensitive(value: string, visibleChars = 4): string {
  if (value.length <= visibleChars) return value;
  return value.slice(0, visibleChars) + '*'.repeat(value.length - visibleChars);
}
