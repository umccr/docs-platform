# Tech stack and conventions

How docs.umccr.org is built, how this repository is laid out, and the conventions for changing it, for anyone working
in it, a person or a coding agent. What the platform is for and where it stands is in [Project](project.md); how it
fits together, in [Design](design.md).

## The stack

| Part | What |
| --- | --- |
| Infrastructure | AWS CDK in TypeScript: `aws-cdk-lib` `^2.269.0`, the `aws-cdk` CLI `^2.1141.0` and `constructs` `^10.8.0` |
| Shared constructs | `@orcabus/platform-cdk-constructs` `^1.9.8`: UMCCR's accounts and the SSM names of shared resources, so no account ID is written here |
| Infrastructure checks | `cdk-nag` `^3.0.2`: the AwsSolutions pack, as a CDK validation plugin in the tests |
| Language | TypeScript `~5.9.3`, strict |
| Runtimes | Node.js 22 or later for the CDK app and CI (`.nvmrc`); Node.js 24 on arm64 for the Lambdas; `cloudfront-js-2.0` for the edge function |
| Package manager | pnpm `10.34.5` through Corepack |
| Sign-in page | Amplify `^6.22.1`, bundled by esbuild `^0.28.2` when the app is synthesized |
| Lambdas | the session Lambda checks tokens with `aws-jwt-verify` `^5.2.1`; the dispatcher matches docs paths with `minimatch` `^11.0.4`. AWS SDK v3: `client-secrets-manager` in both, `client-dynamodb` and `client-codebuild` in the dispatcher |
| Toolkit and theme | `umccr-docs` from [umccr/docs-toolkit](https://github.com/umccr/docs-toolkit), at its latest release unless a site pins one (`DOCS_TOOLKIT_REF`): from `v1.0.0`, Astro and Starlight on Node.js 24, installed with pnpm; before it, Material for MkDocs on MkDocs 1.6 with Python 3.12, installed with pip; and the theme's copy of Mermaid. Its [CONTRIBUTING.md](https://github.com/umccr/docs-toolkit/blob/main/CONTRIBUTING.md) lists their versions |
| Tests | jest `^30.5.1` with ts-jest for the CDK app and the code it deploys |
| Lint and format | ESLint `^10.14.0` with typescript-eslint and Prettier `^3.9.6` for the CDK app |
| Repository checks | pre-commit, `4.7.0` in CI, with its hooks pinned by commit: detect-secrets `1.5.0`; actionlint `1.7.12` and zizmor `1.30.1` for the workflows; pre-commit-hooks `6.0.0` |

The CDK app's versions are the ranges in `package.json`, and `pnpm-lock.yaml` pins what is installed. The checks are
pinned in `.pre-commit-config.yaml`, and the toolkit's dependencies in its own repository. Everything runs in
ap-southeast-2, except the docs certificate, which CloudFront needs in us-east-1.

## Layout

```text
docs-platform/
├── bin/deploy.ts              # the CDK app: the DocsInfrastructurePipeline toolchain stack
├── infrastructure/            # stacks and constructs
│   ├── sites.ts               # the site registry
│   ├── config.ts              # per-stage settings: hosts, the session key's generation, OrcaSonar's API
│   ├── stage/                 # DocsHostingStack: bucket, CloudFront, edge function, session Lambda, publisher role
│   └── toolchain/             # pipeline 1, the dispatcher, the fetch build and the site pipeline
├── app/                       # the code those stacks deploy
│   ├── auth-web/              # the /_auth/ sign-in page (Amplify), and token.js for the chat panel
│   ├── session/               # the session Lambda
│   ├── edge/                  # the viewer-request CloudFront Function
│   ├── dispatcher/            # the webhook dispatcher Lambda
│   └── static/                # public files: the 404 page, robots.txt, favicon
├── test/                      # jest tests for all of the above, with cdk-nag
├── docs/
│   ├── site/                  # this site, /platform/, published by the site pipeline
│   ├── design/                # design pages exported from the design documents, and the design records (adr/)
│   ├── plans/                 # the proposal and the implementation plan
│   └── issues/                # write-ups of problems found and how they were resolved
├── mkdocs.yml                 # this site's configuration
└── Makefile                   # every command below
```

The toolkit and theme, `umccr-docs`, are in [umccr/docs-toolkit](https://github.com/umccr/docs-toolkit): the
package, its tests and examples, and the `docs-site.yml` template sites start from
([ADR-0010](../design/adr/0010-toolkit-repository.md)).

## Commands

Node.js 22 or later with pnpm through Corepack, and [pre-commit](https://pre-commit.com). Run `corepack enable` once.

| Command | Does |
| --- | --- |
| `make install` | pnpm packages, and the pre-commit git hook with its hooks' environments |
| `make check` | dependency audit, then the pre-commit hooks on every tracked file: secrets, the workflows with actionlint and zizmor, and the CDK app's lint and formatting |
| `make test` | jest with cdk-nag |
| `make synth` | the CDK app |
| `make fix` | formatting and lint fixes |
| `make audit-fix` | overrides that force patched dependency versions |
| `make clean` | build output, and what a preview of this site leaves; `node_modules` stays |

CI builds this site with the toolkit release and settings file its registry entry names, as the site pipeline does.
To preview it, install that release as any site owner does ([Onboarding](onboarding.md#2-add-the-settings)) and run
its `serve` at the repository root, with `--config` the entry's `configPath`.

## Tests and CI

- **jest** (`test/`): synthesizes the stacks with cdk-nag's AwsSolutions checks; runs the generated viewer-request
  function in a harness against cookies the session Lambda's code minted; and covers the session Lambda and its
  signing key, the dispatcher, the sign-in page, the site registry, and pipeline 1's trigger paths.
- **CI** (`.github/workflows/ci.yml`), on every pull request and every push to `main`: "Strict build of the platform
  site", with the toolkit release and settings `/platform/`'s registry entry names, which its summary shows, installed
  as the site pipeline installs it; "CDK app tests, lint and synth"; and "Workflows and secrets", the pre-commit hooks. `main`'s ruleset should require all three ([Repository
  settings](runbook.md#repository-settings)).
- **Pipeline 1** runs the jest tests again before it synthesizes.
- **The toolkit's tests**, its theme's scripts among them, and the builds of its examples run in umccr/docs-toolkit's
  CI.

## Conventions

- **This repository is public.** It holds platform code and documentation, never credentials or private content.
  Account IDs and resource names are not secrets and may appear where they are needed, though the CDK app takes
  account IDs from `@orcabus/platform-cdk-constructs` and the site pipeline reads bucket names from SSM at run time.
  detect-secrets and pre-commit's key checks catch credentials on each commit and in CI, and GitHub secret scanning
  and GitGuardian on each push; reviewers check the rest ([SECURITY.md](../../SECURITY.md)).
- **Everything is pinned.** Each pre-commit hook by commit SHA with its version in a comment, and pre-commit itself by
  version in CI; npm packages by `pnpm-lock.yaml`; every third-party action by full commit SHA with its version in a
  comment; and each release of a site by one toolkit release, the latest's tag or the tag or commit the site pins, never
  a branch.
- **Changes reach `main` through pull requests.** Review there is the only gate before prod for `/platform/`, which
  publishes from each merge with no approval, and for the registry. The toolkit's changes are reviewed in
  umccr/docs-toolkit, and reach the sites with its next release.
- **Nothing is named for OrcaBus.** The pipelines and the hosting stack are `UMCCR-Docs…`, tagged
  `umccr-org:Product: Docs`, though the repository follows the OrcaBus service layout.
- **The platform's pages are in `docs/site/`**, and publish with the merge that changes them. A link from them to a
  file outside `docs/site/` becomes a link to that file on GitHub. A decision gets a
  [design record](../design/adr/README.md); a problem that needs a lasting record, a [write-up](../issues/README.md).
- **Toolkit releases** are semantic versions, `0.y.z` until the contract and the engine settle, tagged in
  umccr/docs-toolkit with a changelog entry and a GitHub release
  ([its release steps](https://github.com/umccr/docs-toolkit/blob/main/CONTRIBUTING.md#release)). Every site that
  pins none builds with the latest from its next push ([Toolkit releases](runbook.md#toolkit-releases),
  [ADR-0011](../design/adr/0011-latest-toolkit-release.md)).

## Change these together

| When you change | Also change |
| --- | --- |
| a site's entry in `infrastructure/sites.ts` | nothing else here: the dispatcher's routes, the edge function's slug table and the catalogue all derive from it. The site's `docs-site.yml` has the same `slug`; on a `v0.3` release, its `mkdocs.yml` has `site_url` `https://docs.umccr.org/<slug>/`. For `/platform/`, keep `configPath` and `toolkitRef` on one line each: CI reads them |
| `DOCS_TOOLKIT_REF` | nothing for a toolkit release: it is `latest`. Keep its line as it is: CI reads it, and `test/sites.test.ts` checks it. A tag there would pin every site that pins none of its own, and must be released in umccr/docs-toolkit first |
| how the latest release is found, `RESOLVE_LATEST_TOOLKIT` in `infrastructure/toolchain/fetch-build.ts` | CI's "Install the toolkit" step, which finds it the same way; `test/sites.test.ts` checks that they match |
| `DOCS_DOMAIN_NAMES` | the Cognito callback URLs (`umccr/infrastructure` `cognito_aai/app_docs.tf`) and the certificate (`umccr_docs_domain`) |
| `SONAR_API_URLS` | OrcaSonar's hosts: the content pages' Content Security Policy and `/_auth/env.js` take their values from it |
| OrcaSonar's stateful stack or ingest bucket name | `ORCASONAR_INGEST_BUCKET_NAME_PREFIX` in `infrastructure/config.ts` |
| where umccr/docs-toolkit keeps its engine pins | `INSTALL_TOOLKIT` in `infrastructure/toolchain/sites-pipeline.ts`, which must still install every ref a site or a rollback may name, and CI's "Install the toolkit" step |
| pipeline 1's trigger paths | the literal lists in `test/pipeline-stack.test.ts`; CodePipeline takes at most 8 patterns in each |
| the session key | `DOCS_SESSION_KEY_GENERATION` in `infrastructure/config.ts`, never the secret's value ([Rotate the session key](runbook.md#rotate-the-session-key)) |

## Deliberate, though it can look wrong

- **The session key is in the edge function's code.** CloudFront KeyValueStore's data API is not permitted in UMCCR's
  accounts, so the key reaches the function at deploy time. Anyone in the stage account who can read the function can
  read the key; they can generally read the content bucket too ([Design](design.md#sign-in)).
- **The dispatcher's function URL is public.** The organisation webhook has to reach it, and it checks the signature
  before it parses anything. [ADR-0009](../design/adr/0009-dispatch-from-github-actions.md) proposes replacing it, and
  is deferred.
- **No approval before prod for site releases.** Documentation changes no data and no running system, and a failure in
  dev stops the release before prod.
- **A toolkit release changes the sites with no change here.** Sites that pin no release build with umccr/docs-toolkit's
  latest, looked up when each release starts ([ADR-0011](../design/adr/0011-latest-toolkit-release.md)). Review and
  release there are the gate, and each run still builds with one tag, which its variables record.
- **Pipeline 1 ignores Markdown, even under `app/`.** A README beside the code deploys nothing.
- **The toolkit builds untracked files.** A local preview shows a page before it is committed, so a hand publish
  builds from a clean export of the commit ([Publishing by hand](deploy.md#publishing-by-hand)).
