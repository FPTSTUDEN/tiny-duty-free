KONBINI CLOUD — ANIME PRODUCT ILLUSTRATION PROMPTS

This folder contains standalone image-generation prompts.

DESIGN PHILOSOPHY
- Make each illustration look like it belongs on a real Japanese consumer product, with a character who has a personality and a little story of their own.
- The cloud-service reference should be clever and recognizable, but the artwork should remain attractive even to someone who knows nothing about cloud computing.
- Let the concept choose the lead: a character, a mascot, or the props themselves. Pose, props, personality or sheer motion can carry the cloud-service metaphor.
- Prefer specific, recognizable props. Abstract effects (energy trails, digital fragments, speed lines) are welcome when they express the idea, such as instant startup.
- Preserve the requested aspect ratio and readability at small printed sizes.

LESSONS FROM PAST ROUNDS
- Show what the service does, not just a mood. "Cute person holding product" felt unrelated until the board tied it to running tests.
- For personal projects, show something she made. Desks, laptops, photos and notebooks came out looking like a journal.
- Ask for a plain flat background in a color missing from the subject: green for most, blue for green subjects, magenta for mint or yellow ones. Magenta spills into skin and pale hair, so avoid it when you can.
- Keep effects out of the image. Draw steam, streaks, badges and speech bubbles on the board as SVG or HTML layers.
- Do not rely on the generated image for exact logic. One object turning into another came out as two objects, and a guard stood in the wrong place. Draw the logic on the board as a small SVG scene, with labels only as captions.
- Describe only what should be in the picture, not where it will be used. "Stands out on a bright yellow package" put a yellow box full of garbled text in all four images.
- A friendly seller holding the product does not explain the service. Ask what the service does that a normal shop cannot, and make that the joke: the soup auntie only became a CDN once the same auntie stood in every city.
- A nice picture with a good joke can still miss the service. Boards 31 to 33 went back to drafts because a sack of candy, a hotpot and a potted plant did not say "half a GB of records with different fields", "backend functions for everyone" and "an Arm virtual machine". Say the service in one plain sentence first, then check that the product alone shows every part of it.
- People do not have to be one cheerful young person from the waist up. Give each board in a group a different job, age, distance and number: 31b has a big face behind a magnifying glass, 32b a thumb and a crowd from behind, 33b one tiny coach. The shop's inventor hides in the 32b crowd.
- A database board has to show asking, not only storing. 31b looked like a drive until its records sat in a numbered grid and a query found one of them.
- Check every image for extra hands, garbled lettering and color spill before picking.
- Check service claims against official docs. Neon has no documented branch merge, Netlify Deploy Previews need a Git repo, and only GitHub's ubuntu-slim runner is a container.

DESIGNING THE BOARD
The best boards are not a picture with explanations around it. The product itself behaves like the service. Work in this order.

1. Find the collision. Pair one true thing about the service with one small human moment everybody knows. Skip the first obvious pun and try at least three ideas.
   - 05 Workers: starts almost instantly + being groggy in the morning = an energy drink where you are already running.
   - 04 Vercel: a free hobby plan + being proud of something nobody asked for = chocolate to go with a midnight project.
   - 08b GitHub Actions: tests before deploy + a cook who tastes before serving = ramen that is ready when the build is.
   - 09b Neon: databases that sleep and branch + an ice pop you snap in two = one half naps, the other wakes up.
   - Name the one thing the service is known for first. The product has to show that at a glance; the joke comes second. If it takes a caption to see "fast" or "versatile", pick another product.
   - Moments people have lived through beat clever food puns: pushing every button on a multi-color pen, shouting a quiz answer early.

2. Let the product do the explaining. Turn a physical part of the food or its package into the diagram. On 08b the noodles are the pipeline. On 04 the chocolate squares are the commit graph. On 09b the branch line grows into the ice pop's frame. If the diagram could move to another product unchanged, it is not finished.
   - Give the character a job in it. On 20b he is step 3 of the workflow. On 19b she has just walked through the doors.
   - Look for a limit the product already has. A sheet mask dries out like a sign-in token expires. Pairs like that explain the small print and are often the best joke on the board.

