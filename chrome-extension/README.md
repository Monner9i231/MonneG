# Untitled track list – Chrome extension v0.3.1

This experimental branch displays the track list of the open Untitled project, its titles and original filenames when included in page metadata. It copies a text list to the clipboard. No Cloudflare server is needed. It reports counts and parser status, not session credentials or private audio addresses.

## Install on Windows 11

1. Download this branch as a ZIP and extract it to a new folder.
2. Open chrome://extensions and enable Developer mode.
3. Choose Load unpacked and select this branch's chrome-extension folder.
4. Open an Untitled project, reload the project page with Ctrl+R, and open the extension.
5. Confirm the popup says Version 0.3.1. Use Scan igen to rescan.

## Scope and testing

The previous implementation is preserved on main. This branch does not request or download private playback URLs. Use the site's own download/export controls for files you are authorized to save.

Verified before committing with synthetic fixtures: 117 entries, escaped titles with braces, original filenames, metadata supplied in JSON scripts, empty and malformed project data, no media URLs returned, popup syntax, manifest version. Live Untitled project data and browser installation are not yet verified.

## Local ZIP (0.3.1)
Open **Saml lokale filer i ZIP**, select already saved files, optionally edit filenames, and save a ZIP. It uses stored ZIP32, with UTF-8 and duplicate-name handling. No audio is fetched or converted. Archives must be smaller than 4 GB.
