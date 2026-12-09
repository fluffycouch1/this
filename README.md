# Generate Your Forever Partner

An interactive digital artwork in a single page. You name yourself and her, drag four sliders to set her personality type, and tell her about your day. She answers in the speech bubble as you type.

It uses plain HTML, CSS and JavaScript. There is no build step, no backend, no API, and nothing is stored. A full refresh puts everything back to the defaults and picks a new woman at random.

## Files

```
project/
├── index.html     page structure
├── style.css      layout, glass effects, custom sliders
├── script.js      state, MBTI logic, speech bubble, random image
├── README.md
├── bg.jpg         full-screen background
├── lady1.png … lady8.png   transparent portraits, one chosen per load
└── fonts/         optional self-hosted Cossette Titre (see below)
```

All asset paths are relative (`./bg.jpg`, `./lady3.png`), so the site works from a domain root or from a repository subfolder.

## Run it locally

Browsers limit some features on `file://` pages, so serve the folder over HTTP:

```bash
cd project
python3 -m http.server 8000
# then open http://localhost:8000
```

`npx serve .` or the VS Code Live Server extension work too.

## Assets

- **Background:** put `bg.jpg` next to `index.html`. It covers the viewport and stays centred, with no tiling.
- **Portraits:** put `lady1.png` to `lady8.png` next to `index.html`. They must be transparent PNGs. The page picks one with `Math.floor(Math.random() * 8) + 1` once per load, so each has a 1 in 8 chance. Editing names, the activity or the sliders never changes the image. If a file is missing, the console logs `Missing asset: ladyN.png`.

## Font: Cossette Titre

All text uses **Cossette Titre Regular (400)**, which is free on Google Fonts under the SIL Open Font License.

- **Default:** `index.html` loads the font from Google Fonts. You don't need to do anything.
- **Self-host (optional):** download the family from Google Fonts and convert or copy the Regular weight to `fonts/CossetteTitre-Regular.woff2`. Then uncomment the `@font-face` block at the top of `style.css`. Local files take priority over Google Fonts.

If the font can't load, the page falls back to a narrow sans-serif. A small script narrows the title slightly so it doesn't run behind her.

## Personality sliders

Each row is a native `<input type="range" min="1" max="20" step="1">` styled with a white dashed track and a flat yellow 7 × 16 handle. You can use the mouse, click the track, drag on touch screens, or use the arrow keys.

| Slider | 1–10 | 11–20 |
|---|---|---|
| Extroverted / Introverted | E | I |
| Sensing / Intuitive | S | N |
| Thinking / Feeling | T | F |
| Judging / Perceiving | J | P |

The four letters join into the yellow result after "Make me a girlfriend that is". The result updates continuously while you drag, and all 16 types can be reached. It is an `<output>` element, so it can't be edited directly. The defaults are 1, 5, 16 and 14, which gives **ESFP**.

MBTI is used here as a creative device, not as a validated assessment.

## The speech bubble

The bubble is built from a fixed template with `textContent` (never `innerHTML`):

> Hey! My name is **{her name}**. Nice to meet you **{your name}**! OMG! You **{activity}**? And honestly?— that's real. ✨

- Names keep the capitalisation you type, up to 10 characters each. To match the reference artwork, the untouched default "JOHN" is greeted as "John".
- The activity can be up to 100 characters. That limit applies to typing, pasting and dropping text. Pasted formatting and line breaks are removed, and pressing Enter ends editing.
- Before the activity goes into the bubble, the first letter is lower-cased (unless it looks like an acronym), trailing punctuation is removed, and a repeated leading "I " is dropped.
- If a field is empty, the bubble uses a playful fallback ("Nice to meet you, stranger!", "You did absolutely nothing today?").

## Deploy on GitHub Pages

1. Push the contents of `project/` to a GitHub repository, either at the root or in a subfolder.
2. Open the repository's **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**. Pick your branch and either `/ (root)` or `/docs` if you put the files there.
4. Save. The site will be live at `https://<user>.github.io/<repo>/` within a minute or two.

The portraits are 2–6 MB each. That is fine for GitHub Pages, but if you want faster first loads you could export smaller copies, around 1600 px tall.

## Responsive behaviour

- **Desktop:** the layout is drawn on a 1332 × 798 reference canvas and scaled to fit the viewport, so proportions match the design at any size. On wider screens she stays pinned to the right edge.
- **Narrow screens and portrait orientation:** the same elements stack into one scrolling column on the glass panel, with her portrait between the speech bubble and the sliders.
- `prefers-reduced-motion` turns off her fade-in.