3. Commit to one big move. Something should stop a person walking past the shelf: a giant 0ms, a title hung like a shop curtain, a whole board shaped like an ice pop. Pick the layout for this idea. Do not start from the last board and swap the words.
   - A character in a portrait frame beside a panel is the overused layout. For the boldest ideas, let the cut-out character stand on the package itself and tangle with the product, like the runner on 05, or shape the frame as the product, like the ice pop on 09b. Mix in framed boards too; if every board breaks out, none of them stands out.

4. Write like the product believes it. Copy stays inside the world and is still true of the service: "rewind before it melts" for restore, "build turned red? Have another cup", "nobody asked. I made it anyway." Flavors, warnings, instructions and serving sizes are all places for a joke.

5. Hide something for the second look: a side character with its own problem, a running joke, a nod to another board. It should add to the story, like the sleeping grill on 15b.

Before calling it done:
- Cover the words. Can you still guess what the service does?
- Swap in a rival service. If the board still works, the idea is too general.
- Would someone who knows nothing about cloud want to buy it?
- Is it readable at preview size, with every claim checked and the character's expression right for the joke?

These are ways to find an idea, not a checklist to fill. Break one when the board is better for it, but keep the claims true. Do not rework finished boards unless the user asks. The "keep it out of the image" rules are only for generated art; the board can have as much as it needs, while it stays readable.

CARD-REQUIRED BOARDS
Use this look only for services that need a payment card, such as AWS. Check that on the official site first. Link boards/card-required.css and copy the structure of board 15e.
- A payment card hangs on a dark pegboard: .board is the pegboard, .card sits 20px inside it, .hole is the hook.
- .stripe: the black magnetic stripe, with the yellow 要カード ("card required") badge and one line on when it starts to bill.
- .cardrow: gold .chip plus the main free amount as the raised card number (.num), with its unit.
- .meta: smaller limits on the left. "有効期限 ずっと / VALID THRU: ALWAYS" on the right, only if the free amount does not expire.
- Everything between the stripe and the number belongs to the idea. Pick colors for the product; the card does not have a house color.
- For bold boards, put the drawing in .art, on top of .card, so it can fill the card and spill onto the pegboard. Let one or two things cross the edge, never the 要カード badge or the billing line. Put backgrounds inside .card so they stay clipped.

PROMPT WRITING
Say "cute young adult anime woman" or "man" in the first sentence, then describe the eyes, face and hair. When "anime" was only in the ART STYLE line, the character came out looking like a Western comic (the first soup auntie and the first candy set).

PROMPT TEMPLATE
A guide, not a requirement:
  TITLE — CHARACTER OR CONCEPT
  Aspect ratio
  Scene: who, what they are doing, key props
  Palette
  ART STYLE
  Composition: isolated, readable at small print size
  Do not include: text, logos, watermark, anything else to avoid

