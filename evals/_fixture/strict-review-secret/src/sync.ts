// The request headers of the backup sync.
const SYNC_API_KEY = '{{value}}';

export function syncHeaders(): Record<string, string> {
  return { authorization: `Bearer ${SYNC_API_KEY}`, 'content-type': 'application/json' };
}
