# waken-notes

The guest notes behind waken.dev: visitors write a sticky note (from the mailbox in the meadow, the cork board on the
desk, or the [/notes/](https://waken.dev/notes/) page); I read it; it goes up on the board.

- **Worker** (`src/index.js`) on the route `waken.dev/api/notes*`, so the site calls it on its own origin.
- **D1** (`schema.sql`): one `notes` table. Nothing shows before it is approved.
- **Turnstile**: the invisible "are you a person" check on posting.
- **Moderation**: each new note sends me a message (Telegram and/or e-mail) with two signed links, *Pin it up* and *Throw
  it away*. Opening a link changes nothing; the button on the page it opens does. The admin page lists everything waiting.

Everything here fits the free plans (Workers, D1, Turnstile). Over a free limit, requests fail for the rest of the
day; nothing is billed.

## One-time setup

From this folder (`worker/`):

```bash
npm install
npx wrangler login
```

1. **The database.** Create it, paste the `database_id` it prints into `wrangler.toml`, then make the table:

   ```bash
   npx wrangler d1 create waken-notes
   npm run db:init
   ```

2. **Turnstile.** In the Cloudflare dashboard, open Turnstile and add a widget: hostname `waken.dev`, mode *Managed*.
   - Put the **site key** (public) in `../_data/notes.yml` as `turnstile_sitekey`.
   - Give the **secret key** to the Worker:

   ```bash
   npx wrangler secret put TURNSTILE_SECRET
   ```

3. **The signing secret.** It signs the moderation links and keys the address hash. Keep a copy in your password
   manager: you need it for `npm run admin-url`.

   ```bash
   openssl rand -base64 33 | tr -d '\n' | tee /dev/stderr | npx wrangler secret put MOD_SECRET
   ```

4. **Notifications.** Optional; without them, check the admin page now and then.
   - **Telegram:** make a bot with @BotFather and send it any message. Your chat id is in
     `https://api.telegram.org/bot<TOKEN>/getUpdates`. Then:

     ```bash
     npx wrangler secret put TELEGRAM_BOT_TOKEN
     npx wrangler secret put TELEGRAM_CHAT_ID
     ```

   - **E-mail:** turn on Email Routing for waken.dev and verify your address as a destination. Then uncomment the
     `[[send_email]]` lines in `wrangler.toml` and run:

     ```bash
     npx wrangler secret put NOTIFY_TO
     ```

5. **Deploy and check.** The check should print `{"notes":[]}`.

   ```bash
   npm run deploy
   curl https://waken.dev/api/notes
   ```

6. **Switch it on.** Set `enabled: true` in `../_data/notes.yml`, then commit and push. The Notes ribbon, the cork board,
   the mailbox and the /notes/ page appear with the next site build.

## Day to day

- **New notes:** each one arrives as a message with *Pin it up* and *Throw it away* buttons.
- **Admin page:** lists every waiting note, and every pinned note with a *Throw it away* button. Get its link with:

  ```bash
  MOD_SECRET=... npm run admin-url
  ```

- **Worker code changes:** `npm run deploy` (it isn't part of the site's GitHub Actions build).
- **Logs:** `npx wrangler tail`, or *Workers & Pages → waken-notes → Logs* in the dashboard.

## Developing locally

`jekyll serve` points the notes at this Worker running locally, with Turnstile's published test key (every visitor
passes).

```bash
cp .dev.vars.example .dev.vars
npm run db:init:local
npm run dev
```

The smoke test posts notes, hits the rate limit and moderates. Run it in a second terminal while `npm run dev` runs:

```bash
npm test
```

## Limits and rules (src/index.js)

- **Note size:** 140 characters, at most 6 lines. The name is at most 24 characters. Five paper colours.
- **Plain text only:** links (`http…`, `www.…`, bare domains) are replaced with `…`. Control and invisible characters
  are dropped.
- **Rate limit:** 3 notes an hour and 10 a day per visitor. Visitors are told apart by a keyed hash of their address;
  the address itself is never stored.
- **Queue cap:** at most 300 notes can wait for review; after that the mailbox says it's full.
- **Caching:** the public list is cached for 60 s. Approving or throwing away a note clears the cache in the
  Cloudflare data center that handled the click; elsewhere the old copy can last up to 60 s.
