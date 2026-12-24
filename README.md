# Small Troubles, and Itch

Tap, say what is wrong, done. Claude writes it up, sorts it, researches it and sends back a report: who has the problem, what research says, what exists and whether it is any good, the gap, ideas with materials, safety, and whether it can be defended.

One engine, two separate apps. `APP=troubles` is for two people who share a list about children's products. `APP=itch` is for one person's everyday annoyances.

- `KEY_SHA256`, `CONN_SHA256`: SHA-256 of the list key and of the connector key. The keys themselves are never in the code or on the server.
- `KV_URL`: optional Redis address, so that the list survives a restart. Every phone also keeps a full copy and refills the server.
- Install link: `https://<host>/#k=<list key>&c=<connector key>`
- Claude, route one: `https://<host>/mcp/<connector key>` added to Claude as a custom connector, plus a scheduled task.
- Claude, route two: an API key typed into the app. It stays on that phone and in the server's memory, never in storage or logs.
