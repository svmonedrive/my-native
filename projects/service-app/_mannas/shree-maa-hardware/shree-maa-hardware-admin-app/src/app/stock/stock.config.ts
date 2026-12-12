/** Stock lives in the GitHub data repo as lot files: one JSON file per lot ({ info, itemList }). */
export const STOCK_REPO = 'svmonedrive/mannas-one-app-data';
export const STOCK_BRANCH = 'main';
/** Folder of this shop's files in the data repo. */
export const DATA_DIR = 'shree-maa-hardware';
export const LOT_DIR = `${DATA_DIR}/lots`;
/** Item pictures; items/0_item-index.json holds each one's path relative to DATA_DIR (`images/<id>.jpg`). */
export const IMAGE_DIR = 'images';
/** Contents API url of a file under DATA_DIR. */
export const dataApiUrl = (path: string) => `https://api.github.com/repos/${STOCK_REPO}/contents/${DATA_DIR}/${path}`;
/** Contents API url of an item's own file, items/<id>.json. */
export const itemFileApiUrl = (itemId: string) => dataApiUrl(`items/${encodeURIComponent(itemId)}.json`);
/** Public url of a file under DATA_DIR (for <img>); the repo is public, so no token is needed. */
export const dataRawUrl = (path: string) => `https://raw.githubusercontent.com/${STOCK_REPO}/${STOCK_BRANCH}/${DATA_DIR}/${path}`;
/** The index file (lot-index.json) is an array of { fileName, info }, one per lot file. */
export const LOT_INDEX_NAME = 'lot-index';
export const lotApiUrl = (fileName: string) =>
  `https://api.github.com/repos/${STOCK_REPO}/contents/${LOT_DIR}/${encodeURIComponent(fileName)}.json`;
/** localStorage key of the GitHub token (entered in the app, never stored in source code). */
export const TOKEN_KEY = 'smh-admin.github-token';
