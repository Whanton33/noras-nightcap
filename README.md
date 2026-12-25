# Nora's Nightcap

Survey for choosing the bottle label on Nora's Nightcap straight bourbon.

Four directions — The Lamp, After Dark, Velvet Seal, and Letterpress. Visitors score each label, pick the one that should ship, and leave a short note.

## Publish on Cloudflare Pages

1. In Cloudflare, open **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Choose the GitHub repo **noras-nightcap**.
3. Project name: `noras-nightcap` (Pages names cannot contain an apostrophe; the site title stays Nora's Nightcap).
4. Production branch: `main`.
5. Framework preset: **None**. Leave the build command empty. Output directory: `/`.

No build step. `index.html` is the site.
