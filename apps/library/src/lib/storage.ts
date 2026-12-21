/** Bộ nhớ trình duyệt có thể bị chặn, nên mọi lần đọc và ghi đều được bọc try/catch. */
export function read<T>(area: 'localStorage' | 'sessionStorage', key: string, fallback: T): T {
  try {
    const value = window[area].getItem(key);
    return value === null ? fallback : JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function write(area: 'localStorage' | 'sessionStorage', key: string, value: unknown) {
  try {
    window[area].setItem(key, JSON.stringify(value));
  } catch { /* Lựa chọn vẫn có hiệu lực trong phiên này. */ }
}
