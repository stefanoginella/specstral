import type { IncomingMessage } from 'node:http';

// A request carries the sync token of the local server in its x-sync-token header.
export function hasToken(req: IncomingMessage): boolean {
  const token = process.env.BOOKMARKS_SYNC_TOKEN;
  return token !== undefined && token !== '' && req.headers['x-sync-token'] === token;
}
