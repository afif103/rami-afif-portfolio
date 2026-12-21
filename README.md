# Rami Afif — portfolio and freelance services

Static HTML/CSS/JavaScript site served from `public/`. No paid API, CDN, third-party model, or backend is needed at runtime.

## Local preview

```sh
python -m http.server 8000 --directory public
```

### Original interactive AI Core
The hero uses actual WebGL geometry: a faceted sphere with flowing energy bands, three orbiting rings, particles and four service modules. The modules respond to pointer movement and link to the corresponding services; the links below the scene work independently of WebGL. Use arrow keys on the focused canvas, Home/Reset to recenter, or Pause to display the still. Motion stops when the scene is offscreen; reduced motion, JavaScript disabled, and unavailable WebGL use the matching still illustration. The approved portrait remains in About, with no face animation. Services and projects use CSS perspective hover effects.

The still image is rendered from the same geometry and shaders using the optional offline development renderer. The original Storefront infographic is included as an illustrative concept image and opens at a larger size. The project list includes only the selected public projects; the downloadable résumé has a clickable portfolio link. Project inquiries open a prefilled email draft; no visitor inquiry data is stored.

### Interactive 3D background
The original perspective-projected 3D ribbons, light packets, and floating geometry use one lightweight, fixed Canvas 2D layer. Pointer and scroll movement change the spatial view; the background never receives pointer input. The background is independent of the hero WebGL scene. Use the motion button in the hero technology row to pause it. Reduced-motion users start with a still view, hidden tabs stop rendering, and a capped drawing rate and pixel budget limit rendering work. JavaScript-disabled or unavailable Canvas 2D uses the CSS backdrop.

## Checks
```sh
node --check public/assets/portfolio.js
node --check public/assets/background.js
node --test tests/core_scene.test.js tests/background_scene.test.js
python tests/portfolio_static.py
```

Optional development-only render using native Mesa EGL/OpenGL ES:
```sh
python tools/render_core.py public/assets/core-poster.webp
```
Requires Node.js, libEGL, libGLESv2, Pillow, NumPy. No requirement for the hosted website.

Browser smoke test (requires a working Chromium browser, Python Playwright and WebGL support):
```sh
python -m pip install playwright
python -m playwright install chromium
python tests/portfolio_smoke.py
```
Optionally set `CHROMIUM_PATH` to a working installed Chromium executable.
