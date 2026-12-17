import { describe, expect, it } from 'vitest';
import { appIds, appHome, apps, buildManifest, getApp } from '../lib/landing/apps';

describe('student app manifests', () => {
  it.each(appIds)('%s has its own id and launch URL', (id) => {
    const app = apps[id];
    const m = buildManifest(app);
    expect(m.id).toBe(`/buka/${id}`);
    expect(m.start_url).toBe(`/buka/${id}`);
    expect(m.scope).toBe('/');
    expect(m.display).toBe('standalone');
    expect(m.icons.map((icon) => icon.sizes)).toEqual(['192x192', '512x512', '512x512']);
    expect(appHome[id]).toMatch(new RegExp(`^/${id}/`));
  });
  it('only accepts the three known app ids', () => {
    expect(getApp('sd')).toBe(apps.sd);
    expect(getApp('constructor')).toBeNull();
    expect(getApp('../login')).toBeNull();
    expect(getApp('school')).toBeNull();
  });
});
