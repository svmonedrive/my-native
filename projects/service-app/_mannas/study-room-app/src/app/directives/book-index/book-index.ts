export interface BookIndexPayload {
  /** Path of the book's index .md file inside the app's public folder, relative to the base href (e.g. `index.md`). */
  path: string;
}

export interface BookChapter {
  number: number;
  name: string;
  page: number;
}
