import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, test } from '@jest/globals';
import { touchesDocs } from '../app/dispatcher/dispatch';
import { AppStage } from '../infrastructure/stages';
import { catalogueFor } from '../infrastructure/stage/hosting-stack';
import {
  dispatchRegistry,
  DOCS_SITES,
  DOCS_TOOLKIT_REF,
  DocsSite,
  getDocsSites,
  LATEST_TOOLKIT_REF,
  MAX_SLUG_LENGTH,
  REFUSED_TOOLKIT_TAGS,
  resolveDocsSite,
  validateDocsSites,
} from '../infrastructure/sites';
import { RESOLVE_LATEST_TOOLKIT } from '../infrastructure/toolchain/fetch-build';
import { INSTALL_TOOLKIT_RELEASE } from '../infrastructure/toolchain/sites-pipeline';

/** A site with only the required fields, and whatever a test sets. */
const site = (overrides: Partial<DocsSite> = {}): DocsSite => ({
  slug: 'example',
  repo: 'umccr/example',
  title: 'Example',
  ...overrides,
});

/** A registered site with its defaults filled in, as the dispatcher and the hosting stack see it. */
const registered = (slug: string) =>
  resolveDocsSite(DOCS_SITES.find((entry) => entry.slug === slug)!);

describe('registry', () => {
  test('is valid', () => {
    expect(() => validateDocsSites(DOCS_SITES)).not.toThrow();
  });

  test.each([
    [AppStage.BETA, ['platform', 'management-knowledgebase', 'orcasonar']],
    [AppStage.PROD, ['platform', 'management-knowledgebase', 'orcasonar']],
  ])('publishes the expected sites to %s', (appStage, slugs) => {
    expect(getDocsSites(appStage).map((entry) => entry.slug)).toEqual(slugs);
  });

  test('publishes the knowledge base from its own repository with the latest toolkit release, on pushes that change the vault', () => {
    expect(registered('management-knowledgebase')).toMatchObject({
      repo: 'umccr/management-knowledgebase',
      branch: 'main',
      configPath: 'docs-site.yml',
      docsPaths: ['PlatformServices/**', 'docs-site.yml'],
      toolkitRef: DOCS_TOOLKIT_REF,
    });
  });

  test('publishes OrcaSonar from its docs folder with the latest toolkit release, and not on code-only pushes', () => {
    const orcasonar = registered('orcasonar');
    expect(orcasonar).toMatchObject({
      repo: 'umccr/orcasonar',
      branch: 'main',
      configPath: 'docs-site.yml',
      toolkitRef: DOCS_TOOLKIT_REF,
    });

    const publishes = (file: string) => touchesDocs([file], orcasonar.docsPaths);
    expect(publishes('docs/runbook.md')).toBe(true);
    expect(publishes('docs-site.yml')).toBe(true);
    expect(publishes('mkdocs.yml')).toBe(false);
    expect(publishes('README.md')).toBe(false);
    expect(publishes('app/schema/openapi.yaml')).toBe(false);
    expect(publishes('infrastructure/stage/stateless-stack.ts')).toBe(false);
  });

  test('builds the platform site from docs/site and docs-site.yml with the latest toolkit release', () => {
    const platform = registered('platform');
    expect(platform).toMatchObject({
      repo: 'umccr/docs-platform',
      configPath: 'docs-site.yml',
      toolkitRef: DOCS_TOOLKIT_REF,
    });

    // Its pages and settings publish it; the rest of docs/, the repository's tools and the CDK app never do.
    const publishes = (file: string) => touchesDocs([file], platform.docsPaths);
    expect(publishes('docs/site/onboarding.md')).toBe(true);
    expect(publishes('docs/site/runbook.md')).toBe(true);
    expect(publishes('docs-site.yml')).toBe(true);
    expect(publishes('docs/design/adr/0008-infrastructure-in-docs-platform.md')).toBe(false);
    expect(publishes('docs/plans/implementation-plan.md')).toBe(false);
    expect(publishes('.pre-commit-config.yaml')).toBe(false);
    expect(publishes('Makefile')).toBe(false);
    expect(publishes('app/session/index.ts')).toBe(false);
  });

  test("names DOCS_TOOLKIT_REF, the default settings and the platform site's own on the lines CI reads", () => {
    const registry = fs.readFileSync(
      path.join(__dirname, '..', 'infrastructure', 'sites.ts'),
      'utf8'
    );
    const lines = registry.split('\n');
    expect(lines).toContain(`export const DOCS_TOOLKIT_REF = '${DOCS_TOOLKIT_REF}';`);
    expect(lines).toContain(`const DEFAULT_CONFIG_PATH = '${resolveDocsSite(site()).configPath}';`);
    // The platform site's entry, as CI reads it: its settings and its toolkit, when it sets them, one per line.
    const entry = registry.slice(
      registry.indexOf('export const PLATFORM_SITE: DocsSite = {\n'),
      registry.indexOf('\n};\n', registry.indexOf('export const PLATFORM_SITE'))
    );
    const field = (name: string) => new RegExp(`^  ${name}: '([^']*)',$`, 'm').exec(entry)?.[1];
    expect(field('configPath') ?? resolveDocsSite(site()).configPath).toBe(
      registered('platform').configPath
    );
    expect(field('toolkitRef') ?? DOCS_TOOLKIT_REF).toBe(registered('platform').toolkitRef);
    expect(entry).not.toMatch(/^\s+(configPath|toolkitRef):\s*$/m);
  });

  test('has CI look up the latest toolkit release as the fetch build does', () => {
    const ci = fs.readFileSync(
      path.join(__dirname, '..', '.github', 'workflows', 'ci.yml'),
      'utf8'
    );
    const lookup = RESOLVE_LATEST_TOOLKIT.join('\n');
    // The same link, the same tag taken from its redirect, and the same check that it is a release.
    for (const part of [
      "-w '%{redirect_url}' https://github.com/umccr/docs-toolkit/releases/latest",
      '#https://github.com/umccr/docs-toolkit/releases/tag/}',
      '=~ ^v[0-9]+\\.[0-9]+\\.[0-9]+$ ]]',
    ]) {
      expect(lookup).toContain(part);
      expect(ci).toContain(part);
    }
    expect(ci).toContain(`if [ "$ref" = ${LATEST_TOOLKIT_REF} ]; then`);
  });

  test('has CI install the toolkit as the site pipeline does', () => {
    const ci = fs
      .readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'ci.yml'), 'utf8')
      .split('\n')
      .map((line) => line.trim());
    // Every line of the pipeline's install, in the same order; CI adds only a comment for shellcheck.
    const install = INSTALL_TOOLKIT_RELEASE.split('\n').map((line) => line.trim());
    const start = ci.indexOf(install[0]);
    expect(start).toBeGreaterThan(-1);
    expect(
      ci.slice(start, start + install.length + 1).filter((line) => !line.startsWith('#'))
    ).toEqual(install);
  });
});

