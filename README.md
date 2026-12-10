# Tori Sudoku

Public site for Tori Sudoku: https://torisudoku.com (GitHub Pages from `main`, custom domain). Pages: home (with the test sign-up at `#join`), [privacy](https://torisudoku.com/privacy/), [delete account](https://torisudoku.com/delete-account/), store images.
The app itself lives in a private repository.

Art is generated, not drawn by hand: `python3 tools/art.py <app repo>` writes Tori (SVG), the font subsets and the app screenshots (WebP) from the app repo's brand build. `python3 tools/signup.py <kanguinn-site>/site-tori/index.html` builds the standalone sign-up page (tori-sudoku.pages.dev) from this site's CSS and `#join` card.
