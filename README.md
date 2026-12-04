# Lilypad Pre-School website (prototype)

A static replacement for https://www.lilypadpreschool.co.uk/ that can be hosted for free.

## How it works

- `pages/` holds the content of each page. Edit the text here.
- `static/assets/styles.css` holds the design.
- `build.mjs` wraps each page in the shared header and footer and writes the finished site to `dist/`.

Build it with Node (no packages to install):

    node build.mjs

Then open `dist/index.html`, or upload the `dist/` folder to any static host.

## Before this can go live

- Yellow dashed boxes on the pages are questions for the committee. Remove each one once answered.
- Documents (policies, newsletters, forms) still link to the old site. Copy them into `static/documents/` and update the links before the old site is switched off.
- Photos are placeholders until parental consent for web use is confirmed.
- The enquiry form is not connected to anything yet.
- The charity number is missing from the footer.
- Remove the yellow "Prototype" bar and the `noindex` line in `build.mjs`.

## Preview link

`dist/` is published to the `gh-pages` branch, which GitHub Pages serves. To update the preview after a change:

    node build.mjs
    cd dist && git init -q -b gh-pages && git add -A && git commit -qm "Publish" && git push -f <repo url> gh-pages
