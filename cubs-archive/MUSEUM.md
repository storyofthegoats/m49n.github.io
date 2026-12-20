# Session C · 2016 museum preview

Draft for review. The public homepage and navigation are unchanged. Serve this directory over HTTP, for example with `python3 -m http.server 8080`, then open the local root. The repository version loads shared indexes and the selected annual JSON. No build tools or remote scripts are needed.

## How to review

- Open the Year Gallery. The red marquee is an original architectural illustration. Letter tiles identify signers while photography awaits clearance. The final-out exhibit opens the verified 663-C /49, even though 663-B is the family identifier. Read the [Game 7 recap](https://www.mlb.com/news/chicago-cubs-win-2016-world-series-c207938228) for historical context.
- Search players, numbers, subsets or variations. The verified filter applies at issue level. Inspect the variation selector for individual evidence status. The photography filter now distinguishes nine action and two portrait entries.
- Open Players and find Derrek Lee. Five checklist entries should appear. Find Triple Threads under Products and browse all 45 rows. Mixed-team cards list every signer, with only Cubs signers counted.
- Mark the final-out variation owned. My Collection should count two of nine verified players and one of 21 verified issues. Change the owned version to the unverified /99. Both counts should return to zero in a clean browser. A bookmark toggles a want. Remove a selection by choosing its version and using the checked button.
- Open Curator. Review all 70 candidate entries including exclusions, inspect the 24 disputes and follow cited evidence. No specimen links confer display rights.

## Collection boundaries

Selections use the browser storage key `m49n.cubs.v1.selection` on the current origin. They stay on that browser and can be cleared by the browser or user. This preview tracks a single owned selection and a single wanted selection per issue. An owned issue without a specified variation qualifies when the issue is verified. A specified variation must itself be verified. No personal records are in the repository. Duplicate specimens, costs, notes, backup and restore remain Session E work.

## Acceptance record · 2026-12-20

The Node validator and independent Draft 2020-12 validation passed for the annual catalog, shared data and empty collection fixture. Chromium checks passed on the HTTP version and standalone preview at 320, 390, 768 and 1280 CSS pixels, with touch emulation on narrower viewports and reduced motion. Checks covered the paths above, pagination, page overflow, reload persistence, filter reset, eBay query code, source expansion and Escape dismissal.

Native iPhone Safari remains untested. Before release, repeat the checks on Safari, including opening the software keyboard, rotating the device, scrolling long source lists, closing the dialog, and reopening collection selections. The standalone preview and a hosted version have separate storage. No data migration is implied.

The initial HTML includes the 21 verified issue labels with external specimen links so a script-blocked view still opens to useful content. Refresh this static selection when the pilot changes. The standalone gallery export combines all records by surname in its static view. Neither view reproduces third-party photos.

## Session D · 2026-12-20

[Current photo register and verification counts](PHOTOGRAPHY.md). Chromium checks at the four listed widths passed on HTTP and the standalone file, including private front and back attachment, zoom, variation separation, reload and removal using a solid-color test fixture. No personal image was used in testing. Photo evidence opens reference links. My photos shows private attachments. The combined list sorts by Cubs surname with status under Filters.
