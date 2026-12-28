# Tori Sudoku

Public site for Tori Sudoku: https://torisudoku.com (GitHub Pages from `main`, custom domain). Pages: home in English (`/`) and Arabic (`/ar/`), [privacy](https://torisudoku.com/privacy/), [delete account](https://torisudoku.com/delete-account/), store images.
The app itself lives in a private repository.

- `python3 tools/build.py` writes both home pages and the sitemap from one template. Never edit `index.html` or `ar/index.html` by hand.
- `python3 tools/art.py <app repo> <screenshots checkout>` writes Tori (SVG), the font subsets and the app screenshots.
- `tools/og.html` (and `#ar`) is the link picture: photograph it at 1200×630 into `img/og-en.png` and `img/og-ar.png`.
