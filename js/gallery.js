import { icon } from './icons.js';
import { escapeHtml, postHash, safeUrl } from './util.js';

export function repostItems(items) {
  return (items || []).filter((item) => String(item?.reason?.$type || '').includes('reasonRepost'));
}

export function mediaFilter(value) {
  return value === 'images' || value === 'videos' ? value : 'all';
}

export function mediaTabLabel(filter) {
  const id = mediaFilter(filter);
  if (id === 'images') return 'Images';
  if (id === 'videos') return 'Videos';
  return 'Media';
}

function didOf(post) {
  const did = String(post?.author?.did || '');
  if (did.startsWith('did:')) return did;
  const match = String(post?.uri || '').match(/^at:\/\/(did:[^/]+)/);
  return match ? match[1] : '';
}

function blobCid(blob) {
  if (!blob || typeof blob !== 'object') return '';
  if (typeof blob.ref === 'string' && blob.ref) return blob.ref;
  return blob.ref?.$link || blob.cid || '';
}

function cdnImage(did, blob, preset) {
  const cid = blobCid(blob);
  if (!cid || !String(did || '').startsWith('did:')) return '';
  return `https://cdn.bsky.app/img/${preset}/plain/${did}/${cid}@jpeg`;
}

function httpsUrl(value, base) {
  try {
    const url = base ? new URL(String(value || ''), base) : new URL(String(value || ''));
    if (url.protocol !== 'https:') return '';
    return url.href;
  } catch {
    return '';
  }
}

function addShot(shots, shot) {
  if (!shot?.thumb && !shot?.download) return;
  shots.push(shot);
}

// A quote's pictures belong to the quoted post. The gallery keeps the author's own media.
function walkEmbed(embed, did, shots, depth) {
  if (!embed || depth > 3) return;
  const type = String(embed.$type || '');
  if (type.includes('recordWithMedia')) {
    walkEmbed(embed.media, did, shots, depth + 1);
    return;
  }
  const images = Array.isArray(embed.images) ? embed.images : null;
  if ((type.includes('images') || !type) && images?.length) {
    images.forEach((image) => {
      const full = safeUrl(image?.fullsize || '') || cdnImage(did, image?.image, 'feed_fullsize');
      const thumb = safeUrl(image?.thumb || '') || cdnImage(did, image?.image, 'feed_thumbnail') || full;
      addShot(shots, { kind: 'image', thumb, download: full || thumb, alt: String(image?.alt || '') });
    });
    return;
  }
  const items = Array.isArray(embed.items) ? embed.items : null;
  if (type.includes('gallery') && items?.length) {
    items.forEach((item) => {
      const full = safeUrl(item?.fullsize || '') || cdnImage(did, item?.image || item?.blob, 'feed_fullsize');
      const thumb = safeUrl(item?.thumbnail || item?.thumb || '') || cdnImage(did, item?.image || item?.blob, 'feed_thumbnail') || full;
      addShot(shots, { kind: 'image', thumb, download: full || thumb, alt: String(item?.alt || '') });
    });
    return;
  }
  if (!type.includes('video')) return;
  addShot(shots, {
    kind: 'video',
    thumb: safeUrl(embed.thumbnail || ''),
    download: safeUrl(embed.playlist || ''),
    alt: String(embed.alt || ''),
  });
}

function stemOf(post, index, count) {
  const handle = String(post?.author?.handle || 'post').split('.')[0].replace(/[^A-Za-z0-9_-]+/g, '') || 'post';
  const rkey = String(post?.uri || '').split('/').pop().replace(/[^A-Za-z0-9]+/g, '') || 'media';
  const n = count > 1 ? `-${index + 1}` : '';
  return `${handle}-${rkey}${n}`.slice(0, 80);
}

export function profileShots(items, { filter = 'all', did = '' } = {}) {
  const want = mediaFilter(filter);
  const tiles = [];
  (items || []).forEach((item) => {
    if (String(item?.reason?.$type || '').includes('reasonRepost')) return;
    const post = item?.post || item;
    if (!post?.uri) return;
    const author = post.author?.did || '';
    if (did && author && author !== did) return;
    const shots = [];
    walkEmbed(post.embed || post.record?.embed, didOf(post), shots, 0);
    shots.forEach((shot, index) => {
      if (want === 'images' && shot.kind !== 'image') return;
      if (want === 'videos' && shot.kind !== 'video') return;
      tiles.push({
        kind: shot.kind,
        thumb: shot.thumb || '',
        download: shot.download || '',
        alt: shot.alt || '',
        href: postHash(post),
        name: `${stemOf(post, index, shots.length)}.${shot.kind === 'video' ? 'ts' : 'jpg'}`,
      });
    });
  });
  return tiles;
}

