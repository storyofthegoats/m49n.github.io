# Chicago Autograph Archive — PROJECT.md
Status: Session D photo review in progress | 2026-12-20 | schema 1.0.0

## Mission
An illustrated, source-backed museum of manufacturer-certified Chicago Cubs baseball card autographs, hosted on m49n.com. Make the universe of collectible cards discoverable without endless marketplace searches.

## Scope and counting
- Phase 1: officially MLB-licensed, Topps-branded products, release years 2016–2026; 2016 pilot first. Extend backwards only after this range is established. Include active and retired players if the card itself identifies or depicts them as Cubs; current roster membership alone is insufficient.
- Bowman (including Bowman Chrome), other distinct brands and historical licensed manufacturers are separate later expansions. Topps Chrome, Heritage, Archives, Stadium Club, Finest and other Topps-branded lines are in scope; determine licensing and branding for each product, not just manufacturer.
- Include factory-certified signatures, not aftermarket/IP autographs, facsimile signatures, unsigned cards or standalone redemption vouchers. Track redemptions and checklist-only issues, but do not count unverified or unfulfilled issues as confirmed collectible specimens. Checklists may include future/canceled issues.
- A distinct autograph subset/design/card number is one issue. Numbered-only issues qualify as an issue; parallel treatments of the same issue are separate variation records. Never assume an unnumbered base exists. Record a representative variation if only a parallel is physically confirmed. Multi-signature issues can link multiple subjects; only Cubs subjects count toward player completion.
- One player across all years gets one permanent ID; one product per release year/edition; one issue per distinct identity. Never recycle IDs or derive them from mutable descriptions. Stable prefixed opaque IDs assigned once, e.g. p-000001, prod-000001, i-000001, v-000001. IDs are global within each type; next IDs based on highest existing, not array index. Correct records in place; keep retired IDs as redirects in a later migration if necessary.
- Count verified physical issues and unique Cubs signers separately. The owned verified issue denominator excludes checklist-only and out-of-scope records. Player completion = qualifying Cubs signers represented by at least one owned qualifying issue/variation for that release year. Research completion is a separate measure: reviewed products / enumerated candidate products; never equate a lack of records with a complete year. See RESEARCH.md.

## Architecture
Static GitHub Pages; no database server or login initially. Annual JSON catalogs (data/years/YYYY.json), shared players and products, source and image manifests, and a catalog index. Data is independent of JavaScript and presentation. Browser fetches only selected year initially; a future generated lightweight search index supports cross-year queries. Personal holdings stored in browser localStorage with versioned JSON import/export, not committed to this public repository. No cross-device synchronization, encryption, authentication or automatic backup initially. Avoid personal data in public assets, telemetry or exports shared with others.
Use the shared Draft 2020-12 schema, schemaVersion 1.0.0. Each document has a kind and records, except collection backups and catalog index. Keep immutable record IDs and increment schemaVersion for breaking changes; migrations preserve ownership.
Future site files: index.html, museum.css, museum.js. Photos stored under images/YYYY/ using ID-based filenames, compressed WebP thumbnails and optional detail images; lazy loading, dimensions, alt text, attribution. No image downloads/hotlinks without appropriate rights.

## Experiences (Session C and later)
1. Year Galleries: chronological exhibition, historical context, featured cards, player groups and complete qualifying issue view.
2. Player Archive: all verified issues per player with year and product filters.
3. Product Archive: explore products and autograph subsets with issue/variation distinctions.
4. My Collection: private browser-local ownership, wants, acquisition cost and notes; player vs issue completion; backup/import and exact specimen tracking.
5. Curator dashboard: product coverage, verification status, conflicting evidence, photo rights and missing specimens. Public research facts only.
Design: editorial museum, navy and aged ivory, large images, subtle catalog typography, mobile Safari first, accessible keyboard controls and reduced motion; action/portrait filter. eBay search links generated from exact card details, not used as the catalog source of truth. Clearly mark unverified and missing photography; never use generated cards as evidence.

## Sessions and gates
A — Foundation: schema, empty pilot files, source/image standards, validation and permanent documentation. No invented data or live site changes.
B — 2016 research: enumerate candidate products, source-backed player/product/issue records, note coverage and conflicts, physical evidence and rights-cleared imagery where available. No unsupported completeness claims. Validate all data; present counts and gaps before approval.
C — Museum: reusable responsive UI with four modes, curator dashboard, real 2016 data; mobile Safari and desktop acceptance tests. No public navigation link until approved.
D — Photography: acquire licensed/permitted/own images; optimize, verify card identity, document rights; maintain placeholders where unavailable.
E — Collection: local persistence, backup/restore, duplicate copies, costs and wish list; regression test ID stability.
F — Expansion: 2017–2026 in annual batches, then backwards; variations, Bowman and other brands by explicit scope revision.

## Change log
2026-12-20: initial foundation. No catalog research performed. 2016 is planned, all other years deferred.

2026-12-20: [Session B research pilot](RESEARCH-2016.md). 2016 in progress. 2017–2026 deferred. Museum work awaits review.

2026-12-20: [Session C museum preview](MUSEUM.md). Four views and curator dashboard on the draft branch. Native Safari acceptance and design review pending.

2026-12-20: [Session D photo review](PHOTOGRAPHY.md) and combined signer list. Public photo permissions outstanding.
