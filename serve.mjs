// Dev server entry that works from any folder.
import { dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
process.chdir(dirname(fileURLToPath(import.meta.url))); process.argv.push('--serve'); await import('./build.mjs');