function cell(tile) {
  const video = tile.kind === 'video';
  const img = tile.thumb
    ? `<img src="${escapeHtml(tile.thumb)}" alt="${escapeHtml(tile.alt || '')}">`
    : `<span class="media-fallback" aria-hidden="true">${icon(video ? 'video' : 'image')}</span>`;
  const play = video ? `<span class="media-play" aria-hidden="true">${icon('video')}</span>` : '';
  const save = !tile.download ? '' : video
    ? `<button type="button" class="media-save" data-act="media-download" data-kind="video" data-url="${escapeHtml(tile.download)}" data-name="${escapeHtml(tile.name)}" aria-label="Download video">${icon('download')}</button>`
    : `<a class="media-save" href="${escapeHtml(tile.download)}" download="${escapeHtml(tile.name)}" target="_blank" rel="noopener noreferrer" data-tip="Download image" aria-label="Download image">${icon('download')}</a>`;
  return `<div class="media-tile"><a class="media-open" href="${escapeHtml(tile.href)}" aria-label="${video ? 'Open the video post' : 'Open the post'}">${img}${play}</a>${save}</div>`;
}

export function galleryCells(tiles) {
  return (tiles || []).map(cell).join('');
}

export function galleryHtml(tiles) {
  const cells = galleryCells(tiles);
  if (!cells) return '';
  return `<div class="media-grid">${cells}</div>`;
}

export function fileExtension(type, fallback = 'jpg') {
  const value = String(type || '').toLowerCase();
  if (value.includes('png')) return 'png';
  if (value.includes('webp')) return 'webp';
  if (value.includes('gif')) return 'gif';
  if (value.includes('mp4')) return 'mp4';
  if (value.includes('webm')) return 'webm';
  if (value.includes('jpeg') || value.includes('jpg')) return 'jpg';
  if (value.includes('mp2t') || value.includes('mpeg')) return 'ts';
  const known = new Set(['png', 'webp', 'gif', 'jpg', 'mp4', 'webm', 'ts']);
  return known.has(fallback) ? fallback : 'jpg';
}

export function fileName(name, ext) {
  const base = String(name || 'media').replace(/\.[A-Za-z0-9]+$/, '') || 'media';
  return `${base}.${fileExtension('', ext)}`;
}

// Bluesky video is an HLS playlist. The saved file is the media segments joined together.
export function playlistTargets(text, base) {
  const variants = [];
  const segments = [];
  let bandwidth = -1;
  let mapped = false;
  String(text || '').split(/\r?\n/).forEach((raw) => {
    const line = raw.trim();
    if (!line) return;
    if (line.startsWith('#EXT-X-STREAM-INF')) {
      const match = /BANDWIDTH=(\d+)/i.exec(line);
      bandwidth = match ? Number(match[1]) : 0;
      return;
    }
    if (line.startsWith('#EXT-X-MAP')) {
      mapped = true;
      const uri = /URI="([^"]+)"/.exec(line);
      const href = uri ? httpsUrl(uri[1], base) : '';
      if (href) segments.push(href);
      bandwidth = -1;
      return;
    }
    if (line.startsWith('#')) {
      bandwidth = -1;
      return;
    }
    const href = httpsUrl(line, base);
    if (!href) {
      bandwidth = -1;
      return;
    }
    if (bandwidth >= 0) {
      variants.push({ href, bandwidth });
      bandwidth = -1;
      return;
    }
    segments.push(href);
  });
  if (variants.length && !segments.length) {
    variants.sort((a, b) => b.bandwidth - a.bandwidth);
    return { kind: 'master', href: variants[0].href };
  }
  const ext = mapped || segments.some((href) => /\.(?:m4s|mp4)(?:$|\?)/i.test(href)) ? 'mp4' : 'ts';
  return { kind: 'media', segments, ext };
}
