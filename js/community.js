import { escapeHtml } from './util.js';

const TAG = /^[a-z0-9_]{2,30}$/;

export function cleanTag(value) {
  const tag = String(value ?? '').trim().replace(/^#+/, '').toLowerCase();
  return TAG.test(tag) ? tag : '';
}

export function filterCommunities(list, query) {
  const needle = String(query || '').trim().replace(/^#+/, '').toLowerCase();
  if (!needle) return list || [];
  return (list || []).filter((item) => {
    return String(item?.title || '').toLowerCase().includes(needle)
      || String(item?.hashtag || '').toLowerCase().includes(needle)
      || String(item?.description || '').toLowerCase().includes(needle);
  });
}

export function communityLink(id, origin = '') {
  const base = origin || (typeof location !== 'undefined' ? `${location.origin}${location.pathname}` : '');
  return `${base}#/community/${encodeURIComponent(id || '')}`;
}

export function roleOf(community, did) {
  const person = (community?.people || []).find((item) => item?.did === did);
  return person?.role || '';
}

function logoHtml(community, compact) {
  const title = community?.title || 'Community';
  if (community?.logo) return `<img class="community-logo${compact ? ' is-small' : ''}" src="${escapeHtml(community.logo)}" alt="">`;
  return `<span class="community-logo${compact ? ' is-small' : ''}" data-initial="${escapeHtml(title.charAt(0) || 'C')}"></span>`;
}

export function cardHtml(card) {
  const people = `${Number(card?.members) || 0} people`;
  const managers = `${Number(card?.managers) || 0} managers`;
  const detail = [`#${card?.hashtag || ''}`, people, managers].filter((part) => part && part !== '#').join(' · ');
  const href = `#/community/${encodeURIComponent(card?.id || '')}`;
  return `<a class="person manage-row community-card" href="${href}">${logoHtml(card, true)}<span class="person-link"><strong>${escapeHtml(card?.title || 'Community')}</strong><span class="handle">${escapeHtml(detail)}</span></span></a>`;
}

export function headHtml(community) {
  const join = community?.join === 'invite' ? 'Managers add people' : 'Anyone can join';
  const meta = [`#${community?.hashtag || ''}`, join, `${Number(community?.members) || 0} people`].join(' · ');
  const description = community?.description
    ? `<p class="bio">${escapeHtml(community.description)}</p>`
    : '';
  return `<header class="community-hero">${logoHtml(community, false)}<div><h2>${escapeHtml(community?.title || 'Community')}</h2><p class="dim">${escapeHtml(meta)}</p>${description}</div></header>`;
}
