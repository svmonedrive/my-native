// Meta file of github-services: their interfaces, types, constants and helpers.
import { TOKEN_KEY } from '../stock/stock.config';

export interface ContentsResponse {
  sha: string;
  content: string;
}

/** Result of a file write: the file's new sha and the GitHub page of the commit (shows its diff). */
export interface PutResult {
  sha: string;
  commitUrl: string;
}

export interface RateLimit {
  limit: number;
  remaining: number;
  /** When the window resets. */
  resetAt: Date;
}

/** HTTP status of a failed request (undefined for other errors). */
export const statusOf = (e: unknown) => (e as { status?: number }).status;

/** Message for a failed GitHub write: a refused token gets a hint, anything else the given fallback. */
export function saveErrorMessage(e: unknown, fallback: string): string {
  return [401, 403, 404].includes(statusOf(e) ?? 0)
    ? 'GitHub refused the save: check the token (needs Contents: read and write on the data repo).'
    : fallback;
}

export function readToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
}

export function toBase64(text: string): string {
  let bin = '';
  new TextEncoder().encode(text).forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

export function fromBase64(b64: string): string {
  const bin = atob(b64.replace(/\n/g, ''));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}
