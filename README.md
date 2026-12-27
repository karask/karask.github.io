# Kostas Karasavvas personal page

Custom minimal Jekyll theme ("The Ledger"): no CSS framework, no jQuery — one
hand-written stylesheet (`css/main.css`), a small `js/main.js` (theme toggle,
name animation, email de-obfuscation), and layouts in `_layouts/`.

Light and dark themes follow the OS preference, with a manual toggle persisted
to localStorage.

The homepage shows a few featured projects as cards and the rest as rows that
expand. The prompt under the intro works (`js/terminal.js`): it lists whatever
carries `data-project` and `data-dir` in `index.html`, so a new card or row needs
no JavaScript change. `node scripts/check-project-cards.js` checks both.

Unlisted projects live at `/lab/`, accessible with **Ctrl + Shift + L** from the
homepage, with `ls -a projects` or `open lab` in the prompt, or directly by URL. The shortcut ignores editable fields and Alt/Meta
modifiers. The lab is kept out of navigation and the sitemap. The Daily Signal
is listed only in the lab.

Shared links show `img/og-card.png`, a 1200x630 screenshot of
`scripts/og-card.html`.

Serve locally with `scripts/serve` (install deps once with `scripts/install`).
Deployed by GitHub Pages from `master`; custom domain `kkarasavvas.com` (CNAME).
