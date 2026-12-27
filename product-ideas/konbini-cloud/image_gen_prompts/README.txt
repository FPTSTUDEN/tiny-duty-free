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
- Check every image for extra hands, garbled lettering and color spill before picking.
- Check service claims against official docs. Neon has no documented branch merge, Netlify Deploy Previews need a Git repo, and only GitHub's ubuntu-slim runner is a container.

DESIGNING THE BOARD
- Show how the service works in a drawing, not only in text. Test: cover the words. Can you still guess what it does?
- On new boards, or ones the user asks to rework, add playful extras: a side character, a tiny comic strip, a running joke, a nod to another board. The sleeping grill on 15b is a good example.
- Each extra should explain the service or add to the character's story. If it does neither, leave it out.
- Match the expression to the character.
- Keep it readable at preview size, and keep service claims accurate.
- The "keep it out of the image" rules are only for generated art. The board can have as much as it needs, while it stays readable.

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
  cloudfront_corn_soup.txt                board 18
  cognito_face_pass_mask.txt              board 19
  step_functions_candy_kit.txt            board 20
  sqs_tissue_box.txt                      board 21
No prompt yet: boards 10, 10b, 11, 12, 13, 14
No prompt needed: boards 15, 16, 17 (drawn in SVG)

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
