# Game ideas

Follow-ups to `game.html` (Night Shift, guess the service). In these the player picks the best service for a purpose. Inspired by [AWS Card Clash](https://aws.amazon.com/training/digital/aws-card-clash/?sec=ft), where players take turns placing service cards into the gaps in an architecture diagram.

## 1. お弁当づめ / Pack the Bento (built: `bento.html`)

- A customer orders an app. Each compartment of their bento is a job it needs done; fill them from a hand of product cards.
- Close the lid and the box gets shaken by a surprise, such as a crowd or a crashed job. Good choices stay put, bad ones spill, and the spill shows why.
- Best fit 3, works 1, wrong 0, with one line explaining why. Some orders add a rule, like "no payment card".
- Example: "Ticket sales for my band. Everyone orders at once." Lambda takes orders, SQS holds the rush, DynamoDB remembers them, SNS tells the fans. With SNS in the SQS compartment, orders fly out because nothing holds them.

## 2. 向かいの店 / The Shop Across the Street

- You and a rival shop each play one card for the same customer. The better fit wins the sale.
- Closest to Card Clash and quick to play, but judges only one service at a time.
- Could become a second mode of Pack the Bento.

## 3. 開店から閉店まで / Open to Close

- One app grows from 10 users to a million. Swap services as they hit their free limits.
- Teaches free tiers best, but depends on many exact limits that can change, so they would need regular checking.

## Services are more than their advertised job

Pack the Bento has one best answer per job. These takes reward creative uses instead. The uses below are from memory: check each in the official docs before building.

### 4. 残りものキッチン / Leftovers Kitchen (built: `kitchen.html`)

- The fridge holds only 3 services, but the customer needs 5 jobs done. Each service has several "recipes" (uses), so one can cover more than one job.
- Example: with Lambda, DynamoDB and SQS, DynamoDB can remember orders, stop a seat being sold twice (conditional writes) and forget old sessions (TTL). SQS can hold the rush and delay a reminder.
- Any combination that works is accepted. Bonus for using fewer services, and for finding unusual recipes, which are collected in a 裏メニュー (secret menu) book.

### 5. 好みの味 / To Taste

- No right answers, only trade-offs: cost, effort, speed. The same box is judged by different customers, such as a student with ¥0 and a shop that can't go down.

### 6. 無茶ぶり定食 / The Impossible Order

- You are dealt an odd service for the job and must make it work by choosing the right tricks. Then you see what it cost you, and whether anyone would really do it.

## Services affect each other

Leftovers Kitchen shows that a service has many uses, but still matches them to jobs one at a time. Here the combination matters, and every strength has a catch.

### 7. 食べ合わせ / Good Pairing (built: `pairing.html`)

- *Tabeawase* is the idea that some foods go well together and others clash. Each service is a dish with good and bad keywords, such as **Absorbs spikes** or **Duplicates** (the same message may be delivered twice).
- Dishes change each other on the tray. SQS brings Duplicates, and any database that checks **Unique IDs** cancels it. D1 runs one query at a time, and a queue in front fixes that.
- Keywords are plain-text rules, not made-up stats. They move four small meters (Scale, Reliability, Speed, Simplicity; 0 to 3 pips), and every change shows its reason. The pips are the game's own scale.
- Each customer wants different things, so the best tray for one is wrong for another. Several trays can work, and the result shows what yours gave up. This absorbs idea 5.
- Three modes. **First day** shows each cause happening. **Apprentice** says only how each dish works ("Runs one query at a time") and asks questions, so players work out the effect. **Full shift** has the keywords and meters.
- Apprentice draws the tray as a flow diagram. Shapes show roles, solid lines mean users wait, and dashed lines mean later. Every arrow is a claim about the real services, so `wire()` only draws links that exist. A missing part shows as **?**, and only after a miss.
- Wording uses the real terms (compute, queue, cold start, retries), each with a short plain explanation. The food is only the look.

### 8. おまかせ / お好み, the order maker (built: `pairing.html#omakase` and `#okonomi`)

- Every order is something to do plus conditions: "**take** orders and **notify** fans, *when everyone arrives at once*, *without selling a seat twice*". So orders can be made from rules instead of written by hand.
- Each wish is one rule that reads the whole tray, with its own question as the hint. Only the short phrases are written for each story (cake shop, ticket site and so on).
- An order counts as a good puzzle when at least two different trays work, and every wish turns away a tray that passes all the others. The game tries every menu of five and keeps the good ones, about 240 orders from 12 stories.
- Two settings, to see which is more fun. **おまかせ** (the game picks): endless, two wishes at first, then three; `?seed=` shares a run. **お好み** (you pick): build an order from wishes and watch how many trays survive. "Answer right away" with "try again after a crash" leaves none, which is a lesson too.
- The handmade Apprentice customers stay first, because their order teaches step by step. They are also the test: the rules must agree with every handmade answer.
- Menus that would need a doubtful link, such as Supabase reading a queue, are never dealt.
- When the honest answer is "it depends", that service stays off the menu.

## What confused a player (2026-12-28)

### Full shift: the result explains one mistake in ten places (not fixed yet)

Example: Cake orders, with DynamoDB on the tray. All it had to say was "She wants monthly totals. DynamoDB is bad at those. Swap it for D1."

- The request is a riddle: "I add everything up monthly" secretly means "SQL queries". **Fix:** short wishes as in Apprentice, with the nice-to-have marked as a bonus.
- A full Scale meter looks like success, but she never asked for Scale. **Fix:** show only the meters this customer cares about, with the sums behind a tap.
- The checklist and the meters both decide the result, and nothing says which one failed. **Fix:** the player's own tray as the flow diagram, one ✗ and one sentence.
- The "perfect tray" is a different answer, not a repair. **Fix:** one swap, "DynamoDB → D1".
- There is no second try. **Fix:** one more try, for fewer points.
- Keep: which trays work, all 10 services, and balancing the bonus wish. It should feel like Apprentice getting harder, not like a new system.

### おまかせ: "Never sends a reminder twice" (fixed)

The player looked for SQS, because "twice" sounds like a queue's job. The repeat came from Scheduler, and the database is what remembers.

- **The wish names the cause:** "Only one reminder, even if the timer fires twice". Queue wishes say "even if a message repeats". The handmade plant shop in Apprentice now says it the same way.
- **A promised message needs SNS.** "Reminds players" used to pass with nothing that sends.
- **The same wishes don't come back within five orders**, even with another customer.
- **Every story has wishes it can't do without** (`CORE` in the code, ★ in お好み). A travel app always has to save something about the trip.

In 500 shifts of 8 orders, 821 faults became 0: 609 orders missed what the story is about, 177 promised a message without SNS, and 35 repeated a puzzle.

Seeds to open as `pairing.html?seed=N#omakase`. The rules changed, so every seed deals different orders than before.

| Seed | Order | Before | Now |
|---|---|---|---|
| 269826 | 1 | Club: reminds every Friday + never twice; won without SNS | Club: keep the list + tell everyone when a game is cancelled |
| 269826 | 2 | Cake shop: the same puzzle again | Cake shop: sends the menu every Monday (needs SNS) + cakes sold in May |
| 34 | 1 | Plant shop: starts every Sunday + never twice; won without SNS | Plant shop: reminds every Sunday (needs SNS) + remembers what it sent |
| 10 | 1 | Travel app: undo + never twice; won without saving the trip | Travel app: money spent in June + tell the group |
| 6 | 2 | Cake shop: never twice + tell fans; won without saving an order | Cake shop: past orders + try again |
| 385 | 2 | Festival map: the same puzzle again | Festival map: whole town loads it + notify everyone |

Good first orders for showing one fix: **92** or **145** (timer fires twice), **43** or **48** (club reminder with SNS), **198** (message repeats), **11** or **22** (trip is saved).

Still open: orders with "even if the timer fires twice" now come only from the plant shop, and only as two-wish orders.

## Playtest and next steps (2026-12-29)

An AI played all five modes from screenshots, as someone who has built a simple website. It knows these services, so real beginners would need more tries. It couldn't judge animation or feel.

| Mode | Fun | Clear | What decided it |
|---|---|---|---|
| First day | 4 | 4.5 | Two photo prints came out, and it understood why |
| Apprentice | 4 | 3.5 | The **?** box showed what was missing |
| おまかせ | 3.5 | 3.5 | Good orders, but no goal or streak |
| Full shift | 2.5 | 2 | It filled meters instead of thinking |
| お好み | 2.5 | 2.5 | "463 trays" meant nothing; making an impossible order was fun |

- **Steps beat wish lists.** Clients tell what people do and see, never what the system does. A failed tray stops the story at the step that broke.
- **The failure feedback was the best part:** no popup, the fact that caused it glows, and nothing names the missing service.
- **Stats** are only things the game can count (services, wait, payment card). They never decide who passes, and show only where two trays differ.

Fixed: 要カード is explained in English, hints ask about what actually went wrong, "Not sure" is never marked as better, and DynamoDB stays out of "find every video of…" orders.

Still open:

- Full shift has no exit button, no second try, and a green tick under "What was missing".
- "Cold start", "container" and "NoSQL" are never explained.
- First day ends without pointing to Apprentice.
- お好み's grey wishes say why only when clicked.

### Services to add

Each service is one row of abilities in `SVC`, and rules ask for abilities, never names. A new service also needs card art, two facts and a place in the diagram.

- **Vercel** (compute, page cache and timer in one): on Hobby the timer runs at most once a day, at any point in its hour, may be missed or fire twice, and isn't retried.
- **Netlify** (forms without code, background jobs): jobs stop at 15 minutes and are retried twice. A form collects answers but probably can't stop two people taking one seat (check).
- **Workers** stays the quick, light specialist. It has its own timer too (check the docs), so built-in timers should count for every service that has one.
- **CloudFront** needs a wish where an old copy hurts: "The parade moved! Nobody sees the old map".
- **Cognito and Turnstile** together, since both guard the door. Then **Resend**, for one email per fan.
- Seeds will deal different orders once services join, so the table above needs redoing.

### Full shift, rebuilt: one shop, one busy day (decided 2026-12-29)

Apprentice asks which services fit. Full shift asks **what you change when things change**.

- Three customers a shift, three chapters each. Every chapter adds a step, earlier steps must still work, and **the tray carries over**.
- Example: a cake shop runs on Workers + D1. The Christmas rush overloads D1, and a queue would delay "order confirmed", so D1 becomes DynamoDB. Then SNS tells the fans about a new cake.
- A small hint says what is coming, so planning ahead feels clever, not lucky.
- No meters. The same ✗, glowing fact and retry as Apprentice. When a new chapter breaks a tray, say that it worked before.
- Days come from the same rules as おまかせ. Built as a trial: **繁忙日 / Busy day**, `pairing.html#busy`. The meters mode stays until this one tests better.

### Busy day felt like "just add one more service" (tried 2026-12-29)

Each new step had its own fix, adding was free, and most routes ended at the same tray. The stats table informed but never helped anyone decide. Every wish also had its own rule, so results felt hardcoded.

### Crowd points: run the tray instead of judging it (prototype: `mockups/pairing-crowd.html`)

An order is only **people and work**: how many come, how long the job takes, whether they stand and wait. The simulation sends them through the tray and counts who was **served, late or lost**. No rule names a service.

- **Points are 1 to 5 dots worked out from real numbers:** Multitask (how many at once), Heavy work (longest job), Speed (time to start), Totals (adding up saved data).
- **The order and the tray use the same scale.** Each step shows what it asks for, what the tray has, and which service that comes from.
- **Helpers have no points.** They change the tray's: Queues gives Multitask + and Speed −. CloudFront gives Multitask +, and later Freshness −.
- **A minus lands on a point, never on the score.** The customer decides whether it matters.
- **Words only for what dots can't say:** 要カード, retries, "never makes two".
- Never add the dots up. Give points to services, not to "SQL" or "NoSQL".

Two customers show it: the art club (a shirt to pick up later) needs Queues for everyone to be on time, and the photo booth (people stand there) is never on time with it. Swapping D1 for DynamoDB fixes the art club's crowd but spoils "Which size sold most?" at closing.

**No perfect answer (being tried):** the photo booth now asks "Which frame was used most?" at closing, and Neon is off its shelf. From noon on, D1 falls short in the crowd and DynamoDB at closing, so the player picks what matters more. The page works out that no tray can do everything and says so first.

Checked on all 780 mixes of customer, tray of up to four, and crowd: when a dot falls short, someone is lost or late. One gap: without Queues, art club buyers stand through 6 seconds of printing, and the dots don't warn about it.

Still open:

- The limits are rounded game numbers. DynamoDB's slow totals are exaggerated. Queues' 5 seconds is Cloudflare's default batch wait.
- **Neon is too easy** wherever it is on the shelf. Leave it off some, or try a **Free amount** point (how much the free plan lasts; check the limits first).
- Only Lambda can make the photos in time. Cloud Run would give it a rival.
- The dots may solve the puzzle before the replay. If so, hide the tray's dots until the first run.
- Phones scroll a lot.
- Not decided: whether this replaces the rules in `pairing.html`, and whether Busy day stays.
