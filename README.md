# PokeDeskPlay.com

Pokemon-inspired browser RPG with a tiny Node account server.

## Local run

```bash
npm start
```

Then open `http://127.0.0.1:3000`.

## Deploy

This project is ready for simple Node hosting platforms such as Render or Railway.

### Render

1. Push this folder to GitHub.
2. In Render, create a new `Web Service`.
3. Connect the repo.
4. Render can detect [`render.yaml`](/Users/nirmalyararhi/Documents/nicetry/render.yaml) automatically, or use:
   - Build Command: `npm install`
   - Start Command: `npm start`
5. After deploy, open `/health` to confirm the server is up.

Important:
- The current account system stores saves in `data/accounts.json`.
- On many hosts, local filesystem data is ephemeral.
- If you want persistent accounts after redeploys/restarts, move accounts to a real database or attach persistent storage on your host.

### Railway

1. Push this folder to GitHub.
2. Create a new Railway project from the repo.
3. Railway should run:
   - Build: `npm install`
   - Start: `npm start`

## Custom domain

After deploy, connect your custom domain in your hosting provider dashboard.

Examples:
- `pokedeskplay.com`
- `www.pokedeskplay.com`

## Notes

- The game frontend and account server are served by the same Node process.
- Server account saves work online only when you run the hosted server version.
