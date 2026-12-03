@AGENTS.md

## Commit and push every change

Pushing to `main` on GitHub (`coralsong/portfolio`) deploys the live site, imcoralsong.com, through Vercel. After every change you make in this project:

1. Check it: run `npx tsc --noEmit` and `npm run lint`. For changes to routes, data fetching or config, also run `npx next build`. Fix any failures before committing.
2. Commit with a short, clear message describing the change.
3. Push to `origin main`.

Do this without asking first; the owner wants the live site updated with each change. Never commit `.env.local`, tokens or other secrets.
