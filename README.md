# SOBEK ROV — website

A five-page static site for the SOBEK underwater robotics team. No build step, no
framework, no server. Open `index.html` and it runs.

```
index.html            Home + interactive 3D vehicle viewer
engineering.html      Subsystem hotspots, spec tables, power/signal flow, telemetry HUD
testing.html          Waterproofing, hydrostatic test, trim, challenges
gallery.html          Filterable gallery with lightbox
team-sponsors.html    Leadership, academic sponsor, sponsorship tiers, direct contact
spec-sheet.html       One-page A4 spec sheet (prints to PDF)
css/style.css         All styling
js/content.js         >>> EVERYTHING YOU EDIT LIVES HERE <<<
js/main.js            Nav, content rendering, gallery filter + lightbox
js/stl-viewer.js      Three.js viewer
js/telemetry-sim.js   Simulated pilot telemetry
assets/models/        sobek-rov.stl (primary), sobek-rov.glb (optional), + base64 copies
assets/vendor/        three.js, STLLoader, OrbitControls, GLTFLoader (offline fallback)
assets/fonts/         Inter + JetBrains Mono (embedded in the CSS, so file:// works)
tools/embed-model.py  Regenerates the base64 model copy after you swap the STL
```

## 1. Fill in the content

Open **`js/content.js`**. Every editable string is in one object: vehicle specs,
subsystems, competitions, team, sponsors, testing notes, gallery slots, contact
links.

Anything the team has not confirmed is left as a bracketed note:

```
'[ADD: team email]'
```

**A missing value renders as nothing at all.** Empty strings and `[ADD: ...]`
notes are both treated as "no data": no placeholder chip, no dash, no empty box,
nothing a visitor can see. Search the file for `[ADD:` to find every gap, then
replace the text and it appears on the site.

Blocks that lose all their data hide themselves rather than standing empty:

- a spec row with no value is left out of the table
- a comparison column only appears once at least half its cells have data
- a sponsor tier with no fee shows the tier without the fee line
- with no photos or videos the gallery page shows one plain line and the Gallery
  link is hidden in the header nav, the drawer and the footer until a photo is added
- with no contact details the contact section, the footer contact column and the
  links pointing at them are removed
- the PDFs (`spec-sheet.html`, `sponsor-kit.html`) follow the same rules, so
  regenerate them after filling data in

Gaps still in the file:

| Where | What |
| --- | --- |
| `contact.email`, `contact.links[]` | team email, Instagram, LinkedIn, YouTube, GitHub |
| `competitions[1..2].specs` | Ranger vehicle name/depth, RoboBoat hull and autonomy stack, season results |
| `vehicle.specGroups` → Software and control | flight firmware, control modes, topside software |
| `sponsors.tiers[].fee` | contribution level per tier |
| `sponsors.note` | confirm the tier benefits |
| `testing.checkpoints[].date` / `.result` | test dates and measured results |
| `testing.results[]` | leak incidents, other measured numbers |
| `gallery.items[].src` | your photos and videos |
| `team.leadership[].portrait` | team portraits |
| `meta.ogImage`, `meta.siteUrl` | social preview image and the live domain |

## 2. Swap in your own STL

1. Drop the new file in `assets/models/sobek-rov.stl` (same name, no code change).
2. Regenerate the offline copy so double-clicking `index.html` still works:

```
python3 tools/embed-model.py assets/models/sobek-rov.stl
```

That writes `assets/models/sobek-rov.stl.js` (base64 of the same mesh). Browsers
block reading local files from a page opened by double-click, which is why the
copy exists. If you host the site on a server, the `.stl` file is read directly
and the copy is only a fallback.

The viewer auto-centres and auto-scales any model, so a different vehicle size
needs no changes. If the new model's shape is different, nudge the hotspot
anchors in `content.js` (`vehicle.subsystems[].anchor`, normalised -1..1 in model
space: x left/right, y bottom/top, z rear/front).

An optional faster-loading `.glb` sits next to it; set `model.preferGlb: true`
to load that instead when the site is served over http.

## 3. Add gallery media

Put files in `assets/img/gallery/` and set `src` on the matching item in
`content.js`, e.g. `src: 'assets/img/gallery/pool-trial.jpg'`. Video items accept
an `.mp4` path or a YouTube link is not supported — use a local file.

## 4. Regenerate the spec sheet PDF

The PDF is a snapshot of `content.js`. After editing content, rebuild it:

```
# in a browser: open spec-sheet.html, then Print > Save as PDF (A4)
```

or with Chrome headless:

```
google-chrome --headless --print-to-pdf=assets/sobek-rov-spec-sheet.pdf spec-sheet.html
```

## 5. Deploy

Upload the whole folder to any static host (GitHub Pages, Netlify, Cloudflare
Pages, cPanel). Nothing needs configuring. All paths are relative.

## Notes

- **Three.js** loads from jsDelivr first and falls back to `assets/vendor/` if the
  CDN is unreachable, so the site still works at a venue with no internet.
- **No contact forms.** Contact is direct email and social links only.
- **The telemetry HUD is a simulation.** It is not connected to the vehicle and
  shows no recorded data; it is labelled as simulated in the UI.
- **Reduced motion** is respected: auto-rotate, reveal animations and the
  telemetry loop all stop when the OS asks for less motion.
- **Fonts** are embedded in `css/style.css` as base64 so they load from file://.

## Theme, comparison and sponsor kit (latest)

- **Light theme is the default.** White page, `#0077B6` for structure and body-tinted text, `#38BDF8` only for fills, borders and chips. The header toggle (moon / sun, left of "Sponsor SOBEK") switches to the original dark theme and remembers the choice in `localStorage['sobek-theme']`. The 3D viewer rebuilds its background, grid, ground, fog, lights and material on every toggle (`js/stl-viewer.js`, `applyTheme`).
- **Comparison table** lives in its own section on `index.html` (`#compare`). Rows are in `js/content.js` under `comparison`. Explorer is real data; the Ranger and RoboBoat columns stay hidden until at least half their cells are filled in. At 720px and below the table stacks into one card per spec row.
- **Sponsor kit**: `sponsor-kit.html` (print-optimised, two A4 pages) and `assets/sobek-sponsor-kit.pdf`. Linked from the index sponsor band, every page footer, and the sponsorship section of `team-sponsors.html`. Fees, partner names and reach figures come from `js/content.js`; while they are empty those lines and columns simply do not appear.

Regenerate the sponsor kit PDF after editing the page:

```bash
node -e "const p=require('puppeteer-core');(async()=>{const b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox']});const g=await b.newPage();await g.goto('file://' + process.cwd() + '/sponsor-kit.html',{waitUntil:'load'});await g.pdf({path:'assets/sobek-sponsor-kit.pdf',format:'A4',printBackground:true,margin:{top:0,bottom:0,left:0,right:0}});await b.close();})()"
```
