# Board plan

What to design next. Check every free amount on the official site again before printing it on a board; the ones here were seen on 2026-12-28.

## Done recently

- 13b Gemini API: 全部押しペン, a multi-color pen where every slider goes down at once.
- 14b Groq API: 早押しゼリー, the answer lands before the question ends.
- 25 Google Cloud Run: 温めますか？, a microwave that takes any container, and as many microwaves as the queue needs. Card look, because the free tier needs a billing account.
- 26 Render: お湯だけサーバー, just-add-water soup whose server is a waiter who was asleep.
- 27 Firebase Cloud Messaging: とんとん通知, a toy hand that taps your shoulder from far away.
- 28 Resend: とどくせんべい, a letter baked into a cracker and thrown to the inbox.
- 29 Sentry: ここでしょ？, a plaster that already has the file and line on it.
- 30 Cloudflare Turnstile: 選ばないチョコ, a CAPTCHA grid of chocolates with nothing to select.
- 31b, 32b, 33b (Akihabara electronics): MongoDB ジャンク袋, numbered pouches of parts with different fields, and a query that finds one; Convex みんなのリモコン, a remote whose buttons are functions and change every TV at once; Oracle 腕つきパソコン, a PC whose two arms (Arm cores) lift twelve 1 GB plates, card look.
- 25b and 27b (2026-12-29, replacing 25 and 27, now in the archive): second takes with the same art but the person small and no yellow circle, so the service is the main picture: a wall of microwaves, an arm crossing sea and mountains. No extra credits.
- 26b and 20c (2026-12-29, replacing 26 and 20b, now in the archive): Render, code poured into a giant cup with servers floating in it, and a noodle-style stamp for the one-minute wake-up; Step Functions, a candy machine that is the workflow. Both reuse the art with the person small.
- 29b (2026-12-29, replacing 29, now in the archive): Sentry, a wall of code whose line 42 has popped out, and a small nurse pushing it back under a plaster.
- 13b and 21c: the yellow circle became a five-color ribbon and a giant gummy. Avoid one big person with a yellow circle behind on new boards; about 13 boards had it.
- 11b (2026-12-29, replacing the 11 oden draft, now in the archive): R2 出口無料ロッカー, station lockers full of files that walk out through a ¥0 gate. Card look. Checked that day: 10 GB Standard storage, about 1M writes and 10M reads a month; egress is always free, but reads past the free amount are billed. Cloudflare's pages disagree on the card: the pricing page says none is needed, the changelog and landing page ask for payment details.
- 13d, 14d, 16d (2026-12-30, replacing the b and c versions, now in the archive): the service is the main picture and the person is small. Gemini, five real inputs piped into one pen; Groq, a wall of exactly 1,000 tiles that is one second of tokens and draws Mt. Fuji; DynamoDB, a wall of keyed tins holding app records. Checked 2026-12-29: DynamoDB 25 GB, 25 WCU and 25 RCU per Region; GPT-OSS 20B listed at 1,000 tokens a second; Gemini 3.8 Flash takes text, image, video, audio and PDF.
- 34c, 35c, 36, 37 (2027-01-02, AWS, the first packs that are not free): EC2, a karaoke house where every room is its own sealed box with its own meter, like virtual machines sharing one host, and one sleeper in the party room; RDS, a rice-bran pickle box someone else looks after, one vegetable per cell in named columns and numbered rows; S3 Glacier Deep Archive, mammoth meat in a bargain freezer, 1 TB for about $1 a month; Rekognition, a cat that scores 61% rice ball. Paid look: a 有料 badge and what starts the charges, never ¥0. The rest is drawn in SVG; facts checked that day on Amazon's pages. The people on 34c, 35c and 36 are generated (2,200 credits a set). In drafts: 34 (kitchen left on: joked about billing, not what EC2 does), 34b (rental servers) and 35b (octopus), which showed the tech too directly. On sale in `store-b.html` with their prices; the shop and the gallery read `products.js`.

Except for 11b, 25b and 33b, none of these free tiers needs a payment card, so no credit-card look. Convex's need for a card is unconfirmed, so 32b makes no claim. Spare ideas with prompts written: the everything parfait (`gemini_everything_parfait.txt`) and the conveyor sushi (`groq_sonic_sushi.txt`).

## Next

| Order | Category | Service | Free amount | Product idea |
|---|---|---|---|---|
| 1 | Cache | Upstash Redis | 500K commands a month, about 250 MB | Hot snack case by the till: ready now, thrown out when its timer ends |
| 2 | Feature flags | PostHog | 1M flag requests a month, no card | Mystery-flavor gum; 10% of packs get the new flavor |
| 3 | Search | Algolia | 10K searches a month, 50K records | Furikake: type "sal" and salmon jumps out |

Check whether the others need a card before choosing the look. Skipped: Deno Deploy, whose site says it shuts down in April 2027.

Maybe later, free amounts not checked: images (Cloudinary), content (Sanity).

## Drafts to finish

