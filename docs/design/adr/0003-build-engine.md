# 0003: Build engine

**Status:** accepted, 2026-12-02. Revises the proposal of 2026-09-29, which kept Material for MkDocs on MkDocs 1.6
while Zensical was compared with it. Amends [0010](0010-toolkit-repository.md): from `v1.0.0` the toolkit is
TypeScript, installed with pnpm instead of pip.

## Context

Material for MkDocs has been in maintenance mode since November 2025, and its critical fixes end on 2027-05-05.
MkDocs 2.0 removes plugins and rewrites theming, with no migration path. Material's team now builds Zensical, which
reached 0.1.0 on 2026-11-05 and runs only its own built-in plugins.

The proposal of 2026-09-29 kept the sites on Material for MkDocs 9.7 and MkDocs 1.6, and compared Zensical with it.
Zensical 0.0.66 built both examples and the pilot vault, with one change to the generated configuration. The
side-by-side comparison in beta never ran.

Meanwhile the theme grew. Its script, `umccr.js`, holds the account menu, the catalogue, the search rows, the chat
panel and Mermaid in 1,842 lines, and its stylesheet restyles Material in 2,783. Both are hard to read and to test in
parts, and either engine would keep them that way, since Zensical renders Material's templates.

Whatever replaces the engine must keep three properties of the platform:

- **Sites run no code.** Every site shares one origin, where the sign-in page keeps the reader's tokens, so a script
  on one page could act as the reader on every site. Markdown that compiles to components, as MDX and VitePress's
  Markdown do, is code.
- **The contract stays.** Each site keeps its Markdown, its URLs and its Obsidian vault support.
- **Each site builds alone.** The site pipeline builds one site from a fetched source, with no access to GitHub, then
  publishes it to its own prefix.

## Decision

- **Sites build with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build)** from toolkit
  `v1.0.0`. **Sites keep the look they have today:** UMCCR's components draw the header, search box, sidebar, "On this
  page", breadcrumbs, title line, callouts, code blocks, pager and footer in place of Starlight's own, with today's
  stylesheet ported to them. Starlight provides the routes and the sidebar's data, and Pagefind the search index; the
  theme's components draw search and the colour scheme. Components are `.astro` files, and the chat panel is a Preact
  component.
- **The contract keeps its shape,** and every page keeps its URL. A site's settings move from `mkdocs.yml` to
  `docs-site.yml`, which holds only what a site decides (its slug, title, description, repository, docs folder, home
  page, nav, and a vault's settings); the toolkit works out the rest, such as the site's URL and each page's GitHub
  link, and `umccr-docs check` prints a site's `mkdocs.yml` converted. Pages are `.md` only: `.mdx` and `.mdoc` are
  refused, and Astro's MDX integration is not installed. The scan for code in pages runs on each page as Astro renders
  it. Staging writes each page's front matter itself, so Starlight's keys that add markup (`head`, `hero`, `banner`,
  `sidebar.attrs`) or links (`editUrl`, `prev`, `next`) cannot come from a page, and the content schema refuses them
  too.
- **Starlight's Markdown is the documented syntax:** CommonMark, GitHub's tables, task lists and footnotes, and
  `:::note` callouts. Material's `!!!` and `???` callouts keep working. Content tabs, attribute lists, keys,
  `==highlight==`, definition lists, abbreviations and inline code highlighting stop the build, with what to write
  instead. None of the three live sites' 254 pages used any of them on 2026-12-01.
- **Search is Starlight's Pagefind,** which runs WebAssembly in a web worker, with OrcaSonar's "Ask the docs" as its
  first row. ⌘K opens search; the chat panel has its own shortcut.
- **The toolkit is ported to TypeScript,** run by Node.js 24 LTS with pnpm 10 through corepack, its Python tests
  ported first. Its repository, `umccr/docs-toolkit`, and its command, `umccr-docs`, keep their names, and the
  commands keep their options, so the site pipeline's steps stay the same apart from the install.
- **`v1.0.0` is the first release on Astro,** after release candidates tried on one site at a time. Until every site
  has moved, fixes for the MkDocs toolkit are `v0.3.x` releases: from `main` until the Astro toolkit merges there, then
  from its `v0.3` branch.

The plan, with the toolkit's new layout and the steps, is docs-toolkit's
[Moving to Astro and Starlight](https://github.com/umccr/docs-toolkit/blob/main/docs/astro-starlight.md).

## Considered

- **Material for MkDocs until its fixes end, then Zensical.** No migration now, but Zensical is still 0.x, and moving
  to it keeps the theme as template overrides and one script.
- **VitePress, Docusaurus, or Next.js with Nextra or Fumadocs.** Mature, but by default their Markdown compiles to
  components: Vue in VitePress, MDX in the others. Sites would need a sandbox for their pages, or the platform an
  origin per site.
- **Bun instead of Node.js.** Faster installs, but Astro's own guide still warns that some integrations may not work
  on it, and CodeBuild's images do not ship it.
- **The toolkit in Python beside an Astro project.** Two runtimes and two lockfiles in every build, and the scan for
  code in pages has to run inside Astro's renderer anyway.

## Consequences

- **Site owners change little.** Their pages, URLs and look stay. Each replaces `mkdocs.yml` with the `docs-site.yml`
  that `umccr-docs check` prints, in the pull request that moves the site, and the registry's default `configPath`
  becomes `docs-site.yml`. A local preview needs Node.js 24 and pnpm instead of Python, and a clone of docs-toolkit.
  Authoring and Onboarding change with the settings, the syntax and the preview.
- **The site pipeline installs by release.** A toolkit release with `pnpm-lock.yaml` installs with Node.js 24,
  corepack and `pnpm install --frozen-lockfile`; an older one with pip, as before, until no site pins a `v0.x`
  release. The CI that builds `/platform/` installs the same way.
- **Pages' Content Security Policy gains `'wasm-unsafe-eval'`** for search. Pages still cannot hold scripts, so this
  lets only the platform's own code compile WebAssembly. Pagefind's worker is a file on the site,
  `pagefind/pagefind-worker.js`, which `script-src 'self'` already allows.
- **Readers see the same pages, with full page loads.** Material swapped pages in place. Starlight loads each page,
  so the chat panel keeps its conversation in session storage and reloads it from OrcaSonar's history. Each page type
  is compared with `v0.3` in screenshots before a site moves.
- **Starlight is still 0.x, and more of it is replaced.** The lockfile pins it; UMCCR's components take Starlight's
  props and route data, not its markup; each upgrade is a pull request in docs-toolkit that builds its examples
  strictly and compares screenshots.
- **Sites move one at a time,** each pinned to a release candidate through beta and prod, before 2027-05-05:
  OrcaSonar's site first, then `/platform/`, then the management knowledgebase. `v1.0.0` then becomes the latest
  release.
