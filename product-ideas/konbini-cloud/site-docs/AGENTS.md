# Don't edit this repo

Everything here is a built copy. The next publish replaces it, so changes made here are lost.

**The source is in [tiny-duty-free](https://github.com/FPTSTUDEN/tiny-duty-free/tree/main/product-ideas/konbini-cloud)**, in `product-ideas/konbini-cloud/`. Read the `AGENTS.md` there first.

| Here | Source |
|---|---|
| `index.html` (the lane) | `store-c.html` |
| `gallery.html` | `index.html` |
| `*.webp` | the `.png` with the same name |
| `*.md`, `lane.webp` | `site-docs/` |
| everything else | the same path |

## Publishing

1. Clone this repo and delete everything in the clone except `.git`.
2. In the source folder, run `python publish.py <clone>`. It needs Pillow and the local `fonts/` folder, which is not in git.
3. Serve the clone locally. Check that no pictures are missing and no links are broken.
4. Commit and push to `main`. GitHub Pages updates a minute or so later.

Publish only when the owner asks.
