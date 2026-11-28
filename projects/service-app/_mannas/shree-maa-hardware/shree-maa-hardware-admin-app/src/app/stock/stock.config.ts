/** The stock list lives in the GitHub data repo as one JSON array of StockItem. */
export const STOCK_REPO = 'svmonedrive/mannas-one-app-data';
export const STOCK_BRANCH = 'main';
export const STOCK_PATH = 'shree-maa-hardware/stock.json';
export const STOCK_API_URL = `https://api.github.com/repos/${STOCK_REPO}/contents/${STOCK_PATH}`;
/** localStorage key of the GitHub token (entered in the app, never stored in source code). */
export const TOKEN_KEY = 'smh-admin.github-token';