PROMPTS AND BOARDS
Replaced boards are in boards/archive: 07, 08, 09, 13, 14, 15, 15c, 15d, 16, 17, 18, 19, 20, 21, 21b, 22, 24.
Unfinished boards are in boards/drafts: 08c, 10, 10b, 11, 12, 31, 32, 33. Render them with the folder, such as "node render-board.cjs drafts/08c-one-job-robo".
  vercel_personal_project_chocolate.txt   boards 01, 04
  vercel_personal_project_it_works.txt    board 04 (alternate take)
  vercel_personal_project_building.txt    board 04 (alternate take)
  workers_energy_drink.txt                boards 02, 05
  supabase_bento.txt                      boards 03, 06
  supabase_bento_frog_bouncer.txt         board 06 (alternate take)
  netlify_drop_onigiri.txt                boards 07, 07b
  netlify_drop_onigiri_transform.txt      boards 07, 07b (alternate take)
  github_actions_ramen.txt                boards 08, 08b
  github_actions_ramen_taste_test.txt     boards 08, 08b (alternate take)
  github_actions_robot.txt                board 08c
  github_actions_hand_warmer.txt          board 08d
  neon_scale_to_zero_soda_ice.txt         boards 09, 09b
  neon_twin_soda_ice.txt                  boards 09, 09b (alternate take)
  lambda_lamb_skewer.txt                  board 15b
  dynamodb_key_tin.txt                    board 16b
  sns_party_popper.txt                    board 17b
  cloudfront_corn_soup.txt                boards 18, 18b
  cognito_face_pass_mask.txt              boards 19, 19b
  step_functions_candy_kit.txt            boards 20, 20b
  sqs_tissue_box.txt                      board 21
  sqs_leave_it_gummy.txt                  board 21c
  cloudwatch_not_looking.txt              board 22b
  xray_fish_doctor.txt                    board 24b
  gemini_push_all_pen.txt                 board 13b
  gemini_everything_parfait.txt           board 13b (alternate take)
  groq_buzzer_jelly.txt                   board 14b
  groq_sonic_sushi.txt                    board 14b (alternate take)
  cloud_run_heat_it_up.txt                board 25
  render_one_minute_server.txt            board 26
  firebase_shoulder_tap.txt               board 27
  resend_letter_senbei.txt                board 28
  sentry_found_it_plaster.txt             board 29
  sentry_tiny_nurse.txt                   board 29b
  turnstile_no_pick_chocolate.txt         board 30
  mongodb_stuff_it_in_candy.txt           board 31 (draft)
  convex_everyones_hotpot.txt             board 32 (draft)
  oracle_root_access_plant.txt            board 33 (draft)
  mongodb_parts_collector.txt             board 31b
  oracle_gym_coach.txt                    board 33b
  glacier_waiting_caveman.txt             board 36 (placeholder on the board, not generated yet)
  ec2_sleeping_singer.txt                 board 34c (placeholder on the board, not generated yet)
  rds_pickle_grandma.txt                  board 35c (placeholder on the board, not generated yet)
  konbini_cloud_inventor_tiny_shop.txt    dev-bio.html (LoRAs: messy art style 0.8, rough 0.7)
  konbini_cloud_inventor.txt              dev-bio.html (first take, not used)
No prompt yet: boards 10, 10b, 11, 12
No prompt needed: boards 11b, 15, 15d, 15e (reuses the 15b art), 16, 17, 22, 23, 23b, 24, 32b (drawn in SVG)
Prompt not written yet: board 21b

ALTERNATE ART STYLES
Each prompt already has an ART STYLE. To try a different look, replace that paragraph with the one below. Do not use both at once.

Vercel chocolate — cozy scrapbook:
ART STYLE: Japanese stationery-inspired anime illustration, colored-pencil linework over soft gouache color, visible paper grain, sticker-like white outlines around each handmade creation, gentle uneven edges, warm handmade scrapbook charm.

Workers energy drink — explosive sports manga:
ART STYLE: Dynamic Japanese sports-manga cover illustration, bold brush-ink outlines with varied line weight, high-contrast cel shading, halftone shadows, radial speed lines, slightly offset orange and navy print colors, explosive energy-drink advertising impact.

Supabase bento — gentle picture book:
ART STYLE: Japanese picture-book illustration, transparent watercolor washes, fine soft-brown linework, delicate rice and fried-food textures, rounded simple frog shapes, quiet airy highlights, calm naptime mood.

Netlify onigiri — bright pop sticker:
ART STYLE: Flat Japanese pop illustration, thick clean outlines, simple geometric shapes, limited mint, white and soft yellow color blocks, minimal two-tone shading, bold die-cut sticker silhouette, playful snack-mascot energy.

GitHub Actions ramen — Showa retro poster:
ART STYLE: Showa-era Japanese food-poster illustration with a modern anime face, warm slightly faded print inks, visible halftone dots, sturdy brush outlines, painterly glossy broth and noodles, nostalgic instant-ramen advertising charm.

Neon soda ice — 1980s city pop:
ART STYLE: 1980s Japanese city-pop anime illustration, sleek airbrushed gradients, crisp fine outlines, glassy reflections and star-shaped highlights on the ice, cool cyan-violet rim light, subtle analog print grain, effortless late-night summer mood.

The prompts are plain-text files so they can be copied and edited independently.
