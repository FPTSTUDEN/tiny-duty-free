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
