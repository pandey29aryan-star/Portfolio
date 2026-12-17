# pandeyaryan.com

Aryan Pandey's robotics and mechanical design portfolio. It's a static site
built from plain HTML, CSS and vanilla JavaScript, with no build step and no
dependencies. It is hosted on GitHub Pages at **https://pandeyaryan.com**.

## Updating the live site

Edit the files, then in GitHub Desktop **commit to `main`** and **push origin**.
GitHub Pages republishes automatically within about a minute.

## Previewing locally

```bash
python3 -m http.server 8000     # then open http://localhost:8000
```

## Layout

```
index.html              Home: CNC-plotter hero, project cards, about, contact
about.html              Bio + contact details
404.html                Shown for any missing address (uses root-relative links)
CNAME                   Custom domain for GitHub Pages (added by GitHub)
css/style.css           All styles; colour and type tokens are at the top
js/main.js              All behaviour (hero plotter, warp grid, reveals, etc.)
js/plot-drawings.js     The hero's drawings: title, sheet number, callouts
js/plots/<id>.js        Toolpaths for each drawing, loaded only when needed
projects/project-N.html One page per project (numbers are fixed, not display order)
images/                 Photos (JPEG), line art (PNG), video posters, icons
videos/                 Muted, looping H.264 clips
```

| File | Project |
|---|---|
| project-1 | CNC Conversion |
| project-2 | FIRST Robotics Competition |
| project-3 | VEX Over Under |
| project-4 | VEX High Stakes |
| project-5 | FPV Drone |
| project-6 | Inverted Pendulum |
| project-7 | Robotic Dog V1 |
| project-8 | Robotic Dog V2 |
| project-9 | TechTrike |

## Adding media

**Photos:** rotate them upright, cap the long edge at 2400 px and save as JPEG at
quality 85. Then add them to a page inside a `media-stack` (single) or
`media-stack media-stack--two` (side by side). Always include `width`,
`height` and `alt`.

**Videos:** trim, strip the audio and compress, then grab a poster frame:

```bash
ffmpeg -ss START -t LENGTH -i input.MOV -an \
  -vf "scale='if(gt(iw,ih),min(1280,iw),-2)':'if(gt(iw,ih),-2,min(1280,ih))',fps=30" \
  -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -movflags +faststart videos/NAME.mp4
ffmpeg -ss 0.5 -i videos/NAME.mp4 -frames:v 1 -q:v 4 images/NAME-poster.jpg
```

Embed with `autoplay muted loop playsinline preload="metadata"` and the poster.

## Link previews and icons

Each page's `<head>` has Open Graph tags. The home and about pages use
`images/og-card.jpg`; project pages use their first photo. The icons are
`images/favicon.svg`, `favicon-32.png` and `apple-touch-icon.png`.
