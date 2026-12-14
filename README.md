# Le Bar à Bijoux

Static storefront + small admin, hosted on Vercel.

- Site pages: `index.html`, `shop.html`, `product.html`, `cart.html`, `about.html`, `contact.html`, `legal.html`
- Admin: `/admin` (password protected)
- API (Vercel functions): `api/store.js`, `api/upload.js`, `api/auth.js`
- Starting catalogue: `data/store.json` (used until the admin saves for the first time)

## Deploy

1. Import this repo in Vercel (framework preset: **Other**, no build command).
2. In the Vercel project: **Storage → Create → Blob** (access **Public**) → **Connect** to the project.
3. **Redeploy** once so the storage token is available.
4. Open `/admin`, sign in, set the WhatsApp number in **Settings**.

Optional: set an `ADMIN_PASSWORD` environment variable in Vercel to change the admin password.

Orders are sent to the shop on WhatsApp from the cart ("Share Your Cart").
