# Ring

Ten illustrated posters for ten NoCopyrightSounds songs. Each one hides the NCS circle as a real object in a small scene.
Unofficial fan project, not connected to NCS or the artists. It contains no music, lyrics or logos.

Open `index.html` in a browser; there is no build step. Each poster is also a page of its own in `posters/`.

| Page | What it shows |
|---|---|
| `index.html` | the ten current posters, `posters/<song>-2.html` |
| `round-2.html` | before and after for every song, with the reasoning |
| `mix/sky-high-edit.html` | Sky High as a 15-second moving edit, with a borrowed Konbini Cloud character and a plain practice beat |
| `mix/mortals-edit.html` | Mortals as a 16-second moving edit in black, white and red, also with a borrowed character |
| `mix/on-and-on-edit.html` | On & On as a 16-second moving edit: an old desktop where the windows become the ring, with borrowed characters |
| `round-1.html` | the first ten, `posters/<song>.html`, made from the titles alone |

What listeners say, with sources, is in `research.md`.

## Add a picture

1. Generate it from `prompts/<song>-2.txt` and cut out the background. Keep the whole canvas; don't trim it.
2. Save it as `assets/<song>-2.png`, for example `assets/sky-high-2.png`. It replaces the simple figure the next time the page loads.
3. To move or resize it, edit the values at the top of `posters/<song>-2.html`. The poster is 800 units wide and 1200 tall.

| Variable | Meaning |
|---|---|
| `--pic-x`, `--pic-y` | top left corner of the picture |
| `--pic-w`, `--pic-h` | size of the box the picture fits into, never stretched |
| `--pic-turn` | rotation, such as `-4deg` |

The first round works the same way without the `-2`. Until a picture exists, the browser console shows a "file not found" line for it. That is expected.

Every poster keeps its background, ring, character, front details and lettering in separate `.layer` elements. `posters/poster.js` draws the rings. They stand still when the system asks for reduced motion.

## Credits

Checked on 1 January 2027 through search results for the pages below, because ncs.io itself could not be opened.

| Song | Artist | Source |
|---|---|---|
| Fade | Alan Walker | Not on NCS today. The NCS release (19 Nov 2014) was taken down in 2021, so this links the [NCS artist page](https://ncs.io/artist/alan-walker). Title checked on [Wikipedia](https://en.wikipedia.org/wiki/Fade_(Alan_Walker_instrumental)) |
| Sky High | Elektronomia | [ncs.io/skyhigh](https://ncs.io/skyhigh) |
| Candyland | Tobu | No NCS track page found. The title is named on [Tobu's NCS page](https://ncs.io/artist/tobu); a [fan wiki](https://nocopyrightsounds.fandom.com/wiki/Tobu) says the release was taken down |
| On & On | Cartoon, Jéja feat. Daniel Levi | [ncs.io/onandon](https://ncs.io/onandon). NCS now credits Jéja as well, so the poster does too |
| Invincible | DEAF KEV | [NCS artist page](https://ncs.io/artist/103/deaf-kev), download link [ncs.io/invincible](https://ncs.io/invincible) |
| My Heart | Different Heaven & EH!DE | [ncs.io/myheart](https://ncs.io/myheart) |
| Heroes Tonight | Janji feat. Johnning | [ncs.io/ht](https://ncs.io/ht) |
| Fearless pt. II | Lost Sky feat. Chris Linton | [ncs.io/fearless2](https://ncs.io/fearless2). NCS writes "Pt. II", "pt. II" and "pt.II" in different places |
| Mortals | Warriyo feat. Laura Brehm | [ncs.io/mortals](https://ncs.io/mortals) |
| Royalty | Egzod & Maestro Chives ft. Neoni | [ncs.io/royalty](https://ncs.io/royalty). NCS lists Egzod, Maestro Chives and Neoni; "ft. Neoni" is from the official video title |

Fonts: see `fonts/OFL.txt`.
