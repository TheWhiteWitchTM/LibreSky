import assert from 'node:assert/strict';
import test from 'node:test';
import {
  fileExtension,
  fileName,
  galleryHtml,
  mediaFilter,
  mediaTabLabel,
  playlistTargets,
  profileShots,
  repostItems,
} from './gallery.js';

const post = {
  uri: 'at://did:plc:writer/app.bsky.feed.post/3kabc',
  author: { did: 'did:plc:writer', handle: 'ada.bsky.social' },
};

test('reposts are the posts this profile passed on', () => {
  const items = [
    { post: { ...post, uri: 'at://did:plc:writer/app.bsky.feed.post/own' } },
    {
      reason: { $type: 'app.bsky.feed.defs#reasonRepost', by: { did: 'did:plc:writer' } },
      post: { ...post, uri: 'at://did:plc:other/app.bsky.feed.post/passed' },
    },
  ];
  assert.equal(repostItems(items).length, 1);
  assert.equal(repostItems(items)[0].post.uri.endsWith('/passed'), true);
});

test('the gallery keeps this profile\'s images and videos, and the click opens the post', () => {
  const items = [
    {
      post: {
        ...post,
        embed: {
          $type: 'app.bsky.embed.images#view',
          images: [
            { thumb: 'https://cdn.example/t.jpg', fullsize: 'https://cdn.example/f.jpg', alt: 'A cat' },
            { fullsize: 'javascript:alert(1)', alt: 'nope' },
          ],
        },
      },
    },
    {
      post: {
        ...post,
        uri: 'at://did:plc:writer/app.bsky.feed.post/3kvid',
        embed: {
          $type: 'app.bsky.embed.video#view',
          playlist: 'https://video.example/playlist.m3u8',
          thumbnail: 'https://video.example/thumb.jpg',
          alt: 'A clip',
        },
      },
    },
    {
      post: {
        ...post,
        uri: 'at://did:plc:writer/app.bsky.feed.post/3kmix',
        embed: {
          $type: 'app.bsky.embed.recordWithMedia#view',
          media: {
            $type: 'app.bsky.embed.images#view',
            images: [{ fullsize: 'https://cdn.example/mine.jpg', alt: 'Mine' }],
          },
          record: {
            embeds: [{
              $type: 'app.bsky.embed.images#view',
              images: [{ fullsize: 'https://cdn.example/theirs.jpg', alt: 'Theirs' }],
            }],
          },
        },
      },
    },
    {
      reason: { $type: 'app.bsky.feed.defs#reasonRepost' },
      post: {
        uri: 'at://did:plc:other/app.bsky.feed.post/3krep',
        author: { did: 'did:plc:other', handle: 'other.bsky.social' },
        embed: {
          $type: 'app.bsky.embed.images#view',
          images: [{ fullsize: 'https://cdn.example/reposted.jpg', alt: 'Reposted' }],
        },
      },
    },
  ];
  const all = profileShots(items, { did: 'did:plc:writer' });
  assert.deepEqual(all.map((tile) => tile.kind), ['image', 'video', 'image']);
  assert.equal(all[0].href, '#/profile/ada.bsky.social/post/3kabc');
  assert.equal(all[0].download, 'https://cdn.example/f.jpg');
  assert.equal(all[1].download, 'https://video.example/playlist.m3u8');
  assert.equal(all[2].alt, 'Mine');
  assert.equal(all[0].name, 'ada-3kabc.jpg');
  assert.equal(all[1].name, 'ada-3kvid.ts');
  assert.deepEqual(profileShots(items, { filter: 'videos', did: 'did:plc:writer' }).map((tile) => tile.kind), ['video']);
  assert.equal(profileShots(items, { filter: 'images', did: 'did:plc:writer' }).some((tile) => tile.kind === 'video'), false);
  const html = galleryHtml([{
    kind: 'image',
    thumb: 'https://cdn.example/t.jpg',
    download: 'https://cdn.example/f.jpg',
    alt: '"><img>',
    href: all[0].href,
    name: 'ada-3kabc.jpg',
  }]);
  assert.match(html, /class="media-grid"/);
  assert.match(html, /href="#\/profile\/ada\.bsky\.social\/post\/3kabc"/);
  assert.match(html, /class="media-save" href="https:\/\/cdn\.example\/f\.jpg" download="ada-3kabc\.jpg"/);
  assert.match(html, /alt="&quot;&gt;&lt;img&gt;"/);
  assert.ok(html.indexOf('aria-label="Open the post"') < html.indexOf('class="media-save"'));
  const videoHtml = galleryHtml([all[1]]);
  assert.match(videoHtml, /data-act="media-download"/);
  assert.match(videoHtml, /data-kind="video"/);
  assert.ok(videoHtml.indexOf('</a>') < videoHtml.indexOf('data-act="media-download"'));
  assert.equal(mediaFilter('videos'), 'videos');
  assert.equal(mediaFilter('nope'), 'all');
  assert.equal(mediaTabLabel('images'), 'Images');
  assert.equal(fileExtension('image/webp', 'jpg'), 'webp');
  assert.equal(fileName('ada-3k.jpg', 'png'), 'ada-3k.png');
});

test('a video download follows the highest playlist and skips unsafe addresses', () => {
  const master = playlistTargets(`#EXTM3U
#EXT-X-STREAM-INF:BANDWIDTH=800000
360p/video.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=2500000
720p/video.m3u8
`, 'https://video.bsky.app/watch/did/cid/playlist.m3u8');
  assert.equal(master.kind, 'master');
  assert.equal(master.href, 'https://video.bsky.app/watch/did/cid/720p/video.m3u8');
  const media = playlistTargets(`#EXTM3U
#EXTINF:2.0,
seg0.ts
#EXTINF:2.0,
https://cdn.example/seg1.ts
#EXTINF:2.0,
http://cdn.example/nope.ts
`, 'https://video.bsky.app/watch/did/cid/720p/video.m3u8');
  assert.deepEqual(media.segments, [
    'https://video.bsky.app/watch/did/cid/720p/seg0.ts',
    'https://cdn.example/seg1.ts',
  ]);
  assert.equal(media.ext, 'ts');
  const mapped = playlistTargets(`#EXTM3U
#EXT-X-MAP:URI="init.mp4"
#EXTINF:2,
seg0.m4s
`, 'https://cdn.example/v/playlist.m3u8');
  assert.equal(mapped.ext, 'mp4');
  assert.equal(mapped.segments[0], 'https://cdn.example/v/init.mp4');
});
