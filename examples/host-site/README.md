# Example host site

A tiny GeoCities-flavored HTML page that demonstrates the Glitter widget.

```bash
# from the repo root
pnpm install
pnpm dev
# server boots on :8787, builds widget.js and the web app

# in another terminal — sign up, claim "localhost", copy the site key,
# replace SITE_KEY_HERE in index.html, then:
python3 -m http.server 5173
# open http://localhost:5173/examples/host-site/
```

Set `DEV_AUTOVERIFY=true` (default in development) so the local domain is
auto-verified at claim time.
