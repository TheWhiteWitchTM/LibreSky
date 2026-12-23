import { activeAi, aiReady } from './ai.js';
import { gifPlayer } from './gif.js';
import { icon } from './icons.js';
import { markdownPlain, renderMarkdown } from './markdown.js';
import { detailPrefs } from './prefs.js';
import {
  accountGone,
  compact,
  escapeHtml,
  fullCount,
  fullTime,
  hostOf,
  postHash,
  profileHash,
  convoUnread,
  groupInfo,
  liveEmbedUri,
  liveStatusActive,
  livestreamView,
  messageSender,
  parseCallMessage,
  parseGameMessage,
  parsePlayMessage,
  parseShareMessage,
  richText,
  safeUrl,
  systemMessageLine,
  timeAgo,
} from './util.js';

const bag = new Map();
const viewerEdits = new Map();
const WARN = new Set(['porn', 'sexual', 'nudity', 'graphic-media', 'gore', 'corpse']);

export function resetPosts() {
  bag.clear();
}

/** Drop likes from the account that just signed out. A feed refresh does not call this. */
export function resetViewer() {
  viewerEdits.clear();
}

/** A like, repost, or bookmark this session already sent. A later redraw keeps it. */
export function rememberViewer(uri, patch) {
  const id = String(uri || '');
  if (!id || !patch) return null;
  const next = { ...(viewerEdits.get(id) || {}), ...patch };
  viewerEdits.set(id, next);
  return next;
}

function withViewer(post) {
  if (!post?.uri) return post;
  const edit = viewerEdits.get(post.uri);
  if (!edit) return post;
  const viewer = { ...(post.viewer || {}) };
  if ('like' in edit) viewer.like = edit.like || '';
  if ('repost' in edit) viewer.repost = edit.repost || '';
  if ('bookmarked' in edit) {
    viewer.bookmarked = Boolean(edit.bookmarked);
    if (!edit.bookmarked) viewer.bookmark = '';
  }
  const next = { ...post, viewer };
  if ('likeCount' in edit) next.likeCount = edit.likeCount;
  if ('repostCount' in edit) next.repostCount = edit.repostCount;
  return next;
}

export function drainPosts() {
  const copy = new Map(bag);
  bag.clear();
  return copy;
}

function attr(value) {
  return escapeHtml(value ?? '');
}

export function avatar(url, label, size, options = {}) {
  const initial = escapeHtml((String(label || '?').trim().charAt(0) || '?').toUpperCase());
  const src = safeUrl(url || '');
  const live = options?.live ? ' live' : '';
  return `<span class="avatar ${size || ''}${live}" data-initial="${initial}">${src ? `<img src="${attr(src)}" alt="" onerror="this.remove()">` : ''}</span>`;
}

const PRESENCE_LABEL = {
  available: 'Available',
  away: 'Away',
  offline: 'Uses LibreSky',
  absent: 'Not on LibreSky',
};

export function presenceHtml(view) {
  const label = PRESENCE_LABEL[view?.state];
  if (!label) return '';
  return `<span class="presence ${attr(view.state)}"><span class="presence-dot" aria-hidden="true"></span><span>${escapeHtml(label)}</span></span>`;
}

export function presenceLine(did, view) {
  const id = String(did || '');
  if (!id && !view) return '';
  const mark = view ? presenceHtml(view) : '';
  const slot = id ? ` data-presence="${attr(id)}"` : '';
  return `<span class="presence-line"${slot}>${mark}</span>`;
}

export function accountIcon(actor, size, extraClass = '') {
  const id = typeof actor === 'string' ? actor : (actor?.handle || actor?.did || '');
  const name = (typeof actor === 'string' ? actor : (actor?.displayName || actor?.handle)) || 'Account';
  const live = typeof actor === 'object' && actor && liveStatusActive(actor.status);
  const face = avatar(typeof actor === 'string' ? '' : actor?.avatar, name, size, { live });
  if (!id) return face;
  const classes = ['avatar-btn', extraClass].filter(Boolean).join(' ');
  return `<button type="button" class="${classes}" data-act="account-card" data-actor="${attr(id)}" aria-label="${attr(`Show ${name}`)}" aria-expanded="false">${face}</button>`;
}

function counts(post) {
  return {
    reply: post.replyCount || 0,
    repost: (Number(post.repostCount) || 0) + (Number(post.quoteCount) || 0),
    like: post.likeCount || 0,
  };
}

const ADMIN_DOMAIN = 'sociallydead.me';
const BSKY_VERIFIER_DID = 'did:plc:z72i7hdynmk6r22z27h6tvur';
const SEAL = 'M8 2.95L8.44 2.46L8.9 2.3L9.3 2.59L9.56 3.2L9.74 3.8L9.97 4.14L10.37 4.13L10.97 3.91L11.61 3.77L12.08 3.92L12.23 4.39L12.09 5.03L11.87 5.63L11.86 6.03L12.2 6.26L12.8 6.44L13.41 6.7L13.7 7.1L13.54 7.56L13.05 8L12.53 8.36L12.28 8.68L12.42 9.06L12.8 9.56L13.14 10.13L13.14 10.62L12.74 10.9L12.09 10.97L11.45 10.95L11.06 11.06L10.95 11.45L10.97 12.09L10.9 12.74L10.62 13.14L10.13 13.14L9.56 12.8L9.06 12.42L8.68 12.28L8.36 12.53L8 13.05L7.56 13.54L7.1 13.7L6.7 13.41L6.44 12.8L6.26 12.2L6.03 11.86L5.63 11.87L5.03 12.09L4.39 12.23L3.92 12.08L3.77 11.61L3.91 10.97L4.13 10.37L4.14 9.97L3.8 9.74L3.2 9.56L2.59 9.3L2.3 8.9L2.46 8.44L2.95 8L3.47 7.64L3.72 7.32L3.58 6.94L3.2 6.44L2.86 5.87L2.86 5.38L3.26 5.1L3.91 5.03L4.55 5.05L4.94 4.94L5.05 4.55L5.03 3.91L5.1 3.26L5.38 2.86L5.87 2.86L6.44 3.2L6.94 3.58L7.32 3.72L7.64 3.47L8 2.95Z';

const certs = new Map();

/** LibreSky certification from the server. 1 is Basic. 5 is Supporter. */
export function setCerts(record) {
  const next = new Map();
  if (record && typeof record === 'object') {
    Object.entries(record).forEach(([did, level]) => {
      const value = Number(level);
      if (String(did).startsWith('did:') && (value === 1 || value === 2 || value === 3 || value === 4 || value === 5)) {
        next.set(did, value);
      }
    });
  }
  let changed = next.size !== certs.size;
  if (!changed) {
    next.forEach((level, did) => {
      if (certs.get(did) !== level) changed = true;
    });
  }
  certs.clear();
  next.forEach((level, did) => certs.set(did, level));
  return changed;
}

/** One check, written when the verification dialog finishes, before the next full list. */
export function noteCert(did, level) {
  const value = Number(level);
  const id = String(did || '');
  if (!id.startsWith('did:') || ![1, 2, 3, 4, 5].includes(value)) return false;
  if (certs.get(id) === value) return false;
  certs.set(id, value);
  return true;
}

function handleOf(actor) {
  return String(actor?.handle || '').trim().replace(/^@/, '').toLowerCase();
}

function domainVerified(actor) {
  const handle = handleOf(actor);
  if (!handle || handle.endsWith('.bsky.social') || handle.endsWith('.invalid') || handle === 'handle.invalid') return false;
  return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(handle);
}

function adminHandle(actor) {
  const handle = handleOf(actor);
  return handle === ADMIN_DOMAIN || handle.endsWith(`.${ADMIN_DOMAIN}`);
}

function checkMark(label, kind, seal = false) {
  const shape = seal
    ? `<path d="${SEAL}" fill="currentColor"/>`
    : `<circle cx="8" cy="8" r="8" fill="currentColor"/>`;
  const classes = `verified ${kind}${seal ? ' seal' : ''}`;
  return `<svg class="${classes}" viewBox="0 0 16 16" role="img" aria-label="${attr(label)}"><title>${attr(label)}</title>${shape}<path fill="var(--bg)" d="M6.6 11.2 3.8 8.4l1.1-1.1 1.7 1.7 4.4-4.4 1.1 1.1z"/></svg>`;
}

/** The same checks, kept outside the name so a long handle cannot clip them. */
export function marksHtml(actor) {
  if (!actor || deletedAccount(actor)) return '';
  return verifiedMark(actor);
}

function nameMark(label, actor) {
  return `<span class="name-text">${escapeHtml(label || 'Account')}</span>${marksHtml(actor)}`;
}

function otherVerifiers(actor) {
  const list = Array.isArray(actor?.verification?.verifications) ? actor.verification.verifications : [];
  const names = [];
  list.forEach((row) => {
    if (!row || row.isValid !== true) return;
    if (row.issuer === BSKY_VERIFIER_DID) return;
    const name = String(row.issuerDisplayName || row.issuerHandle || 'Verified').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (name && !names.includes(name)) names.push(name);
  });
  return names;
}

export function certOf(actor) {
  return certLevel(actor);
}

/**
 * One status for the top check. The name can show several marks.
 * Red is a sociallydead.me handle, and it replaces the green domain check.
 * A paid Supporter check stays orange.
 * Gold is Bluesky. Green is any other domain. Blue is another verifier.
 * Basic is green when none of those apply.
 */
export function verifyFace(actor) {
  if (!actor) return { kind: '', label: 'Get verified', level: 0 };
  const verification = actor.verification || {};
  const trusted = verification.trustedVerifierStatus === 'valid';
  const bluesky = trusted || verification.verifiedStatus === 'valid';
  const admin = adminHandle(actor);
  const domain = !admin && domainVerified(actor);
  const others = otherVerifiers(actor);
  const cert = certLevel(actor);
  if (admin) return { kind: 'admin', label: 'Admin', level: cert };
  if (cert === 5) return { kind: 'supporter', label: 'Supporter', level: 5 };
  if (bluesky) return { kind: 'official', label: trusted ? 'Trusted verifier' : 'Verified', level: cert };
  if (domain) return { kind: 'domain', label: 'Verified', level: cert };
  if (others.length) return { kind: 'other', label: 'Verified', level: cert };
  if (cert === 1) return { kind: 'basic', label: 'Basic', level: 1 };
  if (cert >= 2 && cert <= 4) return { kind: 'basic', label: `Level ${cert}`, level: cert };
  return { kind: '', label: 'Get verified', level: 0 };
}

function certLevel(actor) {
  const direct = Number(actor?.cert);
  if (direct === 1 || direct === 2 || direct === 3 || direct === 4 || direct === 5) return direct;
  if (!actor?.did) return 0;
  return certs.get(actor.did) || 0;
}

/**
 * Same checks as the LibreSky server list.
 * Gold is Bluesky, scalloped when that account is a trusted verifier.
 * Red is a sociallydead.me admin, and that red check replaces the green domain check.
 * Green is any other verified domain. Blue is any other verifier.
 * Basic is green. Supporter is orange.
 */
