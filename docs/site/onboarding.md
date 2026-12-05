# Onboarding a repository

Publishing a repository's documentation at `https://docs.umccr.org/<slug>/`. Your repository gets one settings file
and nothing else: no workflow, GitHub environment or secret.

## 1. Choose a slug

The slug is the site's path. It is permanent, so choose it with care:

- lowercase letters, digits and inner hyphens, at most 49 characters;
- not a confidential project or repository name: the registry is public;
- `platform` and `sites` are taken.

## 2. Add the settings

Copy the toolkit's [`templates/docs-site.yml`](https://github.com/umccr/docs-toolkit/blob/main/templates/docs-site.yml)
to your repository's root as `docs-site.yml`, and set `slug`, `title`, `repository` and `docs`, the folder that holds
your pages; [Authoring](authoring.md#your-docs-siteyml) lists every key. For an Obsidian vault, add `format: obsidian`
([Obsidian vaults](authoring.md#obsidian-vaults)).

Preview locally the way the site pipeline builds, with the release your site will build with: until `v1.0.0` is
released, the newest `v1.0.0` release candidate on the toolkit's
[releases](https://github.com/umccr/docs-toolkit/releases) page; after it, the latest release, unless your registry
entry pins another. You need Node.js 24.

```sh
git clone --branch <release> https://github.com/umccr/docs-toolkit.git ~/docs-toolkit
(cd ~/docs-toolkit && corepack pnpm install --frozen-lockfile)
node ~/docs-toolkit/scripts/cli.ts serve   # in your repository: http://localhost:4321/<slug>/
```

Fix anything `node ~/docs-toolkit/scripts/cli.ts check` reports; see [Authoring](authoring.md).

## 3. Register the site

Ask the platform team, or open a pull request against
[`infrastructure/sites.ts`](https://github.com/umccr/docs-platform/blob/main/infrastructure/sites.ts) in this
repository. The entry needs three fields; the rest have defaults that suit a repository laid out like the template:

| Field | Default | Meaning |
| --- | --- | --- |
| `slug` | required, such as `my-service` | the site's path |
| `repo` | required, such as `umccr/my-service` | the repository that holds the site |
| `title` | required | the site's name in the catalogue |
| `description` | none | one line for the catalogue |
| `branch` | `main` | pushes to this branch publish the site |
| `configPath` | `docs-site.yml` | where your settings are |
| `docsPaths` | `docs/**` and `docs-site.yml`, beside your settings | a push that changes none of these publishes nothing |
| `toolkitRef` | `latest` | the release of the toolkit and theme your site builds with: umccr/docs-toolkit's latest when each release of your site starts, or a release tag that pins it |
| `stages` | dev, then prod | where it is published |

Until `v1.0.0` is released, the latest release is a `v0.3` one, which reads `mkdocs.yml`, so a new site's entry pins
`toolkitRef` to the newest `v1.0.0` release candidate.

When the pull request merges, the infrastructure pipeline adds your site to the routing table, the catalogue and
the dispatcher. If the organisation's AWS Connector for GitHub app is limited to selected repositories, an
organisation owner also adds yours to it.

## 4. Push

The next push to your branch that changes your docs paths publishes the site: first to docs.dev.umccr.org, then to
docs.umccr.org, usually within minutes. It appears in the [catalogue](index.md) and becomes searchable in the chat
panel shortly after.

If the build fails, the platform team is notified with the pipeline's report; the site stays as it was.
