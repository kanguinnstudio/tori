# Tori Sudoku

Public site for Tori Sudoku: https://torisudoku.com (GitHub Pages from `main`, custom domain). Pages: home in English (`/`) and Arabic (`/ar/`), [privacy](https://torisudoku.com/privacy/), [delete account](https://torisudoku.com/delete-account/), store images.
The app itself lives in a private repository.

- `python3 tools/build.py` writes both home pages and the sitemap from one template. Never edit `index.html` or `ar/index.html` by hand.
- `python3 tools/check.py 8140` (with `python3 -m http.server 8140` running here) photographs the link pictures and checks every page for errors, outside requests and sideways scroll.
- Words: `tools/home/strings.json`. Page: `tools/home/page.py`. Look: `style.css`. Tori: `tori.js`.
