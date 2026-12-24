# Ideabed

A small app for an Android phone. It shows up in the share menu; tap it and the link is kept. Open it and everything kept is on a map: subjects are pieces of land, ideas are drawings standing on them.

- **The phone holds everything**: the shares, the marks and the sorted book. The map opens at once, even offline. If the server ever forgets, the phone hands it all back.
- **The server** passes things on, keeps a copy in the Key Value store, and gives Claude a place to sort: `look` and `save` as a connector at `/mcp/<key>`, or the same two on a plain page at `/desk/<key>`.
- **The book** (`book.sealed`) is what each share is, its subject, and what it says about its owner. It is encrypted, because this code can be public.
- Settings: `KEY_SHA256` (the key in the install link), `CONN_SHA256` (Claude's key), `BOOK_KEY` (opens the book), `KV_URL`.
