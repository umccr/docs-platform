# Project

What docs.umccr.org is for, who uses it, where it stands and what is still open: the place to start for anyone
joining the platform team, a person or a coding agent. [Tech stack](tech.md) covers what it is built with and the
conventions for changing it, and [Design](design.md) how it fits together and the decisions behind it.

## What docs.umccr.org is

docs.umccr.org is authenticated documentation for UMCCR staff. Each site is written and reviewed in its own
repository, and published at `https://docs.umccr.org/<slug>/` when it changes. Everything in between belongs to this
repository, `umccr/docs-platform`: sign-in, hosting, the site registry and both pipelines; and to
[umccr/docs-toolkit](https://github.com/umccr/docs-toolkit), the build toolkit and the theme. `/` redirects to
`/platform/`, this site, whose front page is the [catalogue](index.md) of every site.

Readers sign in with their UMCCR Google Workspace account, as in the UMCCR portal apps, and every request is checked
before anything is served. A chat panel on every page answers questions from the published documentation, with links
to its sources, through [OrcaSonar](https://github.com/umccr/orcasonar), a separate service.

## Who uses it

| Who               | How                                                                                                                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Readers           | UMCCR staff, signed in through the `data-portal-<stage>` Cognito pool. Every signed-in reader can read every site and ask the chat panel; see [Reading](reading.md).                                                     |
| Site owners       | Teams that publish a site from their own repository: a `docs-site.yml` and their Markdown, with no workflow, environment or secret. See [Onboarding a repository](onboarding.md) and [Authoring](authoring.md).          |
| The platform team | Owns this repository and the site registry, deploys the platform, releases the toolkit and theme, and hears about failed releases in the alerts Slack channel. See [Deploying](deploy.md) and the [Runbook](runbook.md). |
| OrcaSonar         | Indexes the documents each publish exports into its ingest bucket, and answers the chat panel. It is deployed from its own repository.                                                                                   |

## Where it fits

| Repository                       | Owns                                                                                                                                       |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `umccr/docs-platform` (this one) | hosting, sign-in, the site registry, the dispatcher and both pipelines; the conventions; the `/platform/` site                             |
| `umccr/docs-toolkit`             | the `umccr-docs` toolkit and the theme, released as git tags that the registry pins ([ADR-0010](../design/adr/0010-toolkit-repository.md)) |
| `umccr/infrastructure`           | the `docs-app` Cognito client and the docs certificate (Terraform)                                                                         |
| `umccr/orcasonar`                | the chat API, its knowledge base and the bucket documents are exported to                                                                  |
| participating repositories       | their Markdown and `docs-site.yml` (`mkdocs.yml` on a `v0.3` release)                                                                      |

[ADR-0008](../design/adr/0008-infrastructure-in-docs-platform.md) records why the infrastructure lives here rather than
with UMCCR's other Terraform and CDK.

## Principles

Every change keeps to these. [Design](design.md) has the reasons.

1. **Documentation stays where it is written.** A site's Markdown lives and is reviewed in its own repository, and
   reaches the platform only as the commit that was pushed. Nothing private is copied into this repository.
2. **Nothing is served without sign-in.** CloudFront checks the session before it serves a page; only the sign-in
   page and a few public files are open. Every signed-in UMCCR reader can read every site, and the chat can quote it.
3. **Sites cannot run code.** Every site shares one browser origin, where the sign-in keeps its tokens. The theme and
   its one script are the platform's, and the contract rejects scripts, event handlers, frames and `javascript:` links
   in Markdown, configuration and files alike.
4. **Building never holds publishing rights.** The build step can write nothing but its artifacts. Each publish runs
   as `docs-publisher`, narrowed to the release's own site.
5. **The live site only moves forward.** A release that fails leaves the site as it was, and an older release never
   replaces a newer one.
6. **A merge here changes no other site.** Every site builds with a toolkit release tag that the registry pins, and
   moves to a new one deliberately; a release in `umccr/docs-toolkit` changes no site until then.
7. **One pipeline for every site.** Adding a site adds a registry entry, never a pipeline, role or secret.
8. **This repository is public.** It holds platform code and documentation, never credentials or private content.
   Account IDs and resource names may appear where they are needed ([SECURITY.md](../../SECURITY.md)).

## Stages

| Stage | Account | Hostnames                               | Deployed                                                                                                  |
| ----- | ------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| beta  | dev     | `docs.dev.umccr.org`                    | by pipeline 1's Beta stage; every site release publishes here first                                       |
| prod  | prod    | `docs.umccr.org`, `docs.prod.umccr.org` | by pipeline 1's Prod stage, after the `PromoteToProd` approval; site releases follow dev with no approval |

Both pipelines run in the toolchain account: `UMCCR-DocsInfrastructure` deploys the hosting stack, and
`UMCCR-DocsSitesPipeline` publishes the sites. The stg account has run no docs stage since 2026-10-21.
[Design](design.md#hostnames) has how the hosts are wired.

## Where it stands, on 2026-12-08

| Date       | Milestone                                                                                                                                                                                                                                                                                                     |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-10-13 | The beta hosting stack and the toolchain stack deployed by hand from the branch, and the organisation webhook created.                                                                                                                                                                                        |
| 2026-10-15 | The chat panel answers in dev, through OrcaSonar.                                                                                                                                                                                                                                                             |
| 2026-10-20 | `main` protected by a ruleset; the site pipeline runs one release at a time.                                                                                                                                                                                                                                  |
| 2026-10-21 | Merged to `main` and tagged `v0.1.0`; the stg stage removed; prod's hosting stack deployed once its `umccr.org` records and certificate were in place; `/platform/` and the knowledgebase published to dev and prod through the site pipeline. `v0.1.1` put the theme's script back in the toolkit's package. |
| 2026-10-27 | `v0.1.2`: a wikilink to a missing note warns instead of stopping a site from publishing.                                                                                                                                                                                                                      |
| 2026-10-28 | The repository's new layout, and `/platform/` publishes the platform's own pages. `v0.2.0`: a new look for every site, from the classification banner and the catalogue to the chat panel docked beside the page.                                                                                             |
| 2026-10-30 | `v0.2.1`: bare URLs are links on every site, and the knowledgebase's Tasks queries publish as task lists. OrcaSonar's own pages registered as `/orcasonar/`.                                                                                                                                                  |
| 2026-11-04 | `v0.3.0`: a GitHub link under each page's title instead of "Edit this page", no classification banner, "On this page" marks the section a link went to, and Mermaid diagrams. `v0.3.1`: links labelled with code are rewritten like any other, so the knowledgebase publishes again.                          |
| 2026-11-11 | The toolkit and theme move to their own repository, `umccr/docs-toolkit`, with their history and their tags from `v0.2.0` ([ADR-0010](../design/adr/0010-toolkit-repository.md)); every site, `/platform/` too, builds with `v0.3.1` from there.                                                              |
| 2026-11-18 | Sites build with umccr/docs-toolkit's latest release, looked up when each release starts, unless the registry pins one ([ADR-0011](../design/adr/0011-latest-toolkit-release.md)): a toolkit release no longer needs a pull request here.                                                                     |
| 2026-12-08 | Every site builds with toolkit `v1.0.0`, on Astro and Starlight, from `docs-site.yml` ([ADR-0003](../design/adr/0003-build-engine.md)): each moved on its release candidate, `v1.0.0-rc.3`, by 2026-12-07, and follows the latest release again.                                                              |

Today `UMCCR-DocsHostingStack` runs in dev and prod, deployed by pipeline 1, and `/platform/`, the knowledgebase and
`/orcasonar/` (the `docs/` folder of OrcaSonar's repository) publish to both through the site pipeline. All three
build with umccr/docs-toolkit's latest release, `v1.0.0` from 2026-12-08, from `docs-site.yml`. The chat panel answers in dev, where OrcaSonar runs. OrcaSonar's own
prod deploy is tracked in its repository.

## Open items

| Open item                                                                                                                                                                       | Where it is decided                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| The site pipeline's pip install for `v0.x` toolkit releases, removed once no site may need to go back to `v0.3`; the `v0.3` line gets fixes until 2027-05-05.                   | [ADR-0003](../design/adr/0003-build-engine.md); docs-toolkit's [plan](https://github.com/umccr/docs-toolkit/blob/main/docs/astro-starlight.md) |
| Prod's canonical host: `DOCS_CANONICAL_HOST` set to `docs.umccr.org`, so the other prod host redirects to it.                                                                   | `infrastructure/config.ts`; [Deploying](deploy.md#step-8-prod), step 3                                                                         |
| Whether sites ask the dispatcher through GitHub OIDC instead of the public function URL; proposed and deferred on 2026-10-15.                                                   | [ADR-0009](../design/adr/0009-dispatch-from-github-actions.md)                                                                                 |
| `umccr/docs-toolkit`'s rulesets, and immutable releases for the tags it carried over, `v0.2.0` to `v0.3.1`, made with `--latest=false` so that none becomes the sites' toolkit. | [its repository settings](https://github.com/umccr/docs-toolkit/blob/main/CONTRIBUTING.md#repository-settings)                                 |
| The `ci` checks required on `main`, and the `v*` tags protected.                                                                                                                | [Repository settings](runbook.md#repository-settings)                                                                                          |
| `umccr/infrastructure`'s docs branch merged; it is already applied to dev and prod.                                                                                             | `umccr/infrastructure`                                                                                                                         |
| A private security review, an accessibility check and an operational readiness review, and a check that a personal Google account cannot sign in to prod.                       | the [implementation plan](../plans/implementation-plan.md#production)                                                                          |
| Secret scanning, push protection and Dependabot for this repository.                                                                                                            | the repository's settings                                                                                                                      |

The [implementation plan](../plans/implementation-plan.md#6-rollout) tracks the rollout item by item.

## Vocabulary

| Term              | Meaning                                                                                                                                                                                                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| site, slug        | one documentation site, served at `/<slug>/`. The slug is also its prefix in the docs bucket and in OrcaSonar's ingest bucket, and never changes once published                                                                                                                       |
| registry          | `DOCS_SITES` in `infrastructure/sites.ts`: each site's slug, repository and title, and, where it differs from the defaults, its branch, settings file, docs paths, toolkit ref and stages. The dispatcher's routes, the edge function's slug table and the catalogue all come from it |
| docs paths        | the globs whose changes publish a site; a push that changes none of them starts nothing                                                                                                                                                                                               |
| toolkit, theme    | `umccr-docs`, the command in `umccr/docs-toolkit` that checks, builds, verifies, exports and publishes a site, and the theme it ships                                                                                                                                                 |
| toolkit ref       | the `umccr/docs-toolkit` release a site builds with: `latest` (`DOCS_TOOLKIT_REF`), which each release resolves to the latest release's tag, unless the site pins a tag or commit                                                                                                     |
| contract          | what a site's `docs-site.yml` and Markdown may contain; see [Authoring](authoring.md)                                                                                                                                                                                                 |
| release           | one build and publish of one site, numbered per site; an older release never replaces a newer one                                                                                                                                                                                     |
| dispatcher        | the Lambda the organisation webhook sends every push to; it starts a release for a push that changes a registered site                                                                                                                                                                |
| fetch build       | the CodeBuild project that clones a release's commit and starts the site pipeline with it                                                                                                                                                                                             |
| pipeline 1        | `UMCCR-DocsInfrastructure`: deploys the hosting stack to beta and prod, and updates the toolchain stack                                                                                                                                                                               |
| site pipeline     | `UMCCR-DocsSitesPipeline`, pipeline 2: builds each release, then publishes it to dev and prod                                                                                                                                                                                         |
| `docs-publisher`  | the role in each stage account that the publish steps assume, narrowed to one site per run                                                                                                                                                                                            |
| session cookie    | `__Host-docs_session`: set by the session Lambda after sign-in, and checked by the edge function on every request, for 8 hours                                                                                                                                                        |
| documents         | each published page as plain Markdown with metadata, exported to OrcaSonar for the chat                                                                                                                                                                                               |
| beta, prod        | the stages; beta runs in the dev account                                                                                                                                                                                                                                              |
| toolchain account | the bastion account, where both pipelines, the dispatcher and the fetch build run                                                                                                                                                                                                     |

## Where to read more

| Page                                                        | For                                                                                                        |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| [Tech stack](tech.md)                                       | what the platform is built with, the repository's layout and commands, and the conventions for changing it |
| [Design](design.md)                                         | how publishing, sign-in and the chat fit together, the decisions and the risks                             |
| [Deploying](deploy.md)                                      | every deploy step, the verification checklist and troubleshooting                                          |
| [Runbook](runbook.md)                                       | releases, keys, readers, registering and removing sites, and moving sites to a toolkit release             |
| [Changelog](changelog.md)                                   | what changed in each release                                                                               |
| [Publishing contract](publishing.md)                        | what the platform guarantees site owners                                                                   |
| [README](../../README.md)                                   | the repository on GitHub                                                                                   |
| [umccr/docs-toolkit](https://github.com/umccr/docs-toolkit) | the toolkit and theme: their code, tests, changelog and releases                                           |
| [Design records](../design/adr/README.md)                   | each decision, with its reasons                                                                            |
| [Issues](../issues/README.md)                               | write-ups of problems found, and how they were resolved                                                    |
