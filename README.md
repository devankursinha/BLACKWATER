# Ideabed

A tiny app for an Android phone. It shows up in the share menu; tap it and the link is kept.

- The phone holds the real list, so nothing is lost if the server sleeps or restarts.
- The server only passes links on: it keeps them in memory and writes them to its private log, a line starting `REELS`.
- After every restart the phone sends its list again, so the log always has a full, recent copy.
- `KEY_SHA256` is the SHA-256 of the private key in the install link. Without the key nobody can read or add.
