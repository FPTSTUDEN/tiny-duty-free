# Meri bag tag boards (design reference)

Six boards from the MRD Duty Free design canvas (https://claude.ai/artifact/77mqcmYUVArzkbsp2hCzRA),
as standalone HTML. Open each in a browser; images load from `images/`, fonts (Fraunces, DM Mono)
load from Google Fonts when online. Placeholders in square brackets, such as [YOUR PRICE], stand
for real shop data.

| File | Shows |
| --- | --- |
| Counter.html | launchers (closed), greeting, answered, order tracking, hand-off |
| FindBuy.html | find a gift, search, new arrivals, compare, stock, cart |
| States.html | thinking, streaming, nothing found, error, sold out, on sale |
| Flows.html | add to cart (confirm, added, stock ran out), order lookup |
| Tags.html | six avatar states of the bag tag |
| Mobile.html | phone layout: closed tag, bottom sheet, conversation, keyboard, mobile rules |

Colors and fonts are inline in each file (for example #F6C95B, #5B3A29, #F3E3B8, Fraunces, DM Mono).
Boards are fixed-width designs (1500px, Mobile 2140px, Tags 1260px).

Implementation documents:

- `Meri shop assistant build spec.md`
- `meri-board-map-and-tests.md`
- `Meri implementation spec.md`