function verifiedMark(actor) {
  if (!actor) return '';
  const verification = actor.verification || {};
  const trusted = verification.trustedVerifierStatus === 'valid';
  const bluesky = trusted || verification.verifiedStatus === 'valid';
  const admin = adminHandle(actor);
  const domain = !admin && domainVerified(actor);
  const others = otherVerifiers(actor);
  const cert = certLevel(actor);
  const parts = [];
  if (bluesky) {
    parts.push(checkMark(trusted ? 'Bluesky trusted verifier' : 'Verified by Bluesky', 'official', trusted));
  }
  if (admin) parts.push(checkMark('Admin', 'admin'));
  if (domain) parts.push(checkMark('Domain verified', 'domain'));
  if (others.length === 1) parts.push(checkMark(`Verified by ${others[0]}`, 'other'));
  else if (others.length > 1) parts.push(checkMark(`Verified by ${others.join(', ')}`, 'other'));
  if (cert === 5) parts.push(checkMark('Supporter', 'supporter'));
  else if (cert === 1) parts.push(checkMark('Basic', 'basic'));
  else if (cert >= 2 && cert <= 4) parts.push(checkMark(`Level ${cert}`, 'level'));
  return parts.join('');
}

function aiPostAction() {
  if (!aiReady(activeAi())) return '';
  return `<button type="button" class="action ai" data-act="ai-post" aria-label="AI Assist">${icon('spark')}<span class="sr-name" aria-hidden="true">AI Assist</span></button>`;
}

function action(name, label, on, count, listAct, countLabel) {
  const shown = compact(count);
  const glyph = name === 'like' ? 'heart' : name === 'bookmark' ? 'bookmark' : name;
  const button = `<button type="button" class="action ${name}${on ? ' on' : ''}" data-act="${name}" aria-pressed="${on ? 'true' : 'false'}" aria-label="${attr(label)}">${icon(glyph)}<span class="sr-name" aria-hidden="true">${escapeHtml(label)}</span></button>`;
  if (name === 'bookmark' || name === 'share') return button;
  const countHtml = listAct
    ? `<button type="button" class="count-link" data-act="${listAct}" aria-label="${attr(countLabel || `${label} count`)}">${shown}</button>`
    : `<span class="count">${shown}</span>`;
  return `<span class="action-group ${name}${on ? ' on' : ''}">${button}${countHtml}</span>`;
}

function engageHtml(post) {
  const viewed = withViewer(post);
  if (!viewed?.uri || !viewed?.cid) return '';
  const number = counts(viewed);
  const liked = Boolean(viewed.viewer?.like);
  const reposted = Boolean(viewed.viewer?.repost);
  const saved = Boolean(viewed.viewer?.bookmarked || viewed.viewer?.bookmark);
  return `<div class="actions embed-actions">${action('reply', 'Reply', false, number.reply)}${action('repost', 'Repost', reposted, number.repost, 'reposts', 'Reposts and quotes')}${action('like', 'Like', liked, number.like, 'likes')}${action('bookmark', 'Bookmark', saved, 0)}</div>`;
}

function embedAttrs(post) {
  const viewed = withViewer(post);
  if (!viewed?.uri) return '';
  const number = counts(viewed);
  const saved = Boolean(viewed.viewer?.bookmarked || viewed.viewer?.bookmark);
  return ` data-uri="${attr(viewed.uri)}" data-cid="${attr(viewed.cid || '')}" data-like="${attr(viewed.viewer?.like || '')}" data-repost="${attr(viewed.viewer?.repost || '')}" data-like-count="${number.like}" data-repost-count="${number.repost}" data-reply-count="${number.reply}" data-bookmarked="${saved ? '1' : '0'}"`;
}

function gallery(images) {
  const list = (images || []).slice(0, 4).filter((image) => safeUrl(image.fullsize || image.thumb));
  if (!list.length) return '';
  return `<div class="gallery n${list.length}">${list.map((image) => {
    const full = safeUrl(image.fullsize || image.thumb);
    const thumb = safeUrl(image.thumb || image.fullsize);
    const width = Number(image.aspectRatio?.width);
    const height = Number(image.aspectRatio?.height);
    const ratio = width > 0 && height > 0 ? `${width} / ${height}` : '4 / 3';
    return `<button type="button" class="shot" data-act="image" data-full="${attr(full)}" data-alt="${attr(image.alt || '')}" style="aspect-ratio:${ratio}"><img src="${attr(thumb)}" alt="${attr(image.alt || '')}">${image.alt ? '<span class="alt">ALT</span>' : ''}</button>`;
  }).join('')}</div>`;
}

function gifHost(href) {
  try {
    const url = new URL(href);
    const host = url.hostname;
    if (host === 'klipy.com' || host.endsWith('.klipy.com')) return true;
    if (host === 'tenor.com' || host.endsWith('.tenor.com')) return true;
    if (host === 'giphy.com' || host.endsWith('.giphy.com')) return true;
    return /\.gif$/i.test(url.pathname);
  } catch {
    return false;
  }
}

function gifPlayHtml(external, player) {
  const poster = safeUrl(external.thumb || '');
  const sources = (player.sources || []).map((source) => `<source src="${attr(source.src)}" type="${attr(source.type)}">`).join('');
  const label = external.description || external.title || 'GIF';
  const width = Number(player.width) || 0;
  const height = Number(player.height) || 0;
  const size = width > 0 && height > 0 ? ` width="${width}" height="${height}"` : '';
  return `<div class="card gif-card gif-play"><video class="gif-live" muted loop playsinline autoplay${size}${poster ? ` poster="${attr(poster)}"` : ''} aria-label="${attr(label)}">${sources}</video><span class="note-badge">GIF</span></div>`;
}

function cardUrl(href) {
  try { return new URL(href); } catch { return null; }
}

function cardHost(url) {
  return url.hostname.replace(/^www\./, '').toLowerCase();
}

