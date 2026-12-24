import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitepress';

// The API reference's sidebar, written by TypeDoc (npm run docs:api).
const sidebarFile = fileURLToPath(new URL('../api/typedoc-sidebar.json', import.meta.url));
const apiSidebar = existsSync(sidebarFile) ? JSON.parse(readFileSync(sidebarFile, 'utf8')) : [];

const guide = [
  { text: 'What this is', link: '/guide/' },
  { text: 'Getting started', link: '/guide/getting-started' },
  { text: 'Lobbies', link: '/guide/lobbies' },
  { text: 'Playing', link: '/guide/playing' },
  { text: 'Drafts and tournaments', link: '/guide/drafts' },
  { text: 'Saved games', link: '/guide/saved-games' },
  { text: 'Peer to peer', link: '/guide/peer-to-peer' },
  { text: 'Extensions', link: '/guide/extensions' },
  { text: 'Everything else', link: '/guide/requests' },
  { text: 'Errors', link: '/guide/errors' },
  { text: 'API reference', link: '/api/' },
];

export default defineConfig({
  title: 'socket-forge.js',
  description: 'Connect to Socket Forge from JavaScript and TypeScript.',
  cleanUrls: true,
  themeConfig: {
    nav: [
      { text: 'Guide', link: '/guide/' },
      { text: 'API reference', link: '/api/' },
    ],
    sidebar: {
      '/guide/': guide,
      '/api/': [{ text: 'API reference', link: '/api/' }, ...apiSidebar],
    },
    search: { provider: 'local' },
    outline: { level: [2, 3] },
  },
});
