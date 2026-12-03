/**
 * Namespaced, JSON-encoded localStorage that never throws
 * (private mode / blocked storage just falls back to defaults).
 * Keys are stored as `mg:<namespace>:<key>`.
 */
export function createStore(namespace) {
  const full = (key) => `mg:${namespace}:${key}`;
  return {
    get(key, fallback = null) {
      try {
        const raw = localStorage.getItem(full(key));
        return raw == null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(full(key), JSON.stringify(value));
      } catch {}
    },
    remove(key) {
      try {
        localStorage.removeItem(full(key));
      } catch {}
    },
  };
}
