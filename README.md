# Small Troubles, and Itch

Tap, say what is wrong, done. Claude writes it up, sorts it, researches it and sends back a report: who has the problem, what research says, what exists and whether it is any good, the gap, ideas with materials, safety, and whether it can be defended.

Small Troubles takes ideas as well as troubles: Claude tells them apart, and either can be switched by hand.

One engine, two separate apps. `APP=troubles` is for two people who share a list about children's products. `APP=itch` is for one person's everyday annoyances.

- `KEY_SHA256`, `CONN_SHA256`: SHA-256 of the list key and of the connector key. The keys themselves are never in the code or on the server.
- `APP_URL`: optional. Where the always-on copy of the phone app lives; the server then sends visitors there.
- `KV_URL`: optional Redis address, so that the list survives a restart. Every phone also keeps a full copy and refills the server.
- The phone app is served from a static site that never sleeps: `APP=... API=https://<server> node pages.js` writes it to `dist/`. The server can nap; the app opens anyway and sends its notes when the server wakes.
- Install link: `https://<app>/#k=<list key>&c=<connector key>`
- Claude, route one: `https://<server>/mcp/<connector key>` added to Claude as a custom connector, plus a scheduled task.
- Claude, route two: an API key typed into the app. It stays on that phone and in the server's memory, never in storage or logs.

## The look

`public/look.css` is shared. A file in `skins/` named after an app is added on top of it, so `skins/troubles.css` changes Small Troubles and leaves Itch alone. Files in `public/` that start with `troubles-` or `itch-` go only to that app. `python3 art/ball.py` (from inside `art/`) combs the fuzzy ball, and `python3 icons.py` draws the home screen icons. The fonts are Baloo 2, Mukta, Nunito and Young Serif, all under the SIL Open Font License.
