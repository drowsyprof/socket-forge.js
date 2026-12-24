#!/usr/bin/env node
// Puts the built library in the example frontend's folder, where the browser finds it, and says how to open it.
import { cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const folder = fileURLToPath(new URL('../examples/frontend/', import.meta.url));
rmSync(`${folder}socket-forge`, { recursive: true, force: true });
cpSync(fileURLToPath(new URL('../dist', import.meta.url)), `${folder}socket-forge`, { recursive: true });
console.log(`Ready. In Socket Forge's config.json, set\n\n  "frontend": ${JSON.stringify(folder.replaceAll('\\', '/').replace(/\/$/, ''))}\n\nthen start it and open the address it prints.`);
