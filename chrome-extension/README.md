# Untitled Downloader – Chrome extension (early test)

## Install on Windows 11
1. Download this repository as a ZIP and extract it.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode**.
4. Choose **Load unpacked** and select the `chrome-extension` folder.
5. Open an Untitled.stream project, reload the page, then click the extension icon.

## Current prototype
This first test version only detects audio URLs already exposed to the page (audio/video elements, links, and loaded network resources) and offers individual downloads. It does not bypass login, access controls, or DRM. ZIP packaging and verified MP3 conversion are not implemented yet; those depend on confirming the audio URLs and formats used by the site.

Only use it for projects and audio you own or are authorized to download.