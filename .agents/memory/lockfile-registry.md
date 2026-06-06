---
name: Lockfile registry contamination
description: Replit rewrites npm lockfile resolved URLs to its internal proxy; how to detect and fix this for external portability.
---

Replit's npm proxy intercepts ALL `npm install` calls and rewrites `"resolved"` URLs in package-lock.json from `https://registry.npmjs.org/` to `http://package-firewall.replit.local/npm/`. This happens even when `--registry=https://registry.npmjs.org/` is passed on the command line.

**Why this is a problem:** Any developer cloning the repo and running `npm ci` (or `npm install`) will get DNS errors because `package-firewall.replit.local` is not resolvable outside Replit.

**Fix:**
1. Add `.npmrc` files in every package directory containing `registry=https://registry.npmjs.org/` (committed to git — this is safe, it just pins the public registry).
2. After ANY `npm install` inside Replit, run: `sed -i 's|http://package-firewall.replit.local/npm/|https://registry.npmjs.org/|g' package-lock.json` (and repeat for each sub-package lockfile).
3. Verify with: `grep -c "package-firewall.replit.local" **/package-lock.json` — must return 0 for all.

**How to apply:** After every session that adds new npm packages, check and fix ALL lockfiles before finishing. Do not skip this — the contamination silently breaks every external clone.
