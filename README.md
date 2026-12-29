# Rami Afif — Interactive AI Core

Static portfolio and freelance inquiry page prepared for afif103/rami-afif-portfolio at c913a54afe55eeadea6234f0824ec7a49608fb31. This package contains the website, local preview builder and tests. It omits Git history and unrelated repository files. Apply changes as an overlay after reviewing the current branch. Keep existing hosting settings and all unrelated paths. No publication is performed by these tools.

## Local preview

Serve the public directory as the web root. No build or API key is required.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory public
```

Open http://127.0.0.1:8000/ in a modern browser. For an independent HTML copy with images, fonts and the résumé embedded, run the following command.

```sh
python tools/build_local_preview.py preview.html
```

## What to try

- Open "Try my projects" from the menu. Robot Builder opens https://robot.ramiafif.com and Robot Farm opens https://farm.ramiafif.com, each in a new tab. The layout is in public/assets/try.css and the two pictures in public/assets/try.
- Hover over the four service labels. Drag the Core onto one or activate the label. Touch users can tap a service and scroll normally. Keyboard users can tab to any service, press Enter or use the Core menu. Arrow keys rotate the focused Core. Home restores its angle.
- Navigate between sections and check the Core's placement. Pause motion or hide it in the menu. System reduced motion disables movement by default.
- Test both choices in each example. The order example validates quantities. The document example searches a fixed policy using two preset questions. The checkout example compares stock to a requested quantity. The webhook example counts unique IDs within one run. Every scenario resets independently.
- Open the illustrated Storefront project, check the résumé and try an inquiry draft. Draft text stays on the page until the visitor uses a copy or email action. Opening a mail draft needs a configured email app. The site never sends messages, charges a card, calls an AI service or writes to a database.

## Files and maintenance

The page lives in public/index.html. The layouts and states are in public/assets/portfolio.css and moving-core.css. The projected 3D shapes, star field and lighting use Canvas 2D in core-art.js. The motion and service controller lives in moving-core.js. The infographic dialog lives in portfolio.js. Historical scene utilities and their tests are retained for compatibility. The old background script and poster are unused on this page. The new fallback poster can optionally be regenerated with tools/render_stellar.cjs if @napi-rs/canvas is installed. Local font licenses are in public/assets/fonts.

## Verification

```sh
node --test tests/*.test.js
python tests/portfolio_static.py
```

For the browser matrix, copy public to a temporary directory, then generate test-only files inside that copy. Never publish the test directory.

```sh
python -c "import shutil; shutil.copytree('public','qa-site')"
python tests/stage_qa.py qa-site
python -m http.server 8001 --bind 127.0.0.1 --directory qa-site
```

Open http://127.0.0.1:8001/qa.html and wait for Done. The harness runs nine viewport sizes plus canvas unavailable, reduced motion, embedded standalone HTML and JavaScript disabled cases. These are Chromium layout simulations. They cannot measure hardware performance on physical phones. An additional optional end-to-end script, tests/portfolio_smoke.py, requires Playwright for Python and Chromium.
