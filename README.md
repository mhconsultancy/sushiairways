# Sushi Airways website concept

Static responsive prototype. Serve `dist/` with any static web server. No backend or tracking. Reservation requests use a WhatsApp handoff; the restaurant confirms bookings manually.

- Brand logo: existing saved Sushi Airways logo; exact logo accent #EA2228 with darker red CTA for white-text contrast.
- Photos: generated illustrations, not verified current restaurant photos or dishes.
- Menu categories and sourcing statement supplied by the project brief. Replace with approved current menu, actual prices and ingredient/dietary wording before public launch.
- Booking form creates a pre-filled WhatsApp request for +65 9648 0362. Guests must send it themselves; no automatic confirmation or availability check. Confirm the street address before launch.
- Private preview only; noindex is intentional.

- Typography: title and section headings use Cormorant Garamond Bold; Inter remains the UI and body typeface. Fonts are bundled under their SIL Open Font Licenses in dist/assets/fonts.

- Opening hours: daily, 12 noon to 10 pm (confirmed by the project owner). Booking availability remains unconfirmed.

- Signature selection: Flying Soba (explicitly described as signature in the supplied current menu), Sushi Flight 888, Sashimi Flight 777 and Lobster with Uni Sauce are proposed featured dishes; imagery extracted from the supplied menu and labelled illustrative. Story uses the restaurant's publicly described DC-3 inspiration and Kampong Glam setting. Reviews section links to Google and displays the five-star reviews by David Teo and Cindy Poh from screenshots provided by the user, including Cindy Poh’s individual food, service and atmosphere ratings. Review text is transcribed from the screenshots; guest photos and relative dates are not republished. Additional reviews require user-provided or approved review text and attribution.

- Corporate events and private gatherings are welcome; pre-ordering is required. Event enquiries open WhatsApp with a dedicated pre-filled message. Capacity, event packages and availability are not assumed.

- Passenger-list signup: the ChatGPT preview intentionally does not collect emails. The separate Cloudflare Worker deployment in cloudflare/ enables D1 lead storage, explicit consent, Turnstile and private Gmail notifications after the user's Cloudflare configuration. See cloudflare/README.md.

## GitHub and Cloudflare Pages (static preview)

1. Keep the GitHub repository private. Upload the contents of the extracted project folder, not the ZIP itself.
2. From that folder, run `git init -b main`, `git add .`, and `git commit -m "Initial website"`. Add your own empty GitHub repository as the origin and push to the main branch.
3. Connect the repository to Cloudflare Pages. Set production branch to `main`, framework preset to None, leave the build command blank, and set the output directory to `dist`. The website is already built.
4. Pages alone does not activate email capture. To enable it later, follow `cloudflare/README.md` and copy its example Wrangler configuration into an ignored, local `wrangler.toml`. Fill in your verified sender, approved Gmail recipient, D1 ID and Turnstile site key. Store the secret separately.
5. This export preserves the preview-only robots setting and footer. Before a public launch, approve content, remove noindex/nofollow, prepare canonical URLs, sitemap and a privacy notice, and configure the production domain and lead collection if required.

The `.gitignore` excludes local credentials, account-specific Wrangler settings, databases, caches, exports and macOS metadata. The Cloudflare template, tests, source scripts and static `dist` content are tracked. No customer lead data or real email credentials are included.

## Gallery updates
- The independent `dist/gallery.html` page displays photographs and local videos. It currently includes the user's supplied cabin photograph and salmon belly sashimi photograph (not the third-party watermarked storefront screenshot).
- To add a photo: place an approved WebP/JPEG/PNG in `dist/assets/gallery/` and append an object to `dist/gallery-data.json` with `id`, `type:"photo"`, local `src`, `title` and descriptive `alt`.
- To add a video: place an approved browser-compatible MP4 (H.264/AAC recommended) or WebM in `dist/assets/gallery/` and append an object with `id`, `type:"video"`, local `src`, `title`, optional local `poster` and optional WebVTT `captions`. No automatic audio or video playback. Keep clips compressed for web; larger videos can be moved to Cloudflare R2 or Stream after hosting setup. Do not publish media without usage rights or consent.
- Gallery content is source-managed for the static site, not a public upload facility. Upload approved media to the project for future publishing; a private CMS can be implemented later if needed.
- Do not show either the old inaccessible business email or the Gmail notification recipient in public HTML/JS. The Gmail address remains in server-only Cloudflare configuration; actual redirection of the old mailbox requires access to its email/DNS settings and is not performed here.

- The guest review request links directly to the Google Business Profile review form decoded from the user-supplied QR code: https://g.page/r/CQC2-ltqHZfxEAE/review (QR-specific tracking parameters removed for the web button). Read reviews remains linked to the Google Maps listing. Ask for honest feedback from all guests; do not offer review incentives.
