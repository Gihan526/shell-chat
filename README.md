# shell-chat

Terminal chat app scaffolded as a Bun monorepo with separate `web` and `server` workspaces.

## Screenshots

### Home

![Shell Chat home screen](./docs/screenshots/home-screen.png)

### Private Chat

![Shell Chat private chat screen](./docs/screenshots/private-chat.png)

## Project Layout

```text
web/
  src/         # terminal UI app and TanStack file-based routes
server/
  server.ts    # backend HTTP API entry
```

## Run

```bash
bun install
```

Client only:

```bash
bun run dev:web
```

Server only:

```bash
bun run dev:server
```

Run both in one terminal:

```bash
bun run dev:all
```

## Route Generation

Routes are generated from `web/src/routes/`:

```bash
bun --cwd web run generate-routes
```
