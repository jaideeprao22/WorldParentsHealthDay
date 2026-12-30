# World Parents’ Health Day

An English-language site for 31 December, founded by Dr. Jaideep Rao M.

The first public opening is 31 December 2026 at 00:00 in India, which is 30 December 2026 at 18:30 UTC. The server checks the clock for each request. No scheduled build is needed.

## Homepage motion

Use the circular arrow at the top right of the opening screen or **Replay intro** under the homepage buttons to watch the portrait reveal again. The adjacent control pauses or resumes the garden animation. With reduced motion turned on, the complete page appears immediately. You can still replay the intro once or start the garden animation separately. The animation uses the local photograph and vector artwork and needs no video download.

## Run and verify

Use Node.js 24 and run `npm ci`. The server uses `qrcode-generator` to create printable QR codes locally. No visitor data goes to a QR service.

- `npm start` serves the site on port 3000 using the current time.
- `node scripts/serve.js --preview` starts a local preview that can show the public pages before launch. It ignores production passwords and database settings. This flag has no effect on Vercel.
- Run `npm test` for server checks.
- Browser tests use OpenSSL to keep a temporary HTTPS certificate in memory. Run `npx playwright install chromium` once, then `npm run test:browser`. A system Chromium can be selected by setting `CHROMIUM_PATH`.
- For all three engines, leave `CHROMIUM_PATH` unset, run `npx playwright install chromium firefox webkit`, then `npm run test:browser -- --browser=all`. Chromium also creates PDFs and checks the page counts.
- Run `npm run card` only when the social image needs to be rebuilt.

## Hosting

The main branch is linked to the Vercel project `worldparentshealthday`. The deployment uses one Node function in Mumbai and static assets in `public/assets`. Leave the framework preset on Other and the root directory at the repository root.

Set `ADMIN_PASSWORD` in the Vercel project's production environment. The password is checked on the server at `/admin`. The private preview is available after signing in. If the password is unset, sign-in is disabled. Change the password and redeploy to invalidate all existing sessions.

The optional `SITE_URL` is the public HTTPS origin used by the sitemap, sharing links and print credits. The default is `https://worldparentshealthday.vercel.app`. Never put credentials in source control.

## Privacy

The guided check runs entirely in the open page. Its browser policy blocks network connections and form submissions. The summary, clipboard, medicine list, print layouts and calendar are created on the device. Closing or reloading the page clears the check. The WhatsApp action asks for confirmation and uses the device share sheet or a manual paste. It never builds a URL containing medical details.

See [LICENSE](LICENSE) for text attribution and group ownership.

## World count

See [the setup guide](SETUP.html) for the steps. Run [database.sql](database.sql) in the SQL Editor for a dedicated project on [Postbase](https://db.clinoble.com/). In Vercel, add `POSTBASE_PROJECT_ID` and `POSTBASE_SERVICE_KEY` to Production from that project's API Keys screen. Use the service key. Do not publish the anonymous key. Redeploy after editing environment settings.

The server calls the Postbase query API directly. It never passes an arbitrary query from a browser to the database. A database uniqueness constraint prevents a browser from adding the same action twice per campaign. A visitor can still use another browser or clear their cookies. Totals are self-reported.

The period from 31 December through 31 January is one campaign. The January follow-up is counted separately. The declaration link is off until the owner turns it on at `/admin`. Use the CSV download there to export application records without private visitor codes or rate-limit buckets.

The local preview runs the SQL in a temporary, empty PostgreSQL instance. Stopping or restarting the preview discards its records.

## Group posts and checks

The three A4 sheets are at `/join/student`, `/join/clinic` and `/join/workplace`. Use the browser print dialog to save a PDF. Submissions go to a private review queue. Before approving, check that the text describes the group, contains no names of individuals, contact information or personal health details, and is suitable for public display. Hiding a post takes it out of the public listing. Deleting it is permanent.

An HTTP HEAD request to `/ready` reports 204 when a password is configured and all required Postbase tables and the totals view can be read. It returns no data and makes no writes.
