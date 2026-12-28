# Sushi Airways - Cloudflare-owned email leads

This is a deployment option for the existing HTML/CSS/JavaScript site. It uses a Cloudflare Worker with static assets, D1 and the native Email Service binding. It does not require Mailchimp, Brevo, Gmail OAuth, API keys in the browser or an external marketing service.

The notification recipient must be the approved Sushi Airways Gmail inbox. Set it in your local, ignored Wrangler configuration. Use a sender on a domain you own and onboard in Cloudflare Email Service. Replace both the sender variable and sender allowlist, and both the recipient variable and destination address. The recipient stays server-side. The free plan supports sending notifications only to verified destination addresses.

## Deployment in your own Cloudflare account

The steps below are not performed automatically. From the project's `cloudflare` directory, first create your local configuration:

```bash
cp wrangler.example.toml wrangler.toml
```

Replace `recipient@example.invalid` and `sender@example.invalid` everywhere in your local `wrangler.toml` with your approved Gmail destination and verified sending address. The file is intentionally ignored by Git; keep your Turnstile secret in Cloudflare Secrets, never in Git.  If a Cloudflare Pages project already serves your domain, deploy and test this Worker separately first. Do not move production DNS or replace the existing site before approval. Only the Worker deployment provides the signup API; uploading the static dist folder alone leaves the signup inactive.

1. In your Cloudflare account, open **Compute > Email Service > Email Sending** and onboard your sending domain. Verify your approved Gmail destination in the account. Complete the verification email yourself. Existing DNS and mail settings should be checked before changing DNS records; do not overwrite existing mail routing.
2. In **Turnstile**, create a site widget for the website host(s) you will actually use. If testing on the workers.dev URL, also allow that test hostname. Copy the public site key into `TURNSTILE_SITE_KEY` in `wrangler.toml`. Keep the secret key private.
3. In a terminal, from the extracted project's `cloudflare` directory:

   ```bash
   npx wrangler login
   npx wrangler d1 create sushi-airways-leads
   ```

   Copy the resulting D1 database ID into `database_id` in `wrangler.toml`, replacing the placeholder. The binding must be named `LEADS_DB`.

4. Apply the migration and deploy the Worker (the signup remains disabled without the Turnstile secret):

   ```bash
   npx wrangler d1 migrations apply sushi-airways-leads --remote
   npx wrangler deploy
   npx wrangler secret put TURNSTILE_SECRET
   ```

   Paste the secret at the terminal prompt, never into source code. If the deployed Worker name is already in use, choose a different name in the config before deploying. The native email binding is restricted to the specified sender and destination.

5. Test using the Worker URL in your account; confirm `/api/leads/status` returns enabled true and your form can complete a security challenge. Submit a test address you control, with explicit consent, and confirm a record appears in the D1 dashboard and a notification arrives in Gmail. No live test or delivery has been made by ChatGPT.
6. After testing, connect the approved production domain in Workers & Pages. The current concept still contains a noindex tag and draft imagery/copy; remove noindex only when public launch is approved and SEO, privacy wording, visuals and customer-facing content have been reviewed.

## Data management

- The D1 database stores only the normalized email, consent timestamp/version, source, subscription status and notification state.
- No customer email addresses are publicly readable. Authorised users can manage records in the private Cloudflare D1 console.
- The website gives no indication whether an address is already present. An existing opt-out is not automatically reversed; staff should verify the new opt-in request before re-subscribing a withdrawn address.
- Record withdrawals in D1 and do not send marketing emails to unsubscribed contacts. Handle deletion requests in both D1 and any corresponding Gmail notifications/exports. Publish a reviewed privacy notice and define retention before public launch.
- Turnstile prevents many automated submissions without introducing a separate provider, but does not independently verify email ownership. This is not a double-opt-in workflow, and there is no bulk email sending service.
- Failed notification deliveries are retried by a 15-minute cron, capped at five attempts. A record stuck in `sending` indicates uncertain delivery; reconcile against Gmail or Email Service activity before retrying. A saved lead remains available even if email notification fails.
- No automatically sent marketing emails are included. Gmail is a notification inbox, not the source of truth. Google processes the notification email, so only use authorised recipients and keep customer data secure.

## Local checks (no real email)

```bash
node --check ../dist/app.js
node --check worker.mjs
node tests/lead-worker.test.mjs
```

Requires Node 24+ for the SQLite-backed test fixture. Email sending and Turnstile are simulated by the tests.

Official documentation:
- https://developers.cloudflare.com/email-service/get-started/send-emails/
- https://developers.cloudflare.com/email-service/configuration/send-bindings/
- https://developers.cloudflare.com/workers/static-assets/binding/
- https://developers.cloudflare.com/d1/get-started/
- https://developers.cloudflare.com/turnstile/get-started/
