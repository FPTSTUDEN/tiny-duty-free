# Good Pairing: source

`crowd.html` is the page and `sim.js` is the simulation. Edit those, never `../pairing-next.html`, then run `node pack.cjs` to rebuild it.

The other `.cjs` files are tests. They need Playwright with Chromium (set `CHROME` to use another Chromium). By default they open `crowd.html`; set `PG` to a page's file URL to test that page instead. `links.cjs` always needs `PG`.
