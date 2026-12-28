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
