/** Stock lives in the GitHub data repo as lot files: one JSON file per lot ({ info, itemList }). */
export const STOCK_REPO = 'svmonedrive/mannas-one-app-data';
export const STOCK_BRANCH = 'main';
export const LOT_DIR = 'shree-maa-hardware/lots';
/** The index file (lot-index.json) is an array of { fileName, info }, one per lot file. */
export const LOT_INDEX_NAME = 'lot-index';
export const lotApiUrl = (fileName: string) =>
  `https://api.github.com/repos/${STOCK_REPO}/contents/${LOT_DIR}/${encodeURIComponent(fileName)}.json`;
/** localStorage key of the GitHub token (entered in the app, never stored in source code). */
export const TOKEN_KEY = 'smh-admin.github-token';
