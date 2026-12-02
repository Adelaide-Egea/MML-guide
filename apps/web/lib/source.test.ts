import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sourceFromVisit } from './source.ts';

const base = { search: '', referrer: '', userAgent: 'Mozilla/5.0 (iPhone) Safari', ownHosts: ['domela.app', 'www.domela.app'] };

test('utm_source wins and is bucketed', () => {
  assert.equal(sourceFromVisit({ ...base, search: '?utm_source=instagram' }), 'instagram');
  assert.equal(sourceFromVisit({ ...base, search: '?utm_source=IG' }), 'instagram');
  assert.equal(sourceFromVisit({ ...base, search: '?utm_source=newsletter' }), 'other');
});

test('Instagram and Facebook in-app browsers', () => {
  assert.equal(sourceFromVisit({ ...base, userAgent: 'Mozilla/5.0 (iPhone) Instagram 300.0' }), 'instagram');
  assert.equal(sourceFromVisit({ ...base, userAgent: 'Mozilla/5.0 [FBAN/FBIOS;FBAV/400.0]' }), 'facebook');
});

test('referrer hosts', () => {
  assert.equal(sourceFromVisit({ ...base, referrer: 'https://l.instagram.com/?u=x' }), 'instagram');
  assert.equal(sourceFromVisit({ ...base, referrer: 'https://www.google.co.uk/' }), 'search');
  assert.equal(sourceFromVisit({ ...base, referrer: 'https://list.domela.app/dashboard' }), 'baby-prep');
  assert.equal(sourceFromVisit({ ...base, referrer: 'https://www.domela.app/guide/x' }), 'direct');
  assert.equal(sourceFromVisit({ ...base, referrer: 'https://mumsnet.com/t/1' }), 'other');
  assert.equal(sourceFromVisit({ ...base, referrer: '' }), 'direct');
  assert.equal(sourceFromVisit({ ...base, referrer: 'https://notgoogle.com/' }), 'other');
});
