/// <reference types="node" />

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { CONTACT_EMAIL, PRIVACY_POLICY_URL } from '@/lib/privacy-policy';
import { SITE_PAGES, SITE_URL, SUPPORT_EMAIL, supportMailto } from '@/lib/site';

const root = join(__dirname, '..', '..');

describe('website', () => {
  it('site/ matches scripts/site/build-site.mjs (run scripts/site/build-site.mjs)', () => {
    expect(() =>
      execFileSync(
        process.execPath,
        [
          '--experimental-strip-types',
          '--no-warnings',
          '--import',
          './scripts/site/register.mjs',
          'scripts/site/build-site.mjs',
          '--check',
        ],
        { cwd: root, stdio: 'pipe' },
      ),
    ).not.toThrow();
  });

  it('has a page for every address the app opens', () => {
    for (const url of Object.values(SITE_PAGES)) {
      expect(url.startsWith(`${SITE_URL}/`)).toBe(true);
      const path = new URL(url).pathname.replace(/^\//, '');
      expect(existsSync(join(root, 'site', path, 'index.html'))).toBe(true);
    }
  });

  it('uses one support address everywhere', () => {
    expect(SUPPORT_EMAIL).toBe('support@wackispace.com');
    expect(CONTACT_EMAIL).toBe(SUPPORT_EMAIL);
    expect(PRIVACY_POLICY_URL).toBe(SITE_PAGES.privacy);
    expect(supportMailto('v1')).toMatch(/^mailto:support@wackispace\.com\?subject=Get%20Paid%20help&body=/);
  });
});
