# World Parents’ Health Day

An English-language site for 31 December, founded by Dr. Jaideep Rao M.

The first public opening is 31 December 2026 at 00:00 in India, which is 30 December 2026 at 18:30 UTC. The server checks the clock for each request. No scheduled build is needed.

## Run and verify

Use Node.js 24. The public application has no third-party runtime dependencies.

- `npm start` serves the site on port 3000 using the current time.
- `node scripts/serve.js --preview` starts a local preview that can show the public pages before launch. It ignores production passwords and database settings. This flag has no effect on Vercel.
- `npm ci` installs the development tools. Run `npm test` for server checks.
- Run `npx playwright install chromium` once, then `npm run test:browser`. A system Chromium can be selected by setting `CHROMIUM_PATH`.
- Run `npm run card` only when the social image needs to be rebuilt.

## Hosting

The main branch is linked to the Vercel project `worldparentshealthday`. The deployment uses one Node function in Mumbai and static assets in `public/assets`. Leave the framework preset on Other and the root directory at the repository root.

Set `ADMIN_PASSWORD` in the Vercel project's production environment. The password is checked on the server at `/admin`. The private preview is available after signing in. If the password is unset, sign-in is disabled. Change the password and redeploy to invalidate all existing sessions.

The optional `SITE_URL` is the public HTTPS origin used by the sitemap, sharing links and print credits. The default is `https://worldparentshealthday.vercel.app`. Never put credentials in source control.

## Privacy

The guided check runs entirely in the open page. Its browser policy blocks network connections and form submissions. The summary, clipboard, medicine list, print layouts and calendar are created on the device. Closing or reloading the page clears the check. The WhatsApp action asks for confirmation and uses the device share sheet or a manual paste. It never builds a URL containing medical details.

See [LICENSE](LICENSE) for text attribution and group ownership.
