// The application is prebuilt. Bind its static SEO documents to this deployment.
import { readFile, readdir, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';

const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const origin = new URL(process.env.SITE_ORIGIN || (domain ? 'https://' + domain : 'http://localhost')).origin;
const original = 'https://phrase-studio.myvideogamedata.chatgpt.site';
const preview = process.env.VERCEL_ENV === 'preview';
async function configure(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await configure(path);
    else if (/\.html$|^sitemap\.xml$|^robots\.txt$/.test(entry.name)) {
      let contents = (await readFile(path, 'utf8')).replaceAll(original, origin);
      if (preview) {
        contents = contents.replace('name="robots" content="index, follow"', 'name="robots" content="noindex, follow"');
        if (entry.name === 'robots.txt') contents = 'User-agent: *\nDisallow: /\n';
      }
      await writeFile(path, contents);
    }
  }
}
await configure('dist');
// Leave the host's 404.html fallback in charge of unmatched paths.
await rm('dist/404', { recursive: true, force: true });
if (process.env.GA4_MEASUREMENT_ID) {
  if (!/^G-[A-Z0-9]+$/.test(process.env.GA4_MEASUREMENT_ID)) throw Error('Invalid GA4 measurement ID');
  await writeFile('dist/metrics-config.json', JSON.stringify({measurementId: process.env.GA4_MEASUREMENT_ID}));
}
