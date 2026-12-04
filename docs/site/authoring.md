# Authoring

Sites are written in Markdown, configured by `mkdocs.yml`, and built by `umccr-docs` with the platform theme. Every
site gets the same theme, Markdown extensions and scripts; a site configures its content, not its presentation.

## What your `mkdocs.yml` may set

`site_name`, `site_description`, `site_author`, `site_url`, `copyright`, `repo_url`, `repo_name`, `edit_uri`,
`edit_uri_template`, `docs_dir`, `nav`, `not_in_nav`, `exclude_docs`, `draft_docs`, `validation`, `extra`,
`extra_css` (stylesheets inside `docs_dir`), and `plugins` limited to `search` and `tags`.

Everything else is the platform's: `theme`, `markdown_extensions`, `extra_javascript`, `hooks`, `site_dir` and the
rest, and the `extra` settings that add scripts or are written into one (`polyfills`, `analytics`, `consent` and
`scope`). `umccr-docs check` names
any key it rejects. `site_url` must be `https://docs.umccr.org/<slug>/`, and `use_directory_urls` stays on.

Optional settings under `extra`:

```yaml
extra:
  platform:
    source_format: markdown   # or obsidian
```

## Markdown

Available on every site: admonitions (`!!! note`), collapsible blocks (`??? note`), content tabs, task lists,
`==highlight==`, footnotes, definition lists, abbreviations, attribute lists, Markdown inside HTML blocks, code
highlighting, heading permalinks and Mermaid diagrams. Bare URLs (`https://...`, `www....`) and email addresses are
links, as on GitHub and in Obsidian.

How a page looks follows from what it holds. Its first paragraph is the lead, set larger under the title. Under the
title, a GitHub icon opens the page's file in your repository (from `repo_url` and `edit_uri`), after the `updated:`
date from its front matter if it has one; `hide: [meta]` leaves that line out. A code block's header names its language, `terminal` for shell, and `title="mkdocs.yml"`
names a file instead. The toolkit's basic example, `examples/basic-site/` in umccr/docs-toolkit, has a Components page
with every element; `umccr-docs serve` in that folder previews it.

A ```` ```mermaid ```` code block is drawn as a diagram when the page opens, with Mermaid 11 in its strict security
mode: no `click` actions, and markup in labels is sanitised. A diagram fits the page; a click on one that had to
shrink shows it at full size, scrolling sideways, and another click fits it again. A diagram that does not parse
shows as its text, and the browser's console says why. Diagrams are drawn in the reader's browser, so neither
`umccr-docs check` nor the strict build checks them: preview them with `umccr-docs serve`.

Links between pages are relative paths to `.md` files, as in any MkDocs site. A link that leaves `docs_dir`, such
as `../README.md`, is rewritten to the file in your repository on GitHub, so it keeps working, whatever its label:
``[`make check`](../Makefile)`` too. Images must be inside `docs_dir`.

Only files git would commit are built: anything your `.gitignore` excludes never reaches the site, and neither do
dotfiles or dot-directories.

## Not allowed

Every site shares one browser origin, where the sign-in page keeps your session tokens, as the portal apps do. So a
site cannot bring its own code:

- no `<script>` elements, and no `extra_javascript`;
- no HTML event handlers (`onclick=`, `onerror=`, and so on), in HTML or in attribute lists (`{ onclick=... }`);
- no `<iframe>`, `<object>`, `<embed>` or `<base>`;
- no `javascript:` links;
- no files under `assets/javascripts/` or `assets/umccr/` in `docs_dir`: the theme's scripts are served from there;
- no pages ending in `.markdown`, `.mdown`, `.mkdn` or `.mkd`: MkDocs publishes them, but only `.md` pages are
  checked, so rename them to `.md` (from toolkit `v0.3.3`).

The same goes for front matter and `mkdocs.yml` values, which the theme shows as they are, and for HTML, SVG and
XML files in `docs_dir`, which readers can open directly. Those files must be saved as UTF-8, the encoding they are
served and checked in. Pages are checked as they are built, after attribute lists, entities and front matter take
effect, and `umccr-docs verify-site` checks the built site again before it is published.

HTML in code is fine: it is shown, not run. That includes fenced and indented code blocks, inside lists and
admonitions too, and inline code.

## Obsidian vaults

Set `extra.platform.source_format: obsidian` and point `docs_dir` at the vault folder. The build turns Obsidian's
syntax into Markdown the engine understands.

```yaml
docs_dir: PlatformServices
extra:
  platform:
    source_format: obsidian
    home: Home.md                       # published as the site's front page
    properties: [status, priority, lead, updated]   # shown in a card at the top of each note
    obsidian:
      prefer_folders: [Projects]        # which note a name means when several folders have one
      sort_orders:
        priority: [Low, Medium, High]   # lowest first; a DESC sort then lists High first
```

| Obsidian | On the site |
| --- | --- |
| `[[note]]`, `[[note\|label]]`, `[[folder/note]]` | links, resolved by filename as Obsidian does |
| `[[note#Heading]]`, `[[#Heading]]` | links to the heading |
| wikilinks in frontmatter, such as `domains: ["[[area]]"]` | links in the properties card and in tables |
| ```` ```base ```` blocks | tables, computed from frontmatter when the site is built |
| ```` ```tasks ```` blocks (the Tasks plugin) | lists of the vault's tasks, found when the site is built |
| `> [!note] Title` callouts, including `-` and `+` folding | admonitions |
| `%% comments %%` | removed |
| `==highlight==`, `- [ ]` tasks | rendered |

When a name matches notes in several folders, `prefer_folders` decides; otherwise a note in the linking note's own
folder wins; otherwise the build reports the link as ambiguous. Write `[[folder/note]]` to be explicit.

A link to a note that is not in the vault, such as one nobody has written yet, shows as its plain `[[note]]` text,
as Obsidian shows an unresolved link. The build warns with the note and line, and publishes the rest of the site.

**Bases.** The build supports `filters` with nested `and`, `or` and `not`; `==` and `!=`; `.contains(...)`;
`.contains(link("note"))`, where `link("Folder/note")` matches by the note's name; `file.inFolder("Folder")`; and
`table` views with `name`, `filters`, `order`, `sort` and `limit`, using frontmatter properties and `file.name`,
`file.folder` and `file.path`. A view's `filters` narrow the block's. `properties.<name>.displayName` renames a
column. Without a sort order, text sorts alphabetically. Tables reflect the vault when the site was built, so they
update on the next publish.

`this` is the note the block is in, as in Obsidian. `this.file.name`, `this.file.path`, `this.file.folder` and
`this.<property>` can be a value (`type == this.type`), a link target (`link(this.file.name)`, or `link(this.parent)`
for a frontmatter link), or the property a filter tests. A domain note lists the projects that link to it with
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

Paths are from `docs_dir`, such as `Projects/alpha.md`, so keep `docs_dir` at the vault's root, the folder that holds
`.obsidian/`. Like Bases tables, lists reflect the vault when the site was built, and `14 days ago` counts back from
that day.

**Not supported:** embeds (`![[...]]`), block references (`[[note#^block]]`), Dataview, Bases formulas, view types
other than `table`, and in Tasks blocks, placeholders (`{{query.file.path}}`), `show tree`, `explain` and the
filters, sorts and groups not listed above. The build stops and names the note and line rather
than publish something wrong.

## Checking your work

```sh
umccr-docs check   # the contract
umccr-docs build   # a strict build: broken Markdown links fail it; wikilinks to missing notes warn
umccr-docs serve   # a live preview on http://127.0.0.1:8000
```
