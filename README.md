# Untitled Downloader

A mobile-friendly web interface based on [edideaur/untitled-dl](https://github.com/edideaur/untitled-dl), licensed under GPL-3.0. It can list a project's tracks, preview audio, download tracks individually, or package them into a ZIP.

## Deploy
This project uses Vite + React and Cloudflare Pages Functions.
- Build command: `npm run build`
- Build output directory: `dist`
- Install command: `npm install`

The `functions/api` folder must be deployed with Cloudflare Pages (not GitHub Pages), because the API proxy endpoints run as Pages Functions.

## Use
Paste a project URL from `https://untitled.stream/library/project/...`. Only download audio you own or have permission to save. The app does not bypass login restrictions or DRM.

## Credits and license
Based on [edideaur/untitled-dl](https://github.com/edideaur/untitled-dl). Original project is GPL-3.0; see [LICENSE.md](LICENSE.md).