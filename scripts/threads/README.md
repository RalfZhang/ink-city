# The InkCity Threads account

Every day the account posts that day's map. It goes up at the day's first midnight in UTC+12, which is 12:00 UTC the day before, so a player who has just played their own local day finds the post already there. The map is a 3:4 portrait with roads only and nothing written on it: Mondrian on Saturdays and Sundays, ink on the other days. The text comes with it:

```
InkCity 2026-12-12
Which country is this city in?
Play at https://inkcity.ralfz.com/
Share your result in the replies.
```

It takes two pieces:

- **[render.ts](render.ts)**, run by [threads.yml](../../.github/workflows/threads.yml) after every precache run. It draws the next four days into `<date>.png` + `<date>.json` and force-pushes them as one commit to the `threads` branch. What a post is lives in [post.ts](post.ts); which day goes up when, and in which style, lives in [day.ts](day.ts).
- **[worker.ts](worker.ts)**, a Cloudflare Worker ([wrangler.jsonc](wrangler.jsonc)) that runs at 12:00 and 12:30 UTC. It posts the day that is due unless the account already has it, keeps the access token in KV, and refreshes the token weekly.

Preview the next posts locally with `pnpm threads-render -o threads-out`. `--from YYYY-MM-DD` and `--days N` pick other published days.

## One-time setup

1. **The account.** Create it, give it [avatar.png](avatar.png) (from [avatar.svg](avatar.svg)) as its profile picture, and keep the profile public. On a public profile each token refresh also extends the app's 90-day permission grant. A private profile has to authorize again every 90 days.
2. **A Meta app.** On developers.facebook.com, create an app with the use case *Access the Threads API*.
   - Under the use case's permissions, add `threads_basic` and `threads_content_publish`.
   - In its settings, add a redirect callback URL. `https://inkcity.ralfz.com/` will do: nothing needs to answer there, because the code only shows in the address bar. Note the Threads app ID and secret, which are on the same page.
   - Under *App roles → Roles*, add the account as a *Threads Tester*. Accept the invite in Threads under *Settings → Account → Website permissions*. A tester needs no app review.
3. **A token.** Open this, signed in as the account, and approve:

   ```
   https://threads.com/oauth/authorize?client_id=APP_ID&redirect_uri=REDIRECT_URI&scope=threads_basic,threads_content_publish&response_type=code
   ```

   Copy `code` from the address it lands on, without any trailing `#_`. The code works once and lasts an hour. Trade it for a short-lived token, then trade that for a 60-day one:

   ```sh
   curl -s -X POST https://graph.threads.net/oauth/access_token \
     -d client_id=APP_ID -d client_secret=APP_SECRET -d grant_type=authorization_code \
     -d redirect_uri=REDIRECT_URI -d code=CODE
   curl -s "https://graph.threads.net/access_token?grant_type=th_exchange_token&client_secret=APP_SECRET&access_token=SHORT_LIVED_TOKEN"
   ```

4. **The Worker**, from the repo root:

   ```sh
   pnpm dlx wrangler login
   pnpm dlx wrangler kv namespace create THREADS   # put the id it prints in wrangler.jsonc
   pnpm dlx wrangler kv key put token "LONG_LIVED_TOKEN" --binding THREADS --remote -c scripts/threads/wrangler.jsonc
   pnpm dlx wrangler deploy -c scripts/threads/wrangler.jsonc
   ```

   The Worker records when the token was last refreshed itself, starting on its first run.

5. **A dry run** before the first real post. It makes the day's container, so Meta fetches the image, but publishes nothing (an unpublished container expires after 24 hours). Put the token in the local KV and trigger the cron by hand:

   ```sh
   pnpm dlx wrangler kv key put token "LONG_LIVED_TOKEN" --binding THREADS --local -c scripts/threads/wrangler.jsonc
   pnpm dlx wrangler dev -c scripts/threads/wrangler.jsonc --test-scheduled --var DRY_RUN:1
   curl "http://localhost:8787/__scheduled?cron=0,30+12+*+*+*"
   ```

   The log should end with `container … is ready — DRY_RUN, so not published`. The `threads` branch must already hold the day due: run *Threads images* by hand once if it doesn't.

## Later

- **A post is missing.** Read the Worker's logs and cron events in the Cloudflare dashboard. Check that the latest *Threads images* run passed and that the `threads` branch holds the next four days.
- **The token lapsed.** A token that hasn't been refreshed for 60 days can't be refreshed any more, and runs then fail with an auth error. Repeat step 3 and the remote `kv key put` from step 4. Then delete the old refresh date, so the Worker starts counting from the new token. Otherwise it tries to refresh the new token on its next run, and Meta refuses any token less than a day old:

  ```sh
  pnpm dlx wrangler kv key delete refreshedAt --binding THREADS --remote -c scripts/threads/wrangler.jsonc
  ```
- **Changing the words or the look.** Edit [post.ts](post.ts) or [day.ts](day.ts). A push to `main` redraws the next four days. Deploy the Worker again only when [worker.ts](worker.ts) or [day.ts](day.ts) changes, because those are the parts bundled into it.