// A tall phone clip sits beside its text. A wide picture stays a full-width card.
function shortLink(href) {
  const url = cardUrl(href);
  if (!url) return false;
  const host = cardHost(url);
  const path = url.pathname;
  if ((host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') && path.startsWith('/shorts/')) return true;
  if (host === 'tiktok.com' || host.endsWith('.tiktok.com')) return true;
  if (host === 'instagram.com' && /\/reels?\//.test(path)) return true;
  return false;
}

// A video link gets a play mark on the picture. A page link does not.
function videoLink(href) {
  if (shortLink(href)) return true;
  const url = cardUrl(href);
  if (!url) return false;
  const host = cardHost(url);
  const path = url.pathname;
  if (host === 'youtu.be') return path.length > 1;
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
    if (path === '/watch' && url.searchParams.get('v')) return true;
    return path.startsWith('/embed/') || path.startsWith('/live/') || path.startsWith('/v/') || path.startsWith('/shorts/');
  }
  if (host === 'vimeo.com') return /^\/(?:video\/)?\d+/.test(path);
  if (host === 'player.vimeo.com') return path.startsWith('/video/');
  if (host === 'dailymotion.com') return path.startsWith('/video/');
  if (host === 'dai.ly') return path.length > 1;
  if (host === 'streamable.com') return path.length > 1;
  if ((host === 'twitch.tv' || host.endsWith('.twitch.tv')) && /\/(?:videos|clip)\//.test(path)) return true;
  if (host === 'clips.twitch.tv') return path.length > 1;
  if (host === 'v.redd.it') return path.length > 1;
  return /\.(?:mp4|webm|mov|m4v)(?:$|[?#])/i.test(path);
}

function linkCard(external) {
  if (!external?.uri) return '';
  const href = safeUrl(external.uri);
  if (!href) return '';
  const player = gifPlayer(href);
  if (player?.sources?.length) return gifPlayHtml(external, player);
  if (gifHost(href)) {
    const animated = /\.gif/i.test(href) ? href : (safeUrl(external.thumb || '') || href);
    return `<a class="card gif-card" href="${attr(href)}" target="_blank" rel="noopener noreferrer"><img src="${attr(animated)}" alt="${attr(external.title || 'GIF')}"></a>`;
  }
  const thumb = safeUrl(external.thumb || '');
  const side = shortLink(href);
  const video = videoLink(href);
  const fit = thumb && !side
    ? ` onload="var c=this.closest('a.card');if(c&&this.naturalHeight>this.naturalWidth)c.classList.add('is-side')"`
    : '';
  const img = thumb ? `<img src="${attr(thumb)}" alt=""${fit} onerror="this.remove()">` : '';
  const shot = video && img ? `<span class="card-shot">${img}<span class="play" aria-hidden="true">Play</span></span>` : img;
  return `<a class="card${side ? ' is-side' : ''}${video ? ' is-video' : ''}" href="${attr(href)}" target="_blank" rel="noopener noreferrer">${shot}<span class="card-body"><span class="domain">${escapeHtml(hostOf(href))}</span><strong>${escapeHtml(external.title || href)}</strong>${external.description ? `<span class="desc">${escapeHtml(external.description)}</span>` : ''}</span></a>`;
}

export function linkPreviewHtml(card) {
  if (!card) return '';
  if (card.kind === 'quote' && card.post?.uri) {
    return quote({
      $type: 'app.bsky.embed.record#view',
      record: {
        $type: 'app.bsky.embed.record#viewRecord',
        uri: card.post.uri,
        cid: card.post.cid,
        author: card.post.author,
        value: card.post.record,
      },
    }, false);
  }
  if (card.kind === 'external' && card.url) {
    return linkCard({ uri: card.url, title: card.title, description: card.description, thumb: card.image });
  }
  return '';
}

function recordNode(node) {
  if (!node) return null;
  if (node.$type === 'app.bsky.embed.record#view') return node.record;
  return node;
}

export function collectionKind(record) {
  const type = String(record?.$type || '');
  const uri = String(record?.uri || '');
  if (uri.includes('/app.libresky.server.community/')) return 'community';
  if (type.includes('starterPack') || uri.includes('/app.bsky.graph.starterpack/')) return 'pack';
  if (type.includes('generatorView') || uri.includes('/app.bsky.feed.generator/')) return 'feed';
  if (type.includes('labelerView') || uri.includes('/app.bsky.labeler.service/')) return 'labeler';
  if (type.endsWith('listView') || type.endsWith('listViewBasic') || uri.includes('/app.bsky.graph.list/')) return 'list';
  return '';
}

function collectionLabel(kind, record) {
  if (kind === 'community') return 'Community';
  if (kind === 'feed') return 'Feed';
  if (kind === 'pack') return 'Starter pack';
  if (kind === 'labeler') return 'Labeler';
  const purpose = String(record?.purpose || '');
  if (purpose.includes('modlist')) return 'Mute list';
  if (purpose.includes('referencelist')) return 'Reference list';
  return 'List';
}

export function collectionCardHtml(record, options = {}) {
  const kind = options.kind || collectionKind(record);
  if (!kind || !record?.uri) return '';
  const creator = record.creator || record.author || {};
  const inner = record.record && record.record.text == null ? record.record : null;
  const name = kind === 'pack'
    ? (inner?.name || record.name || 'Starter pack')
    : kind === 'community'
      ? (record.title || record.displayName || record.name || 'Community')
      : kind === 'list'
        ? (record.name || 'List')
        : kind === 'labeler'
          ? (creator.displayName || creator.handle || 'Labeler')
          : (record.displayName || record.name || 'Feed');
  const description = String(record.description || inner?.description || '').replace(/\s+/g, ' ').trim();
  const handle = creator.handle ? `@${creator.handle}` : '';
  const bits = [collectionLabel(kind, record), handle];
  const people = record.listItemCount ?? record.list?.listItemCount;
  if ((kind === 'list' || kind === 'pack') && people != null) bits.push(`${fullCount(people)} people`);
  if (kind === 'community' && record.members != null) bits.push(`${fullCount(record.members)} people`);
  if (kind === 'feed' && record.likeCount) bits.push(`${fullCount(record.likeCount)} likes`);
  const href = kind === 'feed'
    ? `#/feed/${encodeURIComponent(record.uri)}`
    : kind === 'community'
      ? `#/community/${encodeURIComponent(String(record.uri || '').split('/').pop() || '')}`
      : kind === 'list'
      ? `#/list/${encodeURIComponent(record.uri)}`
      : kind === 'pack'
        ? `#/pack/${encodeURIComponent(record.uri)}`
        : profileHash(creator);
  const body = `<span class="collection-copy"><span class="domain">${escapeHtml(bits.filter(Boolean).join(' · '))}</span><strong>${escapeHtml(name)}</strong>${description ? `<span class="desc">${escapeHtml(description)}</span>` : ''}</span>`;
  const face = avatar(record.avatar || record.logo || creator.avatar, name);
  if (options.button) {
    return `<button type="button" class="collection" data-act="attach-pick" data-uri="${attr(record.uri)}" data-cid="${attr(record.cid || '')}">${face}${body}</button>`;
  }
  const card = `<a class="collection" href="${attr(href)}">${face}${body}</a>`;
  if (!options.remove) return card;
  return `<div class="collection-wrap">${card}<button type="button" class="card-dismiss" data-act="dismiss-attach" aria-label="Remove">×</button></div>`;
}

function quote(view, linked = true) {
  const record = recordNode(view);
  if (!record) return '';
  const type = record.$type || '';
  if (type.endsWith('NotFound') || type.endsWith('Blocked') || type.endsWith('Detached')) {
    return '<div class="quote unavailable">Post unavailable</div>';
  }
  const attached = collectionCardHtml(record);
  if (attached) return attached;
  if (type.endsWith('viewRecord') || record.value?.text != null || record.record?.text != null || record.author) {
    const author = record.author || {};
    const text = record.value?.text ?? record.record?.text ?? '';
    const facets = record.value?.facets || record.record?.facets;
    const quoted = { ...record, record: record.value || record.record, uri: record.uri, cid: record.cid, author };
    bag.set(record.uri, { post: quoted });
    const postHref = postHash({ uri: record.uri, author });
    const face = accountIcon(author, 'sm');
    const at = author.handle ? `<span class="at">@${escapeHtml(author.handle)}</span>` : '';
    const line = `<span class="line"><strong class="name">${nameMark(author.displayName || author.handle || 'Post', author)}</strong>${at}</span>`;
    const head = linked
      ? `<span class="quote-head">${face}<a href="${attr(postHref)}">${line}</a></span>`
      : `<span class="quote-head">${face}${line}</span>`;
    const data = linked ? ` data-href="${attr(postHref)}"` : '';
    const actions = linked ? engageHtml(quoted) : '';
    const attrs = linked ? embedAttrs(quoted) : '';
    return `<div class="quote${linked ? ' embed-post' : ''}"${data}${attrs}>${head}<span class="quote-text">${richText(text, facets)}</span>${actions}</div>`;
  }
  const who = record.creator || record.author;
  if (record.displayName && who) {
    return `<a class="quote" href="${profileHash(who)}"><span><strong>${escapeHtml(record.displayName)}</strong><span class="handle">@${escapeHtml(who.handle || '')}</span></span></a>`;
  }
  return '';
}

function videoFrame(embed) {
  let width = Number(embed?.aspectRatio?.width);
  let height = Number(embed?.aspectRatio?.height);
  if (!(width > 0) || !(height > 0)) return '';
  // A feed frame no taller than 1:2. The picture stays inside that frame.
  if (width / height < 0.5) width = height / 2;
  return `--vw:${Math.round(width)};--vh:${Math.round(height)}`;
}

function videoShell(embed, node) {
  const alt = String(embed?.alt || '').trim();
  if (!alt || alt === 'GIF') return node;
  const width = Number(embed?.aspectRatio?.width);
  const height = Number(embed?.aspectRatio?.height);
  // A short is taller than it is wide. The clip sits on the left and the text on the right.
  if (width > 0 && height > width) return `<div class="media-row is-side">${node}<p class="media-alt">${escapeHtml(alt)}</p></div>`;
  return `<div class="media-stack">${node}<p class="media-alt">${escapeHtml(alt)}</p></div>`;
}

function video(embed) {
  const thumb = safeUrl(embed.thumbnail || '');
  const playlist = safeUrl(embed.playlist || '');
  const frame = videoFrame(embed);
  const style = frame ? ` style="${frame}"` : '';
  if (embed?.presentation === 'gif') {
    return videoShell(embed, `<div class="video is-gif"${style} data-playlist="${attr(playlist)}" data-alt="${attr(embed.alt || 'GIF')}">${thumb ? `<img src="${attr(thumb)}" alt="${attr(embed.alt || 'GIF')}">` : ''}<span class="note-badge">GIF</span></div>`);
  }
  return videoShell(embed, `<button type="button" class="video"${style} data-act="video" data-playlist="${attr(playlist)}" data-alt="${attr(embed.alt || '')}">${thumb ? `<img src="${attr(thumb)}" alt="${attr(embed.alt || 'Video')}">` : ''}<span class="play">Play</span></button>`);
}

function livePill(actor) {
  if (!liveStatusActive(actor?.status)) return '';
  const href = liveEmbedUri(actor.status);
  if (!href) return '';
  return `<a class="live-pill" href="${attr(href)}" target="_blank" rel="noopener noreferrer">Live</a>`;
}

function liveCard(stream) {
  const href = safeUrl(stream?.uri);
  if (!href) return '';
  const image = safeUrl(stream.image || stream.thumb || '');
  const on = stream.active !== false;
  const title = stream.title || 'Live stream';
  return `<div class="card live-card"><button type="button" class="live-open" data-act="watch-live" data-live="${attr(href)}">${image ? `<img src="${attr(image)}" alt="">` : ''}<span class="live-flag${on ? ' on' : ''}">${on ? 'Live' : 'Ended'}</span></button><span class="card-body"><span class="domain">${escapeHtml(hostOf(href))}</span><strong>${escapeHtml(title)}</strong>${stream.description ? `<span class="desc">${escapeHtml(stream.description)}</span>` : ''}<button type="button" class="primary small" data-act="watch-live" data-live="${attr(href)}">${on ? 'Watch' : 'Open'}</button></span></div>`;
}

function joinLinkCard(embed) {
  const preview = embed?.joinLinkPreview || embed;
  const type = String(preview?.$type || '');
  if (!preview || type.includes('disabled') || type.includes('invalid') || !preview.name) {
    return '<div class="card join-card"><span class="card-body"><strong>Join link unavailable</strong><span class="desc">This link is off.</span></span></div>';
  }
  const count = Number(preview.memberCount) || 0;
  const label = preview.viewer?.requestedAt ? 'Requested' : (preview.requireApproval ? 'Ask to join' : 'Join');
  return `<div class="card join-card"><span class="card-body"><span class="domain">Group</span><strong>${escapeHtml(preview.name)}</strong><span class="desc">${escapeHtml(`${count} ${count === 1 ? 'person' : 'people'}`)}</span><button type="button" class="primary small" data-act="join-group" data-code="${attr(preview.code || '')}">${label}</button></span></div>`;
}

function embedHtml(embed) {
  if (!embed) return '';
  const type = embed.$type || '';
  const stream = livestreamView(embed);
  if (stream) return liveCard(stream);
  if (type.includes('joinLink') || embed.joinLinkPreview) return joinLinkCard(embed);
  if (type.includes('recordWithMedia')) return `${embedHtml(embed.media)}${quote(embed.record)}`;
  if (type.includes('images') || (!type && embed.images)) return gallery(embed.images);
  if (type.includes('gallery') || (!type && embed.items)) {
    return gallery((embed.items || []).map((item) => ({
      thumb: item.thumbnail || item.thumb,
      fullsize: item.fullsize || item.thumbnail || item.thumb,
      alt: item.alt || '',
      aspectRatio: item.aspectRatio,
    })));
  }
  if (type.includes('external')) return linkCard(embed.external);
  if (type.includes('video')) return video(embed);
  if (type.includes('record')) return quote(embed);
  return '';
}

function warned(post) {
  return (post.labels || []).some((label) => WARN.has(label.val));
}

function displayNameOf(actor) {
  if (!actor) return '';
  if (deletedAccount(actor)) return 'Deleted account';
  const handle = bareHandle(actor);
  const display = String(actor.displayName || '').trim().replace(/^@/, '');
  if (display && handle && display.toLowerCase() === handle.toLowerCase()) return handle.split('.')[0] || handle;
  if (display) return display;
  if (handle) return handle.split('.')[0] || handle;
  return 'Account';
}

function atHandle(actor) {
  if (!actor || deletedAccount(actor)) return '';
  return bareHandle(actor);
}

export function whoHtml(actor, { presence = undefined, verified = true, live = false, plain = false } = {}) {
  if (!actor) return '';
  const name = displayNameOf(actor) || 'Account';
  const handle = atHandle(actor);
  const mark = verified ? marksHtml(actor) : '';
  const at = !plain && handle ? `<span class="at">@${escapeHtml(handle)}</span>` : '';
  const line = live && actor.did && !deletedAccount(actor) ? presenceLine(actor.did, presence) : '';
  return `<span class="who"><strong><span class="name-text">${escapeHtml(name)}</span>${mark}</strong>${at}${line}</span>`;
}

function creditText(actor) {
  const name = displayNameOf(actor);
  const handle = atHandle(actor);
  if (handle) return `${name} @${handle}`;
  return name || 'Someone';
}

function feedDetail(options) {
  if (options.detail === 'brief' || options.detail === 'posts' || options.detail === 'full') return options.detail;
  return detailPrefs().feed;
}

function parentUnavailable(parent) {
  const type = String(parent?.$type || '');
  return parent?.notFound === true || parent?.blocked === true || /notFound|blocked/i.test(type);
}

function replyingLine(parent) {
  const author = parent?.author || parent?.post?.author || {};
  if (!author.handle) return '';
  return `<a class="replying name" href="${profileHash(author)}"><span class="name-text">Replying to @${escapeHtml(author.handle)}</span>${marksHtml(author)}</a>`;
}

function parentContext(item, level) {
  const parent = item?.reply?.parent;
  if (!parent) return '';
  if (parentUnavailable(parent)) {
    return level === 'brief' ? replyingLine(parent) : '<div class="reply-context unavailable">Post unavailable</div>';
  }
  const post = parent.post?.uri || parent.post?.author ? parent.post : parent;
  if (!post?.uri) return replyingLine(parent);
  if (level === 'brief') return replyingLine(post);
  const author = post.author || {};
  const record = post.record || post.value || {};
  const text = typeof record.text === 'string' ? record.text : '';
  const href = postHash({ uri: post.uri, author });
  bag.set(post.uri, { post: { ...post, record, uri: post.uri, cid: post.cid, author } });
  const face = accountIcon(author, 'sm');
  const at = author.handle ? `<span class="at">@${escapeHtml(author.handle)}</span>` : '';
  const who = `<span class="line"><strong class="name">${nameMark(author.displayName || author.handle || 'Post', author)}</strong>${at}</span>`;
  const body = text ? `<span class="reply-text">${richText(text, record.facets)}</span>` : '';
  const media = level === 'full' ? embedHtml(post.embed || record.embed) : '';
  return `<div class="reply-context${level === 'full' ? ' full' : ''}">${face}<a class="reply-card" href="${attr(href)}">${who}${body}</a>${media}</div>`;
}

export function postHtml(item, options = {}) {
  const raw = item?.post || item;
  const post = withViewer(raw);
  if (!post?.uri) return '';
  const stored = item?.post ? { ...item, post } : { post };
  bag.set(post.uri, stored);
  if (item?.muted && !options.force) {
    return `<article class="post muted-row" data-uri="${attr(post.uri)}"><p>Hidden by a muted word. <button type="button" data-act="show-muted">Show</button></p></article>`;
  }
  const author = post.author || {};
  const record = post.record || {};
  const reason = item?.reason;
  const repostBy = reason?.$type?.includes('reasonRepost') ? reason.by : null;
  const pinned = Boolean(options.pinned) || String(reason?.$type || '').includes('reasonPin');
  const number = counts(post);
  const liked = Boolean(post.viewer?.like);
  const reposted = Boolean(post.viewer?.repost);
  const saved = Boolean(post.viewer?.bookmarked || post.viewer?.bookmark);
  const when = record.createdAt || post.indexedAt;
  const blur = warned(post) ? ' blurred' : '';
  return `<article class="post${options.connected ? ' connected' : ''}${options.feed === false ? '' : ' feed-post'}" data-feed="${options.feed === false ? '0' : '1'}" data-uri="${attr(post.uri)}" data-cid="${attr(post.cid)}" data-did="${attr(author.did)}" data-handle="${attr(author.handle)}" data-like="${attr(post.viewer?.like || '')}" data-repost="${attr(post.viewer?.repost || '')}" data-like-count="${number.like}" data-repost-count="${number.repost}" data-reply-count="${number.reply}" data-bookmarked="${saved ? '1' : '0'}">
    ${pinned ? `<p class="pinned-label">${icon('pin')} Pinned</p>` : ''}
    ${repostBy ? `<a class="repost-line name" href="${profileHash(repostBy)}">${icon('repost')}<span class="name-text">${escapeHtml(creditText(repostBy))}</span>${marksHtml(repostBy)}<span> reposted</span></a>` : ''}
    <div class="post-row">
      ${accountIcon(author, '', 'avatar-link')}
      <div class="post-main">
        <div class="post-top">
          <a class="name" href="${profileHash(author)}">${nameMark(author.displayName || author.handle || 'User', author)}</a>
          ${livePill(author)}
          <a class="handle" href="${profileHash(author)}">@${escapeHtml(author.handle || '')}</a>
          <a class="time" href="${postHash(post)}" data-tip="${attr(fullTime(when))}">${escapeHtml(timeAgo(when))}</a>
          ${options.bookmarkRemove ? `<button type="button" class="danger mini" data-act="remove-bookmark" data-uri="${attr(post.uri)}">Remove</button>` : ''}
          <span class="post-tools"><button type="button" class="icon-btn speak" data-act="speak" aria-pressed="false" aria-label="Read aloud">${icon('speaker')}<span class="sr-name" aria-hidden="true">Read aloud</span></button><button type="button" class="icon-btn more" data-act="more" aria-label="More">${icon('more')}<span class="sr-name" aria-hidden="true">More</span></button></span>
        </div>
        ${parentContext(item, feedDetail(options))}
        <div class="content${blur}">
          ${record.text ? `<p class="text">${richText(record.text, record.facets)}</p>` : ''}
          ${embedHtml(post.embed)}
          ${blur ? '<button type="button" class="show-warn" data-act="show-warn">Content warning. Show</button>' : ''}
        </div>
        <div class="actions">
          ${action('reply', 'Reply', false, number.reply)}
          ${action('repost', 'Repost', reposted, number.repost, 'reposts', 'Reposts and quotes')}
          ${action('like', 'Like', liked, number.like, 'likes')}
          ${action('bookmark', 'Bookmark', saved, 0)}
          ${action('share', 'Share', false, 0)}
          ${aiPostAction()}
        </div>
      </div>
    </div>
  </article>`;
}

export function feedHtml(items, options) {
  return (items || []).map((item) => postHtml(item, options)).join('');
}

export function liveStripHtml(items) {
  const seen = new Set();
  const people = [];
  (items || []).forEach((item) => {
    const author = item?.post?.author || item?.author;
    if (!author?.did || seen.has(author.did) || !liveStatusActive(author.status)) return;
    seen.add(author.did);
    people.push(author);
  });
  if (!people.length) return '';
  const chips = people.slice(0, 12).map((actor) => {
    const href = liveEmbedUri(actor.status);
    const name = actor.displayName || actor.handle || 'Live';
    return `<a class="live-chip" href="${attr(href)}" target="_blank" rel="noopener noreferrer">${avatar(actor.avatar, name, 'sm', { live: true })}<span>${escapeHtml(name)}</span></a>`;
  }).join('');
  return `<div class="live-strip" aria-label="Live now"><span class="live-strip-label">Live now</span>${chips}</div>`;
}

export function spinnerHtml(label = 'Loading') {
  return `<div class="spinner-wrap" role="status"><span class="spinner" aria-hidden="true"></span><span class="sr-name">${escapeHtml(label)}</span></div>`;
}

export function skeletons() {
  return spinnerHtml();
}

export function emptyHtml(title, body, extra = '') {
  return `<div class="empty"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(body)}</p>${extra}</div>`;
}

const TREND_CATEGORY = {
  news: 'News',
  politics: 'Politics',
  sports: 'Sports',
  entertainment: 'Entertainment',
  culture: 'Culture',
  'science-tech': 'Science & tech',
  tech: 'Tech',
};

function trendHref(trend) {
  const name = String(trend?.displayName || '').trim();
  return `#/search/${encodeURIComponent(name || 'Bluesky')}`;
}

function trendMeta(trend) {
  const bits = [];
  const count = compact(trend?.postCount);
  if (count) bits.push(`${count} posts`);
  const category = TREND_CATEGORY[trend?.category];
  if (category) bits.push(category);
  if (trend?.status === 'hot') bits.push('Hot');
  return bits.join(' · ');
}

export function trendHtml(trend, options = {}) {
  const name = String(trend?.displayName || '').trim() || 'Trend';
  const blurb = !options.compact && trend?.description
    ? `<span class="trend-desc">${escapeHtml(trend.description)}</span>`
    : '';
  const meta = trendMeta(trend);
  return `<a class="trend" href="${attr(trendHref(trend))}"><span class="section-mark" aria-hidden="true">${icon('search')}</span><span class="trend-copy"><strong>${escapeHtml(name)}</strong>${meta ? `<span class="handle">${escapeHtml(meta)}</span>` : ''}${blurb}</span></a>`;
}

export function trendsHtml(trends, options) {
  return (trends || []).map((trend) => trendHtml(trend, options)).join('');
}

function joinedLine(iso) {
  const date = new Date(iso || '');
  if (Number.isNaN(date.getTime())) return '';
  const label = date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  return `<p class="joined">Joined ${escapeHtml(label)}</p>`;
}

const SOCIAL_ICON = {
  website: 'home',
  x: 'x',
  instagram: 'instagram',
  youtube: 'youtube',
  github: 'github',
  mastodon: 'mastodon',
  tiktok: 'tiktok',
  facebook: 'facebook',
  linkedin: 'linkedin',
  threads: 'threads',
  bluesky: 'bluesky',
  discord: 'discord',
  twitch: 'twitch',
  reddit: 'reddit',
  spotify: 'spotify',
  telegram: 'telegram',
  patreon: 'patreon',
  paypal: 'paypal',
  other: 'link',
};

function linkHost(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function linkChipLabel(link, href) {
  const label = String(link?.label || '').trim();
  const kind = link?.kind || 'website';
  const host = linkHost(href);
  // A saved website often carries the address as its label. The chip stays short.
  if (kind === 'website' && (!label || label === host || label === href || label === 'Website' || label === 'Homepage')) return 'Website';
  if (label) return label;
  if (kind === 'other') return host || 'Link';
  return 'Link';
}

function socialToolbarHtml(links) {
  const items = (links || []).filter((link) => safeUrl(link?.url));
  items.sort((a, b) => ((a.kind || 'website') === 'website' ? 0 : 1) - ((b.kind || 'website') === 'website' ? 0 : 1));
  if (!items.length) return '';
  const buttons = items.map((link) => {
    const href = safeUrl(link.url);
    const glyph = SOCIAL_ICON[link.kind] || SOCIAL_ICON.website;
    return `<a href="${attr(href)}" target="_blank" rel="noopener noreferrer">${icon(glyph)}<span>${escapeHtml(linkChipLabel(link, href))}</span></a>`;
  }).join('');
  return `<nav class="social-toolbar" aria-label="Social links">${buttons}</nav>`;
}

function knownRank(actor) {
  const verified = actor?.verification?.verifiedStatus === 'valid' || actor?.verification?.trustedVerifierStatus === 'valid';
  return (verified ? 1_000_000_000 : 0) + (Number(actor?.followersCount) || 0);
}

/** People you follow who follow this account, most prominent first. */
export function prominentFollowers(followers, limit = 3) {
  return [...(followers || [])]
    .filter((actor) => actor && (actor.did || actor.handle))
    .sort((a, b) => knownRank(b) - knownRank(a) || String(a.displayName || a.handle || '').localeCompare(String(b.displayName || b.handle || '')))
    .slice(0, Math.max(0, limit));
}

export function followedByText(people, count) {
  const shown = (people || []).filter((actor) => actor && (actor.did || actor.handle)).slice(0, 2);
  const total = Math.max(Number(count) || 0, (people || []).length, shown.length);
  if (!shown.length || total < 1) return '';
  const name = (actor) => actor.displayName || actor.handle || 'Someone';
  const extra = total - shown.length;
  if (shown.length === 1 && extra <= 0) return `Followed by ${name(shown[0])}`;
  if (shown.length === 1) return `Followed by ${name(shown[0])} and ${extra} ${extra === 1 ? 'other' : 'others'} you follow`;
  if (extra <= 0) return `Followed by ${name(shown[0])} and ${name(shown[1])}`;
  return `Followed by ${name(shown[0])}, ${name(shown[1])}, and ${extra} ${extra === 1 ? 'other' : 'others'} you follow`;
}

export function followedByHtml(profile) {
  const known = profile?.viewer?.knownFollowers;
  const people = prominentFollowers(Array.isArray(known?.followers) ? known.followers : [], 5);
  const count = Math.max(Number(known?.count) || 0, people.length);
  const text = followedByText(people, count);
  if (!text) return '';
  const faces = people.slice(0, 3).map((actor) => avatar(actor.avatar, actor.displayName || actor.handle, 'sm')).join('');
  const who = profile?.handle || profile?.did || '';
  const inner = `<span class="followed-faces">${faces}</span><span>${escapeHtml(text)}</span>`;
  if (!who) return `<p class="followed-by">${inner}</p>`;
  return `<a class="followed-by" href="#/profile/${encodeURIComponent(who)}/followers">${inner}</a>`;
}

// The banner preset crops every picture to 3:1. feed_thumbnail keeps the picture's own shape and is the largest of those presets.
export function profileBannerSrc(url) {
  const safe = safeUrl(url || '');
  if (!safe) return '';
  return safe.replace('/img/banner/plain/', '/img/feed_thumbnail/plain/');
}

export function profileHtml(profile, options = {}) {
  const banner = profileBannerSrc(profile.banner || '');
  const name = profile.displayName || profile.handle;
  const liveHref = liveStatusActive(profile?.status) ? liveEmbedUri(profile.status) : '';
  const live = liveHref
    ? `<a class="live-banner" href="${attr(liveHref)}" target="_blank" rel="noopener noreferrer"><span class="live-flag on">Live</span><span>Watch the stream</span></a>`
    : '';
  return `<header class="profile">
    <div class="banner">${banner ? `<img src="${attr(banner)}" alt="" decoding="async" onerror="this.remove()">` : ''}</div>
    <div class="profile-row">
      ${avatar(profile.avatar, name, 'xl', { live: Boolean(liveHref) })}
      <div id="profile-action"></div>
    </div>
    <h2>${nameMark(name, profile)}</h2>
    <div class="handle-row"><div class="handle">@${escapeHtml(profile.handle)}</div>${presenceLine(profile.did, options.presence)}</div>
    ${live}
    ${profile.description ? `<p class="bio">${richText(profile.description, profile.descriptionFacets)}</p>` : ''}
    ${socialToolbarHtml(options.links)}
    ${joinedLine(profile.createdAt)}
    ${options.self && profile.did === options.self ? '' : followedByHtml(profile)}
    <p class="counts"><a href="#/profile/${encodeURIComponent(profile.handle)}/following"><strong>${fullCount(profile.followsCount)}</strong> following</a><a href="#/profile/${encodeURIComponent(profile.handle)}/followers"><strong>${fullCount(profile.followersCount)}</strong> followers</a><span><strong>${fullCount(profile.postsCount)}</strong> posts</span></p>
  </header>`;
}

function articleWhen(iso) {
  const date = new Date(iso || '');
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function articleBlurb(article) {
  const source = String(article?.summary || '').trim() || markdownPlain(article?.text || '');
  const flat = source.replace(/\s+/g, ' ').trim();
  if (flat.length <= 180) return flat;
  return `${flat.slice(0, 179).trimEnd()}…`;
}

export function articleCardHtml(article, { did = '', actor = '' } = {}) {
  const who = actor || did;
  const href = `#/profile/${encodeURIComponent(who)}/article/${encodeURIComponent(article?.rkey || '')}`;
  const cover = blobImage(did, article?.cover, 'feed_fullsize');
  const when = articleWhen(article?.createdAt);
  const blurb = articleBlurb(article);
  return `<a class="article-card${cover ? '' : ' no-cover'}" href="${attr(href)}">${cover ? `<img src="${attr(cover)}" alt="">` : ''}<span class="article-card-copy"><strong>${escapeHtml(article?.title || 'Article')}</strong>${when ? `<span class="handle">${escapeHtml(when)}</span>` : ''}${blurb ? `<span class="snip">${escapeHtml(blurb)}</span>` : ''}</span></a>`;
}

export function articlePageHtml(article, { did = '', actor = '', own = false, profile = null } = {}) {
  const who = actor || did;
  const back = `#/profile/${encodeURIComponent(who)}/articles`;
  const cover = blobImage(did, article?.cover, 'feed_fullsize');
  const when = articleWhen(article?.createdAt);
  const actions = own
    ? `<div class="toolbar"><button type="button" class="text-btn" data-act="edit-article" data-uri="${attr(article?.uri)}">Edit</button><button type="button" class="danger mini" data-act="delete-article" data-uri="${attr(article?.uri)}">Delete</button></div>`
    : '';
  const name = profile?.displayName || profile?.handle || actor || '';
  const byline = profile
    ? `<div class="article-by">${avatar(profile.avatar, name)}${whoHtml(profile, { presence: undefined, verified: true })}${when ? `<span class="handle when">${escapeHtml(when)}</span>` : ''}</div>`
    : (when ? `<p class="joined">${escapeHtml(when)}</p>` : '');
  return `<article class="article-page">${actions}<p class="dim article-back"><a href="${attr(back)}">Articles</a></p>${cover ? `<img class="article-cover" src="${attr(cover)}" alt="">` : ''}<div class="article-copy"><h2>${escapeHtml(article?.title || 'Article')}</h2>${byline}<div class="article-body">${renderMarkdown(article?.text || '')}</div></div></article>`;
}

export function actorHtml(actor, options = {}) {
  const desc = actor.description ? escapeHtml(actor.description).slice(0, 120) : '';
  const following = actor.viewer?.following || '';
  const showFollow = Boolean(options.follow && actor.did && actor.did !== options.self);
  const follow = showFollow
    ? `<button type="button" class="follow${following ? ' on' : ''}" data-act="follow" data-did="${attr(actor.did)}" data-following="${attr(following)}">${following ? 'Following' : 'Follow'}</button>`
    : '';
  const actions = `${follow}${options.extra || ''}`;
  return `<div class="person">${accountIcon(actor)}<a class="person-link" href="${profileHash(actor)}">${whoHtml(actor, { verified: true })}${desc ? `<span class="snip">${desc}</span>` : ''}</a>${actions ? `<span class="row-actions">${actions}</span>` : ''}</div>`;
}

const NOTE_VERB = {
  like: 'liked your post',
  repost: 'reposted your post',
  follow: 'followed you',
  reply: 'replied to you',
  quote: 'quoted your post',
  mention: 'mentioned you',
  'like-via-repost': 'liked a post you reposted',
  'repost-via-repost': 'reposted a post you reposted',
  'starterpack-joined': 'joined via your starter pack',
  'subscribed-post': 'posted',
};

function noteSpoken(reason) {
  return reason === 'reply' || reason === 'mention' || reason === 'quote' || reason === 'subscribed-post';
}

function atUri(value) {
  if (typeof value === 'string' && value.startsWith('at://')) return value;
  if (value && typeof value === 'object') {
    if (typeof value.uri === 'string' && value.uri.startsWith('at://')) return value.uri;
  }
  return '';
}

function subjectUriOf(note) {
  return atUri(note?.reasonSubject)
    || atUri(note?.record?.subject)
    || atUri(note?.record?.embed?.record)
    || atUri(note?.record?.reply?.parent)
    || atUri(note?.record?.reply?.root);
}

function didFromUri(uri) {
  const match = String(uri || '').match(/^at:\/\/(did:[^/]+)/);
  return match ? match[1] : '';
}

function blobCid(blob) {
  if (!blob || typeof blob !== 'object') return '';
  if (typeof blob.ref === 'string' && blob.ref) return blob.ref;
  return blob.ref?.$link || blob.cid || '';
}

function blobImage(did, blob, preset) {
  const cid = blobCid(blob);
  const actor = String(did || '').trim();
  if (!cid || !actor.startsWith('did:')) return '';
  return `https://cdn.bsky.app/img/${preset}/plain/${actor}/${cid}@jpeg`;
}

function blobCdn(did, blob) {
  return blobImage(did, blob, 'feed_thumbnail');
}

export function imageUrl(did, blob, preset = 'feed_thumbnail') {
  return blobImage(did, blob, preset);
}

function postHrefFromUri(uri) {
  const parts = String(uri || '').replace(/^at:\/\//, '').split('/');
  const did = parts[0] || '';
  const rkey = parts[parts.length - 1] || '';
  if (!did.startsWith('did:') || !rkey || rkey === did) return '';
  return postHash({ uri, author: { did } });
}

function groupKey(note) {
  const reason = note?.reason || '';
  if (reason === 'follow' || reason === 'starterpack-joined') return reason;
  if (reason === 'like' || reason === 'repost' || reason === 'like-via-repost' || reason === 'repost-via-repost') {
    const uri = subjectUriOf(note);
    return uri ? `${reason}:${uri}` : '';
  }
  return '';
}

export function groupNotifications(notes) {
  const groups = [];
  const index = new Map();
  (notes || []).forEach((note) => {
    const key = groupKey(note);
    if (key && index.has(key)) {
      groups[index.get(key)].push(note);
      return;
    }
    if (key) index.set(key, groups.length);
    groups.push([note]);
  });
  return groups;
}

function personLink(actor) {
  return `<a class="name" href="${profileHash(actor)}">${nameMark(displayNameOf(actor) || 'Someone', actor)}</a>`;
}

function atMark(actor) {
  const handle = atHandle(actor);
  if (!handle) return '';
  return `<a class="at" href="${profileHash(actor)}">@${escapeHtml(handle)}</a>`;
}

function personBits(actor) {
  return `<strong>${personLink(actor)}</strong> ${atMark(actor)}`;
}

function peopleLabel(authors) {
  const names = (authors || []).filter((actor) => actor && (actor.did || actor.handle));
  const linked = names.map((actor) => personBits(actor));
  if (linked.length <= 1) return linked[0] || '<strong>Someone</strong>';
  if (linked.length === 2) return `${linked[0]} and ${linked[1]}`;
  if (linked.length === 3) return `${linked[0]}, ${linked[1]}, and ${linked[2]}`;
  const rest = linked.slice(2).join(', ');
  return `${linked[0]}, ${linked[1]}, <button type="button" class="text-btn inline" data-act="expand-names">and ${names.length - 2} others</button><span class="more-names" hidden>${rest}</span>`;
}

function avatarStack(authors) {
  return `<span class="avatar-stack">${authors.slice(0, 8).map((actor) => accountIcon(actor, 'sm')).join('')}</span>`;
}

function noteGlyph(reason) {
  if (reason === 'like' || reason === 'like-via-repost') return 'heart';
  if (reason === 'repost' || reason === 'quote' || reason === 'repost-via-repost') return 'repost';
  if (reason === 'follow' || reason === 'starterpack-joined') return 'user';
  if (reason === 'subscribed-post') return 'bell';
  return 'reply';
}

export function notificationHtml(note, subject) {
  const uri = subjectUriOf(note);
  return notificationGroupHtml([note], subject && uri ? new Map([[uri, subject]]) : new Map());
}

function textRecord(record) {
  if (typeof record?.text !== 'string' || !record.text.trim()) return null;
  return record;
}

function spokenRecord(note, subjects) {
  const own = textRecord(note?.record) || textRecord(subjects?.get?.(note?.uri)?.record);
  if (own) return own;
  if (note?.record?.embed || subjects?.get?.(note?.uri)?.record?.embed) return { text: 'Sent an attachment', facets: [] };
  return null;
}

function pushShot(found, shot) {
  found.total += 1;
  if (found.shots.length < 4) found.shots.push(shot);
}

function mediaUrl(value, did, blob) {
  return safeUrl(typeof value === 'string' ? value : '') || blobCdn(did, blob || (value && typeof value === 'object' ? value : null));
}

function collectMedia(embed, found, depth, did) {
  if (!embed || depth > 3 || found.shots.length || found.link) return;
  const type = String(embed.$type || '');
  const images = embed.images || [];
  const items = embed.items || [];
  if (type.includes('images') || (!type && images.length)) {
    images.forEach((image) => {
      const thumb = mediaUrl(image?.thumb || image?.fullsize, did, image?.image);
      if (thumb) pushShot(found, { thumb, alt: image.alt || '', kind: 'image' });
    });
    return;
  }
  if (type.includes('gallery') || (!type && items.length)) {
    items.forEach((item) => {
      const thumb = mediaUrl(item?.thumbnail || item?.thumb || item?.fullsize, did, item?.image || item?.blob);
      if (thumb) pushShot(found, { thumb, alt: item?.alt || '', kind: 'image' });
    });
    return;
  }
  if (type.includes('video')) {
    const thumb = mediaUrl(embed.thumbnail, did, null);
    if (thumb) pushShot(found, { thumb, alt: embed.alt || 'Video', kind: 'video' });
    return;
  }
  if (type.includes('external')) {
    const external = embed.external || {};
    const href = safeUrl(external.uri || '');
    if (!href) return;
    const thumb = mediaUrl(external.thumb, did, external.thumb);
    if (gifHost(href)) {
      pushShot(found, { thumb: thumb || (/\.gif$/i.test(href) ? href : ''), alt: external.title || 'GIF', kind: 'gif' });
      return;
    }
    found.link = {
      href,
      thumb,
      title: String(external.title || href),
      host: hostOf(href),
    };
    return;
  }
  if (type.includes('recordWithMedia')) {
    collectMedia(embed.media, found, depth + 1, did);
    if (!found.shots.length && !found.link) collectMedia(embed.record, found, depth + 1, did);
    return;
  }
  if (type.includes('record') || type.endsWith('viewRecord')) {
    const record = embed.record || embed;
    const childDid = record.author?.did || didFromUri(record.uri) || did;
    (record.embeds || []).forEach((child) => collectMedia(child, found, depth + 1, childDid));
    if (!found.shots.length && !found.link && record.value?.embed) {
      collectMedia(record.value.embed, found, depth + 1, childDid);
    }
  }
}

function noteMediaHtml(post) {
  const found = { shots: [], link: null, total: 0 };
  const did = post?.author?.did || didFromUri(post?.uri);
  collectMedia(post?.embed || post?.record?.embed, found, 0, did);
  if (!found.shots.length && !found.link) return '';
  const shown = found.shots;
  const extra = found.total - shown.length;
  const shots = shown.map((shot, index) => {
    const play = shot.kind === 'video' || shot.kind === 'gif';
    const more = extra && index === shown.length - 1 ? `<span class="note-more">+${extra}</span>` : '';
    const badge = shot.kind === 'gif' && !more ? '<span class="note-badge">GIF</span>' : '';
    const img = shot.thumb ? `<img src="${attr(shot.thumb)}" alt="${attr(shot.alt || '')}">` : '';
    return `<span class="note-shot${play ? ' is-play' : ''}">${img}${badge}${more}</span>`;
  }).join('');
  const strip = shots ? `<span class="note-shots">${shots}</span>` : '';
  let link = '';
  if (found.link && !found.shots.length) {
    const item = found.link;
    const thumb = item.thumb
      ? `<img src="${attr(item.thumb)}" alt="">`
      : `<span class="note-link-mark">${icon('link')}</span>`;
    link = `<a class="note-link" href="${attr(item.href)}" target="_blank" rel="noopener noreferrer">${thumb}<span class="note-link-copy"><span class="domain">${escapeHtml(item.host)}</span><strong>${escapeHtml(item.title)}</strong></span></a>`;
  }
  return `<span class="note-media">${strip}${link}</span>`;
}

export function notificationSubjects(notes) {
  const uris = [];
  const detail = detailPrefs().notes;
  const push = (uri) => {
    if (uri && !uris.includes(uri)) uris.push(uri);
  };
  (notes || []).forEach((note) => {
    const reason = note?.reason;
    const spoken = noteSpoken(reason);
    const text = typeof note?.record?.text === 'string' && note.record.text.trim();
    if (spoken && (detail !== 'brief' || !text || note?.record?.embed)) push(note.uri);
    push(subjectUriOf(note));
  });
  return uris;
}

function noteTarget(note, subjects) {
  const reason = note?.reason || '';
  const spoken = noteSpoken(reason);
  if (spoken) {
    const fetched = subjects?.get?.(note.uri);
    if (fetched?.uri) return fetched;
    if (!note?.uri) return null;
    return {
      uri: note.uri,
      cid: note.cid || '',
      author: note.author || {},
      record: note.record || {},
      embed: note.record?.embed,
    };
  }
  if (reason === 'follow' || reason === 'starterpack-joined') return null;
  const subjectUri = subjectUriOf(note);
  const subject = subjectUri ? subjects?.get?.(subjectUri) : null;
  return subject?.uri ? subject : null;
}

function storeNotePost(post) {
  const viewed = withViewer(post);
  if (!viewed?.uri) return;
  const record = viewed.record || viewed.value || {};
  bag.set(viewed.uri, { post: { ...viewed, record } });
}

function noteData(post) {
  const viewed = withViewer(post);
  if (!viewed?.uri) return '';
  const number = counts(viewed);
  const saved = Boolean(viewed.viewer?.bookmarked || viewed.viewer?.bookmark);
  return ` data-uri="${attr(viewed.uri)}" data-cid="${attr(viewed.cid || '')}" data-like="${attr(viewed.viewer?.like || '')}" data-repost="${attr(viewed.viewer?.repost || '')}" data-like-count="${number.like}" data-repost-count="${number.repost}" data-bookmarked="${saved ? '1' : '0'}"`;
}

const QUIET_NOTE = new Set(['like', 'repost', 'like-via-repost', 'repost-via-repost']);

function noteActions(post, reason) {
  const viewed = withViewer(post);
  if (!viewed?.uri || QUIET_NOTE.has(reason)) return '';
  const number = counts(viewed);
  const liked = Boolean(viewed.viewer?.like);
  const reposted = Boolean(viewed.viewer?.repost);
  const saved = Boolean(viewed.viewer?.bookmarked || viewed.viewer?.bookmark);
  return `<div class="actions">${action('reply', 'Reply', false, number.reply)}${action('repost', 'Repost', reposted, number.repost, 'reposts', 'Reposts and quotes')}${action('like', 'Like', liked, number.like, 'likes')}${action('bookmark', 'Bookmark', saved, 0)}</div>`;
}

function notificationGroupHtml(group, subjects) {
  const first = group[0] || {};
  const reason = first.reason || '';
  const authors = group.map((note) => note.author || {});
  const subjectUri = subjectUriOf(first);
  const subject = subjectUri ? subjects?.get?.(subjectUri) : undefined;
  const verb = NOTE_VERB[reason] || reason || 'interacted';
  const spoken = noteSpoken(reason);
  const said = spoken ? spokenRecord(first, subjects) : null;
  const saidText = said?.text?.trim() || '';
  const subjectText = typeof subject?.record?.text === 'string' ? subject.record.text.trim() : '';
  const replyHref = spoken && first.uri ? postHash({ uri: first.uri, author: first.author }) : '';
  const subjectHref = subject?.uri ? postHash(subject) : postHrefFromUri(subjectUri);
  const profileHref = first.author?.handle || first.author?.did ? profileHash(first.author) : '';
  const href = reason === 'follow' || reason === 'starterpack-joined' ? profileHref : (replyHref || subjectHref);
  const verbHtml = href ? `<a class="verb" href="${href}">${escapeHtml(verb)}</a>` : escapeHtml(verb);
  const saidHtml = saidText ? `<span class="said">${richText(said.text, said.facets)}</span>` : '';
  const showContext = Boolean(subjectText) && subjectText !== saidText;
  const kicker = spoken && saidText && showContext
    ? (reason === 'mention' ? 'Related post' : reason === 'subscribed-post' ? 'New post' : 'Your post')
    : '';
  const context = showContext
    ? `${kicker ? `<span class="note-kicker">${kicker}</span>` : ''}<span class="snip">${richText(subject.record.text, subject.record.facets)}</span>`
    : '';
  const snippet = context ? `<span class="note-context">${context}</span>` : '';
  const level = detailPrefs().notes;
  const target = level === 'brief' ? null : noteTarget(first, subjects);
  if (target) storeNotePost(target);
  const mediaPost = spoken
    ? (subjects?.get?.(first.uri) || (first.record?.embed ? { uri: first.uri, author: first.author, record: first.record, embed: first.record.embed } : null))
    : subject;
  const fullEmbed = level === 'full' && target ? embedHtml(target.embed || target.record?.embed) : '';
  const media = level === 'full' ? '' : noteMediaHtml(mediaPost);
  const actions = target ? noteActions(target, reason) : '';
  const acted = target ? noteData(target) : '';
  const unread = group.some((note) => !note.isRead);
  const open = href ? ` data-href="${attr(href)}" tabindex="0"` : '';
  const wanted = notificationSubjects(group);
  const subjectMark = wanted.length ? ` data-subject="${attr(wanted.join(' '))}"` : '';
  const noteKey = attr(`${reason}:${first.uri || first.indexedAt || subjectUri || group.length}`);
  return `<article class="note${unread ? ' unread' : ''} ${attr(reason)}"${open}${acted} data-note="${noteKey}"${subjectMark}><span class="note-icon">${icon(noteGlyph(reason))}</span><span class="note-body">${avatarStack(authors)}<span class="note-line">${peopleLabel(authors)} ${verbHtml} <span class="time">${escapeHtml(timeAgo(first.indexedAt))}</span></span>${saidHtml}${fullEmbed}${spoken ? media : ''}${snippet}${spoken ? '' : media}${actions}</span></article>`;
}

export function speechText(post) {
  if (!post) return '';
  const bits = [];
  const name = post.author?.displayName || post.author?.handle || '';
  if (name) bits.push(name);
  const text = String(post.record?.text || '').trim();
  if (text) bits.push(text);
  const alts = [];
  const quotes = [];
  const walk = (embed) => {
    if (!embed || typeof embed !== 'object') return;
    const type = String(embed.$type || '');
    if (type.endsWith('images#view')) {
      (embed.images || []).forEach((image) => {
        const alt = String(image?.alt || '').trim();
        alts.push(alt ? `Image. ${alt}` : 'Image.');
      });
      return;
    }
    if (type.endsWith('video#view')) {
      const alt = String(embed.alt || '').trim();
      alts.push(alt ? `Video. ${alt}` : 'Video.');
      return;
    }
    if (type.endsWith('external#view')) {
      const line = [embed.external?.title, embed.external?.description].map((part) => String(part || '').trim()).filter(Boolean).join('. ');
      if (line) alts.push(`Link. ${line}`);
      return;
    }
    if (type.endsWith('recordWithMedia#view')) {
      walk(embed.media);
      walk(embed.record);
      return;
    }
    if (type.endsWith('record#view') || type.endsWith('viewRecord')) {
      const record = embed.record || embed;
      const value = record.value || record.record || {};
      const quote = String(value.text || '').trim();
      if (quote) quotes.push(quote);
      (record.embeds || []).forEach(walk);
      if (value.embed) walk(value.embed);
    }
  };
  walk(post.embed);
  if (quotes.length) bits.push(`Quote. ${quotes.join('. ')}`);
  if (alts.length) bits.push(alts.join('. '));
  return bits.join('. ');
}

export function notificationsHtml(notes, subjects) {
  return groupNotifications(notes).map((group) => notificationGroupHtml(group, subjects)).join('');
}

function messagePreview(message) {
  if (!message) return 'No messages yet';
  const type = message.$type || '';
  if (type.endsWith('deletedMessageView')) return 'Message deleted';
  if (type.endsWith('systemMessageView')) return systemMessageLine(message.data, () => '') || 'Group update';
  const gameLine = parseGameMessage(message.text);
  if (gameLine) {
    const names = { chess: 'Chess', checkers: 'Checkers', reversi: 'Reversi', fox: 'Fox and hounds', break: 'Breakthrough', five: 'Five in a row', four: 'Connect Four', mancala: 'Mancala', lines: 'Lines of Action' };
    const name = names[gameLine.game] || 'Game';
    if (gameLine.kind === 'invite') return `${name} invite`;
    return name;
  }
  const play = parsePlayMessage(message.text);
  if (play) {
    const playNames = { pong: 'Pong', snakes: 'Snakes', hockey: 'Hockey', soccer: 'Table soccer' };
    return `${playNames[play.game] || 'Game'} invite`;
  }
  const call = parseCallMessage(message.text);
  if (call?.kind === 'group') return call.media === 'video' ? 'Group video call' : 'Group voice call';
  if (call) return '';
  const share = parseShareMessage(message.text);
  if (share) return share.kind === 'data' || share.name ? 'File' : 'Direct session';
  if (message.text) return message.text;
  if (message.embed) return 'Sent a post';
  return 'Message';
}

function groupConvoHtml(convo, group, me, options = {}) {
  const name = group.name || 'Group';
  const text = messagePreview(convo.lastMessage);
  const unread = convoUnread(convo, me);
  const pill = unread ? `<b class="pill">${unread}</b>` : '';
  const count = Number(group.memberCount) || 0;
  const detail = [count ? `${count} ${count === 1 ? 'person' : 'people'}` : '', text].filter(Boolean).join(' · ');
  const faces = (convo.members || []).filter((member) => member?.did).slice(0, 3);
  const face = faces.length
    ? `<span class="avatar-stack request-faces">${faces.map((member) => avatar(member.avatar, member.displayName || member.handle || name, 'sm')).join('')}</span>`
    : avatar('', name);
  const request = options.request
    ? `<button type="button" class="primary mini" data-act="accept-convo" data-convo="${attr(convo.id)}">Accept</button><button type="button" class="danger mini" data-act="decline-convo" data-convo="${attr(convo.id)}">Delete</button>`
    : '';
  return `<div class="person convo group-row${unread ? ' unread' : ''}">${face}<a class="person-link" href="#/messages/${encodeURIComponent(convo.id)}"><strong>${escapeHtml(name)}</strong><span class="handle">${escapeHtml(detail).slice(0, 160)}</span></a><span class="row-actions">${pill}${request}</span></div>`;
}

export function convoHtml(convo, me, options = {}) {
  const group = groupInfo(convo);
  if (group) return groupConvoHtml(convo, group, me, options);
  const other = (convo.members || []).find((member) => member.did !== me) || convo.members?.[0] || {};
  const gone = accountGone(other);
  const text = messagePreview(convo.lastMessage);
  const name = gone ? 'Deleted account' : (other.displayName || other.handle || 'Conversation');
  const unread = convoUnread(convo, me);
  const pill = unread ? `<b class="pill">${unread}</b>` : '';
  const request = options.request
    ? `<button type="button" class="primary mini" data-act="accept-convo" data-convo="${attr(convo.id)}">Accept</button><button type="button" class="danger mini" data-act="decline-convo" data-convo="${attr(convo.id)}">Delete</button>`
    : '';
  const remove = gone
    ? `<button type="button" class="danger mini" data-act="leave-convo" data-convo="${attr(convo.id)}">Remove</button>`
    : '';
  const identity = gone ? `<strong>${escapeHtml(name)}</strong>` : whoHtml(other, { live: true, plain: true });
  return `<div class="person convo${gone ? ' gone' : ''}${unread ? ' unread' : ''}">${avatar(other.avatar, name)}<a class="person-link" href="#/messages/${encodeURIComponent(convo.id)}">${identity}<span class="handle">${escapeHtml(text).slice(0, 140)}</span></a><span class="row-actions">${pill}${request || remove}</span></div>`;
}

export function requestPeople(requests, joins, me = '') {
  const people = [];
  (requests || []).forEach((convo) => {
    const members = convo.members || [];
    const other = members.find((member) => member?.did && member.did !== me) || members.find((member) => member?.did) || {};
    const name = other.displayName || (other.handle ? `@${other.handle}` : '') || convo.name || 'Someone';
    const mark = other.displayName || other.handle || convo.name || name;
    people.push({ name, mark, avatar: other.avatar || '' });
  });
  (joins || []).forEach((item) => {
    const owner = item?.owner || {};
    const name = item?.name || owner.displayName || (owner.handle ? `@${owner.handle}` : '') || 'Group';
    const mark = item?.name || owner.displayName || owner.handle || name;
    people.push({ name, mark, avatar: owner.avatar || '' });
  });
  return people;
}

export function requestEntryHtml(count, people = []) {
  const faces = (Array.isArray(people) ? people : []).filter((person) => person?.name).slice(0, 3);
  const total = Math.max(Number(count) || 0, faces.length);
  if (total < 1) return '';
  const faceHtml = faces.length
    ? `<span class="request-faces">${faces.map((person) => avatar(person.avatar, person.mark || person.name)).join('')}</span>`
    : `<span class="avatar request-mark" aria-hidden="true">${icon('chat')}</span>`;
  const detail = faces.length
    ? (total === 1 ? `${faces[0].name} is waiting` : `${total} people waiting`)
    : (total === 1 ? 'A request did not load. Open to try again.' : `${total} requests did not load.`);
  return `<a class="person request-entry" href="#/messages/requests">${faceHtml}<span class="person-link"><strong>Message requests</strong><span class="handle">${escapeHtml(detail)}</span></span></a>`;
}

export function joinRequestHtml(item) {
  const name = item?.name || 'Group';
  const owner = item?.owner || {};
  const who = owner.displayName || (owner.handle ? `@${owner.handle}` : '') || 'the owner';
  return `<div class="person convo">${avatar(owner.avatar, name)}<span class="person-link"><strong>${escapeHtml(name)}</strong><span class="handle">Waiting to join · ${escapeHtml(who)}</span></span><span class="row-actions"><button type="button" class="danger mini" data-act="withdraw-join" data-convo="${attr(item?.convoId || '')}">Withdraw</button></span></div>`;
}

export function messageHtml(message, me, options = {}) {
  const type = message?.$type || '';
  if (type.endsWith('deletedMessageView')) return '<div class="bubble deleted">Message deleted</div>';
  if (type.endsWith('messageBeforeUserJoinedGroupView')) {
    const id = message?.id ? ` data-id="${attr(message.id)}"` : '';
    return `<div class="msg-system"${id}><span>A message from before you joined</span></div>`;
  }
  const nested = message?.message && typeof message.message === 'object' ? message.message : null;
  if (type.endsWith('systemMessageView')) {
    const line = systemMessageLine(message.data, options.nameOf) || nested?.text || message?.text || '';
    if (!line) return '';
    const id = message?.id ? ` data-id="${attr(message.id)}"` : '';
    return `<div class="msg-system"${id}><span>${escapeHtml(line)}</span></div>`;
  }
  const sender = messageSender(message) || messageSender(nested);
  const mine = Boolean(sender && sender === me);
  const text = message?.text || nested?.text || '';
  const id = message?.id ? ` data-id="${attr(message.id)}"` : '';
  if (parseCallMessage(text) || parsePlayMessage(text) || parseShareMessage(text) || parseGameMessage(text)) return `<div class="msg-signal"${id} hidden></div>`;
  const embed = message?.embed ? embedHtml(message.embed) : (nested?.embed ? embedHtml(nested.embed) : '');
  if (!text && !embed) return '';
  const fresh = !mine && options.fresh ? ' fresh' : '';
  const who = !mine && options.group ? (options.nameOf?.(sender) || '') : '';
  const named = who ? `<span class="bubble-name">${escapeHtml(who)}</span>` : '';
  return `<div class="bubble${mine ? ' mine' : ''}${fresh}"${id}>${named}${text ? `<p>${richText(text, message?.facets || nested?.facets)}</p>` : ''}${embed}</div>`;
}

export function assistantHtml(text, { id = '', kicker = 'Your account', actions = false } = {}) {
  const marker = id ? ` data-ai="${attr(id)}"` : '';
  const buttons = actions
    ? `<div class="ai-actions"><button type="button" class="primary small" data-act="send-ai" data-ai="${attr(id)}">Send</button><button type="button" class="text-btn mini" data-act="insert-ai" data-ai="${attr(id)}">Edit</button><button type="button" class="text-btn mini" data-act="dismiss-ai" data-ai="${attr(id)}">Dismiss</button></div>`
    : '';
  return `<div class="bubble assistant"${marker}><span class="ai-kicker">${icon('spark')}<span>${escapeHtml(kicker)}</span></span><p>${richText(text)}</p>${buttons}</div>`;
}

function callButton(act, label, glyph, peer) {
  return `<button type="button" class="icon-btn call-btn" data-act="${act}" data-peer="${attr(peer || '')}" aria-label="${attr(label)}" data-tip="${attr(label)}">${icon(glyph)}</button>`;
}

function deletedAccount(actor) {
  const handle = String(actor?.handle || '').trim().toLowerCase();
  const name = String(actor?.displayName || '').trim().toLowerCase();
  if (handle === 'invalid.handle' || handle === 'handle.invalid' || handle.endsWith('.invalid')) return true;
  if (name === 'account deleted' || name === 'deleted account') return true;
  return false;
}

export function callToolsHtml(peer) {
  if (!peer) return '';
  return `<span class="call-pair">${callButton('call-audio', 'Voice call', 'phone', peer)}${callButton('call-video', 'Video call', 'video', peer)}</span>`;
}

export function callStartHtml() {
  const button = (media, label, glyph) => `<button class="icon-btn call-btn" type="submit" data-media="${media}" data-tip="${label} call" aria-label="${label} call">${icon(glyph)}</button>`;
  return `<form id="call-start" class="call-start"><input id="call-handle" placeholder="Call any handle" autocomplete="off" spellcheck="false" autocapitalize="off"><span class="call-pair">${button('audio', 'Voice', 'phone')}${button('video', 'Video', 'video')}</span></form>`;
}

export function callConvoHtml(convo, me) {
  if (groupInfo(convo)) return '';
  const other = (convo.members || []).find((member) => member.did !== me) || convo.members?.[0] || {};
  const gone = accountGone(other);
  const name = gone ? 'Deleted account' : (other.displayName || other.handle || 'Conversation');
  const text = gone ? 'This account was deleted' : messagePreview(convo.lastMessage);
  const unread = convoUnread(convo, me);
  const pill = unread ? `<b class="pill">${unread}</b>` : '';
  const tools = !gone && other.did ? callToolsHtml(other.did) : '';
  const identity = gone ? `<strong>${escapeHtml(name)}</strong>` : whoHtml(other, { live: true, plain: true });
  const href = convo.id ? `#/messages/${encodeURIComponent(convo.id)}` : '#/messages';
  return `<div class="person call-row${gone ? ' gone' : ''}${unread ? ' unread' : ''}">${avatar(other.avatar, name)}<a class="person-link" href="${href}">${identity}<span class="handle">${escapeHtml(String(text).slice(0, 140))}</span></a><span class="row-actions">${pill}${tools}</span></div>`;
}

function bareHandle(actor) {
  return String(actor?.handle || '').trim().replace(/^@/, '');
}

// The page title is the display name. A handle, with or without @, is long
// enough to push that name out of the header.
export function chatTitleName(actor) {
  if (!actor) return 'Chat';
  if (deletedAccount(actor)) return 'Deleted account';
  const handle = bareHandle(actor);
  const display = String(actor.displayName || '').trim().replace(/^@/, '');
  if (display && display.toLowerCase() !== handle.toLowerCase()) return display;
  const local = handle.split('.')[0];
  return local || 'Chat';
}

export function chatTitleNeedsProfile(actor) {
  if (!actor || deletedAccount(actor)) return false;
  if (!actor.did && !actor.handle) return false;
  const handle = bareHandle(actor);
  const display = String(actor.displayName || '').trim().replace(/^@/, '');
  return !display || display.toLowerCase() === handle.toLowerCase();
}

export function chatHeaderHtml(actor) {
  if (!actor) return '';
  const name = chatTitleName(actor);
  const href = profileHash(actor);
  const line = actor.did && !deletedAccount(actor) ? presenceLine(actor.did) : '';
  return `${accountIcon(actor)}<span class="chat-id"><a class="name" href="${attr(href)}">${nameMark(name, actor)}</a>${line}</span>`;
}

export function hoverCardHtml(profile, self = '') {
  const name = profile?.displayName || profile?.handle || 'Account';
  const banner = safeUrl(profile?.banner || '');
  const following = profile?.viewer?.following || '';
  const mine = Boolean(profile?.did && self && profile.did === self);
  const follow = !mine && profile?.did
    ? `<button type="button" class="follow${following ? ' on' : ''}" data-act="follow" data-did="${attr(profile.did)}" data-following="${attr(following)}">${following ? 'Following' : 'Follow'}</button>`
    : '';
  const bio = profile?.description ? `<p class="bio">${richText(profile.description, profile.descriptionFacets)}</p>` : '';
  const line = profile?.did ? presenceLine(profile.did) : '';
  const known = mine ? '' : followedByHtml(profile);
  return `<div class="hover-banner">${banner ? `<img src="${attr(banner)}" alt="" onerror="this.remove()">` : ''}</div><div class="hover-body"><div class="hover-top">${avatar(profile?.avatar, name, 'xl')}${follow}</div><a class="hover-name" href="${profileHash(profile)}"><strong>${nameMark(name, profile || {})}</strong></a><div class="handle-row"><div class="handle">@${escapeHtml(profile?.handle || '')}</div>${line}</div>${bio}${known}<p class="counts"><span><strong>${fullCount(profile?.followsCount)}</strong> following</span><span><strong>${fullCount(profile?.followersCount)}</strong> followers</span></p></div>`;
}

export function packHtml(pack) {
  const record = pack?.record || {};
  const creator = pack?.creator || {};
  const name = record.name || 'Starter pack';
  const count = pack?.list?.listItemCount;
  const href = `#/pack/${encodeURIComponent(pack?.uri || '')}`;
  const by = creator.handle ? `by @${creator.handle}` : 'Starter pack';
  const meta = [by, count != null ? `${fullCount(count)} people` : ''].filter(Boolean).join(' · ');
  return `<a class="pack" href="${href}">${avatar(creator.avatar, creator.displayName || creator.handle, 'sm')}<span><strong>${escapeHtml(name)}</strong><span class="handle">${escapeHtml(meta)}</span>${record.description ? `<span class="snip">${escapeHtml(record.description)}</span>` : ''}</span></a>`;
}

export function callRequestHtml(offer) {
  const video = offer?.media === 'video';
  const name = offer?.name || 'Someone';
  const label = offer?.ringing
    ? (video ? 'Incoming video call' : 'Incoming voice call')
    : (video ? 'Video call request' : 'Voice call request');
  const identity = whoHtml({ displayName: offer?.name || '', handle: offer?.handle || '', did: offer?.peerDid || '', verification: offer?.verification }, { live: true, plain: true }) || `<strong>${escapeHtml(name)}</strong>`;
  const room = attr(offer?.room || '');
  return `<div class="person call-row request-row">${avatar(offer?.avatar, name)}<span class="person-link">${identity}<span class="handle">${label}</span></span><span class="row-actions"><button type="button" class="primary mini" data-act="call-accept" data-rkey="${attr(offer?.rkey || '')}" data-media="${attr(offer?.media || 'audio')}" data-convo="${attr(offer?.convoId || '')}" data-peer="${attr(offer?.peerDid || '')}" data-room="${room}">Accept</button><button type="button" class="danger mini" data-act="call-decline" data-rkey="${attr(offer?.rkey || '')}" data-convo="${attr(offer?.convoId || '')}" data-room="${room}">Decline</button></span></div>`;
}

export function shareBannerHtml(offer, extra = {}) {
  const named = Boolean(extra.name || offer?.name);
  const name = extra.name || offer?.name || 'a file';
  const sizeLabel = extra.sizeLabel || '';
  const detail = sizeLabel ? `${name} · ${sizeLabel}` : name;
  const rkey = attr(offer?.rkey || '');
  const convo = attr(extra.convoId || '');
  const peer = attr(extra.peerDid || '');
  const legacy = named ? ' data-legacy="1"' : '';
  const label = !named
    ? 'Wants a direct session'
    : (extra.incoming ? `Wants to send ${escapeHtml(String(detail).trim())}` : escapeHtml(String(detail).trim()));
  return `<div class="share-banner" role="status">${icon(named ? 'image' : 'lock')}<span>${label}</span>${extra.incoming ? `<button type="button" class="primary small" data-act="share-accept" data-rkey="${rkey}" data-convo="${convo}" data-peer="${peer}"${legacy}>Lock</button><button type="button" class="danger mini" data-act="share-decline" data-rkey="${rkey}" data-convo="${convo}">Decline</button>` : ''}</div>`;
}

export function shareFileHtml(file, { mine = false } = {}) {
  const name = escapeHtml(file?.name || 'file');
  const raw = String(file?.url || '');
  const href = raw.startsWith('blob:') ? raw : safeUrl(raw);
  const type = String(file?.type || '');
  const image = type.startsWith('image/') && href;
  const video = type.startsWith('video/') && href;
  const media = image
    ? `<img src="${attr(href)}" alt="${name}">`
    : (video ? `<video src="${attr(href)}" controls playsinline></video>` : '');
  const chip = href
    ? `<a class="file-chip" href="${attr(href)}" download="${name}">${name}</a>`
    : `<span class="file-chip">${name}</span>`;
  return `<div class="bubble file${mine ? ' mine' : ''}">${media}${chip}</div>`;
}

export function callBannerHtml(offer, extra = {}) {
  const video = offer?.media === 'video';
  const group = offer?.kind === 'group';
  const label = group ? (video ? 'Group video call' : 'Group voice call') : (video ? 'Incoming video call' : 'Incoming voice call');
  const rkey = attr(offer?.rkey || '');
  const media = attr(offer?.media || 'audio');
  const convo = attr(extra.convoId || '');
  const peerDid = extra.peerDid || offer?.sender || '';
  const room = attr(offer?.room || '');
  const grouped = group ? ' data-group="1"' : '';
  const line = peerDid ? presenceLine(peerDid) : '';
  const verb = group ? 'Join' : 'Accept';
  return `<div class="call-banner${video ? ' video' : ' audio'}" role="status">${icon(video ? 'video' : 'phone')}<span>${label}</span>${line}<button type="button" class="primary small" data-act="call-accept" data-rkey="${rkey}" data-media="${media}" data-convo="${convo}" data-peer="${attr(peerDid)}" data-room="${room}"${grouped}>${verb}</button><button type="button" class="danger mini" data-act="call-decline" data-rkey="${rkey}" data-convo="${convo}" data-room="${room}">Decline</button></div>`;
}

export function threadList(node) {
  const ancestors = [];
  function walk(current) {
    if (!current) return;
    if (current.parent) walk(current.parent);
    if (current.post) ancestors.push(current);
    else ancestors.push({ missing: true });
  }
  if (node?.parent) walk(node.parent);
  return ancestors;
}
