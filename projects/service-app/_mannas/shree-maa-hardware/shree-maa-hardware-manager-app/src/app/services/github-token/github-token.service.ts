import { Injectable, computed, signal } from '@angular/core';

/** Where the token is kept on this device (never in source code). */
const TOKEN_KEY = 'smh-manager.github-token';

/**
 * Optional GitHub token for reading the data repo (⋮ menu → Token). The repo is public, so the app works without
 * one (60 API calls an hour per IP); with a token GitHub allows 5,000 an hour. Kept in this browser only.
 */
@Injectable({ providedIn: 'root' })
export class GithubTokenService {
  readonly token = signal(readToken());
  readonly hasToken = computed(() => this.token().length > 0);

  /** Saves the token; an empty one removes it. */
  setToken(token: string) {
    const value = token.trim();
    this.token.set(value);
    try {
      if (value) localStorage.setItem(TOKEN_KEY, value);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* storage blocked: the token only lives until the app closes */
    }
  }
}

function readToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
}
