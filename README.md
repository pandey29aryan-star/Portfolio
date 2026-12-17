# Portfolio

A static portfolio site — plain HTML, CSS and vanilla JavaScript. No build step,
no dependencies, no npm install. Every piece of copy and every image is a
placeholder marked with `[PLACEHOLDER]` in the HTML comments.

## Running it locally

From this folder:

```bash
python3 -m http.server 8000
```

Then open **http://localhost:8000** in your browser. Stop the server with `Ctrl+C`.

If you'd rather use Node:

```bash
npx serve .          # then open the URL it prints, usually http://localhost:3000
```

> Use a server rather than double-clicking `index.html`. Opening files over
> `file://` works for the most part but is inconsistent about relative paths and
> blocks some browser features — the one-line command above avoids all of that.

## Folder structure

```
/
  index.html            Home — hero + About / Portfolio / Contact lines
  about.html            Bio + contact details
  project.html          Master template for a project page (not linked in the nav)
  README.md
  /projects/            (file numbers are fixed per project, not display order)
    project-1.html      CNC Conversion
    project-2.html      FIRST Robotics Competition
    project-3.html      VEX Robotics Competition — Over Under
    project-4.html      VEX Robotics Competition — High Stakes
    project-5.html      FPV Drone
    project-6.html      Inverted Pendulum
    project-7.html      Robotic Dog V1
    project-8.html      Robotic Dog V2
    project-9.html      TechTrike
  /css/
    style.css           All styling, in 14 commented sections
  /js/
    main.js             Page fades, scroll reveal, footer year
  /images/
    placeholder-*.svg          Grey boxes labelled with their dimensions
    placeholder-cover-*.svg    Landscape covers for the home page cards
```

## Adding a new project

1. **Copy the template.** Duplicate `project.html` into `projects/project-4.html`.

