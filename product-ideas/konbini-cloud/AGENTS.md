# Konbini Cloud: agent instructions

Rules for the whole project. Before using PixAI or the scripts in `image_gen_browser/`, also read [`image_gen_browser/AGENTS.md`](image_gen_browser/AGENTS.md). Its credit and login rules always apply.

## Commits

- Commit only when the user asks. Never push unless the user asks for that too.
- Commit only your own files, by path. Leave files another agent changed until the user says it is finished.

## Boards

- Finished boards are in `boards/`, unfinished ones in `boards/drafts/`, and ones a newer board replaced in `boards/archive/`. Previews use the same folders under `previews/`. Move boards; don't delete them.
- Packs on sale are listed once, in `products.js`; the whole shop and the gallery read it. A finished board needs a line there and a back in `backs.js`. Then run `node check_products.cjs`, which scans `boards/` for anything missing.
- Read `board_plan.md` before starting a board, and update it when one is done.
- Check every free amount on the service's official site before printing it. Name the model or plan a number belongs to.

## Files several agents edit

`README.md`, `index.html`, `board_plan.md`, `image_gen_prompts/README.txt` and `image_gen_prompts/image_map.md` are shared.

- Run `git diff` on a shared file before editing it. If it has uncommitted changes you didn't make, hold your edit and tell the user what you want to add.
- Don't commit, revert or rewrite another agent's lines. Once the user says that agent is finished, commit its changes first, then make yours.

## Using subagents

Only start one when the user asks. It is worth it when the task is large or repetitive, can be fully described up front, and is easy to check.

| Task | Who |
|---|---|
| Checking service claims in official docs | Smaller model or a web-fetch agent |
| Box and packet mockups, boards copied from an approved example | Sonnet |
| One-command jobs: cut-outs, previews | Do it directly |
| Ideas, prompts, picking images, Japanese copy | Main conversation |
| PixAI, or anything that spends credits | Main conversation only |

A subagent has not seen the conversation, so its brief needs:

1. The project path, an existing script to follow and a finished image to match.
2. The exact files to create, and an instruction to change nothing else.
3. What must stay true, such as sharp text and no stretching or cropping.
4. Limits: no git changes, no port 9333, no stopping other processes, and no running `browser.cjs`, `generate.cjs` or `page.cjs`. Mockup scripts may still load `playwright()` from `browser.cjs`.
5. An instruction to view its own output, fix visible problems and report remaining flaws.

Then look at the image and read the script yourself before showing the user. Examples: Sonnet made `mockup-packet.cjs` and `mockup-box.cjs` this way, each from an earlier mockup script.
