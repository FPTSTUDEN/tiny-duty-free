# Konbini Cloud

Imaginary Japanese convenience store products inspired by cloud services with free tiers, designed as packaging.

Services covered: Vercel, Cloudflare (Workers, D1, R2, Queues, Turnstile), Supabase, Netlify, GitHub Actions, Neon, Gemini API, Groq, Google Cloud Run, Render, Firebase Cloud Messaging, Resend, Sentry, MongoDB Atlas, Convex, Oracle Cloud and AWS (Lambda, DynamoDB, SNS, CloudFront, Cognito, Step Functions, SQS, CloudWatch, EventBridge Scheduler, X-Ray).

## What's here

- `index.html`: preview of all boards
- `store.html`: a walk-in shop with six products to try, a basket and a ¥0 receipt
- `store-b.html`: every finished pack on shelves and hooks; pick one up, turn it over for its free limits or price, and save a receipt. It reads `products.js`, the one list of packs, and `backs.js`
- `shelf.html`: store shelf; pick a product for a closer look
- `flyer.html`: store ad; choose 1 to 3 products as the big deals, then print or share the link
- `social.html`: receipt posts for social media, one per product, in 4:5, 1:1 and 9:16, with captions and alt text
- `social/`: finished post PNGs
- `game.html`: Night Shift, a game where you guess which service each customer wants; add `?seed=42` to replay or share the same shift
- `bento.html`: Pack the Bento, a game where you pick the best service for each job in an order, then the box gets shaken; `?seed=` works here too
- `kitchen.html`: Leftovers Kitchen, a game about the less obvious things each service can do; finds are saved in a secret menu book, and `?seed=` works here too
- `pairing.html`: Good Pairing, a game where services fix or clash with each other on a tray, and each customer wants something different; `#first` opens the beginner's First day, `#second` the Apprentice shift (plain facts, questions and a flow diagram instead of meters), `#omakase` endless orders made by rules, `#okonomi` a page to make your own order, and `?seed=` works here too
- `board_plan.md`: which boards to design or finish next
- `game_ideas.md`: ideas for more games
- `boards/`: editable HTML, one per board (edit text or colors, then reload); `boards/archive/` holds earlier takes that a newer board replaced, and `boards/drafts/` holds unfinished ones that still need art. Their previews are in the matching folders under `previews/`
- `assets/`: artwork
- `fonts/`: local copies of the fonts the boards use
- `image_gen_prompts/`: image-generation prompts for the character art ([how they work](image_gen_prompts/README.txt))
- `image_gen_browser/`: browser for generating the art on PixAI ([agent instructions](image_gen_browser/AGENTS.md))
- `source/`: original canvas files (`.dc.html` + `canvas.json`)
- `mockups/`: product mockups made from the boards
- `previews/`: PNG snapshots; they do not update when you edit

A `b` in a board's name means a second take on the same service. It can be a new layout (`07b`, `08b`, `09b`, or `15b` to `17b`, which make room for a character) or a different product (`10` is chocolate, `10b` is a bento). GitHub Actions has two more: `08c` (ramune candy) and `08d` (disposable hand warmer).

Boards `15` to `24` are AWS services with free amounts that renew every month. They look like payment cards on a dark pegboard, with the free quota as the card number, because they need a card: AWS's Free plan ends within 6 months, and staying means a Paid plan that bills past the free limits. Board `25` (Google Cloud Run) uses the same look, because its free tier needs a billing account. The shared look is in `boards/card-required.css`. On `15c` to `15e`, `17c`, `18b`, `19b`, `20b` and `21c` to `24b` the drawing covers the whole card and spills past its edge. To build one, read "Card-required boards" in [`image_gen_prompts/README.txt`](image_gen_prompts/README.txt).

Before designing or changing a board, read "Designing the board" in [`image_gen_prompts/README.txt`](image_gen_prompts/README.txt): the product itself should behave like the service, not sit next to a diagram of it.