describe('defaults', () => {
  test('fill in every field an entry leaves out', () => {
    expect(resolveDocsSite(site())).toEqual({
      slug: 'example',
      repo: 'umccr/example',
      title: 'Example',
      description: '',
      branch: 'main',
      configPath: 'docs-site.yml',
      docsPaths: ['docs/**', 'docs-site.yml'],
      toolkitRef: 'latest',
      stages: [AppStage.BETA, AppStage.PROD],
    });
  });

  test('look for the pages beside settings kept in a folder', () => {
    expect(resolveDocsSite(site({ configPath: 'handbook/docs-site.yml' })).docsPaths).toEqual([
      'handbook/docs/**',
      'handbook/docs-site.yml',
    ]);
  });

  test('never replace what an entry sets', () => {
    const custom = {
      description: 'One line',
      branch: 'docs',
      configPath: 'site/docs-site.yml',
      docsPaths: ['site/**'],
      toolkitRef: 'v9.9.9',
      stages: [AppStage.BETA],
    };
    expect(resolveDocsSite(site(custom))).toEqual({ ...site(), ...custom });
  });

  test('publish a site to the stages it names only', () => {
    const betaOnly = site({ stages: [AppStage.BETA] });
    expect(getDocsSites(AppStage.BETA, [betaOnly]).map((entry) => entry.slug)).toEqual(['example']);
    expect(getDocsSites(AppStage.PROD, [betaOnly])).toEqual([]);
  });
});

