import assert from 'node:assert/strict';
import test from 'node:test';
import { cardHtml, cleanTag, communityLink, filterCommunities, headHtml, roleOf } from './community.js';

test('a community hashtag is letters, numbers, and underscores', () => {
  assert.equal(cleanTag(' #Night_Market '), 'night_market');
  assert.equal(cleanTag('no'), 'no');
  assert.equal(cleanTag('a'), '');
  assert.equal(cleanTag('has space'), '');
});

test('search matches the title, the hashtag, and the description', () => {
  const list = [
    { title: 'Night market', hashtag: 'nightmarket', description: 'Food after dark' },
    { title: 'Morning', hashtag: 'bread', description: 'Quiet' },
  ];
  assert.equal(filterCommunities(list, '#night').length, 1);
  assert.equal(filterCommunities(list, 'food')[0].title, 'Night market');
  assert.equal(filterCommunities(list, '').length, 2);
});

test('a community link, card, and header keep the hashtag and the logo', () => {
  assert.equal(communityLink('abc', 'https://libresky.sociallydead.me/'), 'https://libresky.sociallydead.me/#/community/abc');
  const card = cardHtml({ id: 'abc', title: 'Night market', hashtag: 'nightmarket', members: 3, managers: 1, logo: 'https://cdn.example/logo.jpg' });
  assert.match(card, /#\/community\/abc/);
  assert.match(card, /#nightmarket/);
  assert.match(card, /cdn\.example\/logo\.jpg/);
  const head = headHtml({ title: 'Night market', hashtag: 'nightmarket', join: 'invite', members: 2, description: 'Bring a chair' });
  assert.match(head, /Managers add people/);
  assert.match(head, /Bring a chair/);
  assert.equal(roleOf({ people: [{ did: 'did:plc:abc', role: 'manager' }] }, 'did:plc:abc'), 'manager');
});
