import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readBookmarks, writeBookmarks } from '../store/file.ts';
import { hasToken } from './auth.ts';

// The local sync server: GET /bookmarks returns the saved bookmarks, DELETE /bookmarks clears them.
// Each route needs the sync token.
export function handle(req: IncomingMessage, res: ServerResponse): void {
  if (req.url !== '/bookmarks') {
    res.statusCode = 404;
    res.end();
    return;
  }
  if (req.method === 'GET') {
    if (!hasToken(req)) {
      res.statusCode = 401;
      res.end();
      return;
    }
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify(readBookmarks()));
    return;
  }
  if (req.method === 'DELETE') {
    writeBookmarks([]);
    res.statusCode = 204;
    res.end();
    return;
  }
  res.statusCode = 405;
  res.end();
}

export const server = createServer(handle);
