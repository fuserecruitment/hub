# Deploying the Business Card Generator worker

Same role as `fuse-social-posts` plays for the Social Post Generator: it sits
between the page (on GitHub Pages) and a Power Automate flow, holding the
flow's signed trigger URL as a secret so it never has to be committed to this
public repo. It also checks a team passcode, because the page's Hub sign-in is
not a real one.

Build the flow first (`../FLOW_SPEC.md`), so you have its URL to paste in.

## One-time setup: dashboard (no installs needed)

1. Go to [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Workers** → name it `fuse-business-cards` → **Deploy**.
2. Open the new Worker → **Edit code** → replace the whole file with the contents of `src/index.js` in this folder → **Deploy**.
3. On the Worker's page → **Settings** → **Variables and Secrets** → **Add**, type **Secret**, twice:
   - `POWER_AUTOMATE_CARD_URL`: the flow's HTTP POST URL (the one with `sig=...`).
   - `CARD_PASSCODE`: a passcode you make up (a few random words). Give it to whoever makes the cards.
   Then **Deploy**.
4. The Worker's address is shown at the top of its page. It should be
   `https://fuse-business-cards.marketing-1b3.workers.dev`, which is what
   `WORKER` in `../index.html` points at. If it's different, update `WORKER`
   and push.

To change the passcode, edit the secret. The page asks for the new one the next
time it's used.
