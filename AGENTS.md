# Personal website

## Start with the right version

- Check `git status -sb`, `git diff`, `git diff --cached`, `git remote` and `git worktree list` before editing. Preserve the owner's uncommitted work, including manual rollbacks.
- When restoring a page, compare the current published page, the owner's reference and the relevant Git history. Check whether the local remote-tracking branches are stale. An uncommitted draft in another worktree may predate the published version.
- Use matching committed source and assets when available. Public HTML has rendered PHP, per-request nonces, counters and sometimes injected analytics. Keep those out of source. Never overwrite an entire listing to restore one entry.

## Projects and articles

- A project card, its long-form article and a Blog listing are separate things. An article can belong to Projects. Keep the existing section unless the owner explicitly requests a move or cross-listing. A request about a return link changes navigation only.
- **Generals Modernized** and **In the 1st Degree Enhanced** are project articles. Keep them in `project.html` on both sites. Use `default/generals-modernized.html` and `classic/generals-modernized.html` as references for the return links.
- Project articles end with `<h4><a href="project.html">Go back to list of projects</a></h4>` inside `#content`. Blog articles link to `blog.html` with “Go back to list of articles”. Check the destination in both themes after regenerating a page.
- Default's `script/site.js` recognizes article markup by `headingBlog` or `tableContents`. The project return link selects Projects in the menu. Check that a project article highlights Projects and an ordinary blog post still highlights Blogs.
- For a Blog listing, update the `#blog-articles` tables in both themes. Default derives `images/blogs/<slug>.png` from the article URL. Check the date, thumbnail and working link.

## Project listings

- Compare the new entry with `#generals-modernized` in **each theme's own** `project.html`. Keep the table row, its fragment link and the matching entry under `#projects` in sync.
- Both source ports show **Project page**, **Download** and **GitHub** in that order. Download goes to the project's `/releases/latest`. Generals Modernized uses `images/generals-modernized/menu.jpg` (the ship at sea). In the 1st Degree Enhanced uses `images/degree-ruby.png` (Ruby in her studio). Preserve these screenshots even if the article header or social preview differs.
- **Default** builds cards with `default/script/project-showcase.js`. It reads the first text node of the `h2`, the direct child image and the first description paragraph. Keep parentheses inside link text. Check the card and expanded view separately. Project page and Download stay visible, with GitHub under “+1 more” on the card.
- **Classic** renders plain HTML. Place an actual `<img class="preview center">` directly after the `h3`. A text link or placeholder loses the preview. Use meaningful alt text and the screenshot's aspect ratio, with `width: 100%; max-width: 400px; height: auto;`. Center the whole status paragraph and color only the Active label green. Keep the `<hr>` inside the entry.
- Before committing or publishing, open the listing at `project.html#<slug>` on desktop and a narrow phone. With JavaScript disabled on Classic, check that the image loads inline, stays centered and fits the screen. Compare the centered status and green Active label with Generals Modernized. Follow the project link and the article's return link in both themes.

## Authoring and review

- Keep Default and Classic content, paths and destinations consistent. Default uses the existing site JavaScript. Classic must work without JavaScript. Use static figures and captions that make sense on their own.
- For Markdown, check `publisher.py`, `publishers/base.py`, `parsers/markdown/parser.py`, `articles/templates/` and `publishers/tests/`. Use supported linked figures and captions. Avoid custom controls, collapsible contents and extra scripts unless requested.
- The Article Publisher adds a contents list, counter and blog footer. Compare its output before replacing a hand-edited page. The publisher copies only missing images, so verify both runtime copies when replacing a source image.
- Keep source material in `articles/` and runtime assets under the appropriate site root. Verify local links, image loading, return navigation and layout at desktop and phone widths, with JavaScript disabled for Classic. Use local preview URLs for both themes. Keep the production domain separate from the preview port.
- Review the final diff, including untracked files, and run `git diff --check`. Keep sitemap changes scoped to changed pages. For local offline assets use `tools/build_offline_manifest.py` and verify the corresponding version marker.

## Publishing

Work locally until the owner authorizes an upload. Git pushes require separate authorization. Previous deployment notes describe past approvals only. Before deploying, read [release notes](docs/assistant-release-20261025.md) and [handoff](docs/assistant-handoff.md).

| Local root | FTP root | Public site |
| --- | --- | --- |
| `default/` | `/personal-website/` | https://www.richardorilla.website/ |
| `classic/` | `/site6/` | https://classic.richardorilla.website/ |
| `guides/` | `/guides/` | https://guides.richardorilla.website/ |

- Preserve relative paths under each root. The guides domain already serves `/guides/`, so `guides/Ultima7.html` is public at `https://guides.richardorilla.website/Ultima7.html`.
- Reuse the saved FileZilla website connection. Keep credentials private and outside Git. Upload only requested runtime files. Exclude documentation, tests, tools, local caches and backups.
- Back up existing destinations privately. Stage transfers under temporary names, verify completion and checksums, then replace the destinations. Avoid directory mirroring or remote cleanup.
- For a partial release, start from the current **live** `offline-manifest.json`. Update only uploaded asset hashes and sizes. Preserve untouched entries, including server line endings. Keep production metadata separate from the checkout.
- Publish dependencies first, then pages, then `offline-manifest.json` and finally `offline-version.json`. Verify final FTP checksums and public HTTPS responses.
- Check the public pages in a fresh browser using the URLs visitors open. If cached CSS or JavaScript is stale, compare the referenced asset with the uploaded bytes. Version affected references when needed and verify the rendered pages again. Allow time for public HTML to refresh after a verified FTP replacement.
