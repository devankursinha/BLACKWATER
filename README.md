# Black water

One small server that serves the game and joins up to four people in the same sea. No sign-in.

- Try it on your computer: `npm install`, then `npm start`, then open http://localhost:3000
- Every link has its own sea in it (`?sea=...`). Everyone who opens the same link rides together.
- On a host: build command `npm install`, start command `npm start`, health check `/healthz`. The host must allow WebSockets.
- Webcams and voices go straight from browser to browser, never through this server. They need https, which hosts like Render give you.
- Some mobile and office networks block that direct path. If a face will not connect, add a relay (TURN) service with TURN_URL, TURN_USER and TURN_PASS.
