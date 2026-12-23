# Fitfolio

[Open Fitfolio](https://erictlu.github.io/Fitfolio/)

Try the 16-piece demo, shuffle by occasion, lock a piece, or adjust layers for the weather. The sun, moon and tree control appearance separately.

## My closet

Choose **My closet** to create a local profile. Pick a name and a unique passphrase of at least 12 characters. Start empty or import a trusted Fitfolio wardrobe file during setup. Use **Add item** to add your own clothes. **Lock** returns to the demo. Reopen the same site in the same browser profile and unlock with your name and passphrase.

This is a local prototype. There is no cloud account, sync or recovery. Keep originals separately. Clearing site data, losing your passphrase or losing access to your browser can make a closet unrecoverable. A wardrobe import file is unencrypted. Do not commit it. Earlier browser uploads and bookmarks can be copied during setup. Old unencrypted records remain until explicitly removed. Under **Closet → Manage closet**, download an encrypted .ffbackup and test it by creating a differently named closet with the same passphrase and backup. Verify its contents before removing legacy copies or deleting a profile. Keep backups and passphrases separate. Locking signals other open tabs in this browser. Inactivity locks the closet at 15 minutes with a one-minute warning.

See [Privacy](privacy.html), [Accessibility](accessibility.html) and [Terms](terms.html). Demo images are AI-generated samples. Review trademark and image rights before marketing.

## Privacy and deployment

- Demo bookmarks and appearance preferences use local storage. Personal profiles use IndexedDB and Web Crypto with PBKDF2-SHA256, a random salt, 600,000 iterations and AES-GCM with a fresh IV per write. Anyone with access to an unlocked browser session can view its contents. Other apps served on the same origin share the browser security boundary. Use a dedicated origin before expanding to real accounts.
- Only the optional local weather feature contacts [Open-Meteo](https://open-meteo.com/). It sends coordinates rounded to one decimal place and refreshes while visible. Use manual temperature to avoid sharing coordinates.
- The Pages workflow publishes an explicit list of files. Run `node tests/check.cjs` before release. Dependencies in the workflow are pinned. Review update proposals and deployment logs. The current demo contains no backend, SMS service or database.
- Repository history is public. Removing a file from the current site does not erase prior versions.
- For a future hosted service, enforce owner-only access to database rows and private images, test isolation between accounts, apply quotas and rate limits, and keep administrative credentials server-side. The script-based frame guard is limited. On a host with header control, send Content-Security-Policy with frame-ancestors 'none', X-Frame-Options DENY, X-Content-Type-Options nosniff and Permissions-Policy restricting camera and microphone and limiting geolocation to self. Review owner MFA, branch protections, Pages deployment approvals and usage alerts in GitHub. Review hosting costs and abuse controls before enabling paid services.

## Local testing

Use a separate directory containing only the public files listed in the Pages workflow. Run `python3 -m http.server 4173 --bind 127.0.0.1` from that directory. No build step is required.

Icons are from Lucide. See Lucide-LICENSE.txt.