- 10 or 10b for D1: pick one, archive the other
- 12 Queues dango
- 08c GitHub Actions ramune robot
- 28b Resend: a giant letter cracker with a small carrier. The user kept 28 on the shelf and moved this one here.
- 31, 32 and 33 (2026-12-29): the user likes the art but the boards do not clearly say what the service is. The art may be reused later, here or for another service. A new take has to show:
  - 31 MongoDB Atlas (`stuff-it-in-champion.png`): half a GB of records that can each have different fields. 512 MB, no card.
  - 32 Convex (`everyones-hotpot-friend.png`, `everyones-hotpot-shrimp.png`): backend functions whose results update for everyone. 1M calls a month, 0.5 GB; its pricing page does not say whether sign-up needs a card.
  - 33 Oracle Cloud (`root-access-gardener.png`): an Arm virtual machine of your own. 2 cores and 12 GB in total; may be reclaimed when idle for 7 days; most new users need a card for an ID check, so card look.
  - Newer takes that show this: 31b, 32b and 33b.

## Waiting on something

- Not found on the official pages (2026-12-29): Groq's free plan and card terms (14d), Gemini's data-use exception for the EEA, UK and Switzerland (13d).
- 18b: `assets/soup-auntie-v2.png` is ready, but the user wants to hold it.
- Not confirmed yet: SNS free amounts (17b, 17c), CloudFront 1 TB and 10M requests (18b), whether the SQS free tier covers FIFO (21b, archived).

## Store ideas for later

- Shopping cart you drag packs into (user's idea, 2026-12-30), for `store-b.html`. The cart looks at what is inside and suggests a stack: what the parts make together, what is missing, and which kind of pack would fill the gap. Keep the current buttons too, for phones and keyboards.
  - Name the shape in plain words first, then the proper term. Examples: "a site that remembers things" (stateful: website or server + database), "a site that remembers nothing" (stateless), "small parts that pass each other notes" (event-driven or microservices: serverless + queue or notifications), "one big box" (monolith: one server + database).
  - Work from the 17 kinds in `KINDS`, not from brands, so any database fits the database slot.
  - Check each suggested pairing against official docs before printing it.

## Candidates for later boards

Noted 2026-12-30. The user wants some AWS boards first, and those do not have to be always free. Free plans and card terms below are not checked unless listed under "Next".

- Not AWS, chosen to fill needs that are empty in `store-b.html` when "I forgot my card" is on, or to add a new kind:
  - Cache: Upstash Redis, hot snack case with timers (also in "Next")
  - Search: Algolia, furikake, type "sal" and salmon jumps out (also in "Next")
  - Feature flags: PostHog, mystery-flavor gum, 10% of packs get the new flavor (also in "Next")
  - Sign-in: Clerk, a hand stamp every door accepts
  - Queue or workflow: Inngest, or finish the Cloudflare Queues dango draft (12)
  - Photo storage: Cloudinary, a purikura booth that resizes you
- AWS ideas, for the user to pick from. Already done: Lambda, DynamoDB, SNS, CloudFront, Cognito, Step Functions, SQS, CloudWatch, EventBridge Scheduler, X-Ray. The facts below were read on Amazon's own pages on 2026-12-30, and none of these services is on its maintenance or sunset lists (single features of some are). Read the page again before printing a number.
  - First four suggested (done as 34c, 35c, 36 and 37, with new ideas for EC2 and RDS):
    - EC2, server: a rental kitchen with a running meter. Billed for each second it runs, one minute minimum, "even if the instance remains idle". Not billed for use while stopped, but its disk still costs.
    - RDS, managed SQL database: a guard dog you put to bed that gets up by itself. Stop it, and after seven days in a row RDS starts it again. Storage is charged while it is stopped.
    - S3 Glacier Deep Archive, archive storage: mammoth meat, order today and thaw it within 12 hours. Charged for at least 180 days, even if you delete sooner.
    - Rekognition, image recognition: a candy that says what is in your photo, with how sure it is ("onigiri, 98%").
  - More:
    - S3, file storage: charged by how much you keep. R2 already fills this kind.
    - Polly, text to speech: a parrot cookie. Standard voices $4 per 1M characters, neural $16.
    - Secrets Manager, passwords for apps (new kind): a diary with a lock. $0.40 a secret a month; a deleted one normally waits at least seven days before it is gone.
    - SES, email: a practice postbox. New accounts can mail only verified addresses, 200 a day, until AWS approves them.
    - API Gateway, front door for an app (new kind): a ticket machine that sends each order to the right counter.
    - Fargate, containers without a server to run: a bento box that brings its own kitchen. Per second, one minute minimum.
    - Route 53, web addresses (new kind): a town map. $0.50 a zone a month for the first 25; delete it within 12 hours and the zone is not charged.
    - Translate: a sandwich that says the same thing in every language. $15 per 1M characters.
    - Bedrock, AI models: a drinks bar with many models on tap. Charged by token.
    - KMS, encryption keys: a key cabinet with rent. $1 a key a month.
  - New AWS accounts: $100 in credits, up to $100 more; the free plan ends after 6 months or when the credits run out.
- A pack that is not always free needs its own look. Do not print ¥0 or "VALID THRU: ALWAYS"; show what starts the charges. `store-b.html` can show a price: give the service `price` instead of `amount` in `products.js`. `store.html` still assumes everything is free.
