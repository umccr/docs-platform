# Authoring

Sites are written in Markdown, set up by `docs-site.yml`, and built by `umccr-docs` with the platform's theme. Every
site gets the same theme, Markdown and scripts; a site sets its content, not its presentation.

This page is for toolkit `v1.0.0` and its release candidates, which build with Astro and Starlight. A site still on a
`v0.3` release has a `mkdocs.yml` instead: see
[Authoring for v0.3](https://github.com/umccr/docs-platform/blob/eb4d045/docs/site/authoring.md), and
[Moving from mkdocs.yml](#moving-from-mkdocsyml) below.

## Your `docs-site.yml`

One file at your repository's root. Copy the toolkit's
[template](https://github.com/umccr/docs-toolkit/blob/main/templates/docs-site.yml) and fill it in:

```yaml
slug: my-service                                 # the site's path, docs.umccr.org/my-service/
title: My service
description: What my-service does, in one line.  # optional
repository: https://github.com/umccr/my-service  # optional: each page links its file here
docs: docs                                       # the folder of pages, from this file
nav:                                             # optional: without it, pages go by folder and file name
  - Home: index.md
  - Guide:
      - guide/setup.md
      - guide/writing.md
```

| Key | Meaning |
| --- | --- |
| `slug` | the site's path; the same as its registry entry's |
| `title` | the site's name, in the header and the tab title |
| `description` | one line about the site, for search engines |
| `repository` | `https://github.com/<owner>/<repo>`: the GitHub icon on each page opens the page's file there, and links that leave the docs folder go there |
| `branch` | the branch those links name, if not `main` |
| `docs` | the folder that holds the pages, relative to `docs-site.yml` |
| `home` | the page published as the site's front page, if not `index.md`, such as `Home.md` |
| `nav` | the navigation: a page, `Title: page`, `Title: https://...` or `Title: /path/` for a link, or `Title:` and a list for a section |
| `format` | `markdown`, the default, or `obsidian` for an Obsidian vault |
| `properties`, `obsidian` | for a vault: see [Obsidian vaults](#obsidian-vaults) |

That is every key: the platform owns the theme, the Markdown, the scripts and where the site is published, and
`umccr-docs check` names any other key it finds.

## Markdown

GitHub's Markdown: headings, lists, task lists, tables, footnotes, strikethrough, code blocks with highlighting, and
bare URLs and email addresses as links. And:

- **Callouts.** `:::note`, `:::tip`, `:::caution` or `:::danger`, the text, then `:::`; `:::note[Before you push]`
  gives one a title. MkDocs's `!!! note "Title"` and folded `??? note` still work, so a page needs no change.
- **Diagrams.** A ```` ```mermaid ```` code block is drawn as a diagram when the page opens, with Mermaid 11 in its
  strict security mode: no `click` actions, and markup in labels is sanitised. A diagram fits the page; a click on
  one that had to shrink shows it at full size. A diagram that does not parse shows as its text, and the browser's
  console says why. No build check reads diagrams, so preview them.
- **Code.** A code block's header names its language, `terminal` for shell, and `title="docs-site.yml"` after the
  language names a file instead.

How a page looks follows from what it holds. Its first paragraph is the lead, set larger under the title. Under the
title, a GitHub icon opens the page's file in your repository, after the `updated:` date from its front matter if it
has one. Front matter `hide:` takes `meta` (that line), `toc` ("On this page"), `navigation`, `path` (the
breadcrumbs) and `footer` (previous and next). The toolkit's basic example, `examples/basic-site/` in
umccr/docs-toolkit, has a Components page with every element.

**Links** between pages are relative paths to `.md` files, as on GitHub, and every one is checked: a link to a page
that is not there, or to a heading the page does not have, stops the build. A heading's anchor is its text in
lowercase, with hyphens for spaces and punctuation dropped, as on GitHub. To link to a place that is not a heading,
start it with `<a id="my-anchor"></a>` and link to `#my-anchor`. A link that leaves the docs folder, such as
`../README.md`, goes to the file on GitHub when `repository` is set. Images must be inside the docs folder.

Only files git would commit are built: anything your `.gitignore` excludes never reaches the site, and neither do
dotfiles or dot-directories.

### Markdown that stops the build

MkDocs drew these and Starlight would not, so `umccr-docs check` stops at the line, outside code, and says what to
write instead:

| Written for MkDocs | Write instead |
| --- | --- |
| content tabs, `=== "Tab"` | a heading for each tab |
| attribute lists, `{ #id .class }` | nothing: a heading takes its anchor from its text |
| keys, `++ctrl+k++` | `<kbd>Ctrl</kbd>+<kbd>K</kbd>` |
| highlighting, `==text==` | `<mark>text</mark>`, in Obsidian vaults too |
| definition lists | a list with each term in bold, or a table |
| abbreviations, `*[HTML]: ...` | the term in full where it first appears |
| inline code highlighting: inline code that starts with `#!` and a language | plain inline code |

## Not allowed

Every site shares one browser origin, where the sign-in page keeps your session tokens, as the portal apps do. So a
site cannot bring its own code:

- no `<script>` elements;
- no HTML event handlers (`onclick=`, `onerror=`, and so on);
- no `<iframe>`, `<frame>`, `<object>`, `<embed>`, `<applet>` or `<base>`;
- no `javascript:` or `vbscript:` links;
- pages are `.md` only: `.mdx` and `.mdoc` pages, which can run components, are refused, and `.markdown`, `.mdown`,
  `.mkdn`, `.mkd` and `.mdwn` pages must be renamed to `.md`;
- no files under `_astro/` or `pagefind/` in the docs folder, and none named `favicon.svg`, `404.html` or
  `sitemap-*.xml`: the platform publishes its own there.

The same goes for front matter and `docs-site.yml` values, which the theme shows as they are, and for HTML, SVG and
XML files in the docs folder, which readers can open directly. Those files must be saved as UTF-8, the encoding they
are served and checked in. Pages are checked as they are built, and `umccr-docs verify-site` checks the built site
again before it is published.

HTML in code is fine: it is shown, not run. That includes fenced and indented code blocks, inside lists and callouts
too, and inline code.

## Obsidian vaults

Set `format: obsidian` and point `docs` at the vault's folder, the one that holds `.obsidian/`. The build turns
Obsidian's syntax into Markdown the site understands.

```yaml
slug: my-vault
title: My vault
repository: https://github.com/umccr/my-vault
docs: Vault
format: obsidian
home: Home.md                     # published as the site's front page
properties: [status, priority, lead, updated]   # shown in a card at the top of each note
obsidian:
  prefer_folders: [Projects]      # which note a name means when several folders have one
  sort_orders:
    priority: [Low, Medium, High] # lowest first; a DESC sort then lists High first
```

| Obsidian | On the site |
| --- | --- |
| `[[note]]`, `[[note\|label]]`, `[[folder/note]]` | links, resolved by file name as Obsidian does |
| `[[note#Heading]]`, `[[#Heading]]` | links to the heading, checked as any link to a heading is |
| wikilinks in front matter, such as `domains: ["[[area]]"]` | links in the properties card and in tables |
| ```` ```base ```` blocks | tables, computed from front matter when the site is built |
| ```` ```tasks ```` blocks (the Tasks plugin) | lists of the vault's tasks, found when the site is built |
| `> [!note] Title` callouts, including `-` and `+` folding | callouts |
| `%% comments %%` | removed |
| `- [ ]` tasks | rendered |

When a name matches notes in several folders, `prefer_folders` decides; otherwise a note in the linking note's own
folder wins; otherwise the build reports the link as ambiguous. Write `[[folder/note]]` to be explicit.

A link to a note that is not in the vault, such as one nobody has written yet, shows as its plain `[[note]]` text,
as Obsidian shows an unresolved link. The build warns with the note and line, and publishes the rest of the site.

**Bases.** The build supports `filters` with nested `and`, `or` and `not`; `==` and `!=`; `.contains(...)`;
`.contains(link("note"))`, where `link("Folder/note")` matches by the note's name; `file.inFolder("Folder")`; and
`table` views with `name`, `filters`, `order`, `sort` and `limit`, using front matter properties and `file.name`,
`file.folder` and `file.path`. A view's `filters` narrow the block's. `properties.<name>.displayName` renames a
column. Without a sort order, text sorts alphabetically. Tables reflect the vault when the site was built, so they
update on the next publish.

`this` is the note the block is in, as in Obsidian. `this.file.name`, `this.file.path`, `this.file.folder` and
`this.<property>` can be a value (`type == this.type`), a link target (`link(this.file.name)`, or `link(this.parent)`
for a front matter link), or the property a filter tests. A domain note lists the projects that link to it with
`domains.contains(link(this.file.name))`. A `this` property that is missing or a list stops the build, rather than
match nothing.

**Tasks.** A ```` ```tasks ```` block lists the vault's checkboxes that match it, as the Tasks plugin does: the same
order and groups, each task's fields (`➕ 2026-10-01`, `📅 ...`, `✅ ...`; only the emoji in `short mode`) and a link to
the note and heading it is under. The build supports:

- filters: `done`, `not done`; `description`, `path`, `folder`, `filename` and `heading` with `includes`,
  `does not include`, `regex matches` and `regex does not match`; `has` and `no` `created`, `start`, `scheduled`,
  `due`, `done` and `cancelled` `date`; and those dates (`starts` for the start date) with `before`, `after`, `on`,
  `on or before` and `on or after` a date: `2026-10-28`, `today`, `yesterday`, `tomorrow`, `14 days ago` or
  `in 2 weeks`;
- filters in parentheses joined by `AND`, `OR` or `XOR`, or negated by `NOT`, such as
  `(heading includes Actions) OR (path includes Inbox/)`; to mix operators, add parentheses;
- `sort by` status, priority, urgency, a date, description, path, filename or heading, and `group by` folder,
  filename, path or heading, either with `reverse`; `limit`, `limit groups`, `short mode`, `full mode`, and `hide` and
  `show` of the backlink, the task count and each field.

Paths are from the vault's folder, such as `Projects/alpha.md`. Like Bases tables, lists reflect the vault when the
site was built, and `14 days ago` counts back from that day.

**Not supported:** embeds (`![[...]]`), block references (`[[note#^block]]`), Dataview, Bases formulas, view types
other than `table`, and in Tasks blocks, placeholders (`{{query.file.path}}`), `show tree`, `explain` and the
filters, sorts and groups not listed above. The build stops and names the note and line rather than publish
something wrong.

## Checking your work

With the toolkit installed ([Onboarding](onboarding.md#2-add-the-settings)), in your repository:

```sh
umccr-docs check   # docs-site.yml and every page: each problem, at its line
umccr-docs build   # check, then build the site into site/
umccr-docs serve   # a live preview on http://localhost:4321/<slug>/
```

The toolkit's [Checks and errors](https://github.com/umccr/docs-toolkit/blob/main/docs/checks.md) lists every message
and what to do about it.

## Moving from `mkdocs.yml`

`umccr-docs check --config mkdocs.yml` prints your settings written as `docs-site.yml`, with a note for each key it
leaves out, and stops. Save what it prints as `docs-site.yml` beside `mkdocs.yml`, and fix anything
`umccr-docs check` then reports, such as content tabs or a link to a heading that is not there. Your site's registry
entry moves to `docs-site.yml` before your pull request merges, so ask the platform team first
([Runbook](runbook.md#move-a-site-to-toolkit-v1)). Your pull request deletes `mkdocs.yml`.
