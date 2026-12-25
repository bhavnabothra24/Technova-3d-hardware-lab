import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildCsvExport,
  detectDeviceType,
  extractGeoFromExternalPayload,
  formatDateKey,
  fromGeoMapKey,
  isAdminCandidate,
  isValidHttpsLookupUrl,
  isWithinDateRange,
  mergeCountMaps,
  sanitizeCsvCell,
  sanitizeGeoLabel,
  sanitizeReferrerOrigin,
  shouldThrottleEvent,
  toGeoMapKey,
} from './analyticsHelpers';

describe('analyticsHelpers', () => {
  it('enforces email verification for admin access and supports allowlist/claims/doc', () => {
    assert.equal(
      isAdminCandidate({ email: 'bhavnabothra24@gmail.com', emailVerified: false }),
      false,
    );
    assert.equal(
      isAdminCandidate({ email: 'bhavnabothra24@gmail.com', emailVerified: true }),
      true,
    );
    assert.equal(
      isAdminCandidate({ email: 'other@example.com', emailVerified: true }),
      false,
    );
    assert.equal(
      isAdminCandidate({ email: 'other@example.com', emailVerified: true, customClaimAdmin: true }),
      true,
    );
    assert.equal(
      isAdminCandidate({ email: 'other@example.com', emailVerified: true, hasAdminDoc: true }),
      true,
    );
    assert.equal(
      isAdminCandidate({
        email: 'faculty@school.edu',
        emailVerified: true,
        allowlistEnv: 'faculty@school.edu, ta@school.edu',
      }),
      true,
    );
  });

  it('detects device type accurately from userAgent strings', () => {
    assert.equal(
      detectDeviceType('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0'),
      'desktop',
    );
    assert.equal(
      detectDeviceType('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148'),
      'mobile',
    );
    assert.equal(
      detectDeviceType('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) Safari/605.1.15'),
      'tablet',
    );
  });

  it('sanitizes geo labels and produces safe Firestore map keys', () => {
    assert.equal(sanitizeGeoLabel('XX'), 'Unknown');
    assert.equal(sanitizeGeoLabel(''), 'Unknown');
    assert.equal(sanitizeGeoLabel('  United  States \n'), 'United States');
    assert.equal(toGeoMapKey('United States'), 'United_States');
    assert.equal(toGeoMapKey('Maharashtra'), 'Maharashtra');
    assert.equal(fromGeoMapKey('United_States'), 'United States');
  });

  it('strips paths/queries from referrer down to origin only', () => {
    assert.equal(
      sanitizeReferrerOrigin('https://example.com/path?token=secret#hash'),
      'https://example.com',
    );
    assert.equal(sanitizeReferrerOrigin('javascript:alert(1)'), '');
    assert.equal(sanitizeReferrerOrigin('not-a-url'), '');
  });

  it('formats UTC date keys and filters date ranges accurately', () => {
    const fixed = new Date('2026-12-24T12:00:00Z');
    assert.equal(formatDateKey(fixed), '2026-12-24');
    assert.equal(isWithinDateRange('2026-12-22T00:00:00Z', '7d', fixed.getTime()), true);
    assert.equal(isWithinDateRange('2026-12-10T00:00:00Z', '7d', fixed.getTime()), false);
    assert.equal(isWithinDateRange('2026-12-10T00:00:00Z', '30d', fixed.getTime()), true);
    assert.equal(isWithinDateRange('2020-01-01T00:00:00Z', 'all', fixed.getTime()), true);
  });

  it('throttles duplicate events within the configured window', () => {
    const map = new Map<string, number>();
    assert.equal(shouldThrottleEvent(map, 'route:home', 15000, 1000), false);
    assert.equal(shouldThrottleEvent(map, 'route:home', 15000, 5000), true);
    assert.equal(shouldThrottleEvent(map, 'route:home', 15000, 20000), false);
  });

  it('merges country/region count maps in descending order', () => {
    const merged = mergeCountMaps([
      { India: 4, United_States: 2 },
      { India: 3, Canada: 5 },
    ]);
    assert.deepEqual(merged, [
      { label: 'India', count: 7 },
      { label: 'Canada', count: 5 },
      { label: 'United States', count: 2 },
    ]);
  });

  it('neutralizes CSV formula injection characters safely', () => {
    assert.equal(sanitizeCsvCell('=CMD|"/C calc"!A0'), `"'=CMD|""/C calc""!A0"`);
    assert.equal(sanitizeCsvCell('+SUM(A1:A2)'), `"'+SUM(A1:A2)"`);
    assert.equal(sanitizeCsvCell('normal text'), '"normal text"');
    const csv = buildCsvExport(['Email', 'Note'], [['a@b.com', '@alert']]);
    assert.equal(csv, '"Email","Note"\r\n"a@b.com","\'@alert"');
  });

  it('validates optional HTTPS geo lookup URLs and extracts country/region without IP', () => {
    assert.equal(isValidHttpsLookupUrl('https://ipapi.co/json/'), 'https://ipapi.co/json/');
    assert.equal(isValidHttpsLookupUrl('http://insecure.example.com/json'), null);
    assert.equal(isValidHttpsLookupUrl('off'), null);
    assert.deepEqual(
      extractGeoFromExternalPayload({
        ip: '203.0.113.42',
        country_name: 'India',
        region: 'Maharashtra',
      }),
      { country: 'India', region: 'Maharashtra' },
    );
  });
});