2. **Fix the paths.** `project.html` lives at the root, the real pages live one
   folder down. In your new file, change:

   | From | To |
   |---|---|
   | `href="css/style.css"` | `href="../css/style.css"` |
   | `src="js/main.js"` | `src="../js/main.js"` |
   | `src="images/..."` | `src="../images/..."` |
   | `href="index.html"` | `href="../index.html"` |
   | `href="about.html"` | `href="../about.html"` |
   | `href="projects/project-1.html"` | `href="project-1.html"` |

   (Or just copy an existing file from `/projects/` instead — the paths are
   already correct there. That's usually the faster route.)

3. **Replace the placeholders.** Search the file for `[PLACEHOLDER]` and work
   top to bottom: page `<title>`, meta description, project title, category,
   client, year, role, the intro paragraph, then every image `src`, `alt` and
   caption.

4. **Add it to the home page.** The Portfolio line holds one card per project,
   each linking to its own page. To add a tenth, duplicate one
   `<li class="card">` block and update the link, image, `alt` text and
   title. Each card carries its own `--crop` (which fragment of the image
   shows) and `--zoom` (how far in it crops) inline — nudge those so no two
   cards look alike. Once there are more cards than fit the screen, the row
   starts scrolling and the O in PORTFOLIO shows your position along it.

5. **Add it to the other projects.** Each project page has an "Other works"
   list at the bottom linking to every project *except* itself. Add a row for
   the new project to each existing page, and make sure the new page lists all
   the others.

That's the only manual bookkeeping in the site — three files to touch per new
project.

## Finding what to replace

Every editable spot is marked. To list them all:

```bash
grep -rn "PLACEHOLDER" --include="*.html" --include="*.css" .
```

They fall into five groups:

- **Your name** — already set to Aryan Pandey in the hero, footers and every
  `<title>`. The hero tagline and the `<title>` descriptor are still
  placeholders, deliberately: they said "designer and art director", which no
  longer describes the work.
- **Contact details** — `hello@example.com` and the Instagram / LinkedIn URLs, in
  `about.html`, `index.html` and each project footer.
- **Project content** — titles, categories, clients, years, roles and intro
  paragraphs on the three project pages, and the card titles on the home row.
- **Images** — every `src="images/placeholder-*.svg"` and its `alt` text.
- **The accent colour** — `--accent` at the top of `css/style.css`.

## Swapping in real images

Drop your files into `/images/` and point the `src` at them. Two things worth
keeping:

- **Keep the `width` and `height` attributes** on each `<img>`, set to the real
  pixel dimensions. They stop the page jumping around while images load.
- **Write real `alt` text** describing what's in the image, or use `alt=""` if
  it's purely decorative.

Home-page card images are cropped to a tall 5:9 card via CSS `aspect-ratio`,
so anything portrait will work; landscape photos will crop hard to their centre.
Project-page images run at their natural proportions.

## Design notes

- **Colour** lives in the `:root` block at the top of `css/style.css`, as one
  scheme built around the blue field:

  | Token | Value | Where it shows |
  |---|---|---|
  | `--c-bg` | `#dde8f5` pale blue | every page ground |
  | `--c-ink` | `#101823` blue-shifted near-black | headings, labels, the gear |
  | `--c-ink-soft` | `#47566b` | body copy, taglines |
  | `--c-ink-faint` | `#596678` | captions, meta labels, footer |
  | `--c-rule` | `#c2d3e6` | hairlines between lines and sections |
  | `--c-field` | `#2f6bb0` | the blue behind the project row |
  | `--accent` | `#14548f` deeper blue | links, hovers, project categories, selection |
  | `--card-radius` | `12px` | the cards' filleted corners — `0` for hard |

  Change `--accent` and `--c-field` and the whole site re-tints: every hover,
  link, category line, the O's track and the field all derive from them. Every
  pairing that actually occurs clears WCAG AA (ink on ground 14.4:1, accent on
  ground 6.3:1, ink-soft 6.0:1, the faintest grey 4.7:1). If you deepen
  `--c-bg` further, re-check `--c-ink-faint` — it is the first to fail.

- **The open Portfolio panel fills the screen.** The blue field is
  `min-height: 100svh` and the cards are sized from the space inside it: as
  tall as the field allows, unless that would make a card wider than the
  screen, in which case the width wins and a sliver of the next card stays in
  view. The card is landscape 3:2 and driven by its width — capped against the
  screen so several fit across, and against the height left in the field so a
  short window shrinks the card rather than overflowing. The field fills what is left
  of the screen *below the line's label* — `main.js` measures the label and
  publishes it as `--line-head-h` — so the open line and its cards fit one
  screen with the field showing below them. Card titles are sized in `cqw`, off
  the card's own width rather than the viewport, so they keep clear of the
  bottom curve however small the card gets. `--work-pad` sets how much field
  shows above and below the row. The blank space before the first card and
  after the last is one full card width — `main.js` measures a card and writes
  it to `--row-pad`, since the card's width depends on the space left on
  screen and is only knowable once laid out. It is capped at 30% of the screen
  so that on a phone, where a card is most of the viewport, the first card is
  not pushed out of sight; the cap never binds on a desktop. `--row-pad` also
  has a clamp() fallback in the CSS for when the script does not run, and is
  applied as a margin on the end cards, because a flex scroll container's
  trailing *padding* is not reliably counted in its scroll width while an
  item's margin always is. Card titles are positioned
  in percentages, not pixels, so they keep clear of the card's bottom curve
  at every card size — the corner radius is half the card's width, so the two
  scale together. `--work-pad` sets the breathing room around the row.
- **The card row** moves with the mouse. The row's travel
  (`scrollWidth - clientWidth`) is divided by the width of the screen to get a
  multiplying factor, and the row's position is the pointer's x position times
  that factor. So the far left of the screen is the first project, the far
  right is the last, and moving the mouse left moves the cards right by that
  much multiplied — no scrolling needed to reach anything. With twelve slots
  on a 1280px screen the factor is about 2, so the cards travel roughly twice
  as far as the mouse. Adding slots raises the factor. Mouse only: touch
  swipes natively. You can also scroll the row directly.
- **Smoothness.** Pointer events are only recorded; one animation frame does
  all the work, so the row is written once per frame however fast the mouse
  reports, and the gear is painted from the same value in the same frame
  rather than a frame later. Sizes are cached — reading `scrollWidth` in a
  pointer handler forces a layout on every mouse report. The row also eases
  the last short distance to the mapped position, which smooths out the step
  in the pointer's own resolution; it still settles exactly on the mapped
  position. `EASING` in `js/main.js` is the dial: higher is snappier, lower is
  smoother.
- **The Portfolio line opens in three beats**, driven by three classes that
  `js/main.js` adds in turn: `is-open` widens the O and reveals the gear on its
  track; `is-revealed` opens the panel and glides the line up to the top of the
  screen; `is-populated` brings the cards up, staggered 70ms apart. The beats
  overlap slightly so it reads as one movement, and take about 1.7s end to end.
  `BEAT_2_MS`, `BEAT_3_MS` and `SCROLL_MS` in section 3 set the pacing. The
  panel has to open *before* the page can glide — until it does, the document
  is not tall enough to bring the line to the top, so the scroll would stop
  short. Other lines open in one step, and the whole sequence is skipped under
  "reduce motion".
- **Timing.** The index lines open on `--dur-open` (620ms), separate from the
  `--dur-fast` / `--dur-base` / `--dur-slow` tokens the rest of the site uses,
  so the opening can be slowed without slowing page fades. If you change it,
  raise the fallback timeout in section 4 of `js/main.js` to match — it has to
  outlast the transition.
- **The O in PORTFOLIO** is the scroll indicator — a gear standing in for the
  letter. Closed, the track behind it is transparent, so only the gear shows.
  Open, the track fades in and widens into a pill and the gear becomes the
  handle sliding inside it. It turns as it travels, one full rotation per
  circumference covered, as a wheel of its own size would roll. Sized in `em`
  from `--o-size`, so it is exactly as tall as the capitals beside it and
  scales with the label. The gear is an inline SVG in `index.html`; swap the
  path for any shape you like, or change the tooth count by regenerating it.
- **The hero holds a drawing beside the name.** Two columns above 62em, stacked
  below. The image is shown whole (`object-fit: contain`), never cropped, so any
  proportions work — swap `.hero__art img` and set `width`/`height` to the file's
  real pixel size. Line art exported on a white background needs the white
  keying out first; see the note in `index.html`.
- **The front page opens with an intro.** It holds on the name for 1.5s, then
  carries the page down to the index while About, Portfolio and Contact arrive
  260ms apart. Scrolling is held off until they have landed — by swallowing
  wheel/touch/key events rather than `overflow: hidden`, which would also have
  blocked the glide. A click or keypress skips it, a deep link
  (`index.html#portfolio`) never triggers it, and it is switched off entirely
  under "reduce motion". `HOLD_MS`, `GLIDE_MS` and `STAGGER_MS` in section 6 of
  `js/main.js` set the pacing.
- **Cards run left to right in date order**, oldest first. The order lives in
  the markup — move an `<li class="card">` block to change it. Each project's
  page file number is fixed and does not follow display order, so reordering
  the row never touches the links.
- **The card under the cursor lifts.** It scales to 1.07, gains a light ring
  and a drop shadow, rises above its neighbours, and its cover goes from
  desaturated to full colour — while the other cards drop to 42% opacity, so
  the one you are pointing at is the only one at full strength. Keyboard focus
  gets the same treatment.
- **The wheel is eased.** A wheel notch normally steps the page in a fixed
  jump, and CSS `scroll-behavior` does not change that — it only covers anchor
  jumps. So `js/main.js` takes the wheel over and glides the page toward a
  target, `GLIDE` in section 7 setting how quickly. Notches accumulate if you
  spin quickly. Touch, keyboard, scrollbar dragging, pinch-zoom, sideways
  scrolling and anything inside its own scrollable box are all left native, and
  the whole thing is off under "reduce motion" — where an unanimated scroll is
  the correct behaviour.
- **Arrow keys step the row.** With the row focused (Tab to it), left and right
  move one card at a time and Home/End jump to either end. Keys pressed while a
  card itself is focused work too, and the page behind never scrolls. The scroller carries extra vertical padding to
  fit the enlarged card — `overflow-x: auto` clips vertically too, so without
  it the raised card would be cut off top and bottom.
- **A date line runs under the cards.** It lives inside the same scroll
  container as the row, so a year always travels with its card. Each slot is
  exactly one card wide — `main.js` publishes the card's width as `--card-w`
  and the slots use it — and shares the row's `--row-gap`, which is what keeps
  them aligned. The rule runs between the first and last markers — it is inset
  half a slot at each end, which is exactly where those pills sit. To move a year, move its `<span class="timeline__year">` into another
  slot; slots are in card order. The line's height is measured and taken out of
  the card height budget, so adding to it shrinks the cards rather than
  overflowing the screen.
- **There is no header bar.** Every page except the index carries a single
  fixed control in the top corner — the X — and that is the way home. The
  index needs none, and the footer carries the other links.
- **Type** — the name on the front page is Space Grotesk 700 (`--font-display`,
  loaded in `index.html`); everything else is the system sans stack.
- **Motion** is capped at 300ms and defined by `--dur-fast` / `--dur-base` /
  `--dur-slow`. Everything switches off automatically for visitors who have
  "reduce motion" enabled in their OS settings.
- **JavaScript is optional.** With it off, the pages render fully — they just
  don't fade between each other.

## Going live later

This is a plain static site, so hosting it is close to free of work whenever
you're ready — no build step to configure and nothing to change in the code:

- **GitHub Pages** — push the folder to a repo, then Settings → Pages → deploy
  from the `main` branch, root folder.
- **Netlify** or **Vercel** — drag the folder onto their dashboard, or connect
  the repo. No build command; publish directory is the root.
- **Any web host** — upload the files by FTP.

All internal links are relative, which is what makes it portable across all
three. Nothing is deployed yet; this runs locally as-is.
