# Ace Innovation Nexus website (static rebuild)

A 14-page static version of the site. It is self-contained and does not affect
the React app in the repository root.

- `build.py` holds all the text; `src/` holds styles, script, fonts and images.
- Run `python3 build.py` from this folder (Python 3 only, nothing to install).
  It writes the finished site to `dist/`, and a single-page preview to `preview/`.
  Both are generated, so neither is committed.
- To publish, upload the contents of `dist/` to any static host.
- `404.html` must be served with a 404 status, so don't carry over the
  "send everything to index.html" rewrite from the root `vercel.json`.

## Compared with the React app

`/our-work`, `/about`, `/associated-brands`, `/acedemy`, `/partnerships` and
`/1-percent-club` keep their current addresses. The rebuild has no `/admin`,
blog posts, analytics or `/work` page, and no redirects for the old aliases
(`/network`, `/brands`, `/careers`, `/onepercent`).
