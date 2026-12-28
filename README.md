# Sushi Airways website concept

Static responsive prototype. Serve `dist/` with any static web server. No backend or tracking. Reservation requests use a WhatsApp handoff; the restaurant confirms bookings manually.

- Brand logo: existing saved Sushi Airways logo; exact logo accent #EA2228 with darker red CTA for white-text contrast.
- Photos: generated illustrations, not verified current restaurant photos or dishes.
- Menu categories and sourcing statement supplied by the project brief. Replace with approved current menu, actual prices and ingredient/dietary wording before public launch.
- Booking form creates a pre-filled WhatsApp request for +65 9648 0362. Guests must send it themselves; no automatic confirmation or availability check. Confirm the street address before launch.
- Private preview only; noindex is intentional.

- Typography: title and section headings use Cormorant Garamond Bold; Inter remains the UI and body typeface. Fonts are bundled under their SIL Open Font Licenses in dist/assets/fonts.

- Opening hours: daily, 12 noon to 10 pm (confirmed by the project owner). Booking availability remains unconfirmed.

- Signature selection: Flying Soba (explicitly described as signature in the supplied current menu), Sushi Flight 888, Sashimi Flight 777 and Lobster with Uni Sauce are proposed featured dishes; imagery extracted from the supplied menu and labelled illustrative. Story uses the restaurant's publicly described DC-3 inspiration and Kampong Glam setting. Reviews section links to Google; testimonials and star ratings await approved review content.

- Corporate events and private gatherings are welcome; pre-ordering is required. Event enquiries open WhatsApp with a dedicated pre-filled message. Capacity, event packages and availability are not assumed.

- Passenger-list signup: the ChatGPT preview intentionally does not collect emails. The separate Cloudflare Worker deployment in cloudflare/ enables D1 lead storage, explicit consent, Turnstile and private Gmail notifications after the user's Cloudflare configuration. See cloudflare/README.md.