describe('validation', () => {
  test.each([
    ['uppercase', 'Example'],
    ['a leading hyphen', '-example'],
    ['a trailing hyphen', 'example-'],
    ['an underscore prefix', '_platform'],
    ['a dot', 'example.site'],
    ['a slash', 'example/site'],
    ['an empty slug', ''],
    ['too many characters', 'a'.repeat(MAX_SLUG_LENGTH + 1)],
  ])('rejects a slug with %s', (_label, slug) => {
    expect(() => validateDocsSites([site({ slug })])).toThrow(/slug/);
  });

  test('accepts the longest allowed slug', () => {
    expect(() => validateDocsSites([site({ slug: 'a'.repeat(MAX_SLUG_LENGTH) })])).not.toThrow();
  });

  test.each(['', '   '])('rejects the title %p: the catalogue shows it', (title) => {
    expect(() => validateDocsSites([site({ title })])).toThrow(/title/);
  });

  test('rejects the reserved slug "sites"', () => {
    expect(() => validateDocsSites([site({ slug: 'sites' })])).toThrow(/reserved/);
  });

  test('rejects a duplicate slug', () => {
    expect(() => validateDocsSites([site({}), site({ repo: 'umccr/other' })])).toThrow(
      /more than once/
    );
  });

  test('rejects two sites on the same repository and branch', () => {
    expect(() =>
      validateDocsSites([site({}), site({ slug: 'other', repo: 'UMCCR/Example' })])
    ).toThrow(/shares/);
    expect(() =>
      validateDocsSites([site({}), site({ slug: 'other', branch: 'docs' })])
    ).not.toThrow();
  });

  test.each(['umccr', 'umccr/', 'https://github.com/umccr/example', 'umccr/example/extra'])(
    'rejects the repo %p',
    (repo) => {
      expect(() => validateDocsSites([site({ repo })])).toThrow(/repo/);
    }
  );

  test.each(['', 'feature branch', '../main', 'main/'])('rejects the branch %p', (branch) => {
    expect(() => validateDocsSites([site({ branch })])).toThrow(/branch/);
  });

  test.each([[[]], [['/docs/**']], [['docs/../secrets/**']], [['docs/**', 'has space']]])(
    'rejects the docs paths %p',
    (docsPaths) => {
      expect(() => validateDocsSites([site({ docsPaths })])).toThrow(/docs paths/);
    }
  );

  test('rejects an absolute config path', () => {
    expect(() => validateDocsSites([site({ configPath: '/docs-site.yml' })])).toThrow(
      /config path/
    );
  });

  // mkdocs.yml was the v0.x toolkit's, which the site pipeline no longer installs.
  test.each([
    'docs-site.yaml',
    'site/settings.yml',
    'mkdocs.yml',
    'handbook/mkdocs.yml',
    'docs-site.yml/',
  ])('rejects settings the toolkit would not read, %p', (configPath) => {
    expect(() => validateDocsSites([site({ configPath })])).toThrow(/config path/);
  });

  test.each(['docs-site.yml', 'handbook/docs-site.yml'])(
    'accepts the toolkit settings %p',
    (configPath) => {
      expect(() => validateDocsSites([site({ configPath })])).not.toThrow();
    }
  );

  test("refuses 'self', which built docs-platform's own site with its commit's toolkit until ADR-0010", () => {
    expect(() =>
      validateDocsSites([site({ repo: 'umccr/docs-platform', toolkitRef: 'self' })])
    ).toThrow(/toolkit ref 'self'/);
  });

  test.each(['', 'v1 .0', '../v1', 'main', 'feat/docs', 'v1.2', 'a1b2c3d', 'Latest', 'latest-1'])(
    'rejects the toolkit ref %p: only latest, a release tag or a full commit',
    (toolkitRef) => {
      expect(() => validateDocsSites([site({ toolkitRef })])).toThrow(/toolkit ref/);
    }
  );

  test.each(['latest', 'v1.0.0', 'v2.10.3', 'v2.0.0-rc.1', 'a'.repeat(40)])(
    'accepts the toolkit ref %p',
    (toolkitRef) => {
      expect(() => validateDocsSites([site({ toolkitRef })])).not.toThrow();
    }
  );

  test.each(['v0.3.3', 'v0.2.0', 'v0.4.0-rc.1'])(
    'refuses the v0.x toolkit ref %p: the site pipeline installs v1.0.0 and later only',
    (toolkitRef) => {
      expect(() => validateDocsSites([site({ toolkitRef })])).toThrow(/no longer installs/);
    }
  );

  test("refuses a toolkit tag with no release, such as v1.0.0-rc.2 on v1.0.0-rc.1's commit", () => {
    expect(REFUSED_TOOLKIT_TAGS).toContain('v1.0.0-rc.2');
    for (const toolkitRef of REFUSED_TOOLKIT_TAGS) {
      expect(() => validateDocsSites([site({ toolkitRef })])).toThrow(/release workflow refused/);
    }
  });

  test('rejects a site that publishes nowhere', () => {
    expect(() => validateDocsSites([site({ stages: [] })])).toThrow(/any stage/);
  });

  test('rejects a stage the site pipeline does not publish to', () => {
    const unknown = 'qa' as AppStage;
    expect(() => validateDocsSites([site({ stages: [unknown] })])).toThrow(/cannot publish to qa/);
  });
});

describe('dispatch registry', () => {
  test('carries routing fields only, for every site', () => {
    const routes = dispatchRegistry();
    expect(routes.map((route) => route.slug)).toEqual(DOCS_SITES.map((entry) => entry.slug));
    for (const route of routes) {
      expect(Object.keys(route).sort()).toEqual(
        ['branch', 'configPath', 'docsPaths', 'repo', 'slug', 'stages', 'toolkitRef'].sort()
      );
    }
  });

  test('validates the registry first', () => {
    expect(() => dispatchRegistry([site({ slug: 'sites' })])).toThrow(/reserved/);
  });
});

describe('catalogue', () => {
  test('lists titles and paths but not repositories', () => {
    const catalogue = catalogueFor(getDocsSites(AppStage.PROD));
    expect(catalogue.sites.map((entry) => entry.url)).toEqual([
      '/platform/',
      '/management-knowledgebase/',
      '/orcasonar/',
    ]);
    expect(JSON.stringify(catalogue)).not.toContain('umccr/');
  });

  test('gives a site without a description an empty one', () => {
    expect(catalogueFor(getDocsSites(AppStage.PROD, [site()])).sites).toEqual([
      { slug: 'example', title: 'Example', description: '', url: '/example/' },
    ]);
  });
});
