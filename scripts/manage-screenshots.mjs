import { readdir, rename, mkdir } from 'node:fs/promises';
import path from 'node:path';

const BASE_DIR = '/media/joop/J/gh-pro/Netlify Unwrapped/netlify-unwrapped-docs/screenshots';
const APP_URL = 'http://localhost:3000';

async function listScreenshots() {
  const files = await readdir(BASE_DIR);
  console.log('Current screenshots:');
  for (const file of files.sort()) {
    console.log('  ', file);
  }
}

async function main() {
  await listScreenshots();
}

main().catch(console.error);