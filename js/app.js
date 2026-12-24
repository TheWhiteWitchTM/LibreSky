import * as api from './api.js';
import { acceptCall, canCall, declineCall, hangUp, incomingCall, isInCall, joinGroupCall, setupCall, startCall, startGroupCall } from './call.js';
import { acceptShare, canShare, declineShare, hangShare, incomingShare, isSharing, openShare, prettySize, sendShareFile, setupShare, shareLabel, sharePeer, sharePhase, shareProgress } from './share.js';
import {
  accountIcon,
  actorHtml,
  avatar,
  callRequestHtml,
  collectionCardHtml,
  callConvoHtml,
  callStartHtml,
  callToolsHtml,
  chatHeaderHtml,
  chatTitleName,
  chatTitleNeedsProfile,
  hoverCardHtml,
  presenceHtml,
  presenceLine,
  convoHtml,
  joinRequestHtml,
  requestEntryHtml,
  requestPeople,
  drainPosts,
  emptyHtml,
  feedHtml,
  liveStripHtml,
  linkPreviewHtml,
  assistantHtml,
  callBannerHtml,
  messageHtml,
  shareBannerHtml,
  shareFileHtml,
  notificationsHtml,
  notificationSubjects,
  packHtml,
  postHtml,
  followedByHtml,
  prominentFollowers,
  rememberViewer,
  resetViewer,
  profileHtml,
  profileBannerSrc,
  articleCardHtml,
  articlePageHtml,
  imageUrl,
  collectionKind,
  resetPosts,
  skeletons,
  spinnerHtml,
  speechText,
  threadList,
  trendsHtml,
  noteCert,
  verifyFace,
  setCerts,
  marksHtml,
  whoHtml,
} from './render.js';
import {
  activeDid,
  currentDid,
  forgetAccount,
  getOauth,
  getPassword,
  getPasswordBook,
  lastHandle,
  listAccounts,
  listPasswordSessions,
  listStoredOauthDids,
  loadDraft,
  loadPassword,
  mutedWords,
  rememberAccount,
  saveAccount,
  saveDraft,
  setActiveDid,
  setLastHandle,
  sessionLost,
  setOauth,
  setPassword,
  setSoundPrefs,
  signedIn,
  soundPrefs,
} from './session.js';
import { AI_SYSTEM, AI_TIMEOUT_MS, activeAi, aiLog, aiReady, aiSource, askAi, clearAiLog, clearLocalAi, cloudProviders, detectLocalServers, draftRewriteMessages, fitDraft, listRemoteAi, loadAi, loadLocalAi, localRuntimeName, onDesktopApp, prepareAi, providerById, removeRemoteAi, resolveAi, saveLocalAi, setActiveRemote, setAiSource, subscribeAiLog } from './ai.js';
import {
  fileName,
  galleryCells,
  galleryHtml,
  mediaFilter,
  mediaTabLabel,
  playlistTargets,
  profileShots,
  repostItems,
} from './gallery.js';
import { accountGone, aiTag, applySettledConvos, applyShortLinks, caretToken, caretWord, convoIsRequest, convoUnread, escapeHtml, followBackDue, followCleanupMatch, followSpam, forceStyles, fullCount, graphemeLength, groupInfo, hostOf, joinCodeFromText, latestGroupCall, liveStatusActive, liveUriAllowed, memberRole, messageSender, messagesForConvo, needsFollowBack, normalizeSentMessage, notesHaveFollowBack, omitTrailingPostLink, ownUnread, parseCallMessage, parseGameMessage, parseHash, parsePlayMessage, parseShareMessage, partitionConvos, playLine, postHash, profileHash, replyTargets, richText, safeUrl, shouldFollowBack, streamPlayer, styleFlags, tagFromQuery, timeAgo, toShortUrl, toggleStyle, trailingUrl, trimLink, withoutTrailingUrl } from './util.js';
import { cardHtml, communityLink, filterCommunities, headHtml } from './community.js';
import { activeMatch, applyMove, boardView, chooseMove, describe, flipped, gameById, gameLine, gamesPageHtml, logHtml, pickSquare, promoHtml, replayGame, resultOf, startGame } from './games.js';
import { arcadeCues, arcadeTitle, drawArcade, isArcade, queueDir, queueHockey, queuePong, queueSoccer, queueTanks, startCycles, startHockey, startPong, startSnakes, startSoccer, startTanks, stepCycles, stepHockey, stepPong, stepSnakes, stepSoccer, stepTanks } from './arcade.js';
import { gifDescription, gifRecordUrl, isAnimatedGif } from './gif.js';
import { sendMesh, startMesh, stopMesh } from './mesh.js';
import { signalCode, signalPost } from './signal.js';
import { LANGUAGES, languageCode, languagePrefs, postInLanguages, readGoogleTranslation, saveLanguagePrefs, saveTranslationPrefs, translationPrefs } from './lang.js';
import { completeWord, rememberWords, typoWords } from './words.js';
import { icon } from './icons.js';
import { markdownPlain, renderMarkdown } from './markdown.js';
import { emojiGroups, flagEmoji, POPULAR_EMOJI } from './emoji.js';
import {
  a11yPrefs,
  callAllow,
  callIsRequest,
  callMayRing,
  detailPrefs,
  feedView,
  homeAllows,
  commitAiAccount,
  pullAccountPrefs,
  saveA11yPrefs,
  dropFollowHold,
  followBackToday,
  followDeskPrefs,
  followHoldSet,
  holdFollowTargets,
  noteFollowBack,
  releaseFollowHold,
  saveCallAllow,
  saveDetailPrefs,
  saveFeedView,
  saveFollowDeskPrefs,
  saveSearchPrefs,
  saveSearchTabs,
  saveThreadPrefs,
  saveVoicePrefs,
  SEARCH_LINKS,
  SEARCH_POSTS,
  SEARCH_TOPICS,
  searchAllows,
  searchPrefs,
  searchTabs,
  setPrefsError,
  sortThreadReplies,
  syncClientPrefs,
  syncMutedWords,
  threadPrefs,
  voicePrefs,
} from './prefs.js';

const posts = new Map();
const me = { profile: null };
let client = null;
let oauthReady = null;
let generation = 0;
let communityCatalog = [];
let communityOpen = null;
let pager = null;
let selected = -1;
let searchSort = 'latest';
let exploreTab = 'foryou';
let searchDraft = null;
let searchSaveChain = Promise.resolve();
const trendCache = { at: 0, list: null, pending: null };
const EXPLORE_MATCH = {
  foryou: () => true,
  news: (trend) => trend.category === 'news',
  politics: (trend) => trend.category === 'politics',
  sports: (trend) => trend.category === 'sports',
  entertainment: (trend) => trend.category === 'entertainment',
  culture: (trend) => trend.category === 'culture',
  tech: (trend) => trend.category === 'science-tech' || trend.category === 'tech',
};
const EXPLORE_TABS = SEARCH_TOPICS.map((topic) => ({
  ...topic,
  match: EXPLORE_MATCH[topic.id] || (() => false),
}));
let reportTarget = null;
let chatTimer = 0;
let badgeMemory = { notifications: null, chat: null, ring: '', game: '', gameTurn: '' };
const followBackCache = { did: '', due: null, at: 0 };
let followBackBusy = false;
let openChatGroup = null;
let liveExtraHosts = [];
const ignoredRings = new Set();
const ignoredGames = new Set();
const settledGames = new Set();
let gameMatch = null;
let gamePoll = 0;
let gameSeq = 0;
let arcade = null;
let arcadeTimer = 0;
const arcadeKeys = new Set();
const arcadeButtons = new Set();
let gameInvite = null;
let gameTurn = null;
let gameChatToken = 0;
const convoById = new Map();

function rememberConvos(rows) {
  (rows || []).forEach((row) => {
    if (row?.id) convoById.set(row.id, row);
  });
}

const settledRequests = new Map();

function settleRequest(id, outcome) {
  if (!id || (outcome !== 'accepted' && outcome !== 'deleted')) return;
  settledRequests.set(id, outcome);
  if (outcome === 'deleted') {
    convoById.delete(id);
    return;
  }
  const cached = convoById.get(id);
  if (cached) convoById.set(id, { ...cached, status: 'accepted' });
}

function noteRequestAccepted(convoId) {
  settleRequest(convoId, 'accepted');
  const view = $('view');
  if (view?.dataset.convoStatus === 'request') view.dataset.convoStatus = 'accepted';
  view?.querySelector('.request-banner')?.remove();
  dropRequestRow(convoId);
}

function dropRequestRow(id) {
  const root = $('view');
  if (!root || !id) return;
  root.querySelectorAll('[data-convo]').forEach((node) => {
    if (node.dataset.convo !== id) return;
    if (node.dataset.act !== 'accept-convo' && node.dataset.act !== 'decline-convo') return;
    node.closest('.person')?.remove();
  });
  if (parseHash()[1] === 'requests' && !root.querySelector('.person')) {
    root.innerHTML = emptyHtml('No message requests', 'When someone you have not accepted messages you, it shows up here.');
  }
}
let suggestTimer = 0;
let suggestSeq = 0;
let suggestArea = null;
let tipTimer = 0;
let pickerMode = '';
let pickerHost = 'compose';
const collapsedEmoji = new Set();
const openedEmoji = new Set();
const styleHold = new Map();
let gifSeq = 0;
let gifTimer = 0;
let hoverTimer = 0;
let hoverHideTimer = 0;
let hoverSeq = 0;
let hoverActor = '';
let hoverWait = '';
let hoverWaitLink = null;
const hoverProfiles = new Map();
let homeLanes = [];
let homeLanesDid = '';
let lanesAt = 0;
let laneDraft = null;
let laneSaveChain = Promise.resolve();
let shownProfile = null;
let profileLinkViews = [];
let profileFeatured = new Set();
let profileTab = { actor: '', tab: 'posts', media: 'all' };
let profileOlder = null;
let profileShelf = { links: [], highlights: [], articles: [] };
let myHighlights = null;
const navStack = [];
let dictateRec = null;
let dictateTargetId = '';
const LANE_CAP = 20;
const CHEVRON_LEFT = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M14.5 5.5 8 12l6.5 6.5"/></svg>';
const CHEVRON_RIGHT = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M9.5 5.5 16 12l-6.5 6.5"/></svg>';
const CHEVRON_UP = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M6 14.5 12 8l6 6.5"/></svg>';
const CHEVRON_DOWN = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M6 9.5 12 16l6-6.5"/></svg>';

function $(id) { return document.getElementById(id); }

function toast(message) {
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = message;
  $('toasts').append(node);
  setTimeout(() => node.remove(), 3400);
}

function showError(message, title = 'That did not work') {
  const text = String(message || '').trim() || 'Something went wrong.';
  if (sessionLost(text)) {
    if (!$('login')?.open && !recoverPromise) recoverLostSession(reloginEntry || sessionEntry());
    return;
  }
  paintFail(text, title, false);
}

function paintFail(message, title = 'That did not work', signIn = false) {
  const text = String(message || '').trim() || 'Something went wrong.';
  const dialog = $('fail');
  const actions = $('fail-actions');
  if (actions) actions.hidden = !signIn;
  if (!dialog) {
    toast(text);
    return;
  }
  const heading = $('fail-title');
  const body = $('fail-body');
  if (heading) heading.textContent = title || 'That did not work';
  if (body) body.textContent = text;
  try {
    if (!dialog.open) dialog.showModal();
  } catch {
    toast(text);
  }
}

const RELOGIN_NOTE = 'That sign-in ended. Sign in again to bring this account back.';
let reloginEntry = null;
let recoverPromise = null;
let recovering = false;
let switchLock = 0;

function sessionEntry(did = getOauth()?.sub || getPassword()?.did || '') {
  if (!did) return null;
  return listAccounts().find((item) => item.did === did) || {
    did,
    kind: getPassword()?.did === did ? 'password' : 'oauth',
    handle: '',
  };
}

function paintRelogin(entry) {
  const handle = String(entry?.handle || '').replace(/^@/, '');
  const input = $('login-handle');
  if (input) input.value = handle;
  const password = $('login-password');
  if (password) password.value = '';
  const error = $('login-error');
  if (error) {
    error.hidden = false;
    error.textContent = RELOGIN_NOTE;
  }
  const box = $('app-password-box');
  if (box) box.hidden = entry?.kind !== 'password';
  input?.focus();
}

function attemptLoginDialog() {
  const dialog = $('login');
  if (!dialog) return false;
  if (dialog.open) return true;
  const fail = $('fail');
  if (fail?.open) fail.close();
  paintLoginDownloads();
  dialog.hidden = false;
  try {
    dialog.showModal();
    return true;
  } catch {
    return false;
  }
}

function openLoginDialog() {
  if (attemptLoginDialog()) return Promise.resolve(true);
  document.querySelectorAll('dialog[open]').forEach((node) => {
    if (node.id !== 'login') node.close();
  });
  if (attemptLoginDialog()) return Promise.resolve(true);
  // A dialog that just closed cannot open another modal in the same turn.
  return new Promise((resolve) => {
    setTimeout(() => resolve(attemptLoginDialog()), 0);
  });
}

async function offerSessionLogin(entry) {
  const lost = entry?.did ? entry : reloginEntry;
  if (!signedIn()) {
    armTour();
    document.documentElement.dataset.signedOut = '1';
  }
  const opened = await openLoginDialog();
  if (opened) paintRelogin(lost);
  return opened;
}

async function doRecover(entry) {
  const oauthDid = getOauth()?.sub || '';
  const passwordDid = getPassword()?.did || '';
  const lost = entry?.did ? entry : (reloginEntry?.did ? reloginEntry : sessionEntry(oauthDid || passwordDid));
  const lostDid = lost?.did || '';
  if (lost?.did) reloginEntry = lost;
  if (lostDid && oauthDid === lostDid) {
    setOauth(null);
    api.clearAppPassAdmin(lostDid);
  }
  if (lostDid && passwordDid === lostDid) setPassword(null);
  if (!signedIn()) {
    me.profile = null;
    const next = listAccounts().find((item) => item.did && item.did !== lostDid);
    if (next && !switchLock) {
      try {
        await useAccount(next);
        document.documentElement.removeAttribute('data-signed-out');
        route();
      } catch {
        updateAccount();
      }
    } else {
      updateAccount();
    }
  }
  if (await offerSessionLogin(reloginEntry)) return;
  paintFail(RELOGIN_NOTE, 'Sign in again', true);
}

function recoverLostSession(entry) {
  if (recoverPromise) return recoverPromise;
  const error = $('login-error');
  if ($('login')?.open && error && !error.hidden && error.textContent === RELOGIN_NOTE) return Promise.resolve();
  if (entry?.did) reloginEntry = entry;
  recovering = true;
  recoverPromise = doRecover(reloginEntry).finally(() => {
    recovering = false;
    if (!$('login')?.open) recoverPromise = null;
  });
  return recoverPromise;
}

let postedTimer = 0;

function hidePosted() {
  const bar = $('posted-bar');
  if (!bar) return;
  bar.hidden = true;
  bar.classList.remove('is-on');
}

function armPosted(life) {
  clearTimeout(postedTimer);
  postedTimer = setTimeout(hidePosted, life);
}

function showPosted(message, href = '') {
  const bar = $('posted-bar');
  if (!bar) return;
  const link = href ? `<a class="posted-view" href="${escapeHtml(href)}">View</a>` : '';
  bar.innerHTML = `<span>${escapeHtml(message)}</span>${link}`;
  bar.classList.toggle('has-view', Boolean(href));
  const life = href ? 12000 : 6000;
  bar.style.animationDuration = `${life}ms`;
  bar.hidden = false;
  bar.classList.remove('is-on');
  void bar.offsetWidth;
  bar.classList.add('is-on');
  armPosted(life);
}

function remember() {
  drainPosts().forEach((item, uri) => posts.set(uri, item));
}

function myDid() {
  return currentDid();
}

function account() {
  return me.profile || getPassword() || null;
}

const THEMES = ['light', 'dark', 'contrast-light', 'contrast-dark'];

function applyTheme(theme, options = {}) {
  const named = theme === 'black' ? 'dark' : theme;
  const next = THEMES.includes(named) ? named : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem('libresky.theme', next);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = next === 'dark' || next === 'contrast-dark' ? '#000000' : '#ffffff';
  if (!options.quiet) syncClientPrefs();
}

function applyA11y(prefs = a11yPrefs()) {
  const scale = Math.max(100, Math.min(200, Math.round(Number(prefs.scale) || 100)));
  document.documentElement.style.setProperty('--post-scale', String(scale / 100));
  if (prefs.reader) document.documentElement.dataset.reader = 'on';
  else delete document.documentElement.dataset.reader;
}

const MORE_NAV = new Set(['feeds', 'feed', 'lists', 'list', 'packs', 'pack', 'communities', 'community']);

function syncStrip(scroller) {
  const strip = scroller?.closest?.('.tab-strip');
  if (!strip || !scroller) return;
  const max = scroller.scrollWidth - scroller.clientWidth;
  const left = scroller.scrollLeft > 6;
  const right = max - scroller.scrollLeft > 6;
  const prev = strip.querySelector('.tab-arrow.prev');
  const next = strip.querySelector('.tab-arrow.next');
  if (prev) prev.hidden = !left;
  if (next) next.hidden = !right;
  strip.classList.toggle('has-prev', left);
  strip.classList.toggle('has-next', right);
}

const stripObserver = typeof ResizeObserver === 'function'
  ? new ResizeObserver((entries) => entries.forEach((entry) => syncStrip(entry.target)))
  : null;

function forgetStrips(root) {
  if (!stripObserver || !root) return;
  root.querySelectorAll('.tab-scroller').forEach((node) => stripObserver.unobserve(node));
}

function alignStrip(scroller) {
  const selected = scroller.querySelector('[aria-selected="true"]');
  if (!selected) return;
  const left = selected.offsetLeft;
  const right = left + selected.offsetWidth;
  const viewRight = scroller.scrollLeft + scroller.clientWidth;
  if (left < scroller.scrollLeft + 40) scroller.scrollLeft = Math.max(0, left - 44);
  else if (right > viewRight - 48) scroller.scrollLeft = right - scroller.clientWidth + 56;
}

function watchStrips(root) {
  if (!root) return;
  root.querySelectorAll('.tab-scroller').forEach((scroller) => {
    if (scroller.dataset.watched) return;
    scroller.dataset.watched = '1';
    scroller.addEventListener('scroll', () => syncStrip(scroller), { passive: true });
    stripObserver?.observe(scroller);
    alignStrip(scroller);
    requestAnimationFrame(() => syncStrip(scroller));
  });
}

function uaFlag() {
  return '<svg class="tab-flag" viewBox="0 0 32 22" aria-hidden="true"><rect width="32" height="11" fill="#005BBB"/><rect y="11" width="32" height="11" fill="#FFD500"/></svg>';
}

function dirMark() {
  return '<svg class="tab-dir" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3.5 6.2A1.7 1.7 0 0 1 5.2 4.5h4.1l1.7 1.8h7.8A1.7 1.7 0 0 1 20.5 8v9.3a1.7 1.7 0 0 1-1.7 1.7H5.2a1.7 1.7 0 0 1-1.7-1.7V6.2z"/></svg>';
}

function tabStrip(tabs, { menuAct = '', menuLabel = 'More', sticky = false } = {}) {
  const links = tabs.map((tab) => {
    const explore = tab.explore ? ` data-explore="${escapeHtml(tab.explore)}"` : '';
    const external = tab.external ? ' target="_blank" rel="noopener noreferrer"' : '';
    const role = tab.external ? 'link' : 'tab';
    const selected = tab.external ? '' : ` aria-selected="${tab.on ? 'true' : 'false'}"`;
    const named = tab.aria ? ` aria-label="${escapeHtml(tab.aria)}"` : '';
    const mark = tab.flag === 'ua' ? uaFlag() : (tab.directory ? dirMark() : '');
    const link = `<a role="${role}" href="${escapeHtml(tab.href)}"${selected}${named}${explore}${external}>${mark}<span>${escapeHtml(tab.label)}</span></a>`;
    if (!tab.caret) return link;
    return `<span class="tab-choice">${link}<button type="button" class="tab-caret" data-act="${escapeHtml(tab.caret.act)}" aria-haspopup="menu" aria-label="${escapeHtml(tab.caret.label)}">${CHEVRON_DOWN}</button></span>`;
  }).join('');
  const menu = menuAct
    ? `<button type="button" class="tab-menu" data-act="${escapeHtml(menuAct)}" aria-label="${escapeHtml(menuLabel)}">${icon('more')}</button>`
    : '';
  return `<div class="tab-strip${sticky ? ' profile-tabs' : ''}${menuAct ? ' has-menu' : ''}">
    <button type="button" class="tab-arrow prev" data-act="tab-scroll" data-dir="-1" aria-label="Scroll tabs left" hidden>${CHEVRON_LEFT}</button>
    <div class="tab-scroller" role="tablist">${links}</div>
    <button type="button" class="tab-arrow next" data-act="tab-scroll" data-dir="1" aria-label="Scroll tabs right" hidden>${CHEVRON_RIGHT}</button>
    ${menu}
  </div>`;
}

function paintPageIcon(nav) {
  const slot = $('page-icon');
  if (!slot) return;
  slot.setAttribute('aria-hidden', 'true');
  if (nav === 'ukraine') {
    slot.innerHTML = '<svg class="ua-pin" viewBox="0 0 48 32" aria-hidden="true"><rect width="48" height="16" fill="#005BBB"/><rect y="16" width="48" height="16" fill="#FFD500"/></svg>';
    return;
  }
  const key = MORE_NAV.has(nav) ? 'more' : nav;
  const source = document.querySelector(`[data-nav="${CSS.escape(key)}"] .ico`);
  if (source) slot.replaceChildren(source.cloneNode(true));
  else slot.replaceChildren();
}

function measureHead() {
  const top = document.querySelector('.app-top');
  const head = document.querySelector('.sticky-head');
  if (top) document.documentElement.style.setProperty('--top-h', `${Math.ceil(top.getBoundingClientRect().height)}px`);
  if (head) document.documentElement.style.setProperty('--head-h', `${Math.ceil(head.getBoundingClientRect().height)}px`);
}

function setChrome({ title, back = true, tabs = [], nav = '', menuAct = '', menuLabel = 'More', compose = false }) {
  const titleEl = $('title');
  titleEl.textContent = title;
  const icon = $('page-icon');
  if (icon) icon.hidden = false;
  $('back').hidden = !back;
  const bar = $('tabs');
  forgetStrips(bar);
  if (!tabs.length) {
    bar.hidden = true;
    bar.innerHTML = '';
  } else {
    bar.hidden = false;
    bar.innerHTML = tabStrip(tabs, { menuAct, menuLabel });
    watchStrips(bar);
  }
  const current = MORE_NAV.has(nav) ? 'more' : nav;
  paintPageIcon(nav);
  document.querySelectorAll('[data-nav]').forEach((link) => {
    const on = link.dataset.nav === current;
    link.classList.toggle('active', on);
    if (on) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.title = title === 'Home' || title === 'Discover' ? 'LibreSky' : `${title} — LibreSky`;
  paintHomeCompose(compose);
  setPageTools('');
  paintVerifyChrome();
  if (nav !== 'search') clearSearchLead();
  measureHead();
  requestAnimationFrame(() => {
    measureHead();
    placeFresh();
    syncToTop();
  });
  if (!$('tour')?.hidden) requestAnimationFrame(placeTour);
}

function setPageTools(html) {
  const slot = $('page-tools');
  if (!slot) return;
  const next = html || '';
  slot.innerHTML = next;
  slot.hidden = !next;
}

function labelIcon(button, label) {
  if (!button || !label) return;
  button.setAttribute('aria-label', label);
  button.dataset.tip = label;
}

function showSkeletons() {
  if (scrollHold) return;
  resetPosts();
  forgetStrips($('view'));
  $('view').innerHTML = skeletons();
}

function cancelled(token, error) {
  return token !== generation || error?.name === 'AbortError';
}

function pagerFor(cursor, more) {
  pager?.disconnect();
  pager = null;
  document.querySelectorAll('#view .sentinel').forEach((node) => node.remove());
  if (!cursor) return;
  const sentinel = document.createElement('div');
  sentinel.className = 'sentinel';
  $('view').append(sentinel);
  pager = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      pager.disconnect();
      more(cursor);
    }
  }, { rootMargin: '600px' });
  pager.observe(sentinel);
}

function filterDiscover(items) {
  const wanted = languagePrefs().content;
  if (!wanted.length) return items || [];
  return (items || []).filter((item) => postInLanguages(item?.post || item, wanted));
}

function languageButtons(kind, selected) {
  const on = new Set(selected || []);
  return LANGUAGES.map(([code, name]) => `<button type="button" class="lang-pick" data-act="lang-toggle" data-lang-kind="${kind}" data-lang="${code}" aria-pressed="${on.has(code) ? 'true' : 'false'}"><span>${code.toUpperCase()}</span>${escapeHtml(name)}</button>`).join('');
}

function muted(post) {
  const words = mutedWords();
  if (!words.length || !post) return false;
  const hay = `${post.record?.text || ''}\n${post.author?.displayName || ''}\n${post.author?.handle || ''}`.toLowerCase();
  return words.some((word) => hay.includes(word.toLowerCase()));
}

function paintFeed(items, { append = false, post = null } = {}) {
  const prepared = (items || []).map((item) => (muted(item.post || item) ? { ...item, muted: true } : item));
  resetPosts();
  const html = feedHtml(prepared, post || undefined);
  if (append) {
    const sentinel = $('view').querySelector('.sentinel');
    if (sentinel) sentinel.insertAdjacentHTML('beforebegin', html);
    else $('view').insertAdjacentHTML('beforeend', html);
  } else $('view').innerHTML = html || emptyHtml('Nothing here', 'There are no posts to show.');
  remember();
  showPresence($('view'));
}

function clearBoot() {
  $('boot')?.remove();
}

let browsing = false;

function rememberBrowse() {
  browsing = true;
  try { sessionStorage.setItem('libresky.browse', '1'); } catch { /* this visit can still close the sign-in screen */ }
}

function startBrowse() {
  rememberBrowse();
  document.documentElement.removeAttribute('data-signed-out');
  const wasOpen = Boolean($('login')?.open);
  if (wasOpen) $('login').close();
  if (parseHash()[0]) location.hash = '#/';
  else if (!$('view')?.querySelector('.post, .empty, .prompt')) route();
  if (wasOpen) offerTour();
}

function paintLoginDownloads() {
  const loginDownloads = $('login-downloads');
  if (loginDownloads) loginDownloads.innerHTML = downloadsHtml(true);
}

function clearLoginDownloads() {
  const loginDownloads = $('login-downloads');
  if (loginDownloads) loginDownloads.replaceChildren();
}

function openGate() {
  armTour();
  document.documentElement.dataset.signedOut = '1';
  const input = $('login-handle');
  const saved = lastHandle();
  if (saved && input && !input.value) input.value = saved;
  const error = $('login-error');
  if (error) error.hidden = true;
  const dialog = $('login');
  if (dialog && !dialog.open) {
    paintLoginDownloads();
    dialog.hidden = false;
    dialog.showModal();
  }
  input?.focus();
}

function closeGate() {
  const wasOpen = Boolean($('login')?.open);
  document.documentElement.removeAttribute('data-signed-out');
  if (wasOpen) $('login').close();
  if (wasOpen) offerTour();
}

function offerSignIn() {
  if (signedIn() || browsing) return false;
  const [page] = parseHash();
  if (!page) return true;
  return ['notifications', 'messages', 'bookmarks', 'calls', 'settings'].includes(page);
}

function requireSignIn() {
  openGate();
}

function updateAccount() {
  const profile = account();
  const name = profile?.displayName || profile?.handle || 'Sign in';
  const handle = profile?.handle ? `@${profile.handle}` : 'Bluesky account';
  const named = $('account-name');
  if (named) named.innerHTML = `<span class="name-text">${escapeHtml(name)}</span>${profile?.handle || profile?.did ? marksHtml(profile) : ''}`;
  $('account-handle').textContent = handle;
  const avatar = $('account-avatar');
  avatar.dataset.initial = (name.trim().charAt(0) || 'L').toUpperCase();
  avatar.innerHTML = profile?.avatar ? `<img src="${escapeHtml(profile.avatar)}" alt="">` : '';
  const href = profile?.handle ? profileHash(profile) : '#/';
  document.querySelectorAll('a[data-nav="profile"]').forEach((nav) => { nav.href = href; });
  if (!$('home-compose')?.hidden) paintHomeCompose(true);
  paintVerifyChrome();
}

function verifyStatus() {
  const page = parseHash()[0];
  if (page === 'profile' && shownProfile) {
    const face = verifyFace(shownProfile);
    const self = shownProfile.did && shownProfile.did === myDid();
    if (self || face.kind) return face;
  }
  return verifyFace(account());
}

function paintVerifyNode(node, status) {
  if (!node) return;
  const text = node.querySelector('span');
  if (text) text.textContent = status.label;
  node.dataset.tip = status.label;
  node.setAttribute('aria-label', status.label);
  ['basic', 'supporter', 'admin', 'official', 'domain', 'other'].forEach((kind) => {
    node.classList.toggle(`is-${kind}`, status.kind === kind);
  });
  const known = Boolean(status.kind);
  node.classList.toggle('is-status', known);
  if (known) {
    node.removeAttribute('href');
    node.removeAttribute('data-act');
    node.removeAttribute('data-nav');
    return;
  }
  node.href = '#/support';
  node.dataset.act = 'verify';
  node.dataset.nav = 'support';
}

function paintVerifyChrome() {
  const status = verifyStatus();
  paintVerifyNode($('head-support'), status);
  paintVerifyNode($('menu-support'), status);
}

async function loadMe() {
  const did = myDid();
  if (did !== homeLanesDid) {
    homeLanes = [];
    homeLanesDid = '';
    lanesAt = 0;
  }
  if (!did) {
    me.profile = null;
    updateAccount();
    refreshBadge();
    loadRail();
    return;
  }
  try {
    me.profile = await api.getProfile(did);
    if (me.profile?.handle) setLastHandle(me.profile.handle);
    if (getPassword()) {
      const session = getPassword();
      setPassword({ ...session, displayName: me.profile.displayName || session.handle, avatar: me.profile.avatar || '' });
    }
  } catch {
    me.profile = getPassword();
  }
  try {
    const pulled = await pullAccountPrefs();
    if (pulled?.theme) applyTheme(pulled.theme, { quiet: true });
    applyA11y(a11yPrefs());
  } catch {
    /* this browser keeps the last saved settings */
  }
  updateAccount();
  rememberCurrent();
  refreshBadge();
  loadRail();
  if (did) pulsePresence(true);
  if (did && followDeskPrefs().auto) {
    const owner = did;
    setTimeout(() => { if (myDid() === owner) runFollowBack(false); }, 5000);
  }
}

const CENSUS_BEAT_MS = 30_000;
let censusBeat = 0;
let censusRetry = 0;

function censusHandle() {
  return me.profile?.handle || getPassword()?.handle || '';
}

function stopCensusBeat() {
  clearTimeout(censusBeat);
  clearTimeout(censusRetry);
  censusBeat = 0;
  censusRetry = 0;
}

function scheduleCensusBeat(delay = CENSUS_BEAT_MS) {
  clearTimeout(censusBeat);
  censusBeat = setTimeout(() => { beatCensus(); }, delay);
}

function reportOpen(pulse = false) {
  const did = myDid();
  if (!did) return Promise.resolve(false);
  const job = api.reportUse(did, censusHandle(), pulse, pulse ? null : { force: true });
  if (!pulse) scheduleCensusBeat();
  return job;
}

function reportClosed(did = myDid()) {
  if (!did) return Promise.resolve(false);
  stopCensusBeat();
  return api.reportUse(did, censusHandle(), true, { offline: true });
}

async function beatCensus() {
  clearTimeout(censusBeat);
  censusBeat = 0;
  const did = myDid();
  if (!signedIn() || !did) return;
  const ok = await api.reportUse(did, censusHandle(), true);
  if (myDid() !== did || !signedIn()) return;
  if (ok) scheduleCensusBeat();
  else {
    clearTimeout(censusRetry);
    censusRetry = setTimeout(() => { beatCensus(); }, 8_000);
  }
}

function certsMayRepaint() {
  const active = document.activeElement;
  const tag = active?.tagName || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || active?.isContentEditable) return false;
  if (document.querySelector('dialog[open]')) return false;
  if (isInCall()) return false;
  return true;
}

async function refreshCerts(repaint = false) {
  try {
    const certs = await api.loadCerts();
    const changed = setCerts(certs);
    paintVerifyChrome();
    if (!changed || !repaint || !certsMayRepaint()) return;
    route({ keepScroll: window.scrollY || 0 });
  } catch {
    /* the handle and Bluesky checks still paint */
  }
}

function rememberCurrent() {
  const did = myDid();
  if (!did) return;
  const profile = me.profile;
  const password = getPassword();
  if (password?.did === did) {
    rememberAccount({
      kind: 'password',
      did,
      handle: profile?.handle || password.handle || '',
      displayName: profile?.displayName || password.displayName || password.handle || '',
      avatar: profile?.avatar || password.avatar || '',
      session: getPassword(),
    });
    return;
  }
  const oauth = getOauth();
  if (oauth?.sub === did) {
    rememberAccount({
      kind: 'oauth',
      did,
      handle: profile?.handle || '',
      displayName: profile?.displayName || profile?.handle || '',
      avatar: profile?.avatar || '',
    });
  }
}

function keepPasswordCopy() {
  const session = getPassword();
  if (!session?.did) return;
  const previous = activeDid();
  rememberAccount({
    kind: 'password',
    did: session.did,
    handle: session.handle || '',
    displayName: session.displayName || session.handle || '',
    avatar: session.avatar || '',
    session,
  });
  if (previous && previous !== session.did) setActiveDid(previous);
}

function paintBadge(id, count) {
  const name = id.replace('-badge', '');
  const nodes = [...document.querySelectorAll(`[data-badge="${name}"]`)];
  if (!nodes.length && $(id)) nodes.push($(id));
  nodes.forEach((node) => {
    node.hidden = count < 1;
    node.textContent = count > 99 ? '99+' : String(count);
  });
}

function soundsEnabled(kind) {
  const prefs = soundPrefs();
  if (kind === 'posts') return prefs.posts === true;
  if (kind === 'notifications') return prefs.notifications !== false;
  return prefs.chat !== false;
}

function soundLevel(kind) {
  const key = kind === 'call' ? 'chat' : kind;
  const level = Number(soundPrefs().volume?.[key]);
  return Number.isFinite(level) ? Math.max(0, Math.min(1, level / 100)) : 0.7;
}

function playSound(kind, options = {}) {
  const preview = options.preview === true;
  if (!preview && !soundsEnabled(kind)) return;
  const level = soundLevel(kind);
  if (level <= 0) return;
  const nowMs = Date.now();
  if (!preview && nowMs - (playSound.at[kind] || 0) < 2500) return;
  if (!preview) playSound.at[kind] = nowMs;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!playSound.ctx) playSound.ctx = new Ctx();
    const ctx = playSound.ctx;
    ctx.resume?.().catch(() => {});
    const startAt = ctx.currentTime;
    const notes = kind === 'call'
      ? [[880, 0, 0.16, 0.07], [1175, 0.18, 0.2, 0.06]]
      : kind === 'notifications'
        ? [[784, 0, 0.14, 0.05], [1046, 0.1, 0.18, 0.045]]
        : kind === 'posts'
          ? [[660, 0, 0.08, 0.04], [880, 0.07, 0.12, 0.035]]
          : [[523, 0, 0.1, 0.045], [659, 0.09, 0.14, 0.04]];
    notes.forEach(([freq, delay, duration, gain]) => {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = startAt + delay;
      const peak = Math.max(0.0008, gain * level);
      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.exponentialRampToValueAtTime(peak, start + 0.02);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.03);
    });
  } catch {
    /* this browser stayed quiet */
  }
}
playSound.at = {};

function playGameSound(kind) {
  if (!soundsEnabled('chat')) return;
  const level = soundLevel('chat');
  if (level <= 0) return;
  const nowMs = Date.now();
  if (playGameSound.kind === kind && nowMs - (playGameSound.at || 0) < 70) return;
  playGameSound.kind = kind;
  playGameSound.at = nowMs;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!playSound.ctx) playSound.ctx = new Ctx();
    const ctx = playSound.ctx;
    ctx.resume?.().catch(() => {});
    const startAt = ctx.currentTime;
    const notes = {
      move: [[210, 0, 0.05, 0.055, 'triangle'], [620, 0.01, 0.035, 0.02, 'sine']],
      capture: [[180, 0, 0.07, 0.065, 'triangle'], [494, 0.045, 0.09, 0.04, 'sine']],
      win: [[523, 0, 0.12, 0.045, 'sine'], [659, 0.1, 0.13, 0.045, 'sine'], [784, 0.21, 0.2, 0.05, 'sine']],
      lose: [[392, 0, 0.14, 0.04, 'sine'], [311, 0.12, 0.2, 0.035, 'sine']],
      draw: [[440, 0, 0.11, 0.035, 'sine'], [440, 0.14, 0.13, 0.028, 'sine']],
    }[kind] || [[210, 0, 0.05, 0.055, 'triangle']];
    notes.forEach(([freq, delay, duration, gain, type]) => {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      const start = startAt + delay;
      const peak = Math.max(0.0008, gain * level);
      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.exponentialRampToValueAtTime(peak, start + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.03);
    });
  } catch {
    /* this browser stayed quiet */
  }
}
playGameSound.at = 0;
playGameSound.kind = '';

function playArcadeSound(kind) {
  if (kind === 'win' || kind === 'lose' || kind === 'draw') {
    playGameSound(kind);
    return;
  }
  if (!soundsEnabled('chat')) return;
  const level = soundLevel('chat');
  if (level <= 0) return;
  const nowMs = Date.now();
  if (playArcadeSound.kind === kind && nowMs - (playArcadeSound.at || 0) < 40) return;
  playArcadeSound.kind = kind;
  playArcadeSound.at = nowMs;
  const notes = {
    hit: [[660, 0, 0.045, 0.04, 'square']],
    wall: [[330, 0, 0.04, 0.028, 'square']],
    score: [[880, 0, 0.08, 0.045, 'square'], [1175, 0.07, 0.1, 0.035, 'square']],
    eat: [[523, 0, 0.06, 0.04, 'square'], [784, 0.05, 0.08, 0.035, 'square']],
    die: [[196, 0, 0.12, 0.045, 'triangle'], [130, 0.08, 0.16, 0.035, 'triangle']],
    tick: [[180, 0, 0.028, 0.012, 'square']],
  }[kind];
  if (!notes) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!playSound.ctx) playSound.ctx = new Ctx();
    const ctx = playSound.ctx;
    ctx.resume?.().catch(() => {});
    const startAt = ctx.currentTime;
    notes.forEach(([freq, delay, duration, gain, type]) => {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      const start = startAt + delay;
      const peak = Math.max(0.0008, gain * level);
      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.exponentialRampToValueAtTime(peak, start + 0.01);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    });
  } catch {
    /* this browser stayed quiet */
  }
}
playArcadeSound.at = 0;
playArcadeSound.kind = '';

let ringLoop = 0;

function stopRingtone() {
  if (ringLoop) clearInterval(ringLoop);
  ringLoop = 0;
}

function playRingBurst() {
  if (!soundsEnabled('call')) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!playSound.ctx) playSound.ctx = new Ctx();
    const ctx = playSound.ctx;
    ctx.resume?.().catch(() => {});
    const startAt = ctx.currentTime;
    const level = soundLevel('call');
    if (level <= 0) return;
    [[440, 0, 0.38], [554, 0, 0.38], [440, 0.48, 0.38], [554, 0.48, 0.38]].forEach(([freq, delay, duration]) => {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = startAt + delay;
      const peak = Math.max(0.0008, 0.06 * level);
      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.exponentialRampToValueAtTime(peak, start + 0.03);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.04);
    });
  } catch {
    /* this browser stayed quiet */
  }
}

function startRingtone() {
  if (ringLoop) return;
  playRingBurst();
  ringLoop = setInterval(playRingBurst, 2200);
}

document.addEventListener('pointerdown', () => {
  if (document.body.classList.contains('ringing')) playRingBurst();
}, true);

const followCache = new Map();

async function rememberFollows(dids) {
  const missing = [...new Set(dids)].filter((did) => did && !followCache.has(did));
  await Promise.all(missing.map(async (did) => {
    try {
      const profile = await api.getProfile(did);
      followCache.set(did, Boolean(profile?.viewer?.following));
    } catch {
      followCache.set(did, false);
    }
  }));
}

function peerFollowed(member) {
  if (!member?.did) return false;
  if (member.viewer && Object.prototype.hasOwnProperty.call(member.viewer, 'following')) {
    const yes = Boolean(member.viewer.following);
    followCache.set(member.did, yes);
    return yes;
  }
  return Boolean(followCache.get(member.did));
}

function callFacts(convo, member) {
  return {
    allow: callAllow(),
    followed: peerFollowed(member),
    accepted: convo?.status !== 'request',
  };
}

function callSignalConvo(convo) {
  return Boolean(parseCallMessage(convo?.lastMessage?.text));
}

async function messagesForCall(convo, mine) {
  const last = convo?.lastMessage;
  if (!last) return [];
  const parsed = parseCallMessage(last.text);
  const sender = messageSender(last);
  const sent = new Date(last.sentAt || 0).getTime();
  const stale = Number.isFinite(sent) && Date.now() - sent > 10 * 60 * 1000;
  if (!parsed || stale || parsed.kind === 'decline' || parsed.kind === 'end' || (sender && sender === mine)) return [last];
  try {
    const data = await api.getConvo(convo.id);
    const list = messagesForConvo(data, convo);
    if (list.length) return list;
  } catch {
    /* the last line still counts */
  }
  return [last];
}

async function classifyCalls(convos) {
  const mine = myDid();
  const need = [];
  const prepared = await Promise.all((convos || []).map(async (convo) => {
    const other = (convo.members || []).find((member) => member?.did && member.did !== mine);
    if (!other?.did || !convo.id) return null;
    const offer = incomingCall(await messagesForCall(convo, mine), mine, other.did);
    if (!offer?.rkey) return null;
    const key = `${convo.id}:${offer.rkey}`;
    if (ignoredRings.has(key) || ignoredRings.has(`call:${offer.rkey}`)) return null;
    return { convo, other, offer, key };
  }));
  const rows = prepared.filter(Boolean);
  rows.forEach(({ other }) => {
    const known = other.viewer && Object.prototype.hasOwnProperty.call(other.viewer, 'following');
    if (!known && !followCache.has(other.did) && callAllow() === 'following') need.push(other.did);
  });
  if (need.length) await rememberFollows(need);
  let ring = null;
  const ringing = [];
  const requests = [];
  rows.forEach(({ convo, other, offer, key }) => {
    const facts = callFacts(convo, other);
    const row = {
      ...offer,
      convoId: convo.id,
      peerDid: other.did,
      name: other.displayName || other.handle || 'Someone',
      handle: other.handle || '',
      avatar: other.avatar || '',
      verification: other.verification,
      requested: convo?.status === 'request',
      key,
    };
    if (callMayRing(facts)) {
      ringing.push(row);
      if (!ring) ring = row;
      return;
    }
    if (callIsRequest(facts)) requests.push(row);
  });
  return { ring, ringing, requests };
}

async function listRequestItems() {
  const items = [];
  let cursor;
  for (let page = 0; page < 5; page += 1) {
    const data = await api.listConvoRequests(cursor);
    (data?.requests || data?.convos || []).forEach((item) => items.push(item));
    if (!data?.cursor || data.cursor === cursor) break;
    cursor = data.cursor;
  }
  return items;
}

async function laterAcceptedRequests(first) {
  const found = [];
  let cursor = first?.cursor || '';
  for (let page = 0; page < 3 && cursor; page += 1) {
    const data = await api.listConvos(cursor, undefined, 'accepted').catch(() => null);
    if (!data) break;
    (data.convos || []).forEach((row) => {
      if (String(row?.status || '').toLowerCase() === 'request') found.push(row);
    });
    if (!data.cursor || data.cursor === cursor) break;
    cursor = data.cursor;
  }
  return found;
}

async function requestIdsFromLog() {
  const data = await api.getChatLog().catch(() => null);
  const logs = data?.logs || [];
  const ids = [];
  const seen = new Set();
  logs.forEach((event) => {
    const id = event?.convoId || event?.convo?.id;
    if (!id || seen.has(id)) return;
    seen.add(id);
    ids.push(id);
  });
  return ids;
}

async function fillMissingRequests(parts, reported, accepted) {
  let listed = parts.requests.length + parts.joins.length;
  if (reported <= listed) return parts;
  if (accepted?.cursor) {
    const extra = await laterAcceptedRequests(accepted);
    const seen = new Set(parts.requests.map((row) => row.id));
    extra.forEach((row) => {
      if (!row?.id || seen.has(row.id) || settledRequests.has(row.id)) return;
      seen.add(row.id);
      parts.requests.push({ ...row, status: 'request' });
      parts.main = parts.main.filter((item) => item.id !== row.id);
    });
  }
  listed = parts.requests.length + parts.joins.length;
  if (reported <= listed) return parts;
  const known = new Set([...parts.requests, ...parts.main].map((row) => row.id));
  const ids = (await requestIdsFromLog()).filter((id) => !known.has(id) && !settledRequests.has(id)).slice(0, 10);
  const views = await Promise.all(ids.map((id) => api.getConvoView(id).catch(() => null)));
  views.forEach((wrap) => {
    const convo = wrap?.convo;
    if (!convo?.id || known.has(convo.id) || settledRequests.has(convo.id)) return;
    if (!convoIsRequest(convo)) return;
    known.add(convo.id);
    parts.requests.push({ ...convo, status: 'request' });
    parts.main = parts.main.filter((item) => item.id !== convo.id);
  });
  return parts;
}

async function loadConvoPages() {
  const [accepted, legacy, fresh, unread] = await Promise.all([
    api.listConvos(undefined, undefined, 'accepted').catch(() => null),
    api.listConvos(undefined, undefined, 'request').catch(() => null),
    listRequestItems().catch(() => null),
    api.getChatUnreadCounts().catch(() => null),
  ]);
  const reported = Number(unread?.unreadRequestConvos) || 0;
  if (!accepted && !legacy && !fresh) {
    const all = await api.listConvos().catch(() => ({ convos: [] }));
    const parts = applySettledConvos({ ...partitionConvos({ accepted: all, legacyRequests: null, requestItems: null }), reported }, settledRequests);
    rememberConvos(parts.main);
    rememberConvos(parts.requests);
    return parts;
  }
  let parts = applySettledConvos({ ...partitionConvos({ accepted, legacyRequests: legacy, requestItems: fresh }), reported }, settledRequests);
  const listed = parts.requests.length + parts.joins.length;
  if (parts.reported > listed) {
    const filled = await fillMissingRequests(parts, parts.reported, accepted);
    parts = applySettledConvos({ ...filled, reported }, settledRequests);
  }
  rememberConvos(parts.main);
  rememberConvos(parts.requests);
  return parts;
}

function paintIncomingBar(offer) {
  const bar = $('incoming-call');
  if (!bar) return;
  const show = Boolean(offer) && !isInCall();
  document.body.classList.toggle('ringing', show);
  if (!show) {
    stopRingtone();
    paintBadge('calls-badge', 0);
    bar.hidden = true;
    if (!offer) bar.dataset.key = '';
    return;
  }
  if (bar.dataset.key === offer.key && !bar.hidden) {
    startRingtone();
    return;
  }
  const video = offer.media === 'video';
  bar.dataset.key = offer.key;
  bar.classList.toggle('video', video);
  bar.hidden = false;
  const title = video ? 'Incoming video call' : 'Incoming voice call';
  const face = avatar(offer.avatar, offer.name || 'Someone');
  const request = offer.requested ? ' data-request="1"' : '';
  const grouped = offer.kind === 'group' ? ' data-group="1"' : '';
  const who = whoHtml({ displayName: offer.name || '', handle: offer.handle || '', did: offer.peerDid || '', verification: offer.verification }, { live: true, plain: true }) || `<strong>${escapeHtml(offer.name || 'Someone')}</strong>`;
  const verb = offer.kind === 'group' ? 'Join' : 'Accept';
  const heading = offer.kind === 'group' ? (video ? 'Group video call' : 'Group voice call') : title;
  bar.innerHTML = `${face}<span class="incoming-call-copy"><strong>${escapeHtml(heading)}</strong>${who}</span><button type="button" class="primary small" data-act="call-accept" data-rkey="${escapeHtml(offer.rkey)}" data-media="${escapeHtml(offer.media || 'audio')}" data-convo="${escapeHtml(offer.convoId)}" data-peer="${escapeHtml(offer.peerDid || '')}" data-room="${escapeHtml(offer.room || '')}"${request}${grouped}>${verb}</button><button type="button" class="danger mini" data-act="call-decline" data-rkey="${escapeHtml(offer.rkey)}" data-convo="${escapeHtml(offer.convoId)}" data-room="${escapeHtml(offer.room || '')}">Decline</button>`;
  showPresence(bar);
  paintBadge('calls-badge', 1);
  startRingtone();
}

function silenceRing(convoId, rkey, room = '') {
  if (rkey) ignoredRings.add(`call:${rkey}`);
  if (convoId && rkey) ignoredRings.add(`${convoId}:${rkey}`);
  if (room && rkey) ignoredRings.add(`${room}:${rkey}`);
  const bar = $('incoming-call');
  if (bar) bar.hidden = true;
  document.body.classList.remove('ringing');
  stopRingtone();
}

async function refreshBadge() {
  if (!signedIn()) {
    paintBadge('notif-badge', 0);
    paintBadge('chat-badge', 0);
    paintIncomingBar(null);
    badgeMemory = { notifications: null, chat: null, ring: '', game: '', gameTurn: '' };
    gameInvite = null;
    gameTurn = null;
    paintGameChrome();
    return;
  }
  warmNotifications(false);
  try {
    const data = await api.getUnreadCount();
    let count = data.count || 0;
    if (followDeskPrefs().notify === false && count > 0) {
      try { count = await unreadWithoutFollows(count); } catch { /* the server count still shows */ }
    }
    paintBadge('notif-badge', count);
    const previous = badgeMemory.notifications;
    if (previous !== null && count > previous) playSound('notifications');
    badgeMemory.notifications = count;
    if (previous !== null && count !== previous) warmNotifications(true);
  } catch {
    /* the badge is optional */
  }
  try {
    const { main, requests, reported } = await loadConvoPages();
    const convos = [...main, ...requests];
    const mine = myDid();
    const callRequests = requests.filter((convo) => callSignalConvo(convo)).length;
    const requestUnread = requests.reduce((sum, convo) => sum + convoUnread(convo, mine), 0);
    const reportedChat = Math.max(0, (Number(reported) || 0) - callRequests);
    const count = main.reduce((sum, convo) => sum + convoUnread(convo, mine), 0) + Math.max(requestUnread, reportedChat);
    paintBadge('chat-badge', count);
    const { ring: offer } = await classifyCalls(convos);
    const serverRing = await pollServerRings();
    if (offer && !isInCall()) {
      const fresh = offer.key !== badgeMemory.ring;
      const here = parseHash()[0] === 'calls';
      surfaceIncomingCall(offer);
      if (fresh && here) showCalls();
    } else if (!serverRing) {
      paintIncomingBar(null);
      if (!offer) badgeMemory.ring = '';
    }
    if (!offer && badgeMemory.chat !== null && count > badgeMemory.chat) playSound('chat');
    badgeMemory.chat = count;
    surfaceGames(convos);
    main.forEach((convo) => {
      if (ownUnread(convo, mine)) api.markConvoRead(convo.id).catch(() => {});
    });
  } catch {
    paintBadge('chat-badge', 0);
  }
}

async function unreadWithoutFollows(count) {
  let hidden = 0;
  let cursor = '';
  for (let page = 0; page < 4; page += 1) {
    const data = await api.getNotifications(cursor || null, null, ['follow']);
    const notes = data.notifications || [];
    const unread = notes.filter((note) => note && !note.isRead).length;
    hidden += unread;
    if (!data.cursor || unread === 0 || data.cursor === cursor) break;
    cursor = data.cursor;
  }
  return Math.max(0, count - hidden);
}

function loadTrends() {
  if (Array.isArray(trendCache.list) && Date.now() - trendCache.at < 60_000) return Promise.resolve(trendCache.list);
  if (!trendCache.pending) {
    trendCache.pending = api.getTrends(25).then((data) => {
      const seen = new Set();
      const list = (data.trends || []).filter((trend) => {
        const key = trend?.link || trend?.displayName || '';
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      trendCache.at = Date.now();
      trendCache.list = list;
      trendCache.pending = null;
      return list;
    }).catch((error) => {
      trendCache.pending = null;
      throw error;
    });
  }
  return trendCache.pending;
}

function postsSpec(id) {
  return SEARCH_POSTS.find((item) => item.id === id) || null;
}

function linkSpec(id) {
  return SEARCH_LINKS.find((item) => item.id === id) || null;
}

function postsSpecForQuery(query) {
  const needle = String(query || '').trim().toLowerCase();
  if (!needle) return null;
  const specs = searchTabs().filter((tab) => tab.kind === 'posts').map((tab) => postsSpec(tab.id)).filter(Boolean);
  return specs.find((item) => item.label.toLowerCase() === needle || item.q.toLowerCase() === needle) || null;
}

function searchTabItems(query, trends) {
  const needle = String(query || '').trim().toLowerCase();
  const known = Array.isArray(trends);
  return searchTabs().filter((tab) => {
    if (tab.kind !== 'topic') return true;
    if (tab.id === 'foryou' || !known) return true;
    const topic = EXPLORE_TABS.find((item) => item.id === tab.id);
    return Boolean(topic && trends.some(topic.match));
  }).map((tab) => {
    if (tab.kind === 'term') {
      return {
        href: `#/search/${encodeURIComponent(tab.q)}`,
        label: tab.label || tab.q,
        on: Boolean(needle) && needle === tab.q.toLowerCase(),
      };
    }
    if (tab.kind === 'posts') {
      const spec = postsSpec(tab.id);
      const label = spec?.label || 'Posts';
      const q = spec?.q || label;
      return {
        href: `#/search/${encodeURIComponent(label)}`,
        label,
        flag: tab.id === 'ukraine' ? 'ua' : '',
        aria: tab.id === 'ukraine' ? 'Ukraine posts' : '',
        on: Boolean(needle) && (needle === label.toLowerCase() || needle === q.toLowerCase()),
      };
    }
    if (tab.kind === 'link') {
      const spec = linkSpec(tab.id);
      const label = spec?.label || 'Link';
      return {
        href: spec?.href || '#',
        label,
        external: true,
        directory: true,
        aria: `${label}, directory, opens in a new tab`,
        on: false,
      };
    }
    const topic = EXPLORE_TABS.find((item) => item.id === tab.id);
    return {
      href: '#/search',
      label: topic?.label || 'Topic',
      explore: tab.id,
      on: !needle && exploreTab === tab.id,
    };
  });
}

function paintSearchTabs(query) {
  const host = $('tabs');
  if (!host) return;
  const trends = Array.isArray(trendCache.list) ? trendCache.list : null;
  let items = searchTabItems(query, trends);
  if (!String(query || '').trim() && !items.some((tab) => tab.on)) {
    exploreTab = 'foryou';
    items = searchTabItems('', trends);
  }
  forgetStrips(host);
  host.hidden = false;
  host.innerHTML = tabStrip(items, { menuAct: 'search-menu', menuLabel: 'Search menu' });
  watchStrips(host);
  measureHead();
}

function paintSearchLead(query) {
  const slot = $('search-lead');
  if (!slot) return;
  const html = `<form class="search-page" id="search-form"><label class="search"><input id="search-q" value="${escapeHtml(query)}" placeholder="Search Bluesky" autocomplete="off" enterkeyhint="search"></label></form>`;
  slot.hidden = false;
  if (slot.innerHTML !== html) slot.innerHTML = html;
}

function clearSearchLead() {
  const slot = $('search-lead');
  if (!slot || slot.hidden) return;
  slot.hidden = true;
  slot.innerHTML = '';
}

function preferLive(trends) {
  const list = trends || [];
  const live = list.filter((trend) => trend?.status !== 'stale');
  const chosen = live.length ? live : list;
  const heat = { hot: 0, cooling: 1 };
  return [...chosen].sort((a, b) => (heat[a.status] ?? 2) - (heat[b.status] ?? 2));
}

function visibleTrends(trends) {
  const tab = EXPLORE_TABS.find((item) => item.id === exploreTab) || EXPLORE_TABS[0];
  return preferLive((trends || []).filter(tab.match));
}

function trendBlock(trends, limit) {
  const rows = trendsHtml((trends || []).slice(0, limit));
  return rows ? `<div class="trends">${rows}</div>` : '';
}

function matchingTrends(trends, query) {
  const needle = String(query || '').trim().toLowerCase();
  const list = preferLive(trends);
  if (!needle) return list;
  return list.filter((trend) => String(trend?.displayName || '').toLowerCase().includes(needle));
}

async function loadRail() {
  const card = $('rail-card');
  if (!card) return;
  const waiting = !card.querySelector('.panel, .spinner-wrap');
  if (waiting) card.innerHTML = spinnerHtml();
  let trends = '';
  try {
    const list = await loadTrends();
    const rows = trendsHtml(preferLive(list).slice(0, 5), { compact: true });
    if (rows) trends = `<section class="panel"><h2>What's happening</h2><div class="trends">${rows}</div><a class="panel-more" href="#/search">Show more</a></section>`;
  } catch {
    trends = '';
  }
  if (!signedIn()) {
    card.innerHTML = `${trends}<section class="panel"><h2>LibreSky</h2><p>Edit, AI, voice, video, and chat. Sign in with your Bluesky account.</p><button type="button" class="primary" data-act="signin">Sign in</button></section>`;
    return;
  }
  try {
    const data = await api.getSuggestions();
    const people = data.actors || [];
    const follows = people.length
      ? `<section class="panel"><h2>Suggested follows</h2>${people.map((actor) => actorHtml(actor, { follow: true, self: myDid() })).join('')}</section>`
      : '';
    card.innerHTML = trends + follows;
  } catch {
    card.innerHTML = trends;
  }
}

const FRESH_POLL_MS = 90000;
const FRESH_PILL_MS = 12000;
const homeWatch = { timer: 0, token: 0, uris: new Set(), pending: [], collapsed: false, collapseTimer: 0, checked: 0 };

function stopHomeWatch() {
  clearInterval(homeWatch.timer);
  clearTimeout(homeWatch.collapseTimer);
  homeWatch.timer = 0;
  homeWatch.collapseTimer = 0;
  homeWatch.token = 0;
  homeWatch.pending = [];
  homeWatch.collapsed = false;
  hideFresh();
  document.querySelector('#view .fresh-update')?.remove();
}

function noteHome(items) {
  (items || []).forEach((item) => {
    const uri = item?.post?.uri;
    if (uri) homeWatch.uris.add(uri);
  });
}

function visibleHome(items) {
  const prefs = feedView('home');
  const did = myDid();
  return (items || []).filter((item) => homeAllows(item, prefs, did));
}

const TOP_AFTER = 80;

function placeColumnPill(node) {
  if (!node || node.hidden) return;
  const column = document.querySelector('.center');
  const bar = document.querySelector('.app-top');
  if (!column || !bar) return;
  const rect = column.getBoundingClientRect();
  const barBox = bar.getBoundingClientRect();
  const height = Math.ceil(node.getBoundingClientRect().height) || 36;
  const top = barBox.top + Math.max(4, (barBox.height - height) / 2);
  node.style.left = `${rect.left + rect.width / 2}px`;
  node.style.top = `${top}px`;
}

function placeFresh() {
  placeColumnPill($('fresh'));
}

function freshPopupOpen() {
  const pill = $('fresh');
  return Boolean(pill && !pill.hidden);
}

function syncToTop() {
  const button = $('to-top');
  if (!button) return;
  const y = window.scrollY || document.documentElement.scrollTop || 0;
  const show = y > TOP_AFTER && !freshPopupOpen();
  button.hidden = !show;
  if (show) placeColumnPill(button);
}

function hideFresh() {
  const pill = $('fresh');
  if (!pill) return;
  pill.hidden = true;
  pill.innerHTML = '';
  syncToTop();
}

function paintFreshLink() {
  const view = $('view');
  if (!view) return;
  let link = view.querySelector('.fresh-update');
  const count = homeWatch.pending.length;
  if (!count || parseHash()[0]) {
    link?.remove();
    return;
  }
  if (!link) {
    link = document.createElement('button');
    link.type = 'button';
    link.className = 'fresh-update';
    link.dataset.act = 'fresh-update';
  }
  const lead = view.querySelector('.home-lead');
  if (lead) lead.append(link);
  else view.prepend(link);
  if (link.textContent !== 'Updated') link.textContent = 'Updated';
  link.setAttribute('aria-label', count === 1 ? 'Updated, 1 new post' : `Updated, ${count} new posts`);
}

function revealFresh() {
  homeWatch.collapsed = false;
  clearTimeout(homeWatch.collapseTimer);
  homeWatch.collapseTimer = setTimeout(() => {
    if (!homeWatch.pending.length) return;
    homeWatch.collapsed = true;
    paintFresh();
  }, FRESH_PILL_MS);
}

function paintFresh() {
  const pill = $('fresh');
  if (!pill) return;
  const items = homeWatch.pending;
  if (!items.length || parseHash()[0]) {
    hideFresh();
    document.querySelector('#view .fresh-update')?.remove();
    return;
  }
  if (homeWatch.collapsed) {
    hideFresh();
    paintFreshLink();
    return;
  }
  document.querySelector('#view .fresh-update')?.remove();
  const seen = new Set();
  const actors = [];
  items.forEach((item) => {
    const reason = item?.reason;
    const actor = String(reason?.$type || '').includes('reasonRepost') && reason.by ? reason.by : item?.post?.author;
    const id = actor?.did || actor?.handle;
    if (!actor || !id || seen.has(id)) return;
    seen.add(id);
    actors.push(actor);
  });
  const faces = actors.slice(0, 3).map((actor) => avatar(actor.avatar, actor.displayName || actor.handle)).join('');
  const count = items.length;
  const label = count === 1 ? 'New post' : `${count} new posts`;
  const next = `<span class="fresh-faces">${faces}</span><span class="fresh-label">${escapeHtml(label)}</span><span class="fresh-link">Update</span>`;
  pill.hidden = false;
  if (pill.innerHTML !== next) pill.innerHTML = next;
  placeFresh();
  syncToTop();
}

function applyFresh() {
  const items = homeWatch.pending.splice(0);
  clearTimeout(homeWatch.collapseTimer);
  homeWatch.collapseTimer = 0;
  homeWatch.collapsed = false;
  hideFresh();
  document.querySelector('#view .fresh-update')?.remove();
  if (!items.length || parseHash()[0]) return;
  noteHome(items);
  const prepared = items.map((item) => (muted(item.post || item) ? { ...item, muted: true } : item));
  resetPosts();
  const html = feedHtml(prepared);
  remember();
  const view = $('view');
  view?.querySelector('.empty')?.remove();
  view?.querySelector('.lang-wait')?.remove();
  const lead = view?.querySelector('.home-lead');
  const prompt = view?.querySelector('.prompt');
  if (lead) lead.insertAdjacentHTML('afterend', html);
  else if (prompt) prompt.insertAdjacentHTML('afterend', html);
  else view?.insertAdjacentHTML('afterbegin', html);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function armHomeWatch(token, items) {
  clearInterval(homeWatch.timer);
  homeWatch.token = token;
  homeWatch.uris = new Set();
  homeWatch.pending = [];
  noteHome(items);
  hideFresh();
  homeWatch.collapsed = false;
  homeWatch.checked = Date.now();
  homeWatch.timer = setInterval(() => { pollHome(token); }, FRESH_POLL_MS);
}

async function pollHome(token) {
  if (token !== generation || token !== homeWatch.token || document.hidden) return;
  if (parseHash()[0]) return;
  const now = Date.now();
  if (now - homeWatch.checked < FRESH_POLL_MS - 5000) return;
  homeWatch.checked = now;
  try {
    const data = await api.getTimeline(null);
    if (token !== generation || token !== homeWatch.token) return;
    const fresh = [];
    const prefs = feedView('home');
    const did = myDid();
    for (const item of data.feed || []) {
      const uri = item?.post?.uri;
      if (!uri) continue;
      if (homeWatch.uris.has(uri)) break;
      if (homeAllows(item, prefs, did)) fresh.push(item);
      else homeWatch.uris.add(uri);
    }
    if (!fresh.length) return;
    const known = new Set(homeWatch.pending.map((item) => item?.post?.uri).filter(Boolean));
    const added = fresh.filter((item) => item?.post?.uri && !known.has(item.post.uri));
    homeWatch.pending = fresh;
    if (added.length) {
      revealFresh();
      playSound('posts');
    }
    paintFresh();
  } catch {
    /* the pill waits for the next check */
  }
}

function homeActive() {
  const [a, b, c] = parseHash();
  if (!a) return { kind: 'following' };
  if (a === 'discover') return { kind: 'discover' };
  if (a === 'lane' && (b === 'list' || b === 'feed') && c) return { kind: 'lane', type: b, value: c };
  return null;
}

function laneHref(item) {
  return `#/lane/${item.type}/${encodeURIComponent(item.value)}`;
}

function homeTabs(active) {
  const tabs = [
    { href: '#/', label: 'Following', on: active.kind === 'following' },
    { href: '#/discover', label: 'Discover', on: active.kind === 'discover' },
  ];
  homeLanes.forEach((item) => {
    tabs.push({
      href: laneHref(item),
      label: item.label,
      on: active.kind === 'lane' && active.value === item.value,
    });
  });
  return tabs;
}

function homeTitle(active) {
  if (active.kind === 'discover') return 'Discover';
  if (active.kind === 'lane') {
    return homeLanes.find((item) => item.value === active.value)?.label || (active.type === 'list' ? 'List' : 'Feed');
  }
  return 'Home';
}

function paintHomeChrome(active) {
  setChrome({
    title: homeTitle(active),
    nav: 'home',
    back: false,
    tabs: homeTabs(active),
    menuAct: 'tab-menu',
    menuLabel: 'Home menu',
    compose: true,
  });
}

async function loadHomeLanes() {
  const prefs = await api.getPreferences();
  const pinned = api.savedFeedItems(prefs.preferences).filter((item) => item.pinned && (item.type === 'list' || item.type === 'feed'));
  const labels = new Map();
  const listUris = pinned.filter((item) => item.type === 'list').map((item) => item.value);
  const feedUris = pinned.filter((item) => item.type === 'feed').map((item) => item.value);
  const [lists, feeds] = await Promise.all([
    Promise.all(listUris.map((uri) => api.getList(uri, null, null, 1).then((found) => found.list).catch(() => null))),
    feedUris.length ? loadGenerators(feedUris) : [],
  ]);
  lists.filter(Boolean).forEach((list) => labels.set(list.uri, list.name || 'List'));
  feeds.forEach((feed) => labels.set(feed.uri, feed.displayName || 'Feed'));
  return pinned.map((item) => ({
    type: item.type,
    value: item.value,
    label: labels.get(item.value) || (item.type === 'list' ? 'List' : 'Feed'),
  }));
}

async function ensureHomeLanes(token) {
  try {
    if (!signedIn()) {
      const changed = homeLanes.length > 0;
      homeLanes = [];
      homeLanesDid = '';
      lanesAt = 0;
      return changed;
    }
    if (homeLanesDid === myDid() && Date.now() - lanesAt < 20000) return false;
    const next = await loadHomeLanes();
    if (token !== generation) return false;
    const changed = next.length !== homeLanes.length || next.some((item, index) => item.value !== homeLanes[index]?.value || item.label !== homeLanes[index]?.label);
    homeLanes = next;
    homeLanesDid = myDid();
    lanesAt = Date.now();
    return changed;
  } catch {
    return false;
  }
}

async function showHome(active) {
  const following = active.kind === 'following';
  const discover = active.kind === 'discover';
  const lane = active.kind === 'lane' ? active : null;
  if (following && !signedIn()) {
    showBrowse();
    return;
  }
  const token = ++generation;
  paintHomeChrome(active);
  const laneJob = ensureHomeLanes(token).then((changed) => {
    if (token !== generation) return;
    const now = homeActive();
    if (!now) return;
    if (changed) paintHomeChrome(now);
  });
  if (lane && !signedIn()) {
    $('view').innerHTML = homeLead('') + emptyHtml('This tab is on your account', 'Sign in to open lists and feeds you added to Home.', '<button type="button" class="primary" data-act="signin">Sign in with Bluesky</button>');
    return;
  }
  showSkeletons();
  try {
    let data;
    if (following) data = await api.getTimeline(null);
    else if (discover) data = await api.getFeed(api.WHATS_HOT);
    else if (lane.type === 'list') data = await api.getListFeed(lane.value);
    else data = await api.getFeed(lane.value);
    if (token !== generation) return;
    const raw = data.feed || [];
    const banner = homeLead('');
    const items = following ? visibleHome(raw) : discover ? filterDiscover(raw) : lane.type === 'feed' ? visibleFeed(raw, lane.value) : raw;
    resetPosts();
    const posted = liveStripHtml(items) + feedHtml(items);
    const empty = following
      ? emptyHtml('No posts yet', 'Follow a few people, or add a list with the … on the tabs.')
      : discover
        ? emptyHtml('No posts yet', 'Nothing in your content languages yet. The Settings page can show every language.')
        : emptyHtml('Nothing here', raw.length && lane.type === 'feed' ? 'Posts are hidden by this feed’s settings. The … menu can show more.' : 'There are no posts to show.');
    const waiting = '<p class="dim lang-wait">Looking through more posts…</p>';
    $('view').innerHTML = banner + (posted || (data.cursor ? waiting : empty));
    remember();
    document.documentElement.dataset.ready = '1';
    if (following) armHomeWatch(token, raw);
    const more = async (cursor) => {
      let page;
      if (following) page = await api.getTimeline(cursor);
      else if (discover) page = await api.getFeed(api.WHATS_HOT, cursor);
      else if (lane.type === 'list') page = await api.getListFeed(lane.value, cursor);
      else page = await api.getFeed(lane.value, cursor);
      if (token !== generation) return;
      const nextRaw = page.feed || [];
      const nextItems = following ? visibleHome(nextRaw) : discover ? filterDiscover(nextRaw) : lane.type === 'feed' ? visibleFeed(nextRaw, lane.value) : nextRaw;
      if (following) noteHome(nextRaw);
      if (!(nextItems || []).length && !page.cursor && !$('view')?.querySelector('.post')) {
        const lead = $('view')?.querySelector('.home-lead')?.outerHTML || '';
        $('view').innerHTML = lead + empty;
        pagerFor(null, more);
        return;
      }
      paintFeed(nextItems, { append: true });
      if ((nextItems || []).length || !page.cursor) $('view')?.querySelector('.lang-wait')?.remove();
      pagerFor(page.cursor, more);
    };
    pagerFor(data.cursor, more);
    await laneJob;
  } catch (error) {
    if (token !== generation) return;
    $('view').innerHTML = emptyHtml('Could not load the feed', error.message, '<button type="button" class="primary" data-act="retry">Try again</button>');
  }
}

async function showBrowse() {
  const token = ++generation;
  setChrome({
    title: 'Browse',
    nav: 'home',
    back: false,
    tabs: [
      { href: '#/', label: 'Browse', on: true },
      { href: '#/discover', label: 'Discover', on: false },
    ],
  });
  showSkeletons();
  try {
    const data = await api.getFeed(api.WHATS_HOT);
    if (token !== generation) return;
    const raw = data.feed || [];
    const items = filterDiscover(raw);
    resetPosts();
    const posted = liveStripHtml(items) + feedHtml(items);
    const banner = homeLead('<button type="button" class="prompt" data-act="signin"><span>Sign in to see who you follow</span></button>');
    const empty = emptyHtml('Nothing here yet', 'Discover is quiet in your content languages. The Settings page can show every language.');
    const waiting = '<p class="dim lang-wait">Looking through more posts…</p>';
    $('view').innerHTML = banner + (posted || (data.cursor ? waiting : empty));
    remember();
    document.documentElement.dataset.ready = '1';
    const more = async (cursor) => {
      const page = await api.getFeed(api.WHATS_HOT, cursor);
      if (token !== generation) return;
      const nextItems = filterDiscover(page.feed || []);
      if (!nextItems.length && !page.cursor && !$('view')?.querySelector('.post')) {
        $('view').innerHTML = banner + empty;
        pagerFor(null, more);
        return;
      }
      paintFeed(nextItems, { append: true });
      if (nextItems.length || !page.cursor) $('view')?.querySelector('.lang-wait')?.remove();
      pagerFor(page.cursor, more);
    };
    pagerFor(data.cursor, more);
  } catch (error) {
    if (token !== generation) return;
    $('view').innerHTML = emptyHtml('Could not load Browse', error.message, '<button type="button" class="primary" data-act="retry">Try again</button><button type="button" class="text-btn" data-act="signin">Sign in</button>');
  }
}

const AI_NAME = 'AI Assist';

function homeLead(banner) {
  if (!banner) return '';
  return `<div class="home-lead">${banner}</div>`;
}

// A post is one record in your repo. Following, Discover, lists, and feeds only choose which posts to show.
function homePrompt() {
  if (!signedIn()) return '';
  const profile = account();
  const initial = escapeHtml((profile?.displayName || profile?.handle || 'You').charAt(0).toUpperCase());
  const src = profile?.avatar ? `<img src="${escapeHtml(profile.avatar)}" alt="">` : '';
  const face = `<span class="avatar" data-initial="${initial}">${src}</span>`;
  return `<button type="button" class="prompt" data-act="compose">${face}<span>What's up?</span></button>`;
}

function paintHomeCompose(show) {
  const slot = $('home-compose');
  if (!slot) return;
  if (!show || !signedIn()) {
    const was = !slot.hidden || slot.innerHTML !== '';
    slot.hidden = true;
    slot.innerHTML = '';
    if (was) measureHead();
    return;
  }
  const html = homePrompt();
  const changed = slot.hidden || slot.innerHTML !== html;
  slot.hidden = false;
  if (slot.innerHTML !== html) slot.innerHTML = html;
  if (changed) measureHead();
}

function searchContext() {
  return { languages: languagePrefs().content, did: myDid() };
}

function visibleSearchPosts(posts) {
  const prefs = searchPrefs();
  const context = searchContext();
  return (posts || []).filter((post) => searchAllows(post, prefs, context));
}

async function showSearch(query, options = {}) {
  const focus = options.focus !== false;
  const token = ++generation;
  searchSort = searchPrefs().sort === 'top' ? 'top' : 'latest';
  const known = Array.isArray(trendCache.list) ? trendCache.list : null;
  setChrome({
    title: 'Search',
    nav: 'search',
    tabs: searchTabItems(query, known),
    menuAct: 'search-menu',
    menuLabel: 'Search menu',
  });
  paintSearchLead(query);
  const placeholder = query
    ? skeletons(4)
    : (known ? (trendBlock(visibleTrends(known)) || emptyHtml('Nothing trending', 'Nothing is happening in this tab right now.')) : skeletons(6));
  $('view').innerHTML = `<div id="search-results">${placeholder}</div>`;
  if (focus && query) $('search-q')?.focus();
  if (!query) return paintExplore(token);
  return paintSearchResults(token, query);
}

async function paintExplore(token) {
  try {
    const trends = await loadTrends();
    if (token !== generation) return;
    paintSearchTabs('');
    const rows = trendBlock(visibleTrends(trends));
    $('search-results').innerHTML = rows || emptyHtml('Nothing trending', 'Nothing is happening in this tab right now.');
  } catch (error) {
    if (!cancelled(token, error)) $('search-results').innerHTML = emptyHtml('Trends are unavailable', error.message || 'Could not load what is happening.');
  }
}

async function paintSearchResults(token, query) {
  const builtIn = postsSpecForQuery(query);
  const postQuery = builtIn?.q || query;
  const faceQuery = builtIn?.label || query;
  try {
    const [postData, actorData, packData, trendList] = await Promise.all([
      api.searchPosts(postQuery, null, null, searchSort),
      api.searchActors(faceQuery),
      api.searchStarterPacks(faceQuery).catch(() => ({ starterPacks: [] })),
      loadTrends().catch(() => []),
    ]);
    if (token !== generation) return;
    paintSearchTabs(query);
    const people = (actorData.actors || []).slice(0, 5).map((actor) => actorHtml(actor, { follow: signedIn(), self: myDid() })).join('');
    const packs = (packData.starterPacks || []).slice(0, 4).map((pack) => packHtml(pack)).join('');
    const matched = matchingTrends(trendList, faceQuery).slice(0, 5);
    const trendCards = trendsHtml(matched);
    resetPosts();
    const matchedPosts = visibleSearchPosts(postData.posts);
    const postsHtml = feedHtml(matchedPosts.map((post) => ({ post })));
    const hiddenNote = !postsHtml && (postData.posts || []).length ? '<p class="dim search-note">Posts are hidden by search settings. Config on this page can show more.</p>' : '';
    remember();
    const peopleBlock = people ? `<h2 class="section-label">People</h2><div class="people">${people}</div>` : '';
    const packsBlock = packs ? `<h2 class="section-label">Starter packs</h2><div class="packs">${packs}</div>` : '';
    const trendSection = trendCards ? `<div class="trends">${trendCards}</div>` : '';
    let missed = '';
    let listedTrends = trendSection;
    if (!people && !packs && !postsHtml) {
      missed = emptyHtml('No results', `Nothing matched "${faceQuery}".`) + (trendSection || trendBlock(preferLive(trendList).slice(0, 5)));
      listedTrends = '';
    }
    $('search-results').innerHTML = `${peopleBlock}${packsBlock}${listedTrends}${hiddenNote}${postsHtml}${missed}`;
    const more = async (cursor) => {
      const page = await api.searchPosts(postQuery, cursor, null, searchSort);
      if (token !== generation) return;
      resetPosts();
      const html = feedHtml(visibleSearchPosts(page.posts).map((post) => ({ post })));
      remember();
      if (html) $('search-results')?.insertAdjacentHTML('beforeend', html);
      pagerFor(page.cursor, more);
    };
    if (postsHtml) pagerFor(postData.cursor, more);
  } catch (error) {
    if (!cancelled(token, error)) $('search-results').innerHTML = emptyHtml('Search failed', error.message);
  }
}

const NOTE_FILTERS = [
  ['', 'All', null],
  ['replies', 'Replies', ['reply', 'quote', 'mention']],
  ['likes', 'Likes', ['like', 'like-via-repost']],
  ['reposts', 'Reposts', ['repost', 'repost-via-repost']],
  ['follows', 'Follows', ['follow']],
];

const NOTE_PREF_ROWS = [
  ['reply', 'Replies', true],
  ['mention', 'Mentions', true],
  ['quote', 'Quotes', true],
  ['like', 'Likes', true],
  ['repost', 'Reposts', true],
  ['follow', 'New followers', true],
  ['likeViaRepost', 'Likes of your reposts', true],
  ['repostViaRepost', 'Reposts of your reposts', true],
  ['subscribedPost', 'Posts you subscribed to', false],
  ['starterpackJoined', 'Starter packs', false],
  ['verified', 'Verified', false],
  ['unverified', 'Unverified', false],
];

const NOTE_REASON_KEY = {
  like: 'like',
  repost: 'repost',
  follow: 'follow',
  mention: 'mention',
  reply: 'reply',
  quote: 'quote',
  'starterpack-joined': 'starterpackJoined',
  verified: 'verified',
  unverified: 'unverified',
  'like-via-repost': 'likeViaRepost',
  'repost-via-repost': 'repostViaRepost',
  'subscribed-post': 'subscribedPost',
};

let notePrefs = null;
let notePrefsDid = '';
let notePrefSeq = 0;
let noteSave = Promise.resolve();
let noteHead = null;
let noteWarm = null;
let subjectWatch = null;
const subjectFlight = new Map();
const noteFeed = { did: '', pages: new Map(), subjects: new Map(), missing: new Set() };

function noteState() {
  const did = myDid() || '';
  if (noteFeed.did !== did) {
    noteFeed.did = did;
    noteFeed.pages.clear();
    noteFeed.subjects.clear();
    noteFeed.missing.clear();
    subjectFlight.clear();
  }
  return noteFeed;
}

function fetchNoteHead(did) {
  if (noteHead?.did === did && noteHead.promise) return noteHead.promise;
  const promise = api.getNotifications(null, null, null).finally(() => {
    if (noteHead?.promise === promise) noteHead = null;
  });
  noteHead = { did, promise };
  return promise;
}

function warmNotifications(force = false) {
  const did = myDid();
  if (!did || noteWarm) return;
  const state = noteState();
  const saved = state.pages.get('');
  if (!force && saved?.notes?.length && Date.now() - saved.at < 60_000) return;
  noteWarm = fetchNoteHead(did).then(async (data) => {
    if (myDid() !== did) return;
    const latest = noteState();
    if (latest.did !== did) return;
    const have = latest.pages.get('');
    if (!force && have?.notes?.length && Date.now() - have.at < 60_000) return;
    const notes = data?.notifications || [];
    latest.pages.set('', {
      notes,
      mainCursor: data?.cursor || '',
      repostCursor: have?.repostCursor || '',
      at: Date.now(),
    });
    const want = notificationSubjects(notes.slice(0, 20)).filter((uri) => !latest.subjects.has(uri) && !latest.missing.has(uri));
    if (!want.length) return;
    await fillSubjectUris(want, latest.subjects, latest.missing);
  }).catch(() => {}).finally(() => {
    noteWarm = null;
  });
}

function stopSubjectWatch() {
  subjectWatch?.disconnect();
  subjectWatch = null;
}

function rememberSubject(subjects, uri, post) {
  if (!post?.uri) return;
  subjects.set(post.uri, post);
  if (uri && uri !== post.uri) subjects.set(uri, post);
}

function isPostUri(uri) {
  return /\/app\.bsky\.feed\.post\//.test(String(uri || ''));
}

async function readSubjectBatch(uris, subjects) {
  try {
    const fetched = await api.getPosts(uris);
    (fetched.posts || []).forEach((post) => rememberSubject(subjects, post?.uri, post));
    return true;
  } catch {
    return false;
  }
}

async function readOneSubject(uri, subjects, missing) {
  if (!uri || subjects.has(uri) || missing.has(uri)) return;
  if (!isPostUri(uri)) {
    missing.add(uri);
    return;
  }
  try {
    const one = await api.getPosts([uri]);
    const post = one.posts?.[0];
    if (post?.uri) {
      rememberSubject(subjects, uri, post);
      return;
    }
  } catch {
    /* try the thread for this one post */
  }
  try {
    const thread = await api.getPostThread(uri);
    const post = thread?.thread?.post;
    if (post?.uri) {
      rememberSubject(subjects, uri, post);
      return;
    }
    const type = String(thread?.thread?.$type || '');
    if (thread?.thread?.notFound || type.includes('NotFound') || type.includes('Blocked')) missing.add(uri);
  } catch {
    /* a later pass can try again */
  }
}

async function fillSubjectUris(uris, subjects, missing) {
  const pending = [];
  const waits = [];
  uris.forEach((uri) => {
    if (!uri || subjects.has(uri) || missing.has(uri)) return;
    const flight = subjectFlight.get(uri);
    if (flight) {
      waits.push(flight);
      return;
    }
    pending.push(uri);
  });
  if (pending.length) {
    const job = (async () => {
      for (let index = 0; index < pending.length; index += 25) {
        const batch = pending.slice(index, index + 25);
        const ok = await readSubjectBatch(batch, subjects);
        const leftover = batch.filter((uri) => !subjects.has(uri) && !missing.has(uri));
        if (!leftover.length) continue;
        if (ok) {
          for (const uri of leftover) await readOneSubject(uri, subjects, missing);
          leftover.forEach((uri) => { if (!subjects.has(uri)) missing.add(uri); });
          continue;
        }
        if (leftover.length === 1) {
          await readOneSubject(leftover[0], subjects, missing);
          continue;
        }
        const mid = Math.ceil(leftover.length / 2);
        const halves = [leftover.slice(0, mid), leftover.slice(mid)];
        for (const half of halves) {
          const halfOk = await readSubjectBatch(half, subjects);
          const remain = half.filter((uri) => !subjects.has(uri) && !missing.has(uri));
          if (halfOk) {
            for (const uri of remain) await readOneSubject(uri, subjects, missing);
            remain.forEach((uri) => { if (!subjects.has(uri)) missing.add(uri); });
            continue;
          }
          for (const uri of remain) await readOneSubject(uri, subjects, missing);
        }
      }
    })().finally(() => {
      pending.forEach((uri) => {
        if (subjectFlight.get(uri) === job) subjectFlight.delete(uri);
      });
    });
    pending.forEach((uri) => subjectFlight.set(uri, job));
    waits.push(job);
  }
  if (waits.length) await Promise.all(waits);
}

function notePrefsSource(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const wrapped = raw.preferences;
  if (wrapped && typeof wrapped === 'object' && !raw.reply && !raw.like && !raw.follow && !raw.mention) return wrapped;
  return raw;
}

function normalizeNotePrefs(raw) {
  const source = notePrefsSource(raw);
  const next = {};
  if (source.chat && typeof source.chat === 'object') next.chat = source.chat;
  for (const [key, , filterable] of NOTE_PREF_ROWS) {
    const item = source[key] && typeof source[key] === 'object' ? source[key] : {};
    const pref = { list: item.list !== false, push: item.push !== false };
    if (filterable) pref.include = item.include === 'follows' ? 'follows' : 'all';
    next[key] = pref;
  }
  return next;
}

function notePrefsPayload(prefs) {
  const body = {};
  if (prefs.chat && typeof prefs.chat === 'object') body.chat = prefs.chat;
  for (const [key, , filterable] of NOTE_PREF_ROWS) {
    const item = prefs[key] || {};
    const row = { list: item.list !== false, push: item.push !== false };
    if (filterable) row.include = item.include === 'follows' ? 'follows' : 'all';
    body[key] = row;
  }
  return body;
}

function notificationListed(note) {
  const key = NOTE_REASON_KEY[note?.reason || ''];
  if (!key || !notePrefs?.[key]) return true;
  return notePrefs[key].list !== false;
}

async function ensureNotePrefs() {
  const did = myDid();
  if (!did) return null;
  if (notePrefs && notePrefsDid === did) return notePrefs;
  try {
    const data = await api.getNotificationPreferences();
    if (myDid() !== did) return notePrefsDid === did ? notePrefs : null;
    notePrefs = normalizeNotePrefs(data);
    notePrefsDid = did;
  } catch {
    if (notePrefsDid !== did) notePrefs = null;
  }
  return notePrefsDid === did ? notePrefs : null;
}

function notificationSettingsHtml() {
  return `<h2>Notifications</h2>
    <p class="dim">These settings are stored with Bluesky, so the official app uses them too. On this page is what shows in Notifications. Phone alert is the official app’s alert. People you follow is applied by Bluesky.</p>
    <div id="note-prefs"><p class="dim">Loading notification settings…</p></div>`;
}

function paintNotePrefs() {
  const box = $('note-prefs');
  if (!box || !notePrefs) return;
  box.innerHTML = NOTE_PREF_ROWS.map(([key, label, filterable]) => {
    const pref = notePrefs[key] || { list: true, push: true, include: 'all' };
    const who = filterable ? `<div class="segmented wrap" role="group" aria-label="${escapeHtml(label)}">
      <button type="button" data-note-who="${key}" data-include="all" aria-pressed="${pref.include === 'follows' ? 'false' : 'true'}">Everyone</button>
      <button type="button" data-note-who="${key}" data-include="follows" aria-pressed="${pref.include === 'follows' ? 'true' : 'false'}">People you follow</button>
    </div>` : '';
    return `<div class="note-pref"><h3>${escapeHtml(label)}</h3>${who}
      ${switchRow(`note.${key}.list`, 'On this page', pref.list !== false)}
      ${switchRow(`note.${key}.push`, 'Phone alert', pref.push !== false)}
    </div>`;
  }).join('');
}

async function loadNotificationPrefs() {
  const seq = ++notePrefSeq;
  const box = $('note-prefs');
  if (!signedIn()) {
    notePrefs = null;
    notePrefsDid = '';
    if (box) box.innerHTML = '<p class="dim">Sign in to choose which notifications show up.</p>';
    return;
  }
  if (notePrefs && notePrefsDid === myDid()) {
    if (box) paintNotePrefs();
  } else if (box) box.innerHTML = '<p class="dim">Loading notification settings…</p>';
  try {
    const data = await api.getNotificationPreferences();
    if (seq !== notePrefSeq) return;
    notePrefs = normalizeNotePrefs(data);
    notePrefsDid = myDid();
    if ($('note-prefs')) paintNotePrefs();
  } catch (error) {
    if (seq !== notePrefSeq) return;
    if ($('note-prefs') && (!notePrefs || notePrefsDid !== myDid())) {
      $('note-prefs').innerHTML = `<p class="dim">${escapeHtml(error.message || 'Could not load notification settings.')}</p>`;
    }
  }
}

function queueNoteSave(mutator) {
  if (!signedIn()) return;
  noteSave = noteSave.then(async () => {
    try {
      if (!notePrefs || notePrefsDid !== myDid()) await ensureNotePrefs();
      if (!notePrefs) throw new Error('Could not load notification settings.');
      notePrefs = mutator(notePrefs);
      notePrefsDid = myDid();
      paintNotePrefs();
      await api.putNotificationPreferences(notePrefsPayload(notePrefs));
    } catch (error) {
      showError(error.message || 'Could not save notification settings.');
      notePrefs = null;
      notePrefsDid = '';
      loadNotificationPrefs();
    }
  });
}

function saveNoteField(key, field, value) {
  if (field !== 'list' && field !== 'push') return;
  if (!NOTE_PREF_ROWS.some(([id]) => id === key)) return;
  queueNoteSave((current) => {
    const prev = current[key] || { list: true, push: true };
    return { ...current, [key]: { ...prev, [field]: Boolean(value) } };
  });
}

function setNoteInclude(key, include) {
  if (include !== 'all' && include !== 'follows') return;
  if (!NOTE_PREF_ROWS.some(([id, , filterable]) => id === key && filterable)) return;
  queueNoteSave((current) => {
    const prev = current[key] || { list: true, push: true, include: 'all' };
    return { ...current, [key]: { ...prev, include } };
  });
}

function dedupeNotes(notes) {
  const seen = new Set();
  const rows = [];
  (notes || []).forEach((note) => {
    const key = note?.uri ? `${note.uri}:${note.reason || ''}` : '';
    if (key && seen.has(key)) return;
    if (key) seen.add(key);
    rows.push(note);
  });
  rows.sort((a, b) => String(b?.indexedAt || '').localeCompare(String(a?.indexedAt || '')));
  return rows;
}

async function showNotifications(filter) {
  const token = ++generation;
  stopSubjectWatch();
  const current = NOTE_FILTERS.some(([id]) => id === filter) ? filter : '';
  const reasons = NOTE_FILTERS.find(([id]) => id === current)?.[2] || null;
  const includeReposts = current === '';
  const repostReasons = NOTE_FILTERS.find(([id]) => id === 'reposts')?.[2] || null;
  setChrome({
    title: 'Notifications',
    nav: 'notifications',
    tabs: NOTE_FILTERS.map(([id, label]) => ({
      href: id ? `#/notifications/${id}` : '#/notifications',
      label,
      on: id === current,
    })),
  });
  if (!signedIn()) {
    $('view').innerHTML = emptyHtml('Notifications', 'Sign in to see likes, replies, and follows.', '<button type="button" class="primary" data-act="signin">Sign in</button>');
    return;
  }
  const did = myDid();
  const state = noteState();
  state.missing.clear();
  let all = [];
  let mainCursor = '';
  let repostCursor = '';
  let grew = false;
  let paging = false;
  let repostArmed = false;
  let marked = false;
  let followBackOn = followBackCache.did === did && followBackCache.due === true && Date.now() - followBackCache.at < 120000;
  const followTool = `<button type="button" class="icon-btn head-tool" data-act="follow-back" aria-label="Follow all back" data-tip="Follow all back" disabled>${icon('user-plus')}</button>`;
  setPageTools(followTool);
  const setFollowBackButton = () => {
    if (token !== generation) return;
    let button = document.querySelector('#page-tools [data-act="follow-back"]');
    if (!button) {
      setPageTools(followTool);
      button = document.querySelector('#page-tools [data-act="follow-back"]');
    }
    if (!button) return;
    if (followBackBusy) {
      button.disabled = true;
      return;
    }
    labelIcon(button, 'Follow all back');
    button.disabled = !followBackOn;
  };
  setFollowBackButton();

  const paint = () => {
    if (token !== generation) return;
    const view = $('view');
    if (!view) return;
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    let anchorKey = '';
    let anchorTop = 0;
    if (y > 40) {
      const node = document.elementFromPoint(Math.min(window.innerWidth / 2, 480), 140)?.closest?.('article.note');
      if (node?.dataset.note) {
        anchorKey = node.dataset.note;
        anchorTop = node.getBoundingClientRect().top;
      }
    }
    const rows = notificationsHtml(all, state.subjects);
    remember();
    const nextHtml = rows || emptyHtml('No notifications', 'You are all caught up.');
    const list = $('note-list');
    if (!list || !view.contains(list)) view.innerHTML = `<div id="note-list">${nextHtml}</div>`;
    else if (list.innerHTML !== nextHtml) list.innerHTML = nextHtml;
    else {
      setFollowBackButton();
      showPresence(view);
      return;
    }
    setFollowBackButton();
    showPresence(view);
    if (!anchorKey || !CSS?.escape) return;
    try {
      const next = view.querySelector(`article.note[data-note="${CSS.escape(anchorKey)}"]`);
      if (next) window.scrollBy(0, next.getBoundingClientRect().top - anchorTop);
    } catch {
      /* the list is already on screen */
    }
  };

  const rememberPage = () => {
    if (grew || myDid() !== did) return;
    state.pages.set(current, {
      notes: all.slice(0, 80),
      mainCursor,
      repostCursor,
      at: Date.now(),
    });
  };

  const markSeen = () => {
    if (marked) return;
    marked = true;
    api.updateSeen().then(refreshBadge).catch(() => {});
  };

  let followBackProbe = 0;
  async function probeFollowBack() {
    const job = ++followBackProbe;
    const fresh = followBackCache.did === did && Date.now() - followBackCache.at < 120000;
    const notesWant = notesHaveFollowBack(all, did);
    if (fresh && followBackCache.due === true && !notesWant) {
      followBackOn = true;
      setFollowBackButton();
      return;
    }
    if (fresh && followBackCache.due === false && !notesWant) {
      followBackOn = false;
      setFollowBackButton();
      return;
    }
    let following = new Set();
    let truncated = false;
    try {
      let cursor = '';
      for (let page = 0; page < 8; page += 1) {
        if (token !== generation || job !== followBackProbe) return;
        const data = await api.getFollows(did, cursor || undefined, undefined, 100);
        (data.follows || []).forEach((actor) => { if (actor?.did) following.add(actor.did); });
        if (!data.cursor || data.cursor === cursor) {
          truncated = false;
          break;
        }
        cursor = data.cursor;
        truncated = page === 7;
      }
    } catch {
      followBackOn = false;
      setFollowBackButton();
      return;
    }
    let cursor = '';
    let found = false;
    try {
      for (let page = 0; page < 12 && !found; page += 1) {
        if (token !== generation || job !== followBackProbe) return;
        const data = await api.getFollowers(did, cursor || undefined, undefined, 100);
        if (token !== generation || job !== followBackProbe) return;
        for (const actor of data.followers || []) {
          if (!followBackDue(actor, did, following)) continue;
          if (truncated) {
            try {
              const profile = await api.getProfile(actor.did);
              if (!followBackDue(profile, did, null)) continue;
            } catch {
              continue;
            }
          }
          found = true;
          break;
        }
        if (found || !data.cursor || data.cursor === cursor) break;
        cursor = data.cursor;
      }
      if (token !== generation || job !== followBackProbe) return;
      followBackCache.did = did;
      followBackCache.due = found;
      followBackCache.at = Date.now();
      followBackOn = found;
      setFollowBackButton();
    } catch {
      followBackOn = false;
      setFollowBackButton();
    }
  }

  function collectNoteUris(node, uris) {
    (node?.dataset.subject || '').split(/\s+/).forEach((uri) => {
      if (!uri || uris.includes(uri)) return;
      if (state.subjects.has(uri) || state.missing.has(uri)) return;
      uris.push(uri);
    });
  }

  function pendingSubjectUris(limitNodes) {
    const uris = [];
    notificationSubjects((limitNodes ? all.slice(0, limitNodes) : all)).forEach((uri) => {
      if (!uri || uris.includes(uri)) return;
      if (state.subjects.has(uri) || state.missing.has(uri)) return;
      uris.push(uri);
    });
    const list = $('note-list');
    if (!list) return uris;
    const nodes = [...list.querySelectorAll('article.note')];
    (limitNodes ? nodes.slice(0, limitNodes) : nodes).forEach((node) => collectNoteUris(node, uris));
    return uris;
  }

  function armSubjectWatch() {
    stopSubjectWatch();
    if (token !== generation) return;
    const list = $('note-list');
    if (!list) return;
    const pending = [...list.querySelectorAll('article.note')].filter((node) => (
      (node.dataset.subject || '').split(/\s+/).some((uri) => uri && !state.subjects.has(uri) && !state.missing.has(uri))
    ));
    if (!pending.length) return;
    subjectWatch = new IntersectionObserver((entries) => {
      if (token !== generation) return stopSubjectWatch();
      const visible = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target);
      if (!visible.length) return;
      const uris = [];
      visible.forEach((node) => collectNoteUris(node, uris));
      if (!uris.length) {
        pending.slice(0, 12).forEach((node) => collectNoteUris(node, uris));
      }
      stopSubjectWatch();
      if (!uris.length) return;
      fillSubjectUris(uris, state.subjects, state.missing).then(() => {
        if (token !== generation) return;
        paint();
        armSubjectWatch();
      }).catch(() => {
        if (token !== generation) return;
        armSubjectWatch();
      });
    }, { rootMargin: '900px' });
    pending.slice(0, 20).forEach((node) => subjectWatch.observe(node));
  }

  function kickSubjects() {
    if (token !== generation) return;
    const uris = pendingSubjectUris(20);
    const job = uris.length ? fillSubjectUris(uris, state.subjects, state.missing) : Promise.resolve();
    armSubjectWatch();
    job.then(() => {
      if (token !== generation) return;
      if (uris.length) paint();
      armSubjectWatch();
    }).catch(() => {
      if (token !== generation) return;
      armSubjectWatch();
    });
  }

  async function more() {
    if (token !== generation) return;
    const jobs = [];
    const mainNow = mainCursor;
    const repostNow = includeReposts ? repostCursor : '';
    if (mainNow) jobs.push(api.getNotifications(mainNow, null, reasons).then((page) => ({ kind: 'main', page })));
    if (repostNow) {
      repostArmed = true;
      jobs.push(api.getNotifications(repostNow, null, repostReasons).then((page) => ({ kind: 'repost', page })).catch(() => ({ kind: 'repost', page: null })));
    }
    if (!jobs.length) return;
    grew = true;
    paging = true;
    try {
      const parts = await Promise.all(jobs);
      if (token !== generation) return;
      let extra = [];
      parts.forEach(({ kind, page }) => {
        if (kind === 'main') {
          mainCursor = page?.cursor && page.cursor !== mainNow ? page.cursor : '';
          let rows = page?.notifications || [];
          if (current && notePrefs && notePrefsDid === did) rows = rows.filter(notificationListed);
          extra = extra.concat(rows);
          return;
        }
        if (!page) {
          repostCursor = '';
          return;
        }
        repostCursor = page.cursor && page.cursor !== repostNow ? page.cursor : '';
        extra = extra.concat(page.notifications || []);
      });
      if (extra.length) {
        all = dedupeNotes(all.concat(extra));
        paint();
        kickSubjects();
      }
      pagerFor(mainCursor || repostCursor, more);
    } catch (error) {
      if (!cancelled(token, error)) showError(error.message || 'Could not load more notifications.');
    } finally {
      paging = false;
    }
  }

  const cached = state.pages.get(current);
  if (cached?.notes?.length) {
    all = cached.notes.slice();
    mainCursor = cached.mainCursor || '';
    repostCursor = cached.repostCursor || '';
    paint();
    kickSubjects();
    pagerFor(mainCursor || repostCursor, more);
    markSeen();
    probeFollowBack();
  } else {
    showSkeletons();
  }

  ensureNotePrefs().then(() => {
    if (token !== generation || !current || !all.length || notePrefsDid !== did) return;
    const next = all.filter(notificationListed);
    if (next.length === all.length) return;
    all = next;
    paint();
    kickSubjects();
    rememberPage();
  }).catch(() => {});

  try {
    const mainPromise = reasons ? api.getNotifications(null, null, reasons) : fetchNoteHead(did);
    const repostPromise = includeReposts
      ? api.getNotifications(null, null, repostReasons).catch(() => null)
      : null;
    const data = await mainPromise;
    if (token !== generation) return;
    let incoming = data.notifications || [];
    if (current && notePrefs && notePrefsDid === did) incoming = incoming.filter(notificationListed);
    if (!grew) {
      mainCursor = data.cursor || '';
      all = incoming.length ? (all.length ? dedupeNotes(incoming.concat(all)) : incoming) : [];
      if (!includeReposts) repostCursor = '';
      paint();
      rememberPage();
      kickSubjects();
      pagerFor(mainCursor || repostCursor, more);
      markSeen();
      probeFollowBack();
    } else if (incoming.length) {
      all = dedupeNotes(incoming.concat(all));
      paint();
      kickSubjects();
    }
    if (!repostPromise) return;
    const repostData = await repostPromise;
    if (token !== generation) return;
    if (!repostArmed) repostCursor = repostData?.cursor || '';
    if (repostData?.notifications?.length) {
      all = dedupeNotes(all.concat(repostData.notifications));
      paint();
      kickSubjects();
    }
    if (!grew) rememberPage();
    if (!paging) pagerFor(mainCursor || repostCursor, more);
  } catch (error) {
    if (cancelled(token, error)) return;
    if ($('note-list')) showError(error.message || 'Could not refresh notifications.');
    else $('view').innerHTML = emptyHtml('Could not load notifications', error.message);
  }
}

function stopChatTimer() {
  clearInterval(chatTimer);
  chatTimer = 0;
}

const presenceViews = new Map();
const presenceLoads = new Map();
const PRESENCE_HOLD_MS = 45_000;
let presenceWrote = null;
let presenceDid = '';
let presenceBusy = false;
let presenceStarted = 0;
let presenceRetry = 0;

function presenceStatusNow() {
  return document.visibilityState === 'visible' ? 'available' : 'away';
}

function rememberPresence(did, view) {
  if (!did || !view) return;
  presenceViews.set(did, { view, at: Date.now() });
}

function cachedPresence(did) {
  const hit = presenceViews.get(did);
  if (!hit) return null;
  if (Date.now() - hit.at > PRESENCE_HOLD_MS) return null;
  return hit.view;
}

function viewForDid(did) {
  if (did && did === myDid() && signedIn()) {
    return api.presenceView({ seenAt: new Date().toISOString(), status: presenceStatusNow() });
  }
  return cachedPresence(did);
}

function presenceDids(root) {
  if (!root?.querySelectorAll) return [];
  return [...root.querySelectorAll('[data-presence]')]
    .map((node) => node.dataset.presence || '')
    .filter((did) => did.startsWith('did:'));
}

function fillPresence(root) {
  if (!root?.querySelectorAll) return;
  root.querySelectorAll('[data-presence]').forEach((slot) => {
    const did = slot.dataset.presence || '';
    if (!did) return;
    const view = viewForDid(did);
    if (!view) return;
    const html = presenceHtml(view);
    if (slot.innerHTML !== html) slot.innerHTML = html;
  });
}

function loadPresence(did) {
  const existing = presenceLoads.get(did);
  if (existing) return existing;
  const job = api.readPresence(did).then((view) => {
    rememberPresence(did, view);
    return view;
  }).finally(() => {
    if (presenceLoads.get(did) === job) presenceLoads.delete(did);
  });
  presenceLoads.set(did, job);
  return job;
}

async function showPresence(root) {
  const scope = root?.isConnected ? root : null;
  if (!scope) return;
  fillPresence(scope);
  const dids = [...new Set(presenceDids(scope))].filter((did) => did !== myDid() && !cachedPresence(did)).slice(0, 40);
  if (!dids.length) return;
  await Promise.all(dids.map((did) => loadPresence(did).catch(() => null)));
  if (!scope.isConnected) return;
  fillPresence(scope);
}

async function pulsePresence(force = false, override = '') {
  const did = myDid();
  if (!signedIn() || !did) return;
  if (did !== presenceDid) {
    presenceDid = did;
    presenceWrote = null;
  }
  const status = override === 'away' || override === 'available' ? override : presenceStatusNow();
  fillPresence(document);
  const known = presenceWrote
    ? api.presenceView({ seenAt: new Date(presenceWrote.at).toISOString(), status: presenceWrote.status })
    : null;
  if (!force && !api.presencePulseDue(known, status)) return;
  if (presenceBusy && Date.now() - presenceStarted < 20_000) return;
  presenceBusy = true;
  presenceStarted = Date.now();
  try {
    const view = await api.writePresence(status);
    if (myDid() !== did) return;
    presenceWrote = { status, at: Date.now() };
    rememberPresence(did, view);
    fillPresence(document);
  } catch {
    clearTimeout(presenceRetry);
    presenceRetry = setTimeout(() => { pulsePresence(false); }, 12_000);
  } finally {
    presenceBusy = false;
  }
}

function paintChatTitle(actor) {
  const html = chatHeaderHtml(actor);
  const title = $('title');
  const iconSlot = $('page-icon');
  if (!html || !title || !iconSlot) return;
  const card = $('hovercard');
  if (card?._anchor && (title.contains(card._anchor) || iconSlot.contains(card._anchor))) closeHover();
  const holder = document.createElement('template');
  holder.innerHTML = html;
  const face = holder.content.querySelector('.avatar-btn');
  const id = holder.content.querySelector('.chat-id');
  if (!face || !id) return;
  iconSlot.hidden = false;
  iconSlot.removeAttribute('aria-hidden');
  iconSlot.replaceChildren(face);
  title.replaceChildren(id);
  document.title = `${chatTitleName(actor)} — LibreSky`;
  measureHead();
  showPresence(title);
}

function fillChatTitle(actor, token) {
  if (!actor) return;
  paintChatTitle(actor);
  if (!chatTitleNeedsProfile(actor)) return;
  const who = actor.did || actor.handle;
  if (!who) return;
  api.getProfile(who).then((profile) => {
    if (token !== generation || !profile?.displayName) return;
    paintChatTitle({
      ...actor,
      did: profile.did || actor.did,
      handle: profile.handle || actor.handle,
      displayName: profile.displayName,
      avatar: actor.avatar || profile.avatar || '',
      verification: profile.verification || actor.verification,
    });
  }).catch(() => {});
}

function otherMember(convo, messages) {
  const mine = myDid();
  const listed = (convo?.members || []).find((member) => member?.did && member.did !== mine);
  if (listed) return listed;
  for (const message of messages || []) {
    const did = messageSender(message);
    if (!did || did === mine) continue;
    const sender = message.sender;
    if (sender && typeof sender === 'object') return sender.did ? sender : { ...sender, did };
    return { did };
  }
  return null;
}

function chatOptions(messages, peerDid, convoId, fresh) {
  const live = incomingCall(messages, myDid(), peerDid);
  const blocked = Boolean(live && ignoredRings.has(`${convoId}:${live.rkey}`));
  const group = Boolean(openChatGroup && openChatGroup.id === convoId);
  return {
    liveRkey: blocked ? '' : (live?.rkey || ''),
    convoId: convoId || '',
    peerDid: peerDid || '',
    fresh: Boolean(fresh),
    group,
    nameOf: (did) => openChatGroup?.names?.get(did) || '',
  };
}

function paintGroupTitle(name) {
  const title = $('title');
  const iconSlot = $('page-icon');
  if (!title || !iconSlot) return;
  const card = $('hovercard');
  if (card?._anchor && (title.contains(card._anchor) || iconSlot.contains(card._anchor))) closeHover();
  const label = name || 'Group';
  title.textContent = label;
  document.title = `${label} — LibreSky`;
  iconSlot.hidden = false;
  iconSlot.removeAttribute('aria-hidden');
  iconSlot.innerHTML = avatar('', label);
  measureHead();
}

function rememberGroup(convo, members) {
  const info = groupInfo(convo);
  if (!info) {
    openChatGroup = null;
    return null;
  }
  const names = new Map();
  (members || []).forEach((member) => {
    if (!member?.did) return;
    const handle = member.handle ? `@${member.handle}` : '';
    names.set(member.did, member.displayName || handle || 'Someone');
  });
  openChatGroup = { id: convo.id, info, names, members: members || [] };
  return openChatGroup;
}

function groupOwner(convo, info) {
  const mine = (convo?.members || []).find((member) => member?.did === myDid());
  if (memberRole(mine) === 'owner') return true;
  return info?.joinRequestCount != null || info?.unreadJoinRequestCount != null;
}

function groupToolsHtml(convo, info) {
  const id = escapeHtml(convo?.id || '');
  const btn = (act, label, glyph, extra = '') => `<button type="button" class="icon-btn${extra}" data-act="${act}" data-convo="${id}" aria-label="${escapeHtml(label)}" data-tip="${escapeHtml(label)}">${icon(glyph)}</button>`;
  const owner = groupOwner(convo, info)
    ? `${btn('group-rename', 'Rename', 'pencil')}${btn('group-link', 'Join link', 'link')}${btn('group-requests', 'Requests', 'bell')}`
    : '';
  return `<div class="icon-bar group-bar">${btn('group-audio', 'Voice', 'phone')}${btn('group-video', 'Video', 'video')}${btn('group-members', 'Members', 'users')}${btn('group-add', 'Add people', 'user-plus')}${owner}<button type="button" class="icon-btn danger-tool" data-act="leave-convo" data-leave="group" data-convo="${id}" aria-label="Leave" data-tip="Leave">${icon('close')}</button></div>`;
}

function clearChatCallChrome() {
  $('view')?.querySelectorAll('.call-banner, .call-actions').forEach((node) => node.remove());
}

function paintShareLive(text, progress) {
  const thread = $('view')?.querySelector('.chat-thread');
  if (!thread) return;
  let bar = thread.querySelector('.share-live');
  if (!text) {
    bar?.remove();
    return;
  }
  if (!bar) {
    bar = document.createElement('div');
    bar.className = 'share-live';
    const reply = thread.querySelector('.reply-bar');
    if (reply) reply.insertAdjacentElement('beforebegin', bar);
    else thread.append(bar);
  }
  const pct = Number.isFinite(progress) ? ` ${Math.round(progress * 100)}%` : '';
  const ending = Number.isFinite(progress) ? 'Cancel' : 'Unlock';
  bar.innerHTML = `<span>${escapeHtml(text)}${pct}</span><button type="button" class="text-btn mini" data-act="share-cancel">${ending}</button>`;
}

function paintChatLock() {
  const button = document.querySelector('#chat-form .chat-plus');
  if (!button) return;
  const peer = $('chat-form')?.dataset.peer || '';
  const mine = sharePeer();
  const phase = mine && mine.peerDid === peer ? sharePhase() : 'off';
  button.classList.toggle('is-locking', phase === 'locking');
  button.classList.toggle('is-locked', phase === 'locked');
  button.setAttribute('aria-pressed', phase === 'off' ? 'false' : 'true');
  button.innerHTML = icon(phase === 'off' ? 'lock-open' : 'lock');
  if (phase === 'locked') {
    button.setAttribute('aria-label', 'Send a photo or file');
    button.dataset.tip = 'Photo or file';
  } else if (phase === 'locking') {
    button.setAttribute('aria-label', 'Locking the session');
    button.dataset.tip = 'Locking…';
  } else {
    button.setAttribute('aria-label', 'Open a direct session');
    button.dataset.tip = 'Direct session';
  }
}

async function ensureChatAccepted() {
  const convoId = $('chat-form')?.dataset.convo || '';
  if ($('view')?.dataset.convoStatus !== 'request' || !convoId) return true;
  try {
    await api.acceptConvo(convoId);
    noteRequestAccepted(convoId);
    return true;
  } catch (error) {
    showError(error.message);
    return false;
  }
}

function chatPeerInfo(peerDid) {
  const convo = [...convoById.values()].find((row) => (row.members || []).some((member) => member?.did === peerDid));
  const other = (convo?.members || []).find((member) => member?.did === peerDid);
  return {
    name: other?.displayName || other?.handle || 'Someone',
    handle: other?.handle || '',
    avatar: other?.avatar || '',
  };
}

function clearCallRow(button) {
  const row = button?.closest('.call-row');
  const label = row?.previousElementSibling;
  row?.remove();
  if (label?.classList?.contains('section-label') && !label.nextElementSibling?.classList?.contains('call-row')) label.remove();
  $('view')?.querySelector('.call-banner')?.remove();
  button?.closest('.call-actions')?.remove();
}

const heardRings = new Set();

async function pollServerRings() {
  const did = myDid();
  if (!did || isInCall() || callAllow() === 'none') return false;
  let data;
  try {
    data = await signalPost({ op: 'rings', did });
  } catch {
    const bar = $('incoming-call');
    return Boolean(bar && !bar.hidden && String(bar.dataset.key || '').startsWith('call:'));
  }
  const rings = Array.isArray(data?.rings) ? data.rings : [];
  let kept = false;
  for (const ring of rings) {
    if (!ring?.id || !ring.room || !ring.rkey || !ring.fromDid || ring.fromDid === did) continue;
    if (heardRings.has(ring.id)) continue;
    const age = Date.now() - Number(ring.at || 0);
    if (!Number.isFinite(age) || age > 3 * 60 * 1000) continue;
    if (ignoredRings.has(`call:${ring.rkey}`) || ignoredRings.has(`${ring.room}:${ring.rkey}`)) {
      heardRings.add(ring.id);
      continue;
    }
    if (badgeMemory.ring && badgeMemory.ring.endsWith(ring.rkey)) {
      heardRings.add(ring.id);
      continue;
    }
    if (callAllow() === 'following') {
      if (!followCache.has(ring.fromDid)) await rememberFollows([ring.fromDid]);
      if (!followCache.get(ring.fromDid)) continue;
    }
    heardRings.add(ring.id);
    surfaceIncomingCall({
      kind: ring.group ? 'group' : 'offer',
      media: ring.media === 'video' ? 'video' : 'audio',
      rkey: ring.rkey,
      room: ring.room,
      convoId: '',
      peerDid: ring.fromDid,
      name: ring.name || 'Someone',
      key: `call:${ring.rkey}`,
    });
    kept = true;
  }
  const bar = $('incoming-call');
  if (bar && !bar.hidden && String(bar.dataset.key || '').startsWith('call:')) {
    const showing = rings.some((ring) => ring?.rkey && bar.dataset.key === `call:${ring.rkey}`);
    if (showing) kept = true;
  }
  return kept;
}

function surfaceIncomingCall(offer) {
  if (!offer?.rkey || isInCall()) return;
  const key = offer.rkey ? `call:${offer.rkey}` : (offer.key || `${offer.convoId}:${offer.rkey}`);
  if (ignoredRings.has(key) || ignoredRings.has(`${offer.convoId}:${offer.rkey}`)) return;
  const peer = chatPeerInfo(offer.peerDid);
  const painted = {
    ...offer,
    key,
    name: offer.name || peer.name,
    handle: offer.handle || peer.handle || '',
    avatar: offer.avatar || peer.avatar,
  };
  const fresh = key !== badgeMemory.ring;
  if (fresh) badgeMemory.ring = key;
  paintIncomingBar(painted);
  if (!fresh) return;
  playSound('call');
  if (offer.convoId) api.markConvoRead(offer.convoId).catch(() => {});
  if (parseHash()[0] !== 'calls') location.hash = '#/calls';
}

function paintIncomingCall(messages, peerDid, convoId) {
  const thread = $('view')?.querySelector('.chat-thread');
  if (!thread) return;
  thread.querySelectorAll('.call-banner').forEach((node) => node.remove());
  if (isInCall()) return;
  const grouped = Boolean(openChatGroup?.id && openChatGroup.id === convoId);
  const offer = grouped ? latestGroupCall(messages, myDid()) : incomingCall(messages, myDid(), peerDid);
  if (!offer?.rkey) return;
  const key = `${convoId}:${offer.rkey}`;
  if (ignoredRings.has(key) || ignoredRings.has(`call:${offer.rkey}`)) return;
  const facts = {
    allow: callAllow(),
    followed: Boolean(followCache.get(peerDid)),
    accepted: $('view')?.dataset.convoStatus !== 'request',
  };
  if (grouped) {
    if (!callAllow()) return;
  } else if (!callMayRing(facts) && !callIsRequest(facts)) return;
  const reply = thread.querySelector('.reply-bar');
  const html = callBannerHtml(offer, { convoId, peerDid: peerDid || offer.sender || '' });
  if (reply) reply.insertAdjacentHTML('beforebegin', html);
  else thread.insertAdjacentHTML('beforeend', html);
  showPresence(thread);
  if (grouped || callMayRing(facts)) surfaceIncomingCall({ ...offer, convoId, peerDid: peerDid || offer.sender || '', key });
}

function paintIncomingShare(messages, peerDid, convoId) {
  const thread = $('view')?.querySelector('.chat-thread');
  if (!thread) return;
  thread.querySelectorAll('.share-banner').forEach((node) => node.remove());
  if (isSharing()) return;
  const offer = incomingShare(messages, myDid(), peerDid);
  if (!offer?.rkey) return;
  const reply = thread.querySelector('.reply-bar');
  const html = shareBannerHtml(offer, {
    incoming: true,
    convoId,
    peerDid,
    name: offer.name,
    size: offer.size,
    sizeLabel: offer.size ? prettySize(offer.size) : '',
  });
  if (reply) reply.insertAdjacentHTML('beforebegin', html);
  else thread.insertAdjacentHTML('beforeend', html);
}

function appendShareFile(file, mine) {
  const list = $('view')?.querySelector('.messages');
  if (!list || !file?.blob) return;
  const url = URL.createObjectURL(file.blob);
  list.insertAdjacentHTML('beforeend', shareFileHtml({ url, name: file.name, type: file.type }, { mine }));
  list.scrollTop = list.scrollHeight;
}

async function beginShare(file) {
  const form = $('chat-form');
  const peerDid = form?.dataset.peer || '';
  if (!file || !peerDid) return;
  if (isInCall()) {
    toast('Hang up the call first.');
    return;
  }
  if (!(await ensureChatAccepted())) return;
  if (sharePhase() === 'locked' && sharePeer()?.peerDid === peerDid) {
    sendShareFile(file);
    return;
  }
  toast('Lock the session first.');
}

function watchOpenChat(convoId, peerDid, token) {
  stopChatTimer();
  chatTimer = setInterval(async () => {
    if (token !== generation || parseHash()[1] !== convoId) {
      stopChatTimer();
      return;
    }
    try {
      const data = await api.getConvo(convoId);
      if (token !== generation) return;
      const messages = (data.messages || []).slice().reverse();
      const list = $('view')?.querySelector('.messages');
      let gameSignal = false;
      if (list) {
        const near = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
        let added = false;
        let fromThem = false;
        let incomingOffer = false;
        let callSignal = false;
        messages.forEach((message) => {
          const escapeId = window.CSS?.escape || ((value) => String(value).replace(/"/g, '\\"'));
          if (!message?.id || list.querySelector(`[data-id="${escapeId(message.id)}"]`)) return;
          const mine = messageSender(message) === myDid();
          const text = String(message.text || '').trim();
          const pending = mine && text
            ? [...list.querySelectorAll('.bubble.mine:not([data-id])')].find((node) => (node.querySelector('p')?.textContent || '').trim() === text)
            : null;
          const html = messageHtml(message, myDid(), chatOptions(messages, peerDid, convoId, !mine));
          if (pending) {
            pending.outerHTML = html;
            return;
          }
          list.insertAdjacentHTML('beforeend', html);
          added = true;
          if (!mine) {
            fromThem = true;
            const call = parseCallMessage(message.text);
            if (call) callSignal = true;
            if (parseGameMessage(message.text) || parsePlayMessage(message.text)) gameSignal = true;
            if (call?.kind === 'offer' || call?.kind === 'group' || (call?.kind === 'data' && call.bare)) incomingOffer = true;
            if (parseShareMessage(message.text)?.kind === 'offer') incomingOffer = true;
          }
        });
        if (added && near) list.scrollTop = list.scrollHeight;
        if (incomingOffer) {
          const facts = {
            allow: callAllow(),
            followed: Boolean(followCache.get(peerDid)),
            accepted: $('view')?.dataset.convoStatus !== 'request',
          };
          if (callMayRing(facts)) startRingtone();
        } else if (fromThem && !callSignal && !gameSignal) playSound('chat');
        if (added) api.markConvoRead(convoId).then(refreshBadge).catch(() => {});
      }
      paintIncomingShare(messages, peerDid, convoId);
      paintIncomingCall(messages, peerDid, convoId);
      paintGameChat(messages, peerDid, convoId, gameSignal);
    } catch {
      /* the open chat stays as it is */
    }
  }, 4000);
}

function pinChatEnd(list) {
  if (!list) return;
  let frames = 0;
  const snap = () => {
    list.scrollTop = list.scrollHeight;
  };
  const nearEnd = () => list.scrollHeight - list.scrollTop - list.clientHeight < 160;
  snap();
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    if (frames < 8 || nearEnd()) snap();
  }) : null;
  observer?.observe(list);
  const step = () => {
    snap();
    frames += 1;
    if (frames < 8) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  setTimeout(() => observer?.disconnect(), 1500);
  list.querySelectorAll('img').forEach((img) => {
    if (img.complete) return;
    img.addEventListener('load', () => {
      if (nearEnd()) snap();
    }, { once: true });
  });
}

async function showMessages(convoId) {
  const token = ++generation;
  stopChatTimer();
  if (dictateTargetId === 'chat-text') stopDictate();
  setChrome({ title: 'Messages', nav: 'messages', back: true });
  if (!signedIn()) {
    $('view').innerHTML = emptyHtml('Messages', 'Sign in to open your Bluesky chats.', '<button type="button" class="primary" data-act="signin">Sign in</button>');
    return;
  }
  showSkeletons();
  try {
    if (!convoId || convoId === 'requests') {
      const { main, requests, joins, reported } = await loadConvoPages();
      if (token !== generation) return;
      const mine = myDid();
      const chatRequests = requests.filter((convo) => !callSignalConvo(convo));
      const callRequests = requests.length - chatRequests.length;
      const reportedChat = Math.max(0, (Number(reported) || 0) - callRequests);
      const people = requestPeople(chatRequests, joins, mine);
      const waiting = chatRequests.length + (joins || []).length;
      if (convoId === 'requests') {
        setChrome({ title: 'Message requests', nav: 'messages', back: true });
        const rows = [
          ...chatRequests.map((convo) => convoHtml(convo, mine, { request: true })),
          ...(joins || []).map((item) => joinRequestHtml(item)),
        ].join('');
        const missed = !rows && reportedChat > 0;
        $('view').innerHTML = rows || emptyHtml(
          missed ? 'Message requests did not load' : 'No message requests',
          missed ? 'Bluesky still counts a request. Open this page again in a moment.' : 'When someone you have not accepted messages you, it shows up here.',
          missed ? '<button type="button" class="primary" data-act="retry">Try again</button>' : '',
        );
        showPresence($('view'));
        return;
      }
      main.forEach((convo) => {
        if (ownUnread(convo, mine)) api.markConvoRead(convo.id).catch(() => {});
      });
      const rows = main.map((convo) => convoHtml(convo, mine)).join('');
      const entry = requestEntryHtml(waiting || reportedChat, people);
      setPageTools(`<button type="button" class="icon-btn head-tool" data-act="new-group" aria-label="New group" data-tip="New group">${icon('users')}</button><button type="button" class="icon-btn head-tool" data-act="chat-read" aria-label="Mark all as read" data-tip="Mark all as read">${icon('checks')}</button><button type="button" class="icon-btn head-tool danger-tool" data-act="chat-cleanup" aria-label="Remove deleted accounts" data-tip="Remove deleted accounts">${icon('trash')}</button>`);
      $('view').innerHTML = `<div class="toolbar"><form id="new-chat" class="new-chat"><input id="new-chat-handle" placeholder="Enter a handle" aria-label="Handle" autocomplete="off" spellcheck="false" autocapitalize="off" maxlength="253"><button class="primary small" type="submit">New chat</button></form></div>${entry}${rows || emptyHtml('No messages', 'Enter a handle, then press New chat. New group, mark all as read, and remove deleted accounts are in the header.')}`;
      showPresence($('view'));
      refreshBadge();
      return;
    }
    const cached = convoById.get(convoId) || null;
    const cachedGroup = groupInfo(cached);
    const cachedOther = otherMember(cached, null);
    if (cachedGroup) paintGroupTitle(cachedGroup.name);
    else if (cachedOther) fillChatTitle(cachedOther, token);
    let loadError = null;
    const [data, convoWrap] = await Promise.all([
      api.getConvo(convoId).catch((error) => { loadError = error; return null; }),
      api.getConvoView(convoId).catch(() => null),
    ]);
    if (token !== generation) return;
    const convo = convoWrap?.convo || (convoWrap?.id ? convoWrap : null) || cached || null;
    if (settledRequests.get(convoId) === 'deleted') {
      location.hash = '#/messages/requests';
      return;
    }
    if (convo && settledRequests.get(convoId) === 'accepted') convo.status = 'accepted';
    if (convo?.id) rememberConvos([convo]);
    if (!data && !convo) throw loadError || new Error('Could not open that chat.');
    const group = groupInfo(convo);
    let members = convo?.members || [];
    if (group) {
      try {
        const page = await api.getConvoMembers(convoId);
        if (token !== generation) return;
        if (page?.members?.length) {
          const roles = new Map((convo.members || []).map((member) => [member.did, member.kind]));
          members = page.members.map((member) => (member?.kind ? member : { ...member, kind: roles.get(member.did) }));
        }
      } catch {
        /* the short member list still names the people it has */
      }
    }
    rememberGroup(convo ? { ...convo, members } : null, members);
    const messages = messagesForConvo(data, convo);
    const other = group ? null : otherMember(convo, messages);
    const peerDid = other?.did || '';
    const requested = convoIsRequest(convo);
    if (other?.did) {
      if (other.viewer && Object.prototype.hasOwnProperty.call(other.viewer, 'following')) followCache.set(other.did, Boolean(other.viewer.following));
      else await rememberFollows([other.did]);
    }
    if (token !== generation) return;
    const options = chatOptions(messages, peerDid, convoId, false);
    const requestBar = requested
      ? `<div class="request-banner"><p>This is a message request. Accept it to keep the chat, or delete it.</p><span class="row-actions"><button type="button" class="primary small" data-act="accept-convo" data-convo="${escapeHtml(convoId)}">Accept</button><button type="button" class="danger mini" data-act="decline-convo" data-convo="${escapeHtml(convoId)}">Delete</button></span></div>`
      : '';
    $('view').dataset.convoStatus = requested ? 'request' : 'accepted';
    if (pickerHost === 'chat') closePicker();
    styleHold.delete('chat-text');
    const chatMic = `<button type="button" class="icon-btn" id="chat-mic" data-act="dictate" aria-pressed="false" aria-label="Dictate" data-tip="Dictate">${icon('mic')}</button>`;
    const chatPlus = group ? '' : `<button type="button" class="icon-btn chat-plus" data-act="chat-file" aria-pressed="false" aria-label="Open a direct session" data-tip="Direct session">${icon('lock-open')}</button><input id="chat-file" type="file" multiple hidden>`;
    const chatTools = `<div id="chat-picker" hidden></div><div class="chat-tools"><button type="button" class="icon-btn" data-act="emoji" aria-expanded="false" aria-label="Emoji" data-tip="Emoji">${icon('smile')}</button><button type="button" class="icon-btn" data-act="flags" aria-expanded="false" aria-label="Flags" data-tip="Flags">${icon('flag')}</button>${styleButtons()}</div>`;
    if (group) paintGroupTitle(group.name);
    else if (other) fillChatTitle(other, token);
    else {
      const label = requested ? 'Message request' : 'Chat';
      $('title').textContent = label;
      paintPageIcon('messages');
      document.title = `${label} — LibreSky`;
    }
    const bubbles = messages.map((message) => messageHtml(message, myDid(), options)).join('');
    const emptyChat = bubbles ? '' : `<p class="dim ai-empty">${requested ? 'Bluesky did not send the text of this request. Accept it to keep the chat, or delete it.' : 'No messages in this chat yet.'}</p>`;
    const groupBar = group ? groupToolsHtml({ ...convo, members }, group) : '';
    if (!group && peerDid) setPageTools(callToolsHtml(peerDid));
    $('view').innerHTML = `<section class="chat-thread">${requestBar}${groupBar}<div class="messages">${bubbles}${emptyChat}</div><form class="reply-bar" id="chat-form" data-peer="${escapeHtml(peerDid)}" data-convo="${escapeHtml(convoId)}">${chatPlus}<div class="composer-field chat-field"><pre class="field-highlight" id="chat-highlight" aria-hidden="true"></pre><textarea id="chat-text" rows="1" maxlength="1000" placeholder="Message" autocomplete="off" spellcheck="true"></textarea></div><span class="chat-send">${chatMic}<span class="tip-wrap" data-tip="Shift+Enter sends"><button class="primary icon-btn send-btn" type="submit" aria-label="Send" aria-keyshortcuts="Shift+Enter" data-tip="Send">${icon('send')}</button></span></span>${chatTools}</form></section>`;
    paintIncomingShare(messages, peerDid, convoId);
    paintIncomingCall(messages, peerDid, convoId);
    paintGameChat(messages, peerDid, convoId, false);
    if (isSharing()) paintShareLive(shareLabel(), shareProgress());
    paintChatLock();
    const area = $('chat-text');
    paintFieldHighlight(area, $('chat-highlight'));
    applyFieldLanguage(area);
    fitChatInput(area);
    window.scrollTo(0, 0);
    pinChatEnd($('view')?.querySelector('.messages'));
    area?.focus({ preventScroll: true });
    api.markConvoRead(convoId).then(refreshBadge).catch(() => {});
    watchOpenChat(convoId, other?.did || '', token);
  } catch (error) {
    if (!cancelled(token, error)) {
      $('view').innerHTML = emptyHtml('Messages are unavailable', error.message || 'This sign-in does not include chat access.');
    }
  }
}

function bookmarkParts(marks) {
  const saved = [];
  const gone = [];
  (marks || []).forEach((mark) => {
    const subject = mark.subject || mark.item || mark.post;
    if (!subject?.uri) return;
    const type = subject.$type || '';
    if (subject.notFound || subject.blocked || type.includes('NotFound') || type.includes('Blocked')) {
      gone.push(subject);
      return;
    }
    subject.viewer = { ...(subject.viewer || {}), bookmarked: true };
    saved.push({ post: subject });
  });
  return { saved, gone };
}

function goneBookmarkHtml(gone) {
  return gone.map((subject) => `<div class="note"><span class="note-icon"></span><span class="note-body"><span>This saved post is unavailable.</span><button type="button" class="danger" data-act="remove-bookmark" data-uri="${escapeHtml(subject.uri)}">Remove bookmark</button></span></div>`).join('');
}

async function showBookmarks() {
  const token = ++generation;
  setChrome({ title: 'Bookmarks', nav: 'bookmarks' });
  if (!signedIn()) {
    $('view').innerHTML = emptyHtml('Bookmarks', 'Sign in to see posts you saved on Bluesky.', '<button type="button" class="primary" data-act="signin">Sign in</button>');
    return;
  }
  showSkeletons();
  try {
    const data = await api.getBookmarks();
    if (token !== generation) return;
    const { saved, gone } = bookmarkParts(data.bookmarks);
    const tools = `<div class="toolbar"><button type="button" class="danger" data-act="bookmarks-cleanup">Remove unavailable</button></div>`;
    if (!saved.length && !gone.length) {
      $('view').innerHTML = tools + emptyHtml('No bookmarks', 'Tap the bookmark on a post to save it here.');
    } else {
      $('view').innerHTML = tools + goneBookmarkHtml(gone);
      if (saved.length) paintFeed(saved, { append: true, post: { bookmarkRemove: true } });
    }
    const more = async (cursor) => {
      const page = await api.getBookmarks(cursor);
      if (token !== generation) return;
      const next = bookmarkParts(page.bookmarks);
      if (next.gone.length) $('view').querySelector('.toolbar')?.insertAdjacentHTML('afterend', goneBookmarkHtml(next.gone));
      if (next.saved.length) paintFeed(next.saved, { append: true, post: { bookmarkRemove: true } });
      pagerFor(page.cursor, more);
    };
    pagerFor(data.cursor, more);
    document.documentElement.dataset.ready = '1';
  } catch (error) {
    if (!cancelled(token, error)) $('view').innerHTML = emptyHtml('Could not load bookmarks', error.message);
  }
}

function listKind(purpose) {
  const value = String(purpose || '');
  if (value.includes('modlist')) return 'Mute list';
  if (value.includes('referencelist')) return 'Reference list';
  return 'People';
}

function miniButton(act, label, attrs = {}, danger = false) {
  const extra = Object.entries(attrs).map(([key, value]) => ` data-${key}="${escapeHtml(value ?? '')}"`).join('');
  return `<button type="button" class="${danger ? 'danger' : 'text-btn'} mini" data-act="${act}"${extra}>${escapeHtml(label)}</button>`;
}

function manageRow(avatarHtml, href, title, detail, actions) {
  return `<div class="person manage-row">${avatarHtml}<a class="person-link" href="${href}"><strong>${escapeHtml(title)}</strong><span class="handle">${escapeHtml(detail)}</span></a><span class="row-actions">${actions}</span></div>`;
}

function initialAvatar(letter) {
  return `<span class="avatar" data-initial="${escapeHtml(String(letter || '?').charAt(0))}"></span>`;
}

function imageAvatar(url, letter) {
  return url
    ? `<span class="avatar"><img src="${escapeHtml(url)}" alt=""></span>`
    : initialAvatar(letter);
}

async function loadGenerators(uris) {
  const views = [];
  for (let i = 0; i < uris.length; i += 25) {
    try {
      const gens = await api.getFeedGenerators(uris.slice(i, i + 25));
      views.push(...(gens.feeds || []));
    } catch {
      /* one bad feed should not hide the rest */
    }
  }
  return views;
}

async function changeFeeds(edit) {
  lanesAt = 0;
  const data = await api.getPreferences();
  const current = api.savedFeedItems(data.preferences);
  const items = edit(current.map((item) => ({ ...item })));
  await api.putPreferences(api.applySavedFeeds(data.preferences, items));
}

function feedActions(item, view) {
  const own = view?.creator?.did && view.creator.did === myDid();
  const buttons = [
    miniButton('feed-pin', item.pinned ? 'Unpin' : 'Pin', { uri: item.value, pinned: item.pinned ? '1' : '0', type: item.type || 'feed' }),
    miniButton('feed-remove', 'Remove', { uri: item.value }, true),
  ];
  if (own) {
    buttons.push(miniButton('feed-edit', 'Edit', { uri: item.value, name: view.displayName || '', description: view.description || '' }));
    buttons.push(miniButton('feed-delete', 'Delete', { uri: item.value }, true));
  }
  return buttons.join('');
}

async function showFeeds() {
  const token = ++generation;
  setChrome({ title: 'Feeds', nav: 'feeds' });
  const hot = `<a class="person" href="#/discover">${initialAvatar('D')}<span><strong>Discover</strong><span class="handle">What's Hot</span></span></a>`;
  if (!signedIn()) {
    $('view').innerHTML = `<div class="directory">${hot}</div>` + emptyHtml('Your feeds', 'Sign in to see the feeds you saved on Bluesky.');
    return;
  }
  showSkeletons();
  try {
    const prefs = await api.getPreferences();
    if (token !== generation) return;
    const items = api.savedFeedItems(prefs.preferences).filter((item) => item.type === 'feed' || item.type === 'list');
    const feedUris = items.filter((item) => item.type === 'feed').map((item) => item.value);
    const listUris = items.filter((item) => item.type === 'list').map((item) => item.value);
    const [views, lists] = await Promise.all([
      feedUris.length ? loadGenerators(feedUris) : [],
      Promise.all(listUris.map((uri) => api.getList(uri, null, null, 1).then((found) => found.list).catch(() => null))),
    ]);
    if (token !== generation) return;
    const byFeed = new Map(views.map((feed) => [feed.uri, feed]));
    const byList = new Map(lists.filter(Boolean).map((list) => [list.uri, list]));
    const rows = items.map((item) => {
      if (item.type === 'list') {
        const list = byList.get(item.value);
        const title = list?.name || 'Unavailable list';
        const detail = [list ? listKind(list.purpose) : 'Saved list', item.pinned ? 'Pinned' : 'Saved'].join(' · ');
        return manageRow(imageAvatar(list?.avatar, title), `#/list/${encodeURIComponent(item.value)}`, title, detail, feedActions(item, null));
      }
      const feed = byFeed.get(item.value);
      const title = feed?.displayName || 'Unavailable feed';
      const blurb = (feed?.description || '').replace(/\s+/g, ' ').slice(0, 80);
      const detail = [blurb, item.pinned ? 'Pinned' : 'Saved'].filter(Boolean).join(' · ');
      return manageRow(imageAvatar(feed?.avatar, 'F'), `#/feed/${encodeURIComponent(item.value)}`, title, detail, feedActions(item, feed));
    }).join('');
    $('view').innerHTML = `<div class="directory">${hot}${rows}</div>`;
    if (!rows) $('view').insertAdjacentHTML('beforeend', emptyHtml('No saved feeds', 'Open a feed and save it. Pin a list or a feed to show it on Home.'));
  } catch (error) {
    if (!cancelled(token, error)) $('view').innerHTML = `<div class="directory">${hot}</div>` + emptyHtml('Could not load feeds', error.message);
  }
}

function visibleFeed(items, feedId) {
  const prefs = feedView(feedId);
  const did = myDid();
  return (items || []).filter((item) => homeAllows(item, prefs, did));
}

async function showCustomFeed(uri) {
  const token = ++generation;
  setChrome({ title: 'Feed', nav: 'feeds', back: true });
  showSkeletons();
  try {
    const jobs = [api.getFeedGenerator(uri).catch(() => null), api.getFeed(uri)];
    if (signedIn()) jobs.push(api.getPreferences().catch(() => null));
    const [info, data, prefs] = await Promise.all(jobs);
    if (token !== generation) return;
    const view = info?.view;
    if (view?.displayName) $('title').textContent = view.displayName;
    let tools = '';
    if (signedIn()) {
      const saved = api.savedFeedItems(prefs?.preferences).find((item) => item.value === uri);
      const own = view?.creator?.did && view.creator.did === myDid();
      const buttons = [miniButton('feed-settings', 'Settings', { feed: uri })];
      if (!saved) buttons.push(miniButton('feed-save', 'Save', { uri }));
      else {
        buttons.push(miniButton('feed-pin', saved.pinned ? 'Unpin' : 'Pin', { uri, pinned: saved.pinned ? '1' : '0', type: 'feed' }));
        buttons.push(miniButton('feed-remove', 'Remove', { uri }, true));
      }
      if (own) {
        buttons.push(miniButton('feed-edit', 'Edit', { uri, name: view.displayName || '', description: view.description || '' }));
        buttons.push(miniButton('feed-delete', 'Delete', { uri }, true));
      }
      tools = `<div class="toolbar">${buttons.join('')}</div>`;
    }
    $('view').innerHTML = tools;
    const first = visibleFeed(data.feed, uri);
    if (first.length) paintFeed(first, { append: true });
    else $('view').insertAdjacentHTML('beforeend', emptyHtml('Nothing here', (data.feed || []).length ? 'Posts are hidden by this feed’s settings.' : 'There are no posts to show.'));
    const more = async (cursor) => {
      const page = await api.getFeed(uri, cursor);
      if (token !== generation) return;
      paintFeed(visibleFeed(page.feed, uri), { append: true });
      pagerFor(page.cursor, more);
    };
    pagerFor(data.cursor, more);
  } catch (error) {
    if (!cancelled(token, error)) $('view').innerHTML = emptyHtml('Could not load this feed', error.message);
  }
}

async function showLists() {
  const token = ++generation;
  setChrome({ title: 'Lists', nav: 'lists' });
  if (!signedIn()) {
    $('view').innerHTML = emptyHtml('Lists', 'Sign in to see your Bluesky lists.', '<button type="button" class="primary" data-act="signin">Sign in</button>');
    return;
  }
  showSkeletons();
  try {
    const data = await api.getLists(myDid());
    if (token !== generation) return;
    const tools = `<div class="toolbar"><button type="button" class="primary small" data-act="list-new">New list</button></div>`;
    const listRows = (lists) => (lists || []).map((list) => {
      const blurb = (list.description || '').replace(/\s+/g, ' ').slice(0, 80);
      const detail = [listKind(list.purpose), blurb].filter(Boolean).join(' · ');
      const actions = [
        miniButton('list-edit', 'Edit', {
          uri: list.uri,
          name: list.name || '',
          description: list.description || '',
          purpose: list.purpose || 'app.bsky.graph.defs#curatelist',
        }),
        miniButton('list-delete', 'Delete', { uri: list.uri, name: list.name || 'this list' }, true),
      ].join('');
      return manageRow(imageAvatar(list.avatar, list.name || 'L'), `#/list/${encodeURIComponent(list.uri)}`, list.name || 'List', detail, actions);
    }).join('');
    const rows = listRows(data.lists);
    $('view').innerHTML = tools + (rows ? `<div class="directory">${rows}</div>` : emptyHtml('No lists', 'Create a list to gather people, or to mute them together.'));
    const more = async (cursor) => {
      const page = await api.getLists(myDid(), cursor);
      if (token !== generation) return;
      const extra = listRows(page.lists);
      if (extra) {
        const box = $('view').querySelector('.directory');
        if (box) box.insertAdjacentHTML('beforeend', extra);
        else $('view').insertAdjacentHTML('beforeend', `<div class="directory">${extra}</div>`);
      }
      pagerFor(page.cursor, more);
    };
    pagerFor(data.cursor, more);
  } catch (error) {
    if (!cancelled(token, error)) $('view').innerHTML = emptyHtml('Could not load lists', error.message);
  }
}

async function showList(uri) {
  const token = ++generation;
  setChrome({ title: 'List', nav: 'lists', back: true });
  showSkeletons();
  try {
    const [info, data] = await Promise.all([
      api.getList(uri).catch(() => null),
      api.getListFeed(uri),
    ]);
    if (token !== generation) return;
    const list = info?.list;
    if (list?.name) $('title').textContent = list.name;
    const mine = Boolean(list?.creator?.did && list.creator.did === myDid());
    const buttons = [];
    if (mine) {
      buttons.push(miniButton('list-edit', 'Edit', {
        uri,
        name: list.name || '',
        description: list.description || '',
        purpose: list.purpose || 'app.bsky.graph.defs#curatelist',
      }));
      buttons.push(miniButton('list-delete', 'Delete', { uri, name: list.name || 'this list' }, true));
    }
    if (signedIn() && String(list?.purpose || '').includes('modlist')) {
      const muted = Boolean(list?.viewer?.muted);
      buttons.push(miniButton('list-mute', muted ? 'Unmute list' : 'Mute list', { uri, muted: muted ? '1' : '0' }));
    }
    const meta = [list ? listKind(list.purpose) : '', list?.listItemCount != null ? `${list.listItemCount} people` : ''].filter(Boolean).join(' · ');
    const memberRow = (item) => actorHtml(item.subject, {
      follow: signedIn(),
      self: myDid(),
      extra: mine ? miniButton('list-remove-member', 'Remove', { uri: item.uri }, true) : '',
    });
    const members = (info?.items || []).map(memberRow).join('');
    const morePeople = info?.cursor
      ? `<div class="toolbar"><button type="button" class="text-btn" data-act="list-more" data-uri="${escapeHtml(uri)}" data-cursor="${escapeHtml(info.cursor)}" data-mine="${mine ? '1' : '0'}">More people</button></div>`
      : '';
    const add = mine
      ? `<form id="list-add" class="add-row" data-list="${escapeHtml(uri)}"><input id="list-add-handle" placeholder="Add a handle" autocomplete="off" spellcheck="false"><button class="primary small" type="submit">Add</button></form>`
      : '';
    const head = `<header class="list-head"><h2>${escapeHtml(list?.name || 'List')}</h2>${meta ? `<p class="dim">${escapeHtml(meta)}</p>` : ''}${list?.description ? `<p class="bio">${richText(list.description, list.descriptionFacets)}</p>` : ''}</header>${buttons.length ? `<div class="toolbar">${buttons.join('')}</div>` : ''}${add}${members ? `<div class="directory">${members}</div>` : ''}${morePeople}`;
    $('view').innerHTML = head;
    if ((data.feed || []).length) paintFeed(data.feed, { append: true });
    else $('view').insertAdjacentHTML('beforeend', emptyHtml('No posts', 'People on this list have not posted yet.'));
    const more = async (cursor) => {
      const page = await api.getListFeed(uri, cursor);
      if (token !== generation) return;
      paintFeed(page.feed, { append: true });
      pagerFor(page.cursor, more);
    };
    pagerFor(data.cursor, more);
  } catch (error) {
    if (!cancelled(token, error)) $('view').innerHTML = emptyHtml('Could not load this list', error.message);
  }
}

function paintCommunityRows(query) {
  const rows = filterCommunities(communityCatalog, query).map((card) => cardHtml(card)).join('');
  const box = $('community-rows');
  if (!box) return;
  if (rows) box.innerHTML = rows;
  else if (String(query || '').trim()) box.innerHTML = '<p class="dim">Nothing matched that search.</p>';
  else box.innerHTML = '<p class="dim">No communities yet. Create one. It gets a hashtag, a logo, and a manager.</p>';
}

async function showCommunities() {
  const token = ++generation;
  setChrome({ title: 'Communities', nav: 'communities' });
  showSkeletons();
  try {
    const data = await api.communityList();
    if (token !== generation) return;
    communityCatalog = data.communities || [];
    const tools = `<div class="toolbar"><button type="button" class="primary small" data-act="community-new">New community</button></div><form id="community-find" class="add-row"><input id="community-q" placeholder="Search communities" autocomplete="off" spellcheck="false"><button class="primary small" type="submit">Search</button></form>`;
    $('view').innerHTML = `${tools}<div class="directory" id="community-rows"></div>`;
    paintCommunityRows('');
  } catch (error) {
    if (!cancelled(token, error)) $('view').innerHTML = emptyHtml('Could not load communities', error.message);
  }
}

function memberPosts(posts, people) {
  const ids = new Set((people || []).map((person) => person.did));
  return (posts || []).filter((post) => ids.has(post?.author?.did)).map((post) => ({ post }));
}

async function showCommunity(id) {
  const token = ++generation;
  setChrome({ title: 'Community', nav: 'communities', back: true });
  showSkeletons();
  try {
    const data = await api.communityGet(id);
    if (token !== generation) return;
    const community = data.community;
    if (!community?.id) {
      $('view').innerHTML = emptyHtml('Community', 'That community was not found.');
      return;
    }
    communityOpen = community;
    if (community.title) $('title').textContent = community.title;
    const mine = myDid();
    const manager = community.you === 'manager';
    const member = manager || community.you === 'member';
    const creator = community.createdBy === mine;
    const buttons = [];
    if (signedIn() && !member && community.join !== 'invite') buttons.push(`<button type="button" class="primary small" data-act="community-join" data-id="${escapeHtml(community.id)}">Join</button>`);
    if (member) buttons.push(`<button type="button" class="primary small" data-act="community-post" data-tag="${escapeHtml(community.hashtag)}">Post</button>`);
    buttons.push(miniButton('community-share', 'Share', { id: community.id }));
    if (signedIn() && community.uri && community.cid) buttons.push(miniButton('community-pin', 'Add to profile', { uri: community.uri, cid: community.cid }));
    if (manager) buttons.push(miniButton('community-edit', 'Edit', { id: community.id }));
    if (member && !creator) buttons.push(miniButton('community-leave', 'Leave', { id: community.id }, true));
    if (creator) buttons.push(miniButton('community-delete', 'Delete', { id: community.id, name: community.title || 'this community' }, true));
    const invite = !member && community.join === 'invite'
      ? '<p class="dim">A manager adds people to this community.</p>'
      : '';
    const add = manager
      ? `<form id="community-add" class="add-row" data-id="${escapeHtml(community.id)}"><input id="community-add-handle" placeholder="Add a handle" autocomplete="off" spellcheck="false"><select id="community-add-role" aria-label="Role"><option value="member">Member</option><option value="manager">Manager</option></select><button class="primary small" type="submit">Add</button></form>`
      : '';
    let profiles = [];
    try {
      const got = await api.getProfiles((community.people || []).map((person) => person.did));
      if (token !== generation) return;
      profiles = got.profiles || [];
    } catch {
      profiles = [];
    }
    const byDid = new Map(profiles.map((profile) => [profile.did, profile]));
    const ordered = [...(community.people || [])].sort((a, b) => {
      if (a.did === community.createdBy) return -1;
      if (b.did === community.createdBy) return 1;
      if (a.role !== b.role) return a.role === 'manager' ? -1 : 1;
      return 0;
    });
    const people = ordered.map((person) => {
      const profile = byDid.get(person.did) || { did: person.did, handle: person.did, displayName: person.did };
      const role = person.did === community.createdBy ? 'Creator' : (person.role === 'manager' ? 'Manager' : 'Member');
      const remove = manager && person.did !== community.createdBy && person.did !== mine
        ? miniButton('community-remove', 'Remove', { id: community.id, did: person.did }, true)
        : '';
      return actorHtml(profile, { follow: signedIn(), self: mine, extra: `<span class="dim">${role}</span>${remove}` });
    }).join('');
    $('view').innerHTML = `${headHtml(community)}${buttons.length ? `<div class="toolbar">${buttons.join('')}</div>` : ''}${invite}${add}${people ? `<div class="directory">${people}</div>` : ''}`;
    const feed = await api.searchPosts(`#${community.hashtag}`);
    if (token !== generation) return;
    const items = memberPosts(feed.posts, community.people);
    if (items.length) paintFeed(items, { append: true });
    else if (!feed.cursor) $('view').insertAdjacentHTML('beforeend', emptyHtml('No posts', 'Members have not used this hashtag yet.'));
    const more = async (cursor) => {
      const page = await api.searchPosts(`#${community.hashtag}`, cursor);
      if (token !== generation) return;
      const next = memberPosts(page.posts, community.people);
      if (next.length) paintFeed(next, { append: true });
      pagerFor(page.cursor, more);
    };
    pagerFor(feed.cursor, more);
  } catch (error) {
    if (!cancelled(token, error)) $('view').innerHTML = emptyHtml('Could not load this community', error.message);
  }
}

function openCommunityForm(community) {
  const dialog = $('community-form');
  if (!dialog) return;
  dialog.dataset.id = community?.id || '';
  const title = $('community-form-title');
  if (title) title.textContent = community ? 'Edit community' : 'New community';
  if ($('community-title')) $('community-title').value = community?.title || '';
  if ($('community-tag')) $('community-tag').value = community?.hashtag || '';
  if ($('community-desc')) $('community-desc').value = community?.description || '';
  if ($('community-join')) $('community-join').value = community?.join === 'invite' ? 'invite' : 'open';
  if ($('community-logo')) $('community-logo').value = '';
  const clear = $('community-clear-label');
  if (clear) clear.hidden = !community?.logo;
  if ($('community-clear')) $('community-clear').checked = false;
  if (!dialog.open) dialog.showModal();
}

function readLogoFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve(null);
      return;
    }
    if (file.size > 350000) {
      reject(new Error('Use a logo under 350 KB.'));
      return;
    }
    const mime = file.type === 'image/jpg' ? 'image/jpeg' : file.type;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(mime)) {
      reject(new Error('Use a PNG, JPEG, WebP, or GIF logo.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const data = result.slice(result.indexOf(',') + 1);
      resolve({ mime, data });
    };
    reader.onerror = () => reject(new Error('That logo could not be read.'));
    reader.readAsDataURL(file);
  });
}

async function saveCommunityForm(event) {
  event.preventDefault();
  if (!signedIn()) return requireSignIn();
  const button = $('community-save');
  if (button) button.disabled = true;
  try {
    const id = $('community-form')?.dataset.id || '';
    const logo = await readLogoFile($('community-logo')?.files?.[0]);
    const body = {
      op: id ? 'update' : 'create',
      title: $('community-title')?.value || '',
      description: $('community-desc')?.value || '',
      hashtag: $('community-tag')?.value || '',
      join: $('community-join')?.value || 'open',
    };
    if (id) body.id = id;
    if (logo) body.logo = logo;
    if ($('community-clear')?.checked) body.clearLogo = true;
    const data = await api.communityPost(body);
    $('community-form')?.close();
    toast(id ? 'Community saved' : 'Community created');
    const nextId = data.community?.id || id;
    const next = `#/community/${encodeURIComponent(nextId)}`;
    if ((location.hash || '') === next) route();
    else location.hash = next;
  } catch (error) {
    showError(error.message);
  } finally {
    if (button) button.disabled = false;
  }
}

const PROFILE_FILTERS = {
  posts: ['posts_and_author_threads', 'Posts'],
  replies: ['posts_with_replies', 'Replies'],
  reposts: ['posts_with_replies', 'Reposts'],
  media: ['posts_with_media', 'Media'],
  likes: ['likes', 'Likes'],
};

const PROFILE_LABELS = {
  posts: 'Posts',
  replies: 'Replies',
  reposts: 'Reposts',
  highlights: 'Highlights',
  articles: 'Articles',
  media: 'Media',
  likes: 'Likes',
};

function emptyShelf() {
  return { links: [], highlights: [], articles: [] };
}

function profileTabs(actor, current, links = [], media = 'all') {
  const own = signedIn() && shownProfile?.did === myDid();
  const ids = api.profileTabIds({
    highlights: profileShelf.highlights.length,
    articles: profileShelf.articles.length || (own ? 1 : 0),
    current,
  });
  const tabs = ids.map((id) => {
    const on = id === current;
    let href = id === 'posts' ? `#/profile/${encodeURIComponent(actor)}` : `#/profile/${encodeURIComponent(actor)}/${id}`;
    let label = PROFILE_LABELS[id] || id;
    let caret = null;
    if (id === 'media') {
      const filter = mediaFilter(media);
      label = mediaTabLabel(filter);
      href = filter === 'all'
        ? `#/profile/${encodeURIComponent(actor)}/media`
        : `#/profile/${encodeURIComponent(actor)}/media/${filter}`;
      caret = { act: 'media-filter', label: 'Choose images or videos' };
    }
    return { href, label, on, caret };
  });
  links.forEach((link) => {
    if (link?.href && link?.label) tabs.push({ href: link.href, label: link.label, on: false });
  });
  return tabs;
}

function ownAuthorItems(items, profile) {
  const did = profile?.did || '';
  return (items || []).filter((item) => {
    if (String(item?.reason?.$type || '').includes('reasonRepost')) return false;
    const author = item?.post?.author?.did || '';
    return !author || !did || author === did;
  });
}

function featuredTab(view) {
  const kind = collectionKind(view);
  if (!kind || !view?.uri) return null;
  const inner = view.record && view.record.text == null ? view.record : null;
  const label = kind === 'pack'
    ? (inner?.name || view.name || 'Starter pack')
    : kind === 'community'
      ? (view.title || view.displayName || view.name || 'Community')
      : kind === 'list'
        ? (view.name || 'List')
        : kind === 'labeler'
          ? (view.creator?.displayName || view.creator?.handle || 'Labeler')
          : (view.displayName || view.name || 'Feed');
  const href = kind === 'feed'
    ? `#/feed/${encodeURIComponent(view.uri)}`
    : kind === 'community'
      ? `#/community/${encodeURIComponent(String(view.uri || '').split('/').pop() || '')}`
      : kind === 'list'
        ? `#/list/${encodeURIComponent(view.uri)}`
        : kind === 'pack'
          ? `#/pack/${encodeURIComponent(view.uri)}`
          : '';
  if (!href) return null;
  return { href, label };
}

function paintProfileTabs() {
  const host = $('profile-tabs');
  if (!host || !profileTab.actor) return;
  forgetStrips(host);
  const links = profileLinkViews.map((view) => featuredTab(view)).filter(Boolean);
  host.innerHTML = tabStrip(profileTabs(profileTab.actor, profileTab.tab, links, profileTab.media), {
    menuAct: 'profile-menu',
    menuLabel: 'Profile menu',
    sticky: true,
  });
  watchStrips(host);
}

function rememberMyHighlights(shelf) {
  myHighlights = new Map((shelf?.highlights || []).map((item) => [item.subjectUri, item.uri]));
}

function profileHead(profile) {
  const links = (profileShelf.links || []).map((link) => api.presentLink(link));
  const presence = profile?.did ? viewForDid(profile.did) : null;
  return `${profileHtml(profile, { links, presence, self: myDid() })}<div id="profile-tabs"></div>`;
}

function profileHeaderFor(profile) {
  const header = document.querySelector('#view > header.profile, #view > .profile');
  if (!header || !profile?.did) return null;
  const href = header.querySelector('.counts a[href*="/followers"]')?.getAttribute('href') || '';
  let target = '';
  try { target = decodeURIComponent(href).toLowerCase(); } catch { target = href.toLowerCase(); }
  const handle = String(profile.handle || '').toLowerCase();
  const did = String(profile.did || '').toLowerCase();
  if (!target.includes(`/profile/${handle}/`) && !target.includes(`/profile/${did}/`)) return null;
  return header;
}

function paintFollowedBy(profile) {
  const header = profileHeaderFor(profile);
  if (!header || !profile) return;
  const html = profile.did && profile.did === myDid() ? '' : followedByHtml(profile);
  const existing = header.querySelector('.followed-by');
  if (!html) {
    existing?.remove();
    return;
  }
  if (existing) {
    existing.outerHTML = html;
    return;
  }
  const counts = header.querySelector('.counts');
  if (counts) counts.insertAdjacentHTML('beforebegin', html);
  else header.insertAdjacentHTML('beforeend', html);
}

async function loadKnownFollowers(profile, token = null) {
  if (!signedIn() || !profile?.did || profile.did === myDid()) return;
  const embedded = profile.viewer?.knownFollowers;
  const stillHere = () => token == null || (token === generation && shownProfile?.did === profile.did);
  if (embedded?.followers?.length && stillHere()) paintFollowedBy(profile);
  let data;
  try {
    data = await api.getKnownFollowers(profile.did);
  } catch {
    return;
  }
  if (!stillHere()) return;
  const page = data?.followers || [];
  const followers = prominentFollowers(page, 5);
  if (!followers.length && !embedded?.followers?.length) return;
  const count = Math.max(Number(embedded?.count) || 0, Number(data?.count) || 0, page.length, followers.length);
  profile.viewer = {
    ...(profile.viewer || {}),
    knownFollowers: { count, followers: followers.length ? followers : (embedded?.followers || []) },
  };
  if (shownProfile?.did === profile.did) shownProfile.viewer = profile.viewer;
  if (profile.did) hoverProfiles.set(profile.did, profile);
  if (profile.handle) hoverProfiles.set(profile.handle, profile);
  paintFollowedBy(profile);
}

function finishProfile(profile, token, html, action) {
  forgetStrips($('view'));
  $('view').innerHTML = html;
  revealProfileBanner();
  paintProfileTabs();
  $('profile-action').innerHTML = action;
  paintFollowedBy(profile);
  paintVerifyChrome();
  remember();
  showPresence($('view'));
  document.documentElement.dataset.ready = '1';
  loadProfileShelf(profile, token);
}

function articlesBody(profile) {
  const own = signedIn() && profile.did === myDid();
  const cards = (profileShelf.articles || []).map((article) => articleCardHtml(article, { did: profile.did, actor: profile.handle })).join('');
  const blank = cards ? '' : emptyHtml('No articles', own ? 'Use New article in the header. Other LibreSky profiles can read it.' : 'Nothing in this tab yet.');
  return `${cards}${blank}`;
}

async function highlightsBody(profile, token) {
  const own = signedIn() && profile.did === myDid();
  const items = profileShelf.highlights || [];
  const data = items.length ? await api.getPosts(items.map((item) => item.subjectUri)) : { posts: [] };
  if (token !== generation) return '';
  const byUri = new Map((data.posts || []).map((post) => [post.uri, post]));
  const posts = [];
  const gone = [];
  items.forEach((item) => {
    const post = byUri.get(item.subjectUri);
    if (post) posts.push({ post });
    else gone.push(item);
  });
  const goneHtml = own
    ? gone.map((item) => `<div class="lane-row"><span>A highlighted post is gone.</span><button type="button" class="danger mini" data-act="unhighlight" data-uri="${escapeHtml(item.uri)}">Remove</button></div>`).join('')
    : '';
  const feed = feedHtml(posts);
  const blank = feed || goneHtml ? '' : emptyHtml('No highlights', own ? 'Open one of your posts and choose Add to Highlights.' : 'Nothing in this tab yet.');
  return `${goneHtml}${feed}${blank}`;
}

async function showArticles() {
  if (!signedIn()) {
    generation += 1;
    setChrome({ title: 'Articles', nav: 'articles' });
    $('view').innerHTML = emptyHtml('Articles', 'Sign in to read and write articles on your profile.', '<button type="button" class="primary" data-act="signin">Sign in</button>');
    return;
  }
  const actor = me.profile?.handle || myDid();
  if (!actor) return requireSignIn();
  const before = generation;
  await showProfile(actor, 'articles', 'articles');
  if (generation !== before + 1 || parseHash()[0] !== 'articles') return;
  if (shownProfile?.did === myDid()) {
    setPageTools(`<button type="button" class="icon-btn head-tool" data-act="new-article" aria-label="New article" data-tip="New article">${icon('pencil')}</button>`);
  }
}

async function walkAuthorFeed(profile, token, filter, accept, minimum, budget, cursor) {
  const matched = [];
  let next = cursor || undefined;
  for (let page = 0; page < budget && matched.length < minimum; page += 1) {
    const data = await api.getAuthorFeed(profile.handle || profile.did, filter, next, undefined, 40);
    if (token !== generation) return null;
    const incoming = next || '';
    matched.push(...accept(data.feed || []));
    const returned = data.cursor || '';
    if (!returned || returned === incoming) {
      next = '';
      break;
    }
    next = returned;
  }
  return { matched, cursor: next || '' };
}

function clearProfilePager() {
  pager?.disconnect();
  pager = null;
  document.querySelectorAll('#view .sentinel').forEach((node) => node.remove());
}

function armProfileWalk(token, cursor, found, load) {
  const view = $('view');
  view?.querySelector('.lang-wait')?.remove();
  view?.querySelector('[data-act="profile-older"]')?.closest('.toolbar')?.remove();
  if (!cursor || token !== generation) {
    profileOlder = null;
    clearProfilePager();
    return;
  }
  if (found) {
    profileOlder = null;
    pagerFor(cursor, load);
    return;
  }
  clearProfilePager();
  profileOlder = () => load(cursor);
  view?.insertAdjacentHTML('beforeend', '<p class="dim lang-wait">Nothing in the latest posts. Keep looking goes further back.</p><div class="toolbar"><button type="button" class="text-btn" data-act="profile-older">Keep looking</button></div>');
}

function paintGallery(tiles) {
  const cells = galleryCells(tiles);
  const view = $('view');
  if (!view || !cells) return;
  view.querySelector('.lang-wait')?.remove();
  view.querySelector('[data-act="profile-older"]')?.closest('.toolbar')?.remove();
  const grid = view.querySelector('.media-grid');
  if (grid) {
    grid.insertAdjacentHTML('beforeend', cells);
    return;
  }
  const html = `<div class="media-grid">${cells}</div>`;
  const sentinel = view.querySelector('.sentinel');
  if (sentinel) sentinel.insertAdjacentHTML('beforebegin', html);
  else view.insertAdjacentHTML('beforeend', html);
}

async function showRepostTab(profile, token, head, action) {
  const first = await walkAuthorFeed(profile, token, 'posts_with_replies', repostItems, 10, 12);
  if (!first || token !== generation) return;
  resetPosts();
  const postsHtml = feedHtml(first.matched);
  const blank = postsHtml || (first.cursor ? '' : emptyHtml('No reposts', 'Nothing in this tab yet.'));
  finishProfile(profile, token, `${head}${blank}`, action);
  const load = async (cursor) => {
    const page = await walkAuthorFeed(profile, token, 'posts_with_replies', repostItems, 10, 12, cursor);
    if (!page || token !== generation) return;
    if (page.matched.length) {
      resetPosts();
      paintFeed(page.matched, { append: true });
    }
    if (!page.cursor && !page.matched.length && !$('view')?.querySelector('.post')) {
      $('view')?.insertAdjacentHTML('beforeend', emptyHtml('No reposts', 'Nothing in this tab yet.'));
    }
    armProfileWalk(token, page.cursor, page.matched.length > 0, load);
  };
  armProfileWalk(token, first.cursor, first.matched.length > 0, load);
}

async function showMediaTab(profile, token, head, action, filter) {
  const apiFilter = filter === 'videos' ? 'posts_with_video' : 'posts_with_media';
  const accept = (feed) => profileShots(feed, { filter, did: profile.did });
  const first = await walkAuthorFeed(profile, token, apiFilter, accept, 18, 8);
  if (!first || token !== generation) return;
  const grid = galleryHtml(first.matched);
  const title = filter === 'images' ? 'No images' : filter === 'videos' ? 'No videos' : 'No media';
  const blank = grid || (first.cursor ? '' : emptyHtml(title, 'Nothing in this tab yet.'));
  finishProfile(profile, token, `${head}${blank}`, action);
  const load = async (cursor) => {
    const page = await walkAuthorFeed(profile, token, apiFilter, accept, 18, 8, cursor);
    if (!page || token !== generation) return;
    if (page.matched.length) paintGallery(page.matched);
    if (!page.cursor && !page.matched.length && !$('view')?.querySelector('.media-tile')) {
      $('view')?.insertAdjacentHTML('beforeend', emptyHtml(title, 'Nothing in this tab yet.'));
    }
    armProfileWalk(token, page.cursor, page.matched.length > 0, load);
  };
  armProfileWalk(token, first.cursor, first.matched.length > 0, load);
}

async function showProfile(actor, tab, nav = 'profile') {
  const token = ++generation;
  const picked = tab === 'images' || tab === 'videos' ? tab : 'all';
  const current = tab === 'images' || tab === 'videos' ? 'media' : (PROFILE_LABELS[tab] ? tab : 'posts');
  const sameId = (left, right) => String(left || '').toLowerCase() === String(right || '').toLowerCase();
  const sameProfile = Boolean(scrollHold && shownProfile && (sameId(shownProfile.handle, actor) || sameId(shownProfile.did, actor)));
  if (!sameProfile) {
    shownProfile = null;
    profileLinkViews = [];
    profileFeatured = new Set();
    profileShelf = emptyShelf();
  }
  profileOlder = null;
  profileTab = { actor, tab: current, media: current === 'media' ? picked : 'all' };
  setChrome({ title: nav === 'articles' ? 'Articles' : 'Profile', nav, back: true });
  showSkeletons();
  try {
    const profile = await api.getProfile(actor);
    if (token !== generation) return;
    shownProfile = profile;
    loadKnownFollowers(profile, token);
    try {
      profileShelf = await api.readShelf(profile.did);
    } catch {
      profileShelf = emptyShelf();
    }
    try {
      rememberPresence(profile.did, await api.readPresence(profile.did));
    } catch {
      /* the line stays empty until a later read */
    }
    if (token !== generation) return;
    if (profile.did === myDid()) rememberMyHighlights(profileShelf);
    if (nav !== 'articles') {
      $('title').textContent = profile.displayName || profile.handle;
      document.title = `${$('title').textContent} — LibreSky`;
    }
    const action = profileAction(profile);
    const head = profileHead(profile);
    if (current === 'highlights') {
      resetPosts();
      const body = await highlightsBody(profile, token);
      if (token !== generation) return;
      finishProfile(profile, token, `${head}${body}`, action);
      return;
    }
    if (current === 'articles') {
      finishProfile(profile, token, `${head}${articlesBody(profile)}`, action);
      return;
    }
    if (current === 'reposts') {
      await showRepostTab(profile, token, head, action);
      return;
    }
    if (current === 'media') {
      await showMediaTab(profile, token, head, action, profileTab.media);
      return;
    }
    let feed;
    if (current === 'likes') feed = await api.getActorLikes(profile.handle);
    else feed = await api.getAuthorFeed(profile.handle, PROFILE_FILTERS[current][0]);
    if (token !== generation) return;
    resetPosts();
    const raw = feed.feed || [];
    const visible = current === 'likes' ? raw : ownAuthorItems(raw, profile);
    const split = current === 'posts' ? await pinnedSplit(profile, visible) : { pinned: [], feed: visible };
    if (token !== generation) return;
    const pinHtml = split.pinned.map((item) => postHtml(item, { pinned: true })).join('');
    const postsHtml = feedHtml(split.feed);
    const blank = pinHtml || postsHtml
      ? postsHtml
      : (feed.cursor ? '<p class="dim lang-wait">Loading posts…</p>' : emptyHtml('No posts', 'Nothing in this tab yet.'));
    finishProfile(profile, token, `${head}${pinHtml}${blank}`, action);
    const more = async (cursor) => {
      const page = current === 'likes'
        ? await api.getActorLikes(profile.handle, cursor)
        : await api.getAuthorFeed(profile.handle, PROFILE_FILTERS[current][0], cursor);
      if (token !== generation) return;
      const nextRaw = page.feed || [];
      const nextItems = current === 'likes' ? nextRaw : ownAuthorItems(nextRaw, profile);
      paintFeed(nextItems, { append: true });
      if (nextItems.length || !page.cursor) $('view')?.querySelector('.lang-wait')?.remove();
      if (!page.cursor && !$('view')?.querySelector('.post')) {
        $('view')?.insertAdjacentHTML('beforeend', emptyHtml('No posts', 'Nothing in this tab yet.'));
      }
      pagerFor(page.cursor, more);
    };
    pagerFor(feed.cursor, more);
  } catch (error) {
    if (!cancelled(token, error)) $('view').innerHTML = emptyHtml('Profile unavailable', error.message);
  }
}

async function showArticle(actor, rkey) {
  const token = ++generation;
  shownProfile = null;
  setChrome({ title: 'Article', nav: 'profile', back: true });
  showSkeletons();
  try {
    const profile = await api.getProfile(actor);
    if (token !== generation) return;
    const article = await api.readArticle(profile.did, rkey);
    if (token !== generation) return;
    if (!article) {
      $('view').innerHTML = emptyHtml('Article unavailable', 'This article is not on the profile.');
      return;
    }
    shownProfile = profile;
    paintVerifyChrome();
    const own = signedIn() && profile.did === myDid();
    $('title').textContent = article.title;
    document.title = `${article.title} — LibreSky`;
    $('view').innerHTML = articlePageHtml(article, { did: profile.did, actor: profile.handle, own, profile });
    document.documentElement.dataset.ready = '1';
  } catch (error) {
    if (!cancelled(token, error)) $('view').innerHTML = emptyHtml('Article unavailable', error.message);
  }
}

async function pinnedSplit(profile, items) {
  const pinned = [];
  const rest = [];
  (items || []).forEach((item) => {
    if (String(item?.reason?.$type || '').includes('reasonPin')) pinned.push(item);
    else rest.push(item);
  });
  const uri = profile?.pinnedPost?.uri;
  if (uri && !pinned.some((item) => item?.post?.uri === uri)) {
    try {
      const data = await api.getPosts([uri]);
      const post = data.posts?.[0];
      if (post?.uri && post.author) pinned.unshift({ post, reason: { $type: 'app.bsky.feed.defs#reasonPin' } });
    } catch {
      /* the profile feed still renders */
    }
  }
  const seen = new Set(pinned.map((item) => item.post?.uri).filter(Boolean));
  return { pinned, feed: rest.filter((item) => !seen.has(item.post?.uri)) };
}

function paintAttachCurrent() {
  const host = $('attach-current');
  if (!host) return;
  if (attachMode !== 'profile') {
    host.hidden = true;
    host.innerHTML = '';
    return;
  }
  host.hidden = false;
  const rows = profileLinkViews.map((view) => {
    const tab = featuredTab(view);
    const label = tab?.label || view.displayName || view.name || 'Link';
    if (!view?.uri) return '';
    return `<div class="lane-row"><span><strong>${escapeHtml(label)}</strong></span><button type="button" class="danger mini" data-act="shelf-unpin" data-uri="${escapeHtml(view.uri)}">Remove</button></div>`;
  }).join('');
  host.innerHTML = `<p class="dim">Posts, Replies, Reposts, Media, and Likes stay. Remove takes an attached link off this row.</p>${rows || '<p class="dim">Nothing attached yet.</p>'}`;
}

async function resolveFeatured(ref) {
  const uri = ref?.uri || '';
  try {
    if (uri.includes('/app.libresky.server.community/')) {
      const data = await api.communityGet(uri.split('/').pop());
      const community = data?.community;
      if (!community?.uri) return null;
      return {
        uri: community.uri,
        cid: community.cid,
        title: community.title,
        displayName: community.title,
        name: community.title,
        description: community.description,
        avatar: community.logo,
        logo: community.logo,
        members: community.members,
        $type: 'app.libresky.server.community',
      };
    }
    if (uri.includes('/app.bsky.feed.generator/')) return (await api.getFeedGenerator(uri))?.view || null;
    if (uri.includes('/app.bsky.graph.starterpack/')) return (await api.getStarterPack(uri))?.starterPack || null;
    if (uri.includes('/app.bsky.graph.list/')) return (await api.getList(uri, null, null, 1))?.list || null;
  } catch {
    return null;
  }
  return null;
}

function featuredStub(item) {
  const uri = item?.uri || '';
  const name = uri.includes('/app.libresky.server.community/')
    ? 'Community'
    : uri.includes('/app.bsky.feed.generator/')
      ? 'Feed'
      : uri.includes('/app.bsky.graph.starterpack/')
        ? 'Starter pack'
        : 'List';
  return { uri, cid: item?.cid || '', displayName: name, name };
}

async function loadProfileShelf(profile, token) {
  const did = profile?.did;
  if (!did || !$('profile-tabs')) return;
  try {
    const featured = await api.readFeatured(did).catch(() => []);
    if (token !== generation || !$('profile-tabs')) return;
    const refs = [];
    const seen = new Set();
    (featured || []).forEach((item) => {
      if (!item?.uri || seen.has(item.uri)) return;
      seen.add(item.uri);
      refs.push(item);
    });
    const resolved = await Promise.all(refs.map((item) => resolveFeatured(item)));
    if (token !== generation || !$('profile-tabs')) return;
    const ordered = refs.map((item, index) => (resolved[index]?.uri ? resolved[index] : featuredStub(item)));
    profileFeatured = new Set(ordered.map((view) => view.uri).filter(Boolean));
    profileLinkViews = ordered;
    paintProfileTabs();
    if ($('attach')?.open) paintAttachCurrent();
  } catch (error) {
    if (token === generation && $('profile-tabs')) showError(error.message || 'Could not load profile links.');
  }
}

function postsNotified(profile) {
  return profile?.viewer?.activitySubscription?.post === true;
}

function profileBell(profile) {
  if (!signedIn() || !profile?.did || profile.did === myDid()) return '';
  if (profile.viewer?.blocking) return '';
  const on = postsNotified(profile);
  const label = on ? 'Stop post notifications' : 'Notify on new posts';
  return `<button type="button" class="profile-bell${on ? ' on' : ''}" data-act="profile-posts" aria-pressed="${on ? 'true' : 'false'}" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}">${icon(on ? 'bell-check' : 'bell-plus')}</button>`;
}

function profileAction(profile) {
  const more = `<button type="button" class="profile-more" data-act="profile-menu" aria-label="Profile menu">${icon('more')}</button>`;
  if (!signedIn()) return `<span class="profile-actions"><button type="button" class="primary small" data-act="signin">Sign in</button>${more}</span>`;
  if (profile.did === myDid()) return `<span class="profile-actions">${more}</span>`;
  const following = profile.viewer?.following || '';
  const blocking = profile.viewer?.blocking || '';
  const follow = blocking
    ? `<button type="button" class="danger" data-act="block-profile" data-did="${escapeHtml(profile.did)}" data-blocking="${escapeHtml(blocking)}">Blocked</button>`
    : `<button type="button" class="follow${following ? ' on' : ''}" data-act="follow" data-did="${escapeHtml(profile.did)}" data-following="${escapeHtml(following)}">${following ? 'Following' : 'Follow'}</button>`;
  return `<span class="profile-actions">${follow}${profileBell(profile)}${more}</span>`;
}

async function togglePostNotes(profile = shownProfile) {
  if (!signedIn()) return requireSignIn();
  if (!profile?.did || profile.did === myDid()) return;
  if (profile.associated?.activitySubscription?.allowSubscriptions === 'none') {
    toast('This account turned post notifications off.');
    return;
  }
  const next = !postsNotified(profile);
  const button = document.querySelector('#profile-action [data-act="profile-posts"]');
  if (button) button.disabled = true;
  try {
    const saved = await api.putActivitySubscription(profile.did, { post: next, reply: false });
    const sub = saved?.activitySubscription || { post: next, reply: false };
    profile.viewer = { ...(profile.viewer || {}), activitySubscription: { post: sub.post === true, reply: false } };
    if (shownProfile?.did === profile.did) {
      shownProfile.viewer = profile.viewer;
      const host = $('profile-action');
      if (host) host.innerHTML = profileAction(shownProfile);
    }
    toast(profile.viewer.activitySubscription.post ? 'You will be notified of new posts' : 'Post notifications off');
  } catch (error) {
    const message = String(error?.message || '');
    if (!message || /failed to fetch|network|offline|load failed/i.test(message)) {
      toast('The server did not answer. Post notifications were not changed.');
    } else toast(message);
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

function homeListOk(list) {
  const purpose = String(list?.purpose || '');
  if (!list?.uri) return false;
  if (purpose.includes('modlist') || purpose.includes('referencelist')) return false;
  return true;
}

async function collectLaneChoices() {
  const did = myDid();
  const [prefs, listsPage] = await Promise.all([
    api.getPreferences(),
    api.getLists(did).catch(() => ({ lists: [] })),
  ]);
  const saved = api.savedFeedItems(prefs.preferences).filter((item) => item.type === 'list' || item.type === 'feed');
  const mine = new Map((listsPage.lists || []).filter(homeListOk).map((list) => [list.uri, list]));
  const savedLists = saved.filter((item) => item.type === 'list' && !mine.has(item.value)).map((item) => item.value);
  const extra = await Promise.all(savedLists.slice(0, 30).map((uri) => api.getList(uri, null, null, 1).then((found) => found.list).catch(() => null)));
  const listByUri = new Map(mine);
  extra.filter(Boolean).forEach((list) => listByUri.set(list.uri, list));
  const feedUris = [...new Set(saved.filter((item) => item.type === 'feed').map((item) => item.value))];
  const feeds = feedUris.length ? await loadGenerators(feedUris) : [];
  const feedByUri = new Map(feeds.map((feed) => [feed.uri, feed]));
  const labelOf = (type, value) => (type === 'list' ? (listByUri.get(value)?.name || 'List') : (feedByUri.get(value)?.displayName || 'Feed'));
  const showing = [];
  const seen = new Set();
  saved.filter((item) => item.pinned).forEach((item) => {
    if (seen.has(item.value)) return;
    seen.add(item.value);
    showing.push({ type: item.type, value: item.value, label: labelOf(item.type, item.value) });
  });
  const available = [];
  mine.forEach((list) => {
    if (seen.has(list.uri)) return;
    seen.add(list.uri);
    available.push({ type: 'list', value: list.uri, label: list.name || 'List', kind: 'Your list' });
  });
  saved.forEach((item) => {
    if (seen.has(item.value)) return;
    seen.add(item.value);
    available.push({
      type: item.type,
      value: item.value,
      label: labelOf(item.type, item.value),
      kind: item.type === 'list' ? 'Saved list' : 'Saved feed',
    });
  });
  return { showing, available };
}

function paintLaneEditor() {
  const body = $('lanes-body');
  if (!body || !laneDraft) return;
  const showing = laneDraft.showing;
  const preview = showing.map((item) => `<span role="tab">${escapeHtml(item.label)}</span>`).join('');
  const rows = showing.map((item, index) => {
    const up = index === 0 ? ' disabled' : '';
    const down = index === showing.length - 1 ? ' disabled' : '';
    const kind = item.type === 'list' ? 'List' : 'Saved feed';
    return `<div class="lane-row"><span><strong>${escapeHtml(item.label)}</strong><span class="handle">${kind}</span></span><span class="lane-moves"><button type="button" class="lane-move" data-act="lane-up" data-index="${index}"${up} aria-label="Move ${escapeHtml(item.label)} left">${CHEVRON_LEFT}</button><button type="button" class="lane-move" data-act="lane-down" data-index="${index}"${down} aria-label="Move ${escapeHtml(item.label)} right">${CHEVRON_RIGHT}</button><button type="button" class="danger mini" data-act="lane-remove" data-index="${index}">Remove</button></span></div>`;
  }).join('');
  const available = laneDraft.available.map((item) => `<div class="lane-row"><span><strong>${escapeHtml(item.label)}</strong><span class="handle">${escapeHtml(item.kind)}</span></span><button type="button" class="text-btn" data-act="lane-add" data-type="${escapeHtml(item.type)}" data-value="${escapeHtml(item.value)}" data-label="${escapeHtml(item.label)}">Add</button></div>`).join('');
  forgetStrips(body);
  body.innerHTML = `<div class="tab-strip lane-strip"><div class="tab-scroller" role="tablist"><span role="tab" aria-selected="true">Following</span><span role="tab">Discover</span>${preview}</div></div>
    <h3>On this row</h3>
    ${rows || '<p class="dim">Nothing extra yet. Add a list or a saved feed below.</p>'}
    <h3>Add</h3>
    ${available || '<p class="dim">No other lists or saved feeds. Create a list or save a feed, then add it here.</p>'}
    <button type="button" class="primary lanes-save" data-act="lane-save">Save</button>`;
  watchStrips(body);
}

async function openLaneEditor() {
  if (!signedIn()) return requireSignIn();
  const dialog = $('lanes');
  const body = $('lanes-body');
  if (!dialog || !body) return;
  laneDraft = null;
  body.innerHTML = '<p class="dim">Loading your lists and feeds…</p>';
  if (!dialog.open) dialog.showModal();
  try {
    laneDraft = await collectLaneChoices();
    if (!$('lanes')?.open) return;
    paintLaneEditor();
  } catch (error) {
    body.innerHTML = `<p class="dim">${escapeHtml(error.message || 'Could not load tabs.')}</p>`;
  }
}

function editLaneDraft(act, button) {
  if (!laneDraft) return;
  if (act === 'lane-add') {
    const value = button?.dataset.value || '';
    if (!value || laneDraft.showing.some((item) => item.value === value)) return;
    if (laneDraft.showing.length >= LANE_CAP) {
      toast(`Home can show ${LANE_CAP} lists and feeds besides Following and Discover.`);
      return;
    }
    const type = button.dataset.type === 'list' ? 'list' : 'feed';
    laneDraft.showing.push({ type, value, label: button.dataset.label || (type === 'list' ? 'List' : 'Feed') });
    laneDraft.available = laneDraft.available.filter((item) => item.value !== value);
    paintLaneEditor();
    queueLaneSave({ close: false, note: 'Added to Home' });
    return;
  }
  const index = Number(button?.dataset.index);
  if (!Number.isInteger(index) || !laneDraft.showing[index]) return;
  if (act === 'lane-remove') {
    const [item] = laneDraft.showing.splice(index, 1);
    if (item) laneDraft.available.push({ ...item, kind: item.type === 'list' ? 'List' : 'Saved feed' });
    paintLaneEditor();
    queueLaneSave({ close: false, note: 'Removed from Home' });
    return;
  }
  const dir = act === 'lane-up' ? -1 : 1;
  const next = index + dir;
  if (next < 0 || next >= laneDraft.showing.length) return;
  const [item] = laneDraft.showing.splice(index, 1);
  laneDraft.showing.splice(next, 0, item);
  paintLaneEditor();
}

function queueLaneSave(options) {
  const job = laneSaveChain.then(() => saveLaneDraft(options));
  laneSaveChain = job.catch(() => {});
  return job;
}

async function saveLaneDraft({ close = true, note = '' } = {}) {
  if (!laneDraft || !signedIn()) return;
  const showing = laneDraft.showing.map((item) => ({ ...item }));
  const button = close ? $('lanes-body')?.querySelector('[data-act="lane-save"]') : null;
  if (button) button.disabled = true;
  try {
    await changeFeeds((items) => {
      const wanted = new Set(showing.map((item) => item.value));
      const pinned = showing.map((item) => {
        const existing = items.find((row) => row.value === item.value);
        return {
          id: existing?.id,
          type: item.type === 'list' ? 'list' : 'feed',
          value: item.value,
          pinned: true,
        };
      });
      const rest = items.filter((row) => !wanted.has(row.value)).map((row) => ({ ...row, pinned: false }));
      return [...pinned, ...rest];
    });
    homeLanes = showing;
    homeLanesDid = myDid();
    lanesAt = Date.now();
    if (close) $('lanes')?.close();
    const said = note || (close ? 'Home tabs saved' : '');
    if (said) toast(said);
    const active = homeActive();
    if (active?.kind === 'lane' && !homeLanes.some((item) => item.value === active.value)) location.hash = '#/';
    else if (active) paintHomeChrome(active);
  } catch (error) {
    showError(error.message || 'Could not save home tabs');
    if (button?.isConnected) button.disabled = false;
  }
}

function openHomeTabMenu(anchor) {
  const active = homeActive();
  const items = [{ id: 'edit-tabs', label: 'Edit tabs' }];
  if (!active || active.kind === 'following') items.push({ id: 'home-settings', label: 'Home settings' });
  else if (active.kind === 'lane' && active.type === 'feed') items.push({ id: 'feed-settings', label: 'Feed settings' });
  else if (active.kind === 'lane' && active.type === 'list') items.push({ id: 'open-list', label: 'Open list' });
  toggleMenu(anchor, items);
}

const SEARCH_TERM_CAP = 16;

function newSearchId() {
  return Math.random().toString(36).slice(2, 10);
}

function topicLabel(id) {
  return SEARCH_TOPICS.find((item) => item.id === id)?.label || 'Topic';
}

function searchItemLabel(item) {
  if (!item) return 'Search';
  if (item.kind === 'term') return item.label || item.q || 'Search';
  if (item.kind === 'posts') return postsSpec(item.id)?.label || 'Posts';
  if (item.kind === 'link') return linkSpec(item.id)?.label || 'Link';
  return topicLabel(item.id);
}

function searchItemNote(item) {
  if (item?.kind === 'posts') return 'Posts';
  if (item?.kind === 'link') return 'Directory';
  return 'Topic';
}

function searchItemFlag(item) {
  return item?.kind === 'posts' && item.id === 'ukraine';
}

function searchItemMark(item) {
  if (searchItemFlag(item)) return uaFlag();
  if (item?.kind === 'link') return dirMark();
  return '';
}

function pinSearchDraft() {
  if (!searchDraft) return;
  const rest = searchDraft.filter((item) => !(item.kind === 'topic' && item.id === 'foryou'));
  searchDraft = [{ kind: 'topic', id: 'foryou' }, ...rest];
}

function syncSearchDraft() {
  const body = $('searches-body');
  if (!body || !searchDraft) return;
  body.querySelectorAll('[data-search-index]').forEach((row) => {
    const item = searchDraft[Number(row.dataset.searchIndex)];
    if (!item || item.kind !== 'term') return;
    const label = row.querySelector('[data-search-label]');
    const query = row.querySelector('[data-search-q]');
    if (label) item.label = label.value;
    if (query) item.q = query.value;
  });
}

function paintSearchEditor() {
  const body = $('searches-body');
  if (!body || !searchDraft) return;
  pinSearchDraft();
  const showing = searchDraft;
  const preview = showing.map((item, index) => {
    const label = searchItemLabel(item);
    const on = index === 0 ? ' aria-selected="true"' : '';
    const mark = searchItemMark(item);
    return `<span role="tab"${on}>${mark}${escapeHtml(label)}</span>`;
  }).join('');
  const rows = showing.map((item, index) => {
    if (item.kind === 'topic' && item.id === 'foryou') {
      return `<div class="lane-row" data-search-index="${index}"><span><strong>For you</strong><span class="handle">Stays on this row</span></span><span class="lane-lock">Stays</span></div>`;
    }
    const up = index <= 1 ? ' disabled' : '';
    const down = index === showing.length - 1 ? ' disabled' : '';
    const name = searchItemLabel(item);
    const moves = `<span class="lane-moves"><button type="button" class="lane-move" data-act="search-up" data-index="${index}"${up} aria-label="Move ${escapeHtml(name)} left">${CHEVRON_LEFT}</button><button type="button" class="lane-move" data-act="search-down" data-index="${index}"${down} aria-label="Move ${escapeHtml(name)} right">${CHEVRON_RIGHT}</button><button type="button" class="danger mini" data-act="search-remove" data-index="${index}">Remove</button></span>`;
    if (item.kind === 'term') {
      return `<div class="lane-row" data-search-index="${index}"><span class="search-fields"><input data-search-label maxlength="40" value="${escapeHtml(item.label || '')}" placeholder="Name" aria-label="Name"><input data-search-q maxlength="200" value="${escapeHtml(item.q || '')}" placeholder="Search term" aria-label="Search term"></span>${moves}</div>`;
    }
    const mark = searchItemMark(item);
    const title = mark ? `<span class="shelf-title">${mark}<strong>${escapeHtml(name)}</strong></span>` : `<strong>${escapeHtml(name)}</strong>`;
    return `<div class="lane-row" data-search-index="${index}"><span>${title}<span class="handle">${escapeHtml(searchItemNote(item))}</span></span>${moves}</div>`;
  }).join('');
  const haveTopics = new Set(showing.filter((item) => item.kind === 'topic').map((item) => item.id));
  const havePosts = new Set(showing.filter((item) => item.kind === 'posts').map((item) => item.id));
  const haveLinks = new Set(showing.filter((item) => item.kind === 'link').map((item) => item.id));
  const topicRows = SEARCH_TOPICS.filter((item) => item.id !== 'foryou' && !haveTopics.has(item.id)).map((item) => `<div class="lane-row"><span><strong>${escapeHtml(item.label)}</strong><span class="handle">Topic</span></span><button type="button" class="text-btn" data-act="search-topic" data-topic="${escapeHtml(item.id)}">Add</button></div>`);
  const postRows = SEARCH_POSTS.filter((item) => !havePosts.has(item.id)).map((item) => `<div class="lane-row"><span><span class="shelf-title">${item.id === 'ukraine' ? uaFlag() : ''}<strong>${escapeHtml(item.label)}</strong></span><span class="handle">Posts</span></span><button type="button" class="text-btn" data-act="search-posts" data-topic="${escapeHtml(item.id)}">Add</button></div>`);
  const linkRows = SEARCH_LINKS.filter((item) => !haveLinks.has(item.id)).map((item) => `<div class="lane-row"><span><span class="shelf-title">${dirMark()}<strong>${escapeHtml(item.label)}</strong></span><span class="handle">Directory</span></span><button type="button" class="text-btn" data-act="search-link" data-topic="${escapeHtml(item.id)}">Add</button></div>`);
  const available = [...postRows, ...topicRows, ...linkRows].join('');
  forgetStrips(body);
  body.innerHTML = `<div class="tab-strip lane-strip"><div class="tab-scroller" role="tablist">${preview}</div></div>
    <h3>On this row</h3>
    ${rows}
    <h3>Add a search</h3>
    <div class="search-add"><input id="search-add-label" maxlength="40" placeholder="Name, optional" aria-label="Name for the search"><input id="search-add-q" maxlength="200" placeholder="Search term" aria-label="Search term"><button type="button" class="primary small" data-act="search-add">Add</button></div>
    <h3>Add back</h3>
    ${available || '<p class="dim">Everything is on the row.</p>'}
    <button type="button" class="primary lanes-save" data-act="search-save">Save</button>`;
  watchStrips(body);
}

function openSearchEditor({ focusAdd = false } = {}) {
  const dialog = $('searches');
  if (!dialog) return;
  searchDraft = searchTabs().map((item) => ({ ...item }));
  paintSearchEditor();
  if (!dialog.open) dialog.showModal();
  if (focusAdd) requestAnimationFrame(() => $('search-add-q')?.focus());
}

function refreshSearchRow() {
  if (parseHash()[0] !== 'search') return;
  paintSearchTabs(parseHash()[1] || '');
}

function addSearchTerm() {
  if (!searchDraft) return;
  syncSearchDraft();
  const q = ($('search-add-q')?.value || '').trim().replace(/\s+/g, ' ');
  if (!q) {
    toast('Enter a search term.');
    $('search-add-q')?.focus();
    return;
  }
  if (searchDraft.some((item) => item.kind === 'term' && item.q.trim().toLowerCase() === q.toLowerCase())) {
    toast('That search is already on the row.');
    return;
  }
  if (searchDraft.filter((item) => item.kind === 'term').length >= SEARCH_TERM_CAP) {
    toast(`Search can keep ${SEARCH_TERM_CAP} saved terms. Remove one to add another.`);
    return;
  }
  const label = ($('search-add-label')?.value || '').trim().replace(/\s+/g, ' ') || q;
  searchDraft.push({ kind: 'term', id: newSearchId(), label: label.slice(0, 40), q: q.slice(0, 200) });
  paintSearchEditor();
  $('search-add-q')?.focus();
  queueSearchSave({ close: false, note: 'Added to Search' });
}

function editSearchDraft(act, button) {
  if (!searchDraft) return;
  syncSearchDraft();
  pinSearchDraft();
  if (act === 'search-topic' || act === 'search-posts' || act === 'search-link') {
    const kind = act === 'search-posts' ? 'posts' : act === 'search-link' ? 'link' : 'topic';
    const id = button?.dataset.topic || '';
    const known = kind === 'posts' ? SEARCH_POSTS : kind === 'link' ? SEARCH_LINKS : SEARCH_TOPICS;
    if (!known.some((item) => item.id === id) || (kind === 'topic' && id === 'foryou')) return;
    if (searchDraft.some((item) => item.kind === kind && item.id === id)) return;
    searchDraft.push({ kind, id });
    paintSearchEditor();
    queueSearchSave({ close: false, note: 'Added to Search' });
    return;
  }
  const index = Number(button?.dataset.index);
  if (!Number.isInteger(index) || !searchDraft[index]) return;
  if (act === 'search-remove') {
    const item = searchDraft[index];
    if (item.kind === 'topic' && item.id === 'foryou') return;
    searchDraft.splice(index, 1);
    paintSearchEditor();
    queueSearchSave({ close: false, note: 'Removed from Search' });
    return;
  }
  const dir = act === 'search-up' ? -1 : 1;
  const next = index + dir;
  if (index <= 0 || next <= 0 || next >= searchDraft.length) return;
  const [item] = searchDraft.splice(index, 1);
  searchDraft.splice(next, 0, item);
  paintSearchEditor();
}

function queueSearchSave(options) {
  const job = searchSaveChain.then(() => saveSearchDraft(options));
  searchSaveChain = job.catch(() => {});
  return job;
}

async function saveSearchDraft({ close = true, note = '' } = {}) {
  if (!searchDraft) return;
  syncSearchDraft();
  pinSearchDraft();
  if (searchDraft.some((item) => item.kind === 'term' && !String(item.q || '').trim())) {
    toast('A saved search needs a term.');
    return;
  }
  const before = searchDraft.filter((item) => item.kind === 'term' && String(item.q || '').trim()).length;
  const button = close ? $('searches-body')?.querySelector('[data-act="search-save"]') : null;
  if (button) button.disabled = true;
  try {
    const saved = saveSearchTabs(searchDraft);
    searchDraft = saved.map((item) => ({ ...item }));
    const after = saved.filter((item) => item.kind === 'term').length;
    if (close) $('searches')?.close();
    const said = after < before ? 'Two searches used the same term. One was kept.' : note;
    if (said) toast(said);
    if ($('searches')?.open) paintSearchEditor();
    refreshSearchRow();
  } catch (error) {
    showError(error.message || 'Could not save search tabs');
    if (button?.isConnected) button.disabled = false;
  }
}

function currentSearchQuery() {
  if (parseHash()[0] !== 'search') return '';
  return String(parseHash()[1] || '').trim().replace(/\s+/g, ' ');
}

function saveCurrentSearch() {
  const q = currentSearchQuery();
  if (!q) {
    openSearchEditor({ focusAdd: true });
    return;
  }
  const tabs = searchTabs().map((item) => ({ ...item }));
  if (tabs.some((item) => item.kind === 'term' && item.q.toLowerCase() === q.toLowerCase())) {
    toast('Already on your search row');
    return;
  }
  if (tabs.filter((item) => item.kind === 'term').length >= SEARCH_TERM_CAP) {
    toast(`Search can keep ${SEARCH_TERM_CAP} saved terms. Remove one to add another.`);
    openSearchEditor();
    return;
  }
  tabs.push({ kind: 'term', id: newSearchId(), label: q.slice(0, 40), q: q.slice(0, 200) });
  saveSearchTabs(tabs);
  toast('Saved to Search');
  refreshSearchRow();
}

function forgetCurrentSearch() {
  const q = currentSearchQuery().toLowerCase();
  if (!q) return;
  saveSearchTabs(searchTabs().filter((item) => !(item.kind === 'term' && item.q.toLowerCase() === q)));
  toast('Removed from Search');
  refreshSearchRow();
}

function openSearchMenu(anchor) {
  const query = currentSearchQuery();
  const saved = query && searchTabs().some((item) => item.kind === 'term' && item.q.toLowerCase() === query.toLowerCase());
  const items = [
    { id: 'edit-searches', label: 'Edit tabs' },
    { id: 'search-add-open', label: 'Add a search' },
  ];
  if (query) items.push({ id: saved ? 'search-forget' : 'search-save', label: saved ? 'Remove this search' : 'Save this search' });
  toggleMenu(anchor, items);
}

function profileLink(profile) {
  const id = profile?.handle || profile?.did || '';
  const link = new URL(location.href);
  link.hash = `#/profile/${encodeURIComponent(id)}`;
  return link.href;
}

function openProfileMenu(anchor) {
  const profile = shownProfile;
  if (!profile) return;
  const mine = signedIn() && profile.did === myDid();
  const blocking = profile.viewer?.blocking || '';
  const items = [];
  if (mine) {
    items.push({ id: 'edit-profile', label: 'Edit profile' });
    items.push({ id: 'go-live', label: 'Go live' });
    if (liveStatusActive(profile.status)) items.push({ id: 'end-live', label: 'End live' });
    items.push({ id: 'new-article', label: 'New article' });
    items.push({ id: 'edit-links', label: 'Edit links' });
  }
  if (!mine && signedIn() && !blocking) {
    items.push({ id: 'message-profile', label: 'Message' });
    items.push({ id: 'profile-voice', label: 'Voice call', icon: 'phone' });
    items.push({ id: 'profile-video', label: 'Video call', icon: 'video' });
    items.push({ id: 'profile-mute', label: profile.viewer?.muted ? 'Unmute' : 'Mute' });
    items.push({
      id: 'profile-posts',
      label: postsNotified(profile) ? 'Stop post notifications' : 'Notify on new posts',
      icon: postsNotified(profile) ? 'bell-check' : 'bell-plus',
    });
  }
  if (!mine && signedIn()) {
    items.push({ id: 'profile-block', label: blocking ? 'Unblock' : 'Block', danger: !blocking });
    items.push({ id: 'profile-report', label: 'Report' });
  }
  items.push({ id: 'profile-copy', label: 'Copy link' });
  items.push({ id: 'profile-share', label: 'Share' });
  toggleMenu(anchor, items);
}

async function shareProfile(profile) {
  const url = profileLink(profile);
  const title = profile?.displayName || profile?.handle || 'Profile';
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return;
    } catch (error) {
      if (error?.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast('Link copied');
  } catch {
    toast(url);
  }
}

async function showPeople(actor, kind) {
  const token = ++generation;
  setChrome({ title: kind === 'followers' ? 'Followers' : 'Following', nav: 'profile', back: true });
  showSkeletons();
  try {
    const data = kind === 'followers' ? await api.getFollowers(actor) : await api.getFollows(actor);
    if (token !== generation) return;
    const list = data.followers || data.follows || [];
    $('view').innerHTML = list.map(actorHtml).join('') || emptyHtml('Nobody here', 'This list is empty.');
  } catch (error) {
    if (!cancelled(token, error)) $('view').innerHTML = emptyHtml('Could not load this list', error.message);
  }
}

async function showThread(actor, rkey) {
  const token = ++generation;
  setChrome({ title: 'Post', nav: 'home', back: true });
  showSkeletons();
  try {
    const did = actor.startsWith('did:') ? actor : await api.resolveHandle(actor);
    const data = await api.getPostThread(`at://${did}/app.bsky.feed.post/${rkey}`);
    if (token !== generation) return;
    const thread = data.thread;
    if (!thread?.post) {
      $('view').innerHTML = emptyHtml('Post unavailable', 'This post could not be loaded.');
      return;
    }
    const ancestors = threadList(thread);
    resetPosts();
    const above = ancestors.map((node, index) => (node.missing
      ? '<div class="missing">Post unavailable</div>'
      : postHtml(node, { connected: true, feed: true }))).join('');
    const replies = sortThreadReplies(thread.replies || [], threadPrefs(), myDid()).map((node) => (node.post ? postHtml(node) : '<div class="missing">Reply unavailable</div>')).join('');
    const replyBox = signedIn()
      ? `<button type="button" class="prompt" data-act="thread-reply" data-uri="${escapeHtml(thread.post.uri)}"><span>Write a reply</span></button>`
      : '<button type="button" class="prompt" data-act="signin"><span>Sign in to reply</span></button>';
    const order = '<div class="toolbar"><button type="button" class="text-btn" data-act="thread-settings">Thread order</button></div>';
    $('view').innerHTML = order + above + postHtml({ post: thread.post, reply: thread.parent ? { parent: thread.parent.post ? { author: thread.parent.post.author } : null } : null }) + replyBox + replies;
    remember();
    showPresence($('view'));
    document.documentElement.dataset.ready = '1';
  } catch (error) {
    if (!cancelled(token, error)) $('view').innerHTML = emptyHtml('Could not open this post', error.message);
  }
}

function accountListHtml() {
  const current = myDid();
  const list = listAccounts();
  if (!list.length) return '<p class="dim">No saved accounts on this browser yet.</p>';
  return list.map((entry) => {
    const name = entry.displayName || entry.handle || 'Account';
    const handle = entry.handle ? `@${entry.handle}` : entry.did;
    const kind = entry.kind === 'password' ? 'App password' : 'Bluesky login';
    const on = entry.did === current;
    const initial = (name.trim().charAt(0) || 'L').toUpperCase();
    const photo = entry.avatar ? `<img src="${escapeHtml(entry.avatar)}" alt="">` : '';
    const removeLabel = on ? 'Sign out' : 'Remove';
    return `<div class="account-line"><button type="button" class="account-switch${on ? ' on' : ''}" data-act="switch-account" data-did="${escapeHtml(entry.did)}"><span class="avatar" data-initial="${escapeHtml(initial)}">${photo}</span><span><strong class="name"><span class="name-text">${escapeHtml(name)}</span>${marksHtml(entry)}</strong><span class="handle">${escapeHtml(handle)} · ${kind}${on ? ' · Current' : ''}</span></span></button><button type="button" class="text-btn mini" data-act="remove-account" data-did="${escapeHtml(entry.did)}">${removeLabel}</button></div>`;
  }).join('');
}

const aiDrafts = new Map();
let aiThread = [];
let aiSeq = 0;
let aiPending = '';
let aiPendingNote = 'Page';
let aiComposerText = '';

function aiKeyHelp(provider) {
  const item = providerById(provider);
  if (item.local) return 'Local uses a server on this computer. Find local looks for one and lists its models. The address stays in this browser. A key is optional.';
  if (item.id === 'custom') {
    return 'Other accounts need an https address that accepts OpenAI chat completions.';
  }
  if (!item.keyUrl) return '';
  const link = `<a href="${escapeHtml(item.keyUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.keyLabel || item.keyUrl)}</a>`;
  if (item.keyOptional) return `${escapeHtml(item.label)} answers without a key. A key from ${link} raises the limit.`;
  return `Get a ${escapeHtml(item.label)} key from ${link}.`;
}

function remoteLabel(item, remotes) {
  const name = providerById(item.provider).label;
  const twins = remotes.filter((other) => other.provider === item.provider).length > 1;
  return twins ? `${name} · ${item.model}` : name;
}

function aiPickButtons() {
  const source = aiSource();
  const remotes = listRemoteAi();
  const activeId = loadAi()?.id || '';
  const local = loadLocalAi();
  const localName = local?.model ? `Local · ${local.runtime || localRuntimeName(local.base, local.api)}` : 'Local';
  const buttons = [
    `<button type="button" data-ai-pick="free" aria-pressed="${source === 'free' ? 'true' : 'false'}">Free</button>`,
    ...remotes.map((item) => {
      const on = source === 'account' && item.id === activeId;
      return `<button type="button" data-ai-pick="remote" data-ai-id="${escapeHtml(item.id)}" aria-pressed="${on ? 'true' : 'false'}">${escapeHtml(remoteLabel(item, remotes))}</button>`;
    }),
    `<button type="button" data-ai-pick="local" aria-pressed="${source === 'local' ? 'true' : 'false'}">${escapeHtml(localName)}</button>`,
  ];
  return `<div class="segmented wrap ai-picks" role="group" aria-label="Which AI answers">${buttons.join('')}</div>`;
}

function remoteListHtml() {
  const remotes = listRemoteAi();
  const activeId = loadAi()?.id || '';
  const source = aiSource();
  if (!remotes.length) return '<p class="dim">No remote AI is saved yet. Add one below, then pick it here or on AI Assist.</p>';
  return remotes.map((item) => {
    const on = source === 'account' && item.id === activeId;
    return `<div class="person ai-remote"><span class="person-link"><strong>${escapeHtml(providerById(item.provider).label)}</strong><span class="handle">${escapeHtml(item.model)}</span></span><button type="button" class="text-btn mini" data-ai-use="${escapeHtml(item.id)}" aria-pressed="${on ? 'true' : 'false'}">${on ? 'In use' : 'Use'}</button><button type="button" class="danger mini" data-ai-drop="${escapeHtml(item.id)}">Remove</button></div>`;
  }).join('');
}

function aiAccountFormHtml() {
  const saved = loadAi();
  const provider = saved?.provider && saved.provider !== 'local' ? saved.provider : 'grok';
  const known = providerById(provider);
  const model = saved?.model || known.model || '';
  const showBase = provider === 'custom';
  const options = cloudProviders().map((item) => `<option value="${item.id}"${item.id === provider ? ' selected' : ''}>${escapeHtml(item.label)}</option>`).join('');
  const keyHint = saved?.apiKey
    ? 'Saved on your Bluesky account. Type a new key to replace it.'
    : 'Paste the key from that account';
  const count = listRemoteAi().length;
  const status = count
    ? `${count} remote ${count === 1 ? 'AI is' : 'AIs are'} saved on this Bluesky account.`
    : `${AI_NAME} uses a free public model until you add a key.`;
  const directory = cloudProviders().map((item) => {
    if (!item.keyUrl) return '';
    const extra = item.keyOptional ? ' · works without a key' : '';
    return `<li><a href="${escapeHtml(item.keyUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.label)}</a>${extra}</li>`;
  }).join('');
  return `<form id="ai-form" class="ai-form" autocomplete="off">
      <label>Provider
        <select id="ai-provider">${options}</select>
      </label>
      <label>Model
        <input id="ai-model" value="${escapeHtml(model)}" data-auto="${!saved || model === known.model ? '1' : '0'}" maxlength="120" spellcheck="false" autocapitalize="off" autocomplete="off">
      </label>
      <label id="ai-base-label"${showBase ? '' : ' hidden'}>API address
        <input id="ai-base" value="${escapeHtml(showBase ? (saved?.base || '') : '')}" maxlength="200" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="https://">
      </label>
      <label id="ai-key-label"><span id="ai-key-name">API key</span>
        <input id="ai-key" type="text" name="provider-secret" maxlength="2000" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other" placeholder="${escapeHtml(keyHint)}">
      </label>
      <p class="dim" id="ai-key-help">${aiKeyHelp(provider)}</p>
      <div class="toolbar">
        <button class="primary small" type="submit">Add</button>
        <button type="button" class="text-btn" id="ai-check" data-act="ai-check">Check</button>
      </div>
      <p class="dim" id="ai-status">${escapeHtml(status)}</p>
    </form>
    <ul class="ai-key-list dim">${directory}</ul>`;
}

function aiLocalFormHtml() {
  const saved = loadLocalAi();
  const known = providerById('local');
  const model = saved?.model || '';
  const baseValue = saved?.base || known.base || 'http://127.0.0.1:11434/v1';
  const status = saved
    ? `${saved.runtime || localRuntimeName(saved.base, saved.api)} is on this computer${saved.model ? ` · ${saved.model}` : ''}.`
    : 'No local model is saved in this browser yet. Find local lists what is running on this computer.';
  const remove = saved ? '<button type="button" class="danger" id="ai-local-clear" data-act="ai-local-clear">Remove</button>' : '';
  return `<form id="ai-local-form" class="ai-form" autocomplete="off">
      <div id="ai-model-picks" class="ai-models"></div>
      <label>API address
        <input id="ai-local-base" value="${escapeHtml(baseValue)}" maxlength="200" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="http://127.0.0.1:11434/v1">
      </label>
      <label>Model
        <input id="ai-local-model" list="ai-model-list" value="${escapeHtml(model)}" maxlength="120" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Pick a model above, or type one">
        <datalist id="ai-model-list"></datalist>
      </label>
      <label>API key, optional
        <input id="ai-local-key" type="text" name="local-secret" maxlength="2000" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other" placeholder="Optional">
      </label>
      <p class="dim">Local AI stays in this browser. It is not written on your Bluesky account, because it only works on this machine.</p>
      <p class="dim" id="ai-local"></p>
      <div class="toolbar">
        <button class="primary small" type="submit">Save</button>
        <button type="button" class="text-btn" id="ai-find" data-act="ai-find">Find local</button>
        <button type="button" class="text-btn" id="ai-local-check" data-act="ai-local-check">Check</button>
        ${remove}
      </div>
      <p class="dim" id="ai-local-status">${escapeHtml(status)}</p>
    </form>`;
}

function aiSettingsHtml() {
  return `<p class="dim">${AI_NAME} answers in <a class="text-link" href="#/ai">AI Assist</a> and as a check on a post. Ask with @ai or @si. Each remote AI follows this login. Local AI stays in this browser, on this computer. Free is a public model.</p>
    <h3>Use</h3>${aiPickButtons()}
    <h3>Remote AI</h3>
    <p class="dim">Add more than one. A saved key is stored on your Bluesky account, in the private preferences that follow this login. It is not written on the public profile. Pick one here, or from the button under the box in AI Assist.</p>
    ${remoteListHtml()}
    ${aiAccountFormHtml()}
    <h3>Local AI</h3>
    ${aiLocalFormHtml()}`;
}

function readAiForm() {
  const saved = loadAi();
  const typed = $('ai-key')?.value || '';
  return prepareAi({
    provider: $('ai-provider')?.value || 'grok',
    model: $('ai-model')?.value || '',
    base: $('ai-base')?.value || '',
    apiKey: typed.trim() || saved?.apiKey || '',
  });
}

function readLocalForm(found = null) {
  const saved = loadLocalAi();
  const typed = $('ai-local-key')?.value || '';
  const model = $('ai-local-model')?.value.trim() || found?.models?.[0] || saved?.model || '';
  const base = $('ai-local-base')?.value || found?.base || saved?.base || '';
  const hit = found || localHits.find((item) => String(item.base || '').replace(/\/+$/, '') === String(base).trim().replace(/\/+$/, ''));
  return prepareAi({
    provider: 'local',
    model,
    base,
    apiKey: typed.trim() || saved?.apiKey || '',
    api: hit?.api || saved?.api || '',
    runtime: hit?.runtime || saved?.runtime || '',
  });
}

let localFindSeq = 0;
let localScanSeq = 0;
let localScanState = 'idle';
let localHits = [];

function syncAiFields() {
  const select = $('ai-provider');
  const model = $('ai-model');
  if (!select || !model) return;
  const item = providerById(select.value);
  const baseLabel = $('ai-base-label');
  const showBase = item.id === 'custom';
  if (baseLabel) baseLabel.hidden = !showBase;
  const help = $('ai-key-help');
  if (help) help.innerHTML = aiKeyHelp(select.value);
  const key = $('ai-key');
  if (key && !key.value) {
    const savedKey = loadAi()?.apiKey;
    key.placeholder = savedKey ? 'Saved on your Bluesky account. Type a new key to replace it.' : 'Paste the key from that account';
  }
  const current = model.value.trim();
  const known = cloudProviders().some((provider) => provider.model && provider.model === current);
  if (model.dataset.auto === '1' || !current || known) {
    model.value = item.model || '';
    model.dataset.auto = '1';
  }
}

function paintLocalModels(foundList) {
  const found = (Array.isArray(foundList) ? foundList : (foundList ? [foundList] : [])).filter((hit) => hit?.models?.length);
  const saved = loadLocalAi();
  const picks = $('ai-model-picks');
  if (picks) {
    picks.innerHTML = found.map((hit) => {
      const title = `${hit.runtime || localRuntimeName(hit.base, hit.api)} · ${hit.models.length} ${hit.models.length === 1 ? 'model' : 'models'}`;
      const chips = hit.models.map((name) => {
        const on = aiSource() === 'local' && saved?.model === name && String(saved?.base || '').replace(/\/+$/, '') === String(hit.base || '').replace(/\/+$/, '');
        return `<button type="button" class="chip" data-ai-model="${escapeHtml(name)}" data-ai-base="${escapeHtml(hit.base || '')}" data-ai-api="${escapeHtml(hit.api || '')}" data-ai-runtime="${escapeHtml(hit.runtime || '')}" aria-pressed="${on ? 'true' : 'false'}">${escapeHtml(name)}</button>`;
      }).join('');
      return `<p class="dim">${escapeHtml(title)}</p><div class="chips">${chips}</div>`;
    }).join('');
  }
  const list = $('ai-model-list');
  if (list) {
    const names = [];
    found.forEach((hit) => hit.models.forEach((name) => { if (!names.includes(name)) names.push(name); }));
    list.innerHTML = names.map((name) => `<option value="${escapeHtml(name)}"></option>`).join('');
  }
  const first = found[0];
  const model = $('ai-local-model');
  if (model && first?.models?.length && !model.value.trim()) model.value = first.models[0];
  const base = $('ai-local-base');
  if (base && first?.base) {
    const current = base.value.trim().replace(/\/+$/, '');
    const defaults = new Set(['', 'http://127.0.0.1:11434/v1', 'http://localhost:11434/v1', 'http://127.0.0.1:47320/v1']);
    if (!current || defaults.has(current)) base.value = first.base;
  }
}

function localMissText() {
  const httpsPage = typeof location !== 'undefined' && location.protocol === 'https:' && !onDesktopApp();
  if (httpsPage) {
    return 'No local server answered. Start Ollama or another local server, allow local network access if Chrome asks, then press Find local. The desktop app can reach a server on this computer directly.';
  }
  return 'No local server answered. Start Ollama, LM Studio, or similar, then press Find local.';
}

async function findLocalAi({ replaceBase = false, silent = false } = {}) {
  const seq = ++localFindSeq;
  const button = $('ai-find');
  const line = $('ai-local');
  if (!line && !$('ai-local-form')) return null;
  if (button) button.disabled = true;
  if (line) {
    line.hidden = false;
    line.textContent = 'Looking on this computer…';
  }
  const typed = String($('ai-local-base')?.value || '').trim().replace(/\/+$/, '');
  try {
    const servers = await detectLocalServers(replaceBase ? typed : '');
    if (seq !== localFindSeq || !$('ai-local-form')?.isConnected) return null;
    const found = servers.filter((hit) => hit?.models?.length);
    if (!found.length) {
      localHits = [];
      if (line) line.textContent = localMissText();
      return null;
    }
    const typedHit = typed ? found.find((hit) => String(hit.base || '').replace(/\/+$/, '') === typed) : null;
    const shown = !replaceBase && typed && !typedHit ? found : (typedHit ? [typedHit, ...found.filter((hit) => hit !== typedHit)] : found);
    localHits = shown;
    paintLocalModels(shown);
    const names = [...new Set(shown.flatMap((hit) => hit.models))];
    const runtimes = [...new Set(shown.map((hit) => hit.runtime || localRuntimeName(hit.base, hit.api)))];
    if (line) {
      const missed = typed && !typedHit ? ` No answer at ${typed}.` : '';
      line.textContent = `${runtimes.join(' and ')} on this computer. ${names.length} ${names.length === 1 ? 'model' : 'models'}. Pick one.${missed}`;
    }
    const saved = loadLocalAi();
    if (!saved && (replaceBase || aiSource() === 'local') && shown[0]?.models[0]) {
      try {
        const hit = shown[0];
        const modelName = $('ai-local-model')?.value.trim() || hit.models[0];
        saveLocalAi({ provider: 'local', model: modelName, base: hit.base, api: hit.api || '', runtime: hit.runtime || '' });
        setAiSource('local');
        paintLocalModels(shown);
        const status = $('ai-local-status');
        if (status) status.textContent = `${hit.runtime || 'Local AI'} is on this computer · ${modelName}.`;
        document.querySelectorAll('[data-ai-pick]').forEach((button) => {
          button.setAttribute('aria-pressed', button.dataset.aiPick === 'local' ? 'true' : 'false');
        });
        const choice = document.querySelector('[data-ai-pick="local"]');
        if (choice) choice.textContent = `Local · ${hit.runtime || 'Local'}`;
        if (!silent) toast(`${hit.runtime || 'Local AI'} · ${modelName}`);
      } catch {
        /* the model buttons still choose one */
      }
    }
    return shown[0];
  } catch (error) {
    if (seq === localFindSeq && line?.isConnected) line.textContent = error.message || 'Could not look for a local server.';
    return null;
  } finally {
    if (seq === localFindSeq && button?.isConnected) button.disabled = false;
  }
}

function refreshAiSettingsView() {
  const page = parseHash()[0];
  const tune = $('tune');
  const tuning = Boolean(tune?.open && tune.dataset.kind === 'ai');
  if (page === 'settings') showSettings();
  else if (page === 'ai') showAi();
  if (tuning) openTune('ai');
}

async function saveAiForm(event) {
  event.preventDefault();
  const button = event.target?.querySelector?.('button[type="submit"]');
  if (button) button.disabled = true;
  try {
    await commitAiAccount(readAiForm());
    setAiSource('account');
    toast('Added that remote AI');
    refreshAiSettingsView();
  } catch (error) {
    showError(error.message || 'Could not save the key on your Bluesky account.');
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

async function saveLocalForm(event) {
  event.preventDefault();
  const button = event.target?.querySelector?.('button[type="submit"]');
  if (button) button.disabled = true;
  try {
    let found = null;
    try { readLocalForm(); } catch {
      found = await findLocalAi({ replaceBase: true, silent: true });
    }
    saveLocalAi(readLocalForm(found));
    setAiSource('local');
    toast('Local AI saved in this browser');
    refreshAiSettingsView();
  } catch (error) {
    showError(error.message || 'Could not save local AI.');
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

async function checkAiAccount() {
  const button = $('ai-check');
  let account;
  try { account = readAiForm(); } catch { account = resolveAi(null); }
  if (button) button.disabled = true;
  try {
    await askAi(account, [
      { role: 'system', content: AI_SYSTEM },
      { role: 'user', content: 'Reply with ok.' },
    ], AbortSignal.timeout ? AbortSignal.timeout(AI_TIMEOUT_MS) : undefined, 'Settings');
    const line = `${AI_NAME} replied.`;
    const status = $('ai-status');
    if (status?.isConnected) status.textContent = line;
    toast(line);
  } catch (error) {
    const message = error?.message || 'The account did not answer.';
    const status = $('ai-status');
    if (status?.isConnected) status.textContent = message;
    toast(message);
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

async function checkAiLocal() {
  const button = $('ai-local-check');
  if (button) button.disabled = true;
  try {
    let account;
    try { account = readLocalForm(); } catch {
      const found = await findLocalAi({ replaceBase: true, silent: true });
      if (!found) throw new Error('No local server answered.');
      account = readLocalForm(found);
    }
    await askAi(account, [
      { role: 'system', content: AI_SYSTEM },
      { role: 'user', content: 'Reply with ok.' },
    ], AbortSignal.timeout ? AbortSignal.timeout(AI_TIMEOUT_MS) : undefined, 'Local');
    const line = 'Local AI replied.';
    const status = $('ai-local-status');
    if (status?.isConnected) status.textContent = line;
    toast(line);
  } catch (error) {
    const message = error?.message || 'The local server did not answer.';
    const status = $('ai-local-status');
    if (status?.isConnected) status.textContent = message;
    toast(message);
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

function soundRow(key, label, sounds) {
  const on = Boolean(sounds[key]);
  const volume = sounds.volume?.[key] ?? 70;
  return `<div class="sound-row"><span>${label}</span><label class="vol"><span class="dim">Volume</span> <b>${volume}%</b><input type="range" min="0" max="100" step="1" value="${volume}" data-volume="${key}" aria-label="${escapeHtml(label)} volume"></label><button type="button" data-sound="${key}" aria-pressed="${on ? 'true' : 'false'}">${on ? 'On' : 'Off'}</button></div>`;
}

function switchRow(name, label, on, hint = '') {
  return `<label class="switch-row"><span><strong>${escapeHtml(label)}</strong>${hint ? `<span class="dim">${escapeHtml(hint)}</span>` : ''}</span><input type="checkbox" data-pref="${escapeHtml(name)}" ${on ? 'checked' : ''}></label>`;
}

function feedSettingsBody(feedId, { heading = true, title = 'Home' } = {}) {
  const prefs = feedView(feedId);
  const prefix = feedId === 'home' ? 'home' : 'feed';
  const head = heading ? `<h2>${escapeHtml(title)}</h2>` : '';
  const note = feedId === 'home'
    ? 'Page scoped. Saved as Bluesky home preferences, so the official app can use the same choices.'
    : 'Page scoped. Saved as this feed’s Bluesky preferences.';
  return `${head}<p class="dim">${note}</p>
    ${switchRow(`${prefix}.showReplies`, 'Show replies', !prefs.hideReplies, 'Off hides every reply.')}
    ${switchRow(`${prefix}.showOutside`, 'Replies outside people you follow', !prefs.hideRepliesByUnfollowed, 'Off keeps a reply when you follow the person being replied to.')}
    ${switchRow(`${prefix}.showReposts`, 'Show reposts', !prefs.hideReposts)}
    ${switchRow(`${prefix}.showQuotes`, 'Show quote posts', !prefs.hideQuotePosts)}
    ${detailControl('feed')}`;
}

function detailControl(kind) {
  const prefs = detailPrefs();
  const notes = kind === 'notes';
  const current = notes ? prefs.notes : prefs.feed;
  const rows = notes
    ? [['brief', 'Brief'], ['actions', 'Actions'], ['full', 'Full']]
    : [['brief', 'Brief'], ['posts', 'Posts'], ['full', 'Full']];
  const hint = notes
    ? 'Saved with LibreSky. Actions is the default, so a reply, mention, or quote has Reply, Repost, and Like. Full adds pictures and video. Brief is the short line.'
    : 'Saved with LibreSky. Posts is the default and shows the post being answered. Full adds its pictures and video. Brief is only the name.';
  return `<p class="dim">${hint}</p><div class="segmented" role="group" aria-label="Detail">${rows.map(([id, label]) => `<button type="button" data-detail="${kind}" data-level="${id}" aria-pressed="${current === id ? 'true' : 'false'}">${label}</button>`).join('')}</div>`;
}

function homeSettingsHtml() {
  return feedSettingsBody('home');
}

function threadSettingsHtml({ heading = true } = {}) {
  const prefs = threadPrefs();
  const sorts = [['oldest', 'Oldest'], ['newest', 'Newest'], ['most-likes', 'Most likes']];
  if (!sorts.some(([id]) => id === prefs.sort)) sorts.push([prefs.sort, prefs.sort === 'hotness' ? 'Hot' : 'Random']);
  const head = heading ? '<h2>Threads</h2>' : '';
  return `${head}<p class="dim">Page scoped. Saved as Bluesky thread preferences. The official app uses this reply order.</p>
    <div class="segmented">${sorts.map(([id, label]) => `<button type="button" data-thread-sort="${id}" aria-pressed="${prefs.sort === id ? 'true' : 'false'}">${label}</button>`).join('')}</div>
    ${switchRow('thread.followed', 'Prioritize people you follow', prefs.prioritizeFollowedUsers)}`;
}

function searchSettingsHtml({ heading = true } = {}) {
  const prefs = searchPrefs();
  const head = heading ? '<h2>Search</h2>' : '';
  return `${head}<p class="dim">Page scoped. Search stores these on your account with AT Protocol, in app.libresky.settings. Bluesky has no shared search-settings record.</p>
    <div class="segmented"><button type="button" data-sort="latest" aria-pressed="${prefs.sort !== 'top'}">Latest</button><button type="button" data-sort="top" aria-pressed="${prefs.sort === 'top'}">Top</button></div>
    ${switchRow('search.following', 'People you follow', prefs.following)}
    ${switchRow('search.hideReplies', 'Hide replies', prefs.hideReplies)}
    ${switchRow('search.languagesOnly', 'Only content languages', prefs.languagesOnly)}
    ${switchRow('search.hideSensitive', 'Hide sensitive content', prefs.hideSensitive)}`;
}

function voiceOptions(selected) {
  const voices = window.speechSynthesis?.getVoices?.() || [];
  const rows = [`<option value="">Device default</option>`];
  voices.forEach((voice) => {
    const value = voice.voiceURI || voice.name;
    rows.push(`<option value="${escapeHtml(value)}"${value === selected ? ' selected' : ''}>${escapeHtml(voice.name)} · ${escapeHtml(voice.lang)}</option>`);
  });
  if (selected && !voices.some((voice) => (voice.voiceURI || voice.name) === selected)) {
    rows.push(`<option value="${escapeHtml(selected)}" selected>${escapeHtml(selected)}</option>`);
  }
  return rows.join('');
}

function voiceSettingsHtml() {
  const prefs = voicePrefs();
  const ready = typeof window.speechSynthesis?.speak === 'function';
  if (!ready) return '<h2>Read aloud</h2><p class="dim">This browser cannot read posts aloud.</p>';
  return `<h2>Read aloud</h2>
    <p class="dim">The speaker on a post reads the text and the image description. Voice, speed, and volume are saved on your account.</p>
    <label class="voice-label">Voice <select id="voice-pick">${voiceOptions(prefs.voiceURI)}</select></label>
    <label class="vol voice-vol"><span>Volume</span> <b>${prefs.volume}%</b><input id="voice-volume" type="range" min="0" max="100" step="1" value="${prefs.volume}" aria-label="Read aloud volume"></label>
    <label class="vol voice-vol"><span>Speed</span> <b>${prefs.rate}%</b><input id="voice-rate" type="range" min="50" max="200" step="5" value="${prefs.rate}" aria-label="Read aloud speed"></label>
    <button type="button" class="text-btn" data-act="voice-sample">Play a sample</button>`;
}

function profileSettingsHtml() {
  const edit = signedIn()
    ? '<button type="button" class="primary small" data-act="edit-profile">Edit profile</button>'
    : '<button type="button" class="primary small" data-act="signin">Sign in</button>';
  return `<h2>Profile</h2>
    <p class="dim">Your name, bio, avatar, banner, and pinned post are stored on the Bluesky profile record. Other Bluesky apps read that same record. Feeds, lists, and starter packs you pin on your profile are stored on it too.</p>
    ${edit}`;
}

let tuneFeed = 'home';

function onPanelClick(event) {
  const chatChoice = event.target.closest('[data-chat-allow]')?.dataset.chatAllow;
  if (chatChoice) {
    chooseChatAllow(chatChoice);
    return true;
  }
  const modelPick = event.target.closest('[data-ai-model]');
  if (modelPick?.dataset.aiModel) {
    event.preventDefault();
    try {
      saveLocalAi({
        provider: 'local',
        model: modelPick.dataset.aiModel,
        base: modelPick.dataset.aiBase || '',
        api: modelPick.dataset.aiApi || '',
        runtime: modelPick.dataset.aiRuntime || '',
      });
      setAiSource('local');
      toast(`${modelPick.dataset.aiRuntime || 'Local AI'} · ${modelPick.dataset.aiModel}`);
      refreshAiSettingsView();
    } catch (error) {
      showError(error.message || 'Could not use that model.');
    }
    return true;
  }
  const remoteUse = event.target.closest('[data-ai-use]')?.dataset.aiUse;
  if (remoteUse) {
    event.preventDefault();
    if (setActiveRemote(remoteUse)) setAiSource('account');
    refreshAiSettingsView();
    return true;
  }
  const remoteDrop = event.target.closest('[data-ai-drop]')?.dataset.aiDrop;
  if (remoteDrop) {
    event.preventDefault();
    removeRemoteAi(remoteDrop);
    if (!loadAi() && aiSource() === 'account') setAiSource('free');
    toast('Removed that remote AI');
    refreshAiSettingsView();
    return true;
  }
  const pick = event.target.closest('[data-ai-pick]')?.dataset.aiPick;
  if (pick === 'free' || pick === 'local' || pick === 'remote') {
    event.preventDefault();
    if (pick === 'remote') {
      const id = event.target.closest('[data-ai-pick]')?.dataset.aiId || '';
      if (id && setActiveRemote(id)) setAiSource('account');
    } else if (pick === 'local') {
      setAiSource('local');
      const hasModel = Boolean(loadLocalAi()?.model) || localHits.some((hit) => hit?.models?.length);
      if (!hasModel && localScanState === 'done') {
        toast('No local model yet. Add one here.');
        openAiSettings();
        return true;
      }
    } else setAiSource(pick);
    refreshAiSettingsView();
    return true;
  }
  const callChoice = event.target.closest('[data-call-allow]')?.dataset.callAllow;
  if (callChoice) {
    chooseCallAllow(callChoice);
    return true;
  }
  const noteWho = event.target.closest('[data-note-who]');
  if (noteWho?.dataset.noteWho && noteWho.dataset.include) {
    event.preventDefault();
    setNoteInclude(noteWho.dataset.noteWho, noteWho.dataset.include);
    return true;
  }
  const threadSort = event.target.closest('[data-thread-sort]')?.dataset.threadSort;
  if (threadSort) {
    chooseThreadSort(threadSort);
    return true;
  }
  const sort = event.target.closest('[data-sort]')?.dataset.sort;
  if (sort === 'latest' || sort === 'top') {
    chooseSearchSort(sort);
    return true;
  }
  const detail = event.target.closest('[data-detail]');
  if (detail?.dataset.detail && detail.dataset.level) {
    event.preventDefault();
    chooseDetail(detail.dataset.detail, detail.dataset.level);
    return true;
  }
  return false;
}

function messagesPageHtml() {
  const controls = signedIn()
    ? `<div class="segmented wrap" id="chat-allow">${allowButtons('chat', 'all')}</div>`
    : '<p class="dim">Sign in to choose who can message you.</p>';
  return `<p class="dim">Page scoped. Everyone lets other people reach you as a request until you accept or delete it. People you follow skips the request and comes straight in. No one blocks new chats. This is your Bluesky chat setting, so the official app uses it too.</p>${controls}`;
}

function callsPageHtml() {
  const controls = signedIn()
    ? `<div class="segmented wrap" id="call-allow">${allowButtons('call', callAllow())}</div>`
    : '<p class="dim">Sign in to choose who can call you.</p>';
  return `<p class="dim">Page scoped. Everyone rings for a new call, and you accept or decline it here. People you follow rings only for them. No one blocks new calls. This choice is saved with your LibreSky settings.</p>${controls}`;
}

function notificationPageHtml() {
  return `${detailControl('notes')}
    <p class="dim">Page scoped. These settings are stored with Bluesky, so the official app uses them too. On this page is what shows in Notifications. Phone alert is the official app’s alert. People you follow is applied by Bluesky.</p>
    ${followNotifyPanel()}
    <div id="note-prefs"><p class="dim">Loading notification settings…</p></div>`;
}

function accountPageHtml() {
  const edit = signedIn()
    ? '<button type="button" class="primary small" data-act="edit-profile">Edit profile</button>'
    : '<button type="button" class="primary small" data-act="signin">Sign in</button>';
  return `<p class="dim">Page scoped. Your name, bio, avatar, banner, and pinned post are stored on the Bluesky profile record. Other Bluesky apps read that same record.</p>${edit}`;
}

function listPageHtml(uri) {
  const open = parseHash()[0] === 'list' || !uri
    ? ''
    : `<p><a class="text-link" href="#/list/${encodeURIComponent(uri)}">Open this list</a></p>`;
  return `<p class="dim">Page scoped. This list is on your Bluesky account.</p>${open}`;
}

function openTune(kind, feedId) {
  const dialog = $('tune');
  const title = $('tune-title');
  const body = $('tune-body');
  if (!dialog || !body || !title) return;
  dialog.dataset.kind = kind || 'home';
  if (kind === 'search') {
    title.textContent = 'Search';
    body.innerHTML = searchSettingsHtml({ heading: false });
  } else if (kind === 'thread') {
    title.textContent = 'Thread';
    body.innerHTML = threadSettingsHtml({ heading: false });
  } else if (kind === 'feed') {
    tuneFeed = feedId || 'home';
    title.textContent = 'Feed';
    body.innerHTML = feedSettingsBody(tuneFeed, { heading: false, title: 'Feed' });
  } else if (kind === 'notifications') {
    title.textContent = 'Notifications';
    body.innerHTML = notificationPageHtml();
    loadNotificationPrefs();
  } else if (kind === 'messages') {
    title.textContent = 'Messages';
    body.innerHTML = messagesPageHtml();
    loadChatAllow();
  } else if (kind === 'calls') {
    title.textContent = 'Calls';
    body.innerHTML = callsPageHtml();
  } else if (kind === 'ai') {
    title.textContent = 'AI Assist';
    body.innerHTML = aiSettingsHtml();
    if ($('ai-local-form')) findLocalAi({ silent: true });
  } else if (kind === 'account') {
    title.textContent = 'Account';
    body.innerHTML = accountPageHtml();
  } else if (kind === 'profile') {
    title.textContent = 'Profile';
    body.innerHTML = '<p class="dim">Page scoped. This profile belongs to someone else. Your name, bio, and picture are on your own profile.</p>';
  } else if (kind === 'people') {
    title.textContent = 'People';
    body.innerHTML = '<p class="dim">Page scoped. This is the list of people on this profile.</p>';
  } else if (kind === 'list') {
    title.textContent = 'List';
    body.innerHTML = listPageHtml(feedId || '');
  } else if (kind === 'settings') {
    title.textContent = 'Settings';
    body.innerHTML = '<p class="dim">Page scoped. Pick a section on this page. Chat, Calls, Notifications, AI Assist, Home, Search, a thread, and your profile keep their settings on that page.</p>';
  } else if (kind === 'page') {
    const names = {
      bookmarks: 'Bookmarks',
      feeds: 'Feeds',
      lists: 'Lists',
      communities: 'Communities',
      community: 'Community',
      packs: 'Starter packs',
      downloads: 'Downloads',
      support: verifyStatus().label,
      ukraine: 'Ukraine',
      likes: 'Likes',
      reposts: 'Reposts and quotes',
    };
    const name = names[parseHash()[0]] || $('title')?.textContent || 'This page';
    title.textContent = name;
    body.innerHTML = `<p class="dim">Page scoped. ${escapeHtml(name)} has no extra settings.</p>`;
  } else {
    tuneFeed = 'home';
    title.textContent = 'Home';
    body.innerHTML = feedSettingsBody('home', { heading: false });
  }
  if (!dialog.open) dialog.showModal();
}

function chooseSearchSort(sort) {
  if (sort !== 'latest' && sort !== 'top') return;
  searchSort = sort;
  saveSearchPrefs({ sort });
  document.querySelectorAll('[data-sort]').forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.sort === sort ? 'true' : 'false');
  });
  const query = $('search-q')?.value.trim() || (parseHash()[0] === 'search' ? (parseHash()[1] || '') : '');
  if (parseHash()[0] === 'search' && query) showSearch(query, { focus: false });
}

function chooseDetail(kind, level) {
  const notes = kind === 'notes';
  const allowed = notes ? new Set(['brief', 'actions', 'full']) : new Set(['brief', 'posts', 'full']);
  if ((kind !== 'feed' && !notes) || !allowed.has(level)) return;
  saveDetailPrefs(notes ? { notes: level } : { feed: level });
  document.querySelectorAll(`[data-detail="${kind}"]`).forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.level === level ? 'true' : 'false');
  });
  const page = parseHash()[0];
  if (notes) {
    if (page === 'notifications') route();
    return;
  }
  if (!page || page === 'discover' || page === 'feed' || page === 'profile' || page === 'search' || page === 'bookmarks') route();
}

function chooseThreadSort(sort) {
  const allowed = new Set(['oldest', 'newest', 'most-likes', 'random', 'hotness']);
  if (!allowed.has(sort)) return;
  saveThreadPrefs({ sort });
  document.querySelectorAll('[data-thread-sort]').forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.threadSort === sort ? 'true' : 'false');
  });
  if (parseHash()[2] === 'post') route();
}

function onPrefToggle(name, checked) {
  if (name === 'home.showReplies' || name === 'feed.showReplies') {
    saveFeedView(name.startsWith('feed.') ? tuneFeed : 'home', { hideReplies: !checked });
  } else if (name === 'home.showOutside' || name === 'feed.showOutside') {
    saveFeedView(name.startsWith('feed.') ? tuneFeed : 'home', { hideRepliesByUnfollowed: !checked });
  } else if (name === 'home.showReposts' || name === 'feed.showReposts') {
    saveFeedView(name.startsWith('feed.') ? tuneFeed : 'home', { hideReposts: !checked });
  } else if (name === 'home.showQuotes' || name === 'feed.showQuotes') {
    saveFeedView(name.startsWith('feed.') ? tuneFeed : 'home', { hideQuotePosts: !checked });
  } else if (name === 'thread.followed') {
    saveThreadPrefs({ prioritizeFollowedUsers: checked });
    if (parseHash()[2] === 'post') route();
    return;
  } else if (name === 'search.following' || name === 'search.hideReplies' || name === 'search.languagesOnly' || name === 'search.hideSensitive') {
    saveSearchPrefs({ [name.slice('search.'.length)]: checked });
    const query = parseHash()[0] === 'search' ? (parseHash()[1] || '') : '';
    if (query) showSearch(query, { focus: false });
    return;
  } else if (name === 'a11y.reader') {
    applyA11y(saveA11yPrefs({ reader: checked }));
    return;
  } else if (name === 'translate.on') {
    saveTranslationPrefs({ on: checked });
    syncClientPrefs();
    return;
  } else if (name.startsWith('note.')) {
    const [, key, field] = name.split('.');
    saveNoteField(key, field, checked);
    return;
  } else if (name === 'follow.notify') {
    saveFollowDeskPrefs({ notify: checked });
    refreshBadge();
    if (parseHash()[0] === 'notifications') showNotifications(parseHash()[1] || '');
    return;
  } else if (name === 'follow.auto' || name === 'follow.skipSpam') {
    const key = name === 'follow.auto' ? 'auto' : 'skipSpam';
    saveFollowDeskPrefs({ [key]: checked });
    paintFollowBack();
    if (name === 'follow.auto' && checked) runFollowBack(false);
    return;
  } else return;
  const feedId = name.startsWith('feed.') ? tuneFeed : 'home';
  if (feedId === 'home' && !parseHash()[0]) route();
  else if (feedId !== 'home' && parseHash()[0] === 'feed' && parseHash()[1] === feedId) route();
}

let speakingUri = '';

function stopSpeech() {
  window.speechSynthesis?.cancel();
  speakingUri = '';
  paintSpeaking();
}

function paintSpeaking() {
  document.querySelectorAll('[data-act="speak"]').forEach((button) => {
    const uri = button.closest('.post')?.dataset.uri || '';
    const on = Boolean(uri && uri === speakingUri);
    button.classList.toggle('on', on);
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

function chosenVoice() {
  const prefs = voicePrefs();
  const voices = window.speechSynthesis?.getVoices?.() || [];
  return voices.find((voice) => (voice.voiceURI || voice.name) === prefs.voiceURI) || null;
}

function speakAloud(text, uri = '') {
  const synth = window.speechSynthesis;
  if (!synth?.speak) {
    toast('This browser cannot read aloud.');
    return;
  }
  const prefs = voicePrefs();
  if (prefs.volume <= 0) {
    toast('Read-aloud volume is off. Change it in Settings.');
    return;
  }
  const clean = String(text || '').trim();
  if (!clean) {
    toast('Nothing to read.');
    return;
  }
  synth.cancel();
  const utter = new SpeechSynthesisUtterance(clean);
  utter.volume = Math.max(0, Math.min(1, prefs.volume / 100));
  utter.rate = Math.max(0.5, Math.min(2, prefs.rate / 100));
  const voice = chosenVoice();
  if (voice) utter.voice = voice;
  speakingUri = uri;
  paintSpeaking();
  utter.onend = () => {
    if (speakingUri === uri) speakingUri = '';
    paintSpeaking();
  };
  utter.onerror = () => {
    speakingUri = '';
    paintSpeaking();
  };
  synth.speak(utter);
}

function speakPost(found) {
  const uri = found?.post?.uri || '';
  if (uri && speakingUri === uri) {
    stopSpeech();
    return;
  }
  speakAloud(speechText(found?.post), uri);
}

function fillVoiceSelect() {
  const select = $('voice-pick');
  if (!select) return;
  const current = select.value || voicePrefs().voiceURI;
  select.innerHTML = voiceOptions(current);
}

const SETTINGS_TABS = [
  ['you', 'You'],
  ['notifications', 'Notifications'],
  ['follows', 'Follows'],
  ['safety', 'Safety'],
  ['display', 'Display'],
  ['feeds', 'Feeds'],
  ['languages', 'Languages'],
  ['sound', 'Sound'],
  ['ai', 'AI'],
];
let settingsTab = 'you';

function settingsHash(id) {
  return id && id !== 'you' ? `#/settings/${id}` : '#/settings';
}

function settingsTabFromHash() {
  const [page, tab] = parseHash();
  if (page === 'settings' && SETTINGS_TABS.some(([id]) => id === tab)) return tab;
  return 'you';
}

function syncSettingsHash(id) {
  const hash = settingsHash(id);
  const here = location.hash || '#/';
  if (here !== hash) history.replaceState(null, '', `${location.pathname}${location.search}${hash}`);
  if (navStack.length && String(navStack[navStack.length - 1] || '').startsWith('#/settings')) {
    navStack[navStack.length - 1] = hash;
  }
}

function openSettings(tab) {
  const id = SETTINGS_TABS.some(([item]) => item === tab) ? tab : 'you';
  const hash = settingsHash(id);
  settingsTab = id;
  const here = location.hash || '#/';
  if (here === hash) {
    if (document.querySelector(`[data-settings-panel="${id}"]`)) selectSettingsTab(id);
    else showSettings();
    return;
  }
  location.hash = hash;
}

function openSettingsForPage() {
  const [page] = parseHash();
  if (page === 'notifications') return openSettings('notifications');
  if (page === 'ai') return openSettings('ai');
  return openSettings('you');
}

function settingsPanel(id, body) {
  const on = settingsTab === id;
  return `<div class="settings-panel" role="tabpanel" id="settings-${id}" data-settings-panel="${id}" aria-labelledby="settings-tab-${id}"${on ? '' : ' hidden'}>${body}</div>`;
}

function displaySettingsHtml() {
  const theme = THEMES.includes(document.documentElement.dataset.theme) ? document.documentElement.dataset.theme : 'dark';
  const access = a11yPrefs();
  const themes = [
    ['light', 'Light'],
    ['dark', 'Dark'],
    ['contrast-light', 'High contrast light'],
    ['contrast-dark', 'High contrast dark'],
  ];
  return `<h2>Appearance</h2>
    <p class="dim">High contrast uses stronger borders and colors that stay readable. The choice is saved on your account.</p>
    <div class="segmented wrap" role="group" aria-label="Theme">
      ${themes.map(([id, label]) => `<button type="button" data-theme-set="${id}" aria-pressed="${theme === id}">${label}</button>`).join('')}
    </div>
    <h2>Post text</h2>
    <p class="dim">Makes posts, quotes, chats, and the post box larger. 100% is the normal size.</p>
    <label class="vol voice-vol"><span>Size</span> <b id="post-scale-label">${access.scale}%</b><input id="post-scale" type="range" min="100" max="200" step="25" value="${access.scale}" aria-label="Post text size"></label>
    <h2>Screen reader</h2>
    <p class="dim">A screen reader can read posts either way. This adds strong focus rings, underlines links, and shows the names of the post buttons.</p>
    ${switchRow('a11y.reader', 'Screen reader layout', access.reader, 'Focus rings, link underlines, and button names.')}
    <h2>Keyboard</h2>
    <ul class="keys">
      <li><kbd>n</kbd> New post</li><li><kbd>Shift</kbd> <kbd>Enter</kbd> Send while writing a post or chat. From the timeline, a new post</li><li><kbd>Tab</kbd> Complete a word, @name, or #tag</li><li><kbd>j</kbd> <kbd>k</kbd> Next and previous post</li>
      <li><kbd>Shift</kbd> <kbd>↑</kbd> Top of the page</li>
      <li><kbd>a</kbd> Read the selected post aloud</li>
      <li><kbd>l</kbd> Like</li><li><kbd>r</kbd> Reply</li><li><kbd>t</kbd> Repost</li>
      <li><kbd>b</kbd> Bookmark</li><li><kbd>s</kbd> Share</li><li><kbd>Enter</kbd> Open post</li><li><kbd>/</kbd> Search</li>
      <li><kbd>Escape</kbd> In a post: continue, save as draft, or discard</li>
    </ul>`;
}

function showSettings() {
  generation += 1;
  const token = generation;
  settingsTab = settingsTabFromHash();
  setChrome({ title: 'Settings', nav: 'settings', back: true });
  const words = mutedWords();
  const sounds = soundPrefs();
  const tabs = SETTINGS_TABS.map(([id, label]) => `<button type="button" role="tab" id="settings-tab-${id}" data-settings-tab="${id}" aria-selected="${settingsTab === id ? 'true' : 'false'}" aria-controls="settings-${id}" tabindex="${settingsTab === id ? '0' : '-1'}">${label}</button>`).join('');
  $('view').innerHTML = `<section class="settings">
    <div class="settings-tabs" role="tablist" aria-label="Settings">${tabs}</div>
    ${settingsPanel('you', `<h2>Accounts</h2>
    <p class="dim">Switch accounts without dropping the others. This browser keeps up to 8. A second Bluesky login on this browser stays in this list.</p>
    <div id="account-list">${accountListHtml()}</div>
    <div class="toolbar">
      <button type="button" class="primary small" data-act="add-account">Add account</button>
      ${signedIn() ? '<button type="button" class="danger" data-act="signout">Sign out</button>' : '<button type="button" class="primary small" data-act="signin">Sign in</button>'}
    </div>
    <h2>App passwords</h2>
    <p class="dim">Use app passwords to sign in to other Bluesky clients without giving full access to your account or password. The list shows each name. The password itself is shown once, when you add it.</p>
    <div id="app-pass-unlock" hidden>
      <p class="dim" id="app-pass-unlock-note"></p>
      <form id="app-pass-unlock-form" class="mute-form">
        <input id="app-pass-secret" type="password" autocomplete="current-password" placeholder="Account password" aria-label="Account password">
        <input id="app-pass-code" inputmode="numeric" autocomplete="one-time-code" placeholder="Sign-in code" aria-label="Sign-in code" hidden>
        <button class="primary small" type="submit">Continue</button>
      </form>
    </div>
    <div id="app-pass-tools" hidden>
      <div class="toolbar">
        <button type="button" class="primary small" data-act="add-app-password">Add App Password</button>
      </div>
      <form id="app-pass-form" class="mute-form" hidden>
        <p class="dim">Enter a unique name, or leave this blank to use the suggested one.</p>
        <input id="app-pass-name" maxlength="64" autocomplete="off" aria-label="App password name">
        <p id="app-pass-error" class="form-error" hidden></p>
        <label class="check-row"><input id="app-pass-privileged" type="checkbox"> Allow access to your direct messages</label>
        <button class="primary small" type="submit">Next</button>
      </form>
    </div>
    <div id="app-pass-reveal" hidden></div>
    <div id="app-pass-list" class="directory"><p class="dim">Loading app passwords…</p></div>
    <h2>Messages and calls</h2>
    <p class="dim">Everyone lets other people reach you as a request until you accept or delete it. People you follow skips the request and comes straight in. No one blocks new chats and new calls. A call rings on Calls, where you can accept or decline it, and it does not show up as a chat. The chat choice is your Bluesky chat setting, so the official app uses it too. The call choice is saved with your LibreSky settings.</p>
    ${signedIn() ? `<h3>Who can message you</h3><div class="segmented wrap" id="chat-allow">${allowButtons('chat', 'all')}</div><h3>Who can call you</h3><div class="segmented wrap" id="call-allow">${allowButtons('call', callAllow())}</div>` : '<p class="dim">Sign in to choose who can message or call you.</p>'}
    ${profileSettingsHtml()}`)}
    ${settingsPanel('notifications', notificationSettingsHtml())}
    ${settingsPanel('follows', followCleanupPanel())}
    ${settingsPanel('safety', `<h2>Muted accounts</h2>
    <div id="muted-accounts" class="directory"><p class="dim">Loading muted accounts…</p></div>
    <h2>Blocked accounts</h2>
    <div id="blocked-accounts" class="directory"><p class="dim">Loading blocked accounts…</p></div>
    <h2>Muted words</h2>
    <p class="dim">Posts containing these words are collapsed in your feeds. Signed in, they are saved as Bluesky muted words, so the official app hides them too.</p>
    <form id="mute-form" class="mute-form"><input id="mute-input" placeholder="Add a word" maxlength="40"><button class="primary small" type="submit">Add</button></form>
    <div class="chips">${words.map((word) => `<button type="button" class="chip" data-unmute="${escapeHtml(word)}" aria-label="Remove ${escapeHtml(word)}"><span>${escapeHtml(word)}</span><span class="chip-x" aria-hidden="true">×</span></button>`).join('')}</div>`)}
    ${settingsPanel('display', displaySettingsHtml())}
    ${settingsPanel('feeds', `${homeSettingsHtml()}${threadSettingsHtml()}${searchSettingsHtml()}`)}
    ${settingsPanel('languages', `<h2>Languages</h2>
    <p class="dim">Discover shows posts written in the content languages you turn on. Turn them all off to see every language. Post languages are saved on the posts you write, up to three. Tab finishes a word, an @name, or a #tag while you type. Bluesky has no shared language preference, so these are saved on your account as LibreSky settings and kept in this browser too.</p>
    <input id="lang-find" class="lang-find" placeholder="Find a language" autocomplete="off">
    <h3>Content</h3>
    <div class="lang-grid" id="content-langs">${languageButtons('content', languagePrefs().content)}</div>
    <h3>Posts</h3>
    <div class="lang-grid" id="post-langs">${languageButtons('posts', languagePrefs().posts)}</div>
    <h3>Translation</h3>
    <p class="dim">Off until you turn it on. Translate then sits in the menu on a post. Show original puts the post back. A live title and description on that post are translated with it. The choice is saved on your account as LibreSky settings and kept in this browser too.</p>
    ${switchRow('translate.on', 'Translate posts', translationPrefs().on, 'Posts are translated into the language you pick below.')}
    <h3>Translate into</h3>
    <div class="lang-grid" id="translate-langs">${languageButtons('translate', [translationPrefs().lang])}</div>`)}
    ${settingsPanel('sound', `<h2>Sounds</h2>
    <p class="dim">Each notice has its own volume. Incoming calls use the chat sound. New posts on Home start off. The browser may stay quiet until you click the page. Signed-in choices are saved on your account.</p>
    <div class="sound-list">
      ${soundRow('chat', 'New chat messages', sounds)}
      ${soundRow('notifications', 'New notifications', sounds)}
      ${soundRow('posts', 'New posts on Home', sounds)}
    </div>
    ${voiceSettingsHtml()}`)}
    ${settingsPanel('ai', `<h2>AI</h2>${aiSettingsHtml()}`)}
  </section>`;
  loadSettingsLists(token);
  loadChatAllow(token);
  fillVoiceSelect();
  if (settingsTab === 'follows') loadFollowCleanup(token);
  if (settingsTab === 'notifications') loadNotificationPrefs();
  if ($('ai-local-form')) findLocalAi({ silent: true });
  document.getElementById(`settings-tab-${settingsTab}`)?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
}

function selectSettingsTab(id) {
  if (!SETTINGS_TABS.some(([tab]) => tab === id)) return;
  settingsTab = id;
  syncSettingsHash(id);
  document.querySelectorAll('[data-settings-tab]').forEach((button) => {
    const on = button.dataset.settingsTab === id;
    button.setAttribute('aria-selected', on ? 'true' : 'false');
    button.tabIndex = on ? 0 : -1;
    if (on) button.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  });
  document.querySelectorAll('[data-settings-panel]').forEach((panel) => {
    panel.hidden = panel.dataset.settingsPanel !== id;
  });
  if (id === 'follows') loadFollowCleanup();
  if (id === 'notifications') loadNotificationPrefs();
}

const CLEANUP_UNFOLLOW_CAP = 30;
const CLEANUP_REPLY_PAGES = 40;
const CLEANUP_REPLY_YEAR = 366 * 24 * 60 * 60 * 1000;

function blankFollowCleanup(did = '') {
  return {
    did,
    people: [],
    replyAt: new Map(),
    scan: 'idle',
    scanNote: '',
    scanCursor: '',
    postsSeen: 0,
    dates: 'idle',
    filters: { popularity: 'any', mutual: 'any', reply: 'any', spam: 'any', recent: 'any', sort: 'name', q: '' },
    selected: new Set(),
    undo: readFollowUndo(did),
    shown: 200,
    busy: false,
    loading: false,
    followsLoaded: false,
    moreFollows: false,
    loadError: '',
  };
}

let followCleanup = blankFollowCleanup();
let cleanupLoadId = 0;
let cleanupScanId = 0;
let cleanupDateId = 0;
const followBack = { busy: false, note: '' };
let followBackRun = 0;

function readFollowUndo(did) {
  if (!did) return [];
  try {
    const data = JSON.parse(sessionStorage.getItem('libresky.followUndo') || 'null');
    if (data?.did !== did || !Array.isArray(data.people)) return [];
    return data.people.filter((person) => person?.did).slice(0, 80);
  } catch {
    return [];
  }
}

function writeFollowUndo(did, people) {
  followCleanup.undo = (people || []).slice(0, 80);
  try {
    if (!did || !followCleanup.undo.length) sessionStorage.removeItem('libresky.followUndo');
    else sessionStorage.setItem('libresky.followUndo', JSON.stringify({ did, people: followCleanup.undo }));
  } catch { /* this tab can still undo from memory */ }
}

function optionalCount(value, prev) {
  if (value == null || value === '') return prev ?? null;
  const num = Number(value);
  return Number.isFinite(num) ? num : (prev ?? null);
}

function personFromActor(actor, prev) {
  const created = Date.parse(actor?.createdAt || '');
  return {
    did: actor.did,
    handle: actor.handle || prev?.handle || '',
    displayName: actor.displayName || prev?.displayName || '',
    description: typeof actor.description === 'string' ? actor.description : (prev?.description || ''),
    avatar: actor.avatar || prev?.avatar || '',
    followers: Number(actor.followersCount ?? prev?.followers) || 0,
    follows: optionalCount(actor.followsCount, prev?.follows),
    posts: optionalCount(actor.postsCount, prev?.posts),
    createdAt: Number.isFinite(created) ? created : (prev?.createdAt || 0),
    followedAt: prev?.followedAt || 0,
    mutual: Boolean(actor.viewer?.followedBy || prev?.mutual),
    followingUri: actor.viewer?.following || prev?.followingUri || '',
    replyAt: followCleanup.replyAt.get(actor.did) || prev?.replyAt || 0,
  };
}

function followBackStatusText() {
  if (!signedIn()) return 'Sign in to follow people back.';
  const prefs = followDeskPrefs();
  const owner = myDid();
  const today = followBackToday(owner);
  const held = followHoldSet(owner).size;
  const skip = prefs.skipSpam ? 'Accounts that look like spam are skipped.' : 'Accounts that look like spam are included.';
  const heldNote = held ? ` ${fullCount(held)} unfollowed ${held === 1 ? 'account is' : 'accounts are'} held, so auto follow back leaves them.` : '';
  const extra = followBack.note ? ` ${followBack.note}` : '';
  const mode = prefs.auto ? 'on' : 'off';
  return `Auto follow back is ${mode}. Today ${fullCount(today)} of ${fullCount(prefs.cap)}. ${skip}${heldNote}${extra}`;
}

function paintFollowBack() {
  const status = $('followback-status');
  if (status) status.textContent = followBackStatusText();
  const now = $('followback-now');
  const release = $('followback-release');
  const held = signedIn() ? followHoldSet(myDid()).size : 0;
  if (now) now.disabled = followBack.busy || !signedIn();
  if (release) {
    release.disabled = followBack.busy || !held;
    release.textContent = held ? `Release ${fullCount(held)} held` : 'Release held';
  }
  document.querySelectorAll('[data-follow-cap]').forEach((button) => {
    button.disabled = followBack.busy;
  });
}

function followBackPanel() {
  const prefs = followDeskPrefs();
  const caps = [20, 40, 100].map((cap) => `<button type="button" data-follow-cap="${cap}" aria-pressed="${prefs.cap === cap ? 'true' : 'false'}">${cap} a day</button>`).join('');
  return `<h2>Follow back</h2>
    <p class="dim">While LibreSky is open, this follows people who follow you. It skips anyone you unfollow here until you release them. A long run pauses if Bluesky asks for a break, and the daily count resets at midnight on this computer.</p>
    ${switchRow('follow.auto', 'Auto follow back', prefs.auto, 'Runs when you are signed in and this tab is open.')}
    ${switchRow('follow.skipSpam', 'Skip likely spam', prefs.skipSpam, 'New empty accounts, random handles, and follow-for-follow pitches stay unfollowed.')}
    <h3>Pace</h3>
    <div class="segmented wrap" role="group" aria-label="Follow back pace">${caps}</div>
    <p id="followback-status" class="dim">${escapeHtml(followBackStatusText())}</p>
    <div class="toolbar">
      <button type="button" class="primary small" id="followback-now" data-act="followback-now">Follow back now</button>
      <button type="button" class="text-btn" id="followback-release" data-act="followback-release">Release held</button>
    </div>`;
}

function followNotifyPanel() {
  const on = followDeskPrefs().notify !== false;
  return `<h2>When someone follows you</h2>
    ${switchRow('follow.notify', 'Notify me when someone follows me', on, 'Off keeps a new follow off the bell and the sound. The notifications page still lists them.')}`;
}

function followCleanupPanel() {
  const filters = followCleanup.filters;
  const choice = (key, options) => options.map(([id, label]) => `<button type="button" data-cleanup="${key}" data-value="${id}" aria-pressed="${filters[key] === id ? 'true' : 'false'}">${label}</button>`).join('');
  const note = signedIn() ? 'Loading people you follow…' : 'Sign in to load people you follow.';
  return `${followNotifyPanel()}
    ${followBackPanel()}
    <h2>Clean up follows</h2>
    <p class="dim">Find accounts you followed without looking, especially empty ones and ones that do not follow you back. Each row says why it looks off. Unfollow keeps them off auto follow back until you release them, and Follow them again puts the last batch back.</p>
    <h3>Looks like</h3>
    <div class="segmented wrap" role="group" aria-label="Looks like">${choice('spam', [['any', 'Anyone'], ['likely', 'Likely spam'], ['bare', 'Bare account'], ['accident', 'Followed by accident']])}</div>
    <h3>You followed them</h3>
    <div class="segmented wrap" role="group" aria-label="You followed them">${choice('recent', [['any', 'Any time'], ['7', 'Past 7 days'], ['30', 'Past 30 days']])}</div>
    <h3>Followers</h3>
    <div class="segmented wrap" role="group" aria-label="Followers">${choice('popularity', [['any', 'Any'], ['under-100', 'Under 100'], ['under-1k', 'Under 1,000'], ['under-10k', 'Under 10,000'], ['over-10k', '10,000 or more']])}</div>
    <h3>Follows you back</h3>
    <div class="segmented wrap" role="group" aria-label="Follows you back">${choice('mutual', [['any', 'Anyone'], ['yes', 'Follows you'], ['no', 'Does not follow you']])}</div>
    <h3>Your last reply</h3>
    <div class="segmented wrap" role="group" aria-label="Your last reply">${choice('reply', [['any', 'Any time'], ['none', 'No reply found'], ['30', 'Not in 30 days'], ['90', 'Not in 90 days'], ['365', 'Not in a year']])}</div>
    <h3>Sort</h3>
    <div class="segmented wrap" role="group" aria-label="Sort">${choice('sort', [['name', 'Name'], ['spam', 'Most likely spam'], ['recent', 'Followed recently'], ['followers', 'Fewest followers'], ['followers-desc', 'Most followers'], ['reply', 'Oldest reply']])}</div>
    <input id="cleanup-find" class="lang-find" placeholder="Name or handle" aria-label="Find a person you follow" maxlength="80" autocomplete="off" value="${escapeHtml(filters.q)}">
    <p id="cleanup-status" class="dim">${note}</p>
    <div class="toolbar">
      <button type="button" class="text-btn" data-act="cleanup-select">Select matches</button>
      <button type="button" class="text-btn" data-act="cleanup-select-spam">Select likely spam</button>
      <button type="button" class="text-btn" data-act="cleanup-clear">Clear</button>
      <button type="button" class="text-btn" id="cleanup-undo" data-act="cleanup-undo" hidden>Follow them again</button>
      <button type="button" class="danger" id="cleanup-spam" data-act="cleanup-spam">Unfollow likely spam</button>
      <button type="button" class="danger" id="cleanup-unfollow" data-act="cleanup-unfollow" disabled>Unfollow selected</button>
    </div>
    <div id="cleanup-list" class="directory"></div>`;
}

function cleanupName(a, b) {
  const left = a.displayName || a.handle || '';
  const right = b.displayName || b.handle || '';
  return left.localeCompare(right, undefined, { sensitivity: 'base' });
}

function cleanupMatches() {
  const now = Date.now();
  const filters = {
    ...followCleanup.filters,
    replyReady: followCleanup.scan === 'done' || followCleanup.scan === 'capped',
    datesReady: followCleanup.dates === 'done' || followCleanup.dates === 'error',
  };
  const list = followCleanup.people.filter((person) => followCleanupMatch(person, filters, now));
  const sort = filters.sort;
  list.sort((a, b) => {
    if (sort === 'followers') return a.followers - b.followers || cleanupName(a, b);
    if (sort === 'followers-desc') return b.followers - a.followers || cleanupName(a, b);
    if (sort === 'reply') return (a.replyAt || 0) - (b.replyAt || 0) || cleanupName(a, b);
    if (sort === 'recent') return (b.followedAt || 0) - (a.followedAt || 0) || cleanupName(a, b);
    if (sort === 'spam') return followSpam(b, now).score - followSpam(a, now).score || cleanupName(a, b);
    return cleanupName(a, b);
  });
  return list;
}

function cleanupPicked(matches) {
  return matches.filter((person) => followCleanup.selected.has(person.did) && person.followingUri);
}

function cleanupReplyLabel(person) {
  if (person.replyAt) return `You replied ${timeAgo(new Date(person.replyAt).toISOString())}`;
  if (followCleanup.scan === 'done' || followCleanup.scan === 'capped') return 'No reply in checked posts';
  if (followCleanup.scan === 'error') return 'Last reply unavailable';
  return 'Last reply still loading';
}

function cleanupStatusText(matches) {
  if (!signedIn()) return 'Sign in to load people you follow.';
  if (!followCleanup.people.length && followCleanup.loading) return 'Loading people you follow…';
  if (!followCleanup.people.length) return followCleanup.loadError || 'You do not follow anyone yet.';
  const matchCount = matches.length;
  const picked = matches.filter((person) => followCleanup.selected.has(person.did)).length;
  const matchLabel = `${fullCount(matchCount)} ${matchCount === 1 ? 'match' : 'matches'}`;
  const totalLabel = `${fullCount(followCleanup.people.length)} following${followCleanup.moreFollows ? ' loaded' : ''}`;
  const selectedLabel = picked ? ` · ${fullCount(picked)} selected` : '';
  const loading = followCleanup.loading ? ' Loading the rest…' : '';
  const note = followCleanup.scanNote ? ` ${followCleanup.scanNote}` : '';
  const dates = followCleanup.dates === 'running' ? ' Checking when you followed them…' : '';
  const extra = followCleanup.loadError ? ` ${followCleanup.loadError}` : '';
  return `${matchLabel} · ${totalLabel}${selectedLabel}.${loading}${dates}${note}${extra}`;
}

function cleanupEmptyHtml() {
  if (!signedIn()) return '<p class="dim">Sign in to load people you follow.</p>';
  if (followCleanup.loading && !followCleanup.people.length) return '<p class="dim">Loading people you follow…</p>';
  if (!followCleanup.people.length) return '<p class="dim">You do not follow anyone yet.</p>';
  if (followCleanup.filters.reply !== 'any' && followCleanup.scan !== 'done' && followCleanup.scan !== 'capped') {
    return '<p class="dim">Last reply is still loading. Matches show up as your posts are checked.</p>';
  }
  if ((followCleanup.filters.recent === '7' || followCleanup.filters.recent === '30') && followCleanup.dates !== 'done' && followCleanup.dates !== 'error') {
    return '<p class="dim">The date you followed them is still loading.</p>';
  }
  return '<p class="dim">Nothing matches these filters.</p>';
}

function cleanupWhy(person) {
  const reasons = followSpam(person).reasons.slice(0, 3);
  if (!reasons.length) return '';
  return `<span class="why">${reasons.map((reason) => `<span class="why-chip">${escapeHtml(reason)}</span>`).join('')}</span>`;
}

function cleanupRow(person) {
  const name = person.displayName || person.handle || 'Account';
  const on = followCleanup.selected.has(person.did);
  const mutual = person.mutual ? 'Follows you' : 'Does not follow you';
  const followed = person.followedAt ? ` · You followed ${timeAgo(new Date(person.followedAt).toISOString())}` : '';
  const meta = `${fullCount(person.followers)} followers · ${mutual} · ${cleanupReplyLabel(person)}${followed}`;
  const unfollow = person.followingUri ? '' : ' disabled';
  return `<div class="person cleanup-person${on ? ' on' : ''}">
    <label class="cleanup-check"><input type="checkbox" data-cleanup-did="${escapeHtml(person.did)}"${on ? ' checked' : ''} aria-label="Select ${escapeHtml(name)}"></label>
    ${accountIcon(person)}
    <a class="person-link" href="${profileHash(person)}"><strong>${escapeHtml(name)}</strong><span class="handle">@${escapeHtml(person.handle || '')}</span><span class="snip">${escapeHtml(meta)}</span>${cleanupWhy(person)}</a>
    <button type="button" class="danger mini" data-act="cleanup-one" data-did="${escapeHtml(person.did)}"${unfollow}>Unfollow</button>
  </div>`;
}

function paintCleanupChrome(matches = cleanupMatches()) {
  const status = $('cleanup-status');
  if (status) status.textContent = cleanupStatusText(matches);
  const button = $('cleanup-unfollow');
  const picked = cleanupPicked(matches);
  if (button && !followCleanup.busy) {
    button.disabled = !picked.length;
    button.textContent = picked.length ? `Unfollow ${fullCount(picked.length)}` : 'Unfollow selected';
  }
  const select = document.querySelector('[data-act="cleanup-select"]');
  if (select) select.disabled = followCleanup.busy || !matches.some((person) => person.followingUri);
  const spam = document.querySelector('[data-act="cleanup-select-spam"]');
  if (spam) spam.disabled = followCleanup.busy || !matches.some((person) => person.followingUri && followSpam(person).likely);
  const drop = $('cleanup-spam');
  if (drop) drop.disabled = followCleanup.busy || !followCleanup.people.some((person) => person.followingUri && followSpam(person).likely);
  const undo = $('cleanup-undo');
  if (undo) {
    const count = followCleanup.undo.length;
    undo.hidden = !count;
    undo.disabled = followCleanup.busy || !count;
    undo.textContent = count ? `Follow ${fullCount(count)} again` : 'Follow them again';
  }
  paintFollowBack();
}

function paintFollowCleanup(options = {}) {
  const matches = cleanupMatches();
  paintCleanupChrome(matches);
  const list = $('cleanup-list');
  if (!list || options.list === false) return;
  const visible = matches.slice(0, followCleanup.shown);
  const left = matches.length - visible.length;
  const more = left > 0
    ? `<button type="button" class="text-btn cleanup-more" data-act="cleanup-more">Show ${fullCount(Math.min(200, left))} more</button>`
    : '';
  list.innerHTML = visible.length ? visible.map(cleanupRow).join('') + more : cleanupEmptyHtml();
}

function setCleanupFilter(key, value) {
  if (!Object.prototype.hasOwnProperty.call(followCleanup.filters, key)) return;
  if (followCleanup.filters[key] === value) return;
  followCleanup.filters[key] = value;
  followCleanup.shown = 200;
  document.querySelectorAll(`[data-cleanup="${key}"]`).forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.value === value ? 'true' : 'false');
  });
  paintFollowCleanup();
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function loadFollowCleanup(token = generation) {
  if (!$('cleanup-list')) return;
  if (!signedIn()) {
    paintFollowCleanup();
    return;
  }
  const did = myDid();
  if (followCleanup.did !== did) {
    cleanupScanId += 1;
    cleanupLoadId += 1;
    followCleanup = blankFollowCleanup(did);
  }
  if (followCleanup.followsLoaded) {
    paintFollowCleanup();
    if (followCleanup.scan === 'idle' || followCleanup.scan === 'error') scanCleanupReplies();
    if (followCleanup.dates === 'idle' || followCleanup.dates === 'error') scanFollowDates();
    return;
  }
  if (followCleanup.loading && followCleanup.loadToken === token) return;
  if (followCleanup.loading) cleanupLoadId += 1;
  const loadId = ++cleanupLoadId;
  followCleanup.loading = true;
  followCleanup.loadToken = token;
  followCleanup.loadError = '';
  paintFollowCleanup();
  const seen = new Map();
  let cursor = '';
  let previous = '';
  let more = false;
  try {
    for (let page = 0; page < 100; page += 1) {
      if (loadId !== cleanupLoadId || followCleanup.did !== did) return;
      const data = await api.getFollows(did, cursor || undefined, undefined, 100);
      if (loadId !== cleanupLoadId || followCleanup.did !== did) return;
      (data.follows || []).forEach((actor) => {
        if (!actor?.did || actor.did === did) return;
        seen.set(actor.did, personFromActor(actor, seen.get(actor.did)));
      });
      followCleanup.people = [...seen.values()];
      const ids = (data.follows || []).map((actor) => actor?.did || '').join(',');
      if (!data.cursor || data.cursor === cursor || (ids && ids === previous)) {
        more = false;
        break;
      }
      previous = ids;
      cursor = data.cursor;
      more = page === 99;
      if (page % 2 === 1) paintFollowCleanup();
    }
    if (loadId !== cleanupLoadId || followCleanup.did !== did) return;
    followCleanup.moreFollows = more;
    followCleanup.followsLoaded = true;
    followCleanup.loading = false;
    paintFollowCleanup();
    scanCleanupReplies();
    scanFollowDates();
  } catch (error) {
    if (loadId !== cleanupLoadId || followCleanup.did !== did) return;
    followCleanup.loading = false;
    followCleanup.loadError = error.message || 'Could not load people you follow.';
    paintFollowCleanup();
    if (followCleanup.people.length) {
      scanCleanupReplies();
      scanFollowDates();
    }
  }
}

async function scanCleanupReplies() {
  if (!signedIn() || !followCleanup.people.length) return;
  if (followCleanup.scan === 'running' || followCleanup.scan === 'done' || followCleanup.scan === 'capped') return;
  const did = followCleanup.did;
  const mine = ++cleanupScanId;
  followCleanup.scan = 'running';
  followCleanup.scanNote = followCleanup.postsSeen
    ? `Checking your posts for replies… ${fullCount(followCleanup.postsSeen)} posts`
    : 'Checking your posts for replies…';
  paintFollowCleanup({ list: false });
  let cursor = followCleanup.scanCursor || '';
  let previous = '';
  let oldest = Date.now();
  try {
    for (let page = 0; page < CLEANUP_REPLY_PAGES; page += 1) {
      if (mine !== cleanupScanId || followCleanup.did !== did) return;
      const data = await api.getAuthorFeed(did, 'posts_with_replies', cursor || undefined, undefined, 100);
      if (mine !== cleanupScanId || followCleanup.did !== did) return;
      const feed = data.feed || [];
      feed.forEach((item) => {
        const when = Date.parse(item?.post?.indexedAt || item?.post?.record?.createdAt || '');
        if (Number.isFinite(when)) oldest = Math.min(oldest, when);
        replyTargets(item, did).forEach((hit) => {
          const prev = followCleanup.replyAt.get(hit.did) || 0;
          if (hit.at > prev) followCleanup.replyAt.set(hit.did, hit.at);
        });
      });
      let changed = false;
      followCleanup.people.forEach((person) => {
        const at = followCleanup.replyAt.get(person.did) || 0;
        if (at > person.replyAt) {
          person.replyAt = at;
          changed = true;
        }
      });
      followCleanup.postsSeen += feed.length;
      followCleanup.scanNote = `Checking your posts for replies… ${fullCount(followCleanup.postsSeen)} posts`;
      const ids = feed.map((item) => item?.post?.uri || '').join(',');
      const stop = !data.cursor || data.cursor === cursor || (ids && ids === previous);
      const aged = oldest < Date.now() - CLEANUP_REPLY_YEAR;
      const replyView = followCleanup.filters.reply !== 'any' || followCleanup.filters.sort === 'reply';
      paintFollowCleanup({ list: changed && replyView });
      if (stop || aged) {
        followCleanup.scan = 'done';
        followCleanup.scanNote = aged
          ? 'Last reply looks through your posts from about the past year.'
          : 'Last reply looks through the posts loaded from your account.';
        followCleanup.scanCursor = '';
        paintFollowCleanup();
        return;
      }
      previous = ids;
      cursor = data.cursor || '';
      followCleanup.scanCursor = cursor;
      await delay(120);
    }
    if (mine !== cleanupScanId) return;
    followCleanup.scan = 'capped';
    followCleanup.scanNote = `Last reply looks through your newest ${fullCount(followCleanup.postsSeen)} posts. Older replies are not included.`;
    paintFollowCleanup();
  } catch (error) {
    if (mine !== cleanupScanId) return;
    followCleanup.scan = 'error';
    followCleanup.scanNote = error.message || 'Could not check your replies.';
    paintFollowCleanup();
  }
}

async function unfollowCleanup(people, button) {
  if (followCleanup.busy) return;
  const due = (people || []).filter((person) => person?.followingUri && followCleanup.people.some((item) => item.did === person.did));
  if (!due.length) {
    toast('Select people to unfollow.');
    return;
  }
  const batch = due.slice(0, CLEANUP_UNFOLLOW_CAP);
  const rest = due.length - batch.length;
  if (batch.length > 1) {
    const message = rest
      ? `Unfollow ${batch.length} of ${due.length} people now? The rest stay selected. Bluesky slows down a long run.`
      : `Unfollow ${batch.length} people?`;
    if (!window.confirm(message)) return;
  }
  followCleanup.busy = true;
  if (button) button.disabled = true;
  let done = 0;
  let limited = false;
  let stopped = '';
  const removed = [];
  try {
    for (let index = 0; index < batch.length; index += 1) {
      const person = batch[index];
      if (button?.isConnected) button.textContent = `Unfollowing ${index + 1} of ${batch.length}…`;
      try {
        await api.deleteRecord(person.followingUri);
      } catch (error) {
        if (error?.status === 429) {
          limited = true;
          break;
        }
        if (error?.status !== 400) {
          stopped = error.message || `Could not unfollow @${person.handle || 'that account'}`;
          break;
        }
      }
      done += 1;
      removed.push(person);
      followCleanup.people = followCleanup.people.filter((item) => item.did !== person.did);
      followCleanup.selected.delete(person.did);
      followCache.set(person.did, false);
      syncFollow(person.did, '');
      if (index < batch.length - 1) await delay(300);
    }
  } finally {
    if (removed.length) {
      holdFollowTargets(followCleanup.did, removed.map((person) => person.did));
      const kept = followCleanup.undo.filter((item) => !removed.some((person) => person.did === item.did));
      writeFollowUndo(followCleanup.did, [...removed.map(undoPerson), ...kept]);
    }
    followCleanup.busy = false;
    paintFollowCleanup();
  }
  const noun = done === 1 ? 'person' : 'people';
  const tail = limited
    ? ' Bluesky asked for a pause. The rest stay selected.'
    : (rest && !stopped ? ' The rest stay selected.' : '');
  if (stopped) toast(done ? `Unfollowed ${done} ${noun}. ${stopped}` : stopped);
  else toast(done ? `Unfollowed ${done} ${noun}.${tail}` : 'Nobody was unfollowed.');
}

function undoPerson(person) {
  return {
    did: person.did,
    handle: person.handle || '',
    displayName: person.displayName || '',
    description: person.description || '',
    avatar: person.avatar || '',
    followers: person.followers || 0,
    follows: person.follows ?? null,
    posts: person.posts ?? null,
    createdAt: person.createdAt || 0,
    followedAt: person.followedAt || 0,
    mutual: Boolean(person.mutual),
  };
}

async function scanFollowDates() {
  if (!signedIn() || !followCleanup.people.length) return;
  if (followCleanup.dates === 'running' || followCleanup.dates === 'done') return;
  const did = followCleanup.did;
  const mine = ++cleanupDateId;
  followCleanup.dates = 'running';
  paintFollowCleanup({ list: false });
  const byDid = new Map(followCleanup.people.map((person) => [person.did, person]));
  let cursor = '';
  let previous = '';
  try {
    for (let page = 0; page < 100; page += 1) {
      if (mine !== cleanupDateId || followCleanup.did !== did) return;
      const data = await api.listRecords('app.bsky.graph.follow', cursor || undefined);
      if (mine !== cleanupDateId || followCleanup.did !== did) return;
      let changed = false;
      (data.records || []).forEach((record) => {
        const row = byDid.get(record?.value?.subject);
        if (!row) return;
        if (!row.followingUri && record.uri) {
          row.followingUri = record.uri;
          changed = true;
        }
        const at = Date.parse(record?.value?.createdAt || '');
        if (Number.isFinite(at) && at !== row.followedAt) {
          row.followedAt = at;
          changed = true;
        }
      });
      const wantsDates = followCleanup.filters.recent !== 'any' || followCleanup.filters.sort === 'recent';
      if (changed) paintFollowCleanup({ list: wantsDates });
      const ids = (data.records || []).map((record) => record?.uri || '').join(',');
      if (!data.cursor || data.cursor === cursor || (ids && ids === previous)) {
        followCleanup.dates = 'done';
        paintFollowCleanup();
        return;
      }
      previous = ids;
      cursor = data.cursor;
      await delay(80);
    }
    if (mine !== cleanupDateId) return;
    followCleanup.dates = 'done';
    paintFollowCleanup();
  } catch {
    if (mine !== cleanupDateId) return;
    followCleanup.dates = 'error';
    paintFollowCleanup();
  }
}

async function undoCleanup(button) {
  if (followCleanup.busy) return;
  const due = followCleanup.undo.slice(0, CLEANUP_UNFOLLOW_CAP);
  if (!due.length) {
    toast('Nobody is waiting to be followed again.');
    return;
  }
  const rest = followCleanup.undo.length - due.length;
  const message = rest
    ? `Follow ${due.length} of ${followCleanup.undo.length} people again? The rest stay on the button.`
    : `Follow ${due.length} ${due.length === 1 ? 'person' : 'people'} again?`;
  if (!window.confirm(message)) return;
  followCleanup.busy = true;
  if (button) button.disabled = true;
  const owner = followCleanup.did;
  let done = 0;
  let limited = false;
  let stopped = '';
  try {
    for (let index = 0; index < due.length; index += 1) {
      const person = due[index];
      if (button?.isConnected) button.textContent = `Following ${index + 1} of ${due.length}…`;
      try {
        const created = await api.follow(person.did);
        const uri = created?.uri || '';
        dropFollowHold(owner, person.did);
        followCache.set(person.did, true);
        syncFollow(person.did, uri);
        const row = followCleanup.people.find((item) => item.did === person.did);
        if (row) row.followingUri = uri || row.followingUri;
        else followCleanup.people.push({ ...undoPerson(person), followingUri: uri, replyAt: followCleanup.replyAt.get(person.did) || 0 });
        done += 1;
      } catch (error) {
        if (error?.status === 429) limited = true;
        else stopped = error.message || `Could not follow @${person.handle || 'that account'}`;
        break;
      }
      if (index < due.length - 1) await delay(900);
    }
  } finally {
    writeFollowUndo(owner, followCleanup.undo.slice(done));
    followCleanup.busy = false;
    paintFollowCleanup();
  }
  const noun = done === 1 ? 'person' : 'people';
  const tail = limited ? ' Bluesky asked for a pause. The rest stay on the button.' : (rest && !stopped ? ' The rest stay on the button.' : '');
  if (stopped) toast(done ? `Followed ${done} ${noun} again. ${stopped}` : stopped);
  else toast(done ? `Followed ${done} ${noun} again.${tail}` : 'Nobody was followed.');
}

function armFollowBack() {
  if (armFollowBack.timer) return;
  armFollowBack.timer = setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    if (!signedIn() || !followDeskPrefs().auto) return;
    runFollowBack(false);
  }, 3 * 60 * 1000);
}

async function runFollowBack(manual) {
  if (!signedIn()) {
    if (manual) requireSignIn();
    return;
  }
  const prefs = followDeskPrefs();
  if (!manual && !prefs.auto) return;
  if (followBack.busy) {
    if (manual) toast('Follow back is already running.');
    return;
  }
  const owner = myDid();
  const run = ++followBackRun;
  followBack.busy = true;
  followBack.note = 'Looking at people who follow you…';
  paintFollowBack();
  const held = followHoldSet(owner);
  let followed = 0;
  let skipped = 0;
  let heldCount = 0;
  let limited = false;
  let stopped = '';
  let used = followBackToday(owner);
  const cap = prefs.cap;
  try {
    let cursor = '';
    let previous = '';
    for (let page = 0; page < 8 && used < cap && !limited && !stopped; page += 1) {
      if (run !== followBackRun || myDid() !== owner) return;
      const data = await api.getFollowers(owner, cursor || undefined, undefined, 100);
      if (run !== followBackRun || myDid() !== owner) return;
      const list = data.followers || [];
      for (const actor of list) {
        if (run !== followBackRun || myDid() !== owner) return;
        if (!actor?.did || actor.did === owner || used >= cap) continue;
        const createdAt = Date.parse(actor.createdAt || '');
        const person = {
          did: actor.did,
          handle: actor.handle || '',
          displayName: actor.displayName || '',
          description: typeof actor.description === 'string' ? actor.description : '',
          avatar: actor.avatar || '',
          followers: Number(actor.followersCount) || 0,
          follows: optionalCount(actor.followsCount, null),
          posts: optionalCount(actor.postsCount, null),
          createdAt: Number.isFinite(createdAt) ? createdAt : 0,
          followingUri: actor.viewer?.following || '',
        };
        const choice = shouldFollowBack(person, { skipSpam: prefs.skipSpam, held: held.has(actor.did) });
        if (!choice.yes) {
          if (choice.reason === 'You unfollowed them') heldCount += 1;
          else if (choice.reason && choice.reason !== 'Already following') skipped += 1;
          continue;
        }
        try {
          const created = await api.follow(actor.did);
          followed += 1;
          used = noteFollowBack(owner, 1);
          dropFollowHold(owner, actor.did);
          held.delete(actor.did);
          followCache.set(actor.did, true);
          syncFollow(actor.did, created?.uri || '');
          followBack.note = `Followed back ${fullCount(followed)}.`;
          paintFollowBack();
        } catch (error) {
          if (error?.status === 429) limited = true;
          else stopped = error.message || 'Could not follow back.';
          break;
        }
        if (used < cap && !limited) await delay(900);
      }
      const ids = list.map((actor) => actor?.did || '').join(',');
      if (!data.cursor || data.cursor === cursor || (ids && ids === previous)) break;
      previous = ids;
      cursor = data.cursor;
    }
  } catch (error) {
    if (run === followBackRun && myDid() === owner) stopped = stopped || error.message || 'Could not load people who follow you.';
  } finally {
    if (run !== followBackRun) return;
    followBack.busy = false;
    if (myDid() !== owner) {
      followBack.note = '';
      paintFollowBack();
      return;
    }
    const bits = [followed ? `Followed back ${fullCount(followed)}` : 'No one new to follow back'];
    if (skipped) bits.push(`skipped ${fullCount(skipped)} that look like spam`);
    if (heldCount) bits.push(`${fullCount(heldCount)} held`);
    if (followed && used >= cap) bits.push(`today’s pace is ${fullCount(cap)}`);
    if (limited) bits.push('Bluesky asked for a pause');
    followBack.note = `${bits.join('. ')}.`;
    if (stopped) followBack.note = `${followBack.note} ${stopped}`;
    paintFollowBack();
    if (manual || followed) toast(followBack.note);
  }
}

function allowButtons(kind, current) {
  return [
    ['all', 'Everyone'],
    ['following', 'People you follow'],
    ['none', 'No one'],
  ].map(([id, label]) => `<button type="button" data-${kind}-allow="${id}" aria-pressed="${current === id ? 'true' : 'false'}">${label}</button>`).join('');
}

function paintAllow(kind, value) {
  document.querySelectorAll(`[data-${kind}-allow]`).forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset[`${kind}Allow`] === value ? 'true' : 'false');
  });
}

async function loadChatAllow(token = generation) {
  if (!signedIn() || !$('chat-allow')) return;
  try {
    const allow = await api.readChatDeclaration();
    if (token !== generation || !$('chat-allow') || $('chat-allow').dataset.touched === '1') return;
    paintAllow('chat', allow);
  } catch {
    /* the buttons stay on Everyone until the record can be read */
  }
}

async function chooseChatAllow(allow) {
  if (!signedIn()) return requireSignIn();
  const row = $('chat-allow');
  if (row) row.dataset.touched = '1';
  paintAllow('chat', allow);
  try {
    await api.writeChatDeclaration(allow);
    toast(allow === 'none' ? 'New chats are off' : allow === 'following' ? 'Only people you follow can message you' : 'Anyone can send a message request');
  } catch (error) {
    showError(error.message || 'Could not save who can message you.');
    loadChatAllow();
  }
}

function chooseCallAllow(allow) {
  if (!signedIn()) return requireSignIn();
  const saved = saveCallAllow(allow);
  paintAllow('call', saved);
  toast(saved === 'none' ? 'New calls are off' : saved === 'following' ? 'Only people you follow can call you' : 'Other people can send a call request');
}

async function loadSettingsLists(token) {
  await Promise.all([loadAppPasswords(token), loadMutedAccounts(token), loadBlockedAccounts(token)]);
}

const APP_PASS_LIST_NOTE = 'A Bluesky login cannot load these names. Enter the account password. LibreSky uses it in this tab and does not save it.';
const APP_PASS_CREATE_NOTE = 'Adding an app password needs the account password. LibreSky uses it in this tab and does not save it.';
const APP_PASS_SUGGESTIONS = [
  'AliceBlue', 'Aqua', 'Aquamarine', 'Azure', 'BabyBlue', 'Blue', 'BlueViolet', 'CadetBlue',
  'CornflowerBlue', 'Cyan', 'DarkBlue', 'DarkCyan', 'DarkSlateBlue', 'DeepSkyBlue', 'DodgerBlue',
  'ElectricBlue', 'LightBlue', 'LightCyan', 'LightSkyBlue', 'LightSteelBlue', 'MediumAquaMarine',
  'MediumBlue', 'MediumSlateBlue', 'MidnightBlue', 'Navy', 'PowderBlue', 'RoyalBlue', 'SkyBlue',
  'SlateBlue', 'SteelBlue', 'Teal', 'Turquoise',
];
let appPassNames = [];
let appPassIntent = '';

function suggestedAppPasswordName() {
  return APP_PASS_SUGGESTIONS[Math.floor(Math.random() * APP_PASS_SUGGESTIONS.length)];
}

function appPasswordNameError(name, existing) {
  if (name.length < 4) return 'App password names must be at least 4 characters long.';
  if (!/^[a-zA-Z0-9-_ ]*$/.test(name)) return 'App password names can only contain letters, numbers, spaces, hyphens, and underscores.';
  if (existing.includes(name)) return 'App password name must be unique.';
  return '';
}

function appPasswordWhen(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return '';
  return `Created ${date.toLocaleString()}`;
}

function paintAppPasswords(mode) {
  const unlock = $('app-pass-unlock');
  const tools = $('app-pass-tools');
  const form = $('app-pass-form');
  const note = $('app-pass-unlock-note');
  const showUnlock = mode === 'locked' || mode === 'create-auth';
  const showTools = mode === 'locked' || mode === 'list' || mode === 'full' || mode === 'create-auth';
  if (unlock) unlock.hidden = !showUnlock;
  if (tools) tools.hidden = !showTools;
  if (form && mode !== 'full') form.hidden = true;
  if (note && showUnlock) note.textContent = appPassIntent === 'create' ? APP_PASS_CREATE_NOTE : APP_PASS_LIST_NOTE;
}

function appPasswordListHtml(rows) {
  appPassNames = rows.map((item) => item.name || '').filter(Boolean);
  if (!rows.length) return '<p class="dim">No app passwords yet.</p>';
  return rows.map((item) => {
    const name = item.name || '';
    const created = appPasswordWhen(item.createdAt);
    const access = item.privileged ? '<span class="handle">Allows access to direct messages</span>' : '';
    return `<div class="person"><span class="person-link"><strong>${escapeHtml(name || 'App')}</strong>${created ? `<span class="handle">${escapeHtml(created)}</span>` : ''}${access}</span><button type="button" class="danger mini" data-act="revoke-token" data-name="${escapeHtml(name)}">Delete</button></div>`;
  }).join('');
}

function openAddAppPassword() {
  if (!signedIn()) return requireSignIn();
  if (api.appPasswordAccess() !== 'full') {
    appPassIntent = 'create';
    paintAppPasswords(api.appPasswordAccess() === 'none' ? 'locked' : 'create-auth');
    $('app-pass-secret')?.focus();
    return;
  }
  const form = $('app-pass-form');
  if (!form) return;
  form.hidden = false;
  const input = $('app-pass-name');
  if (input && !input.value.trim()) input.placeholder = suggestedAppPasswordName();
  const error = $('app-pass-error');
  if (error) {
    error.hidden = true;
    error.textContent = '';
  }
  input?.focus();
}

async function loadAppPasswords(token = generation) {
  const box = $('app-pass-list');
  if (!box) return;
  appPassIntent = '';
  if (!signedIn()) {
    appPassNames = [];
    paintAppPasswords('off');
    box.innerHTML = '<p class="dim">Sign in to manage app passwords.</p>';
    return;
  }
  if (api.appPasswordAccess() === 'none') {
    appPassNames = [];
    paintAppPasswords('locked');
    box.innerHTML = '<p class="dim">Enter the account password above to load the names.</p>';
    return;
  }
  try {
    const data = await api.listAppPasswords();
    if (token !== generation || !$('app-pass-list')) return;
    paintAppPasswords(api.appPasswordAccess() === 'full' ? 'full' : 'list');
    box.innerHTML = appPasswordListHtml(data.passwords || []);
  } catch (error) {
    if (token !== generation || !$('app-pass-list')) return;
    const denied = error?.code === 'AppPassAuth' || error?.status === 401 || error?.status === 403;
    if (denied) {
      appPassNames = [];
      paintAppPasswords('locked');
      box.innerHTML = '<p class="dim">Enter the account password above to load the names.</p>';
      return;
    }
    paintAppPasswords('off');
    box.innerHTML = `<p class="dim">${escapeHtml(error.message || 'Could not load app passwords.')}</p>`;
  }
}

async function loadMutedAccounts(token = generation) {
  const box = $('muted-accounts');
  if (!box) return;
  if (!signedIn()) {
    box.innerHTML = '<p class="dim">Sign in to see muted accounts.</p>';
    return;
  }
  try {
    const data = await api.getMutes();
    if (token !== generation || !$('muted-accounts')) return;
    const list = data.mutes || [];
    box.innerHTML = list.length
      ? list.map((actor) => actorHtml(actor, { extra: `<button type="button" class="text-btn mini" data-act="unmute-account" data-did="${escapeHtml(actor.did || '')}">Unmute</button>` })).join('')
      : '<p class="dim">No muted accounts.</p>';
  } catch (error) {
    if (token !== generation || !$('muted-accounts')) return;
    box.innerHTML = `<p class="dim">${escapeHtml(error.message || 'Muted accounts are unavailable.')}</p>`;
  }
}

async function loadBlockedAccounts(token = generation) {
  const box = $('blocked-accounts');
  if (!box) return;
  if (!signedIn()) {
    box.innerHTML = '<p class="dim">Sign in to see blocked accounts.</p>';
    return;
  }
  try {
    const data = await api.getBlocks();
    if (token !== generation || !$('blocked-accounts')) return;
    const list = data.blocks || [];
    box.innerHTML = list.length
      ? list.map((actor) => actorHtml(actor, { extra: `<button type="button" class="danger mini" data-act="unblock-account" data-uri="${escapeHtml(actor.viewer?.blocking || '')}">Unblock</button>` })).join('')
      : '<p class="dim">No blocked accounts.</p>';
  } catch (error) {
    if (token !== generation || !$('blocked-accounts')) return;
    box.innerHTML = `<p class="dim">${escapeHtml(error.message || 'Blocked accounts are unavailable.')}</p>`;
  }
}

function aiChoiceLabel() {
  const source = aiSource();
  const active = activeAi();
  if (source === 'free' || active?.fallback) return 'Free';
  if (source === 'local' || active?.provider === 'local') return active?.model || 'Local';
  const saved = loadAi();
  if (saved) return remoteLabel(saved, listRemoteAi());
  if (active?.provider) return providerById(active.provider).label;
  return 'Free';
}

function localModelChoices() {
  const saved = loadLocalAi();
  const rows = [];
  const seen = new Set();
  const add = (name, base, api, runtime) => {
    const model = String(name || '').trim();
    if (!model) return;
    const key = `${String(base || '').replace(/\/+$/, '')}|${model}`;
    if (seen.has(key)) return;
    seen.add(key);
    const sameBase = String(saved?.base || '').replace(/\/+$/, '') === String(base || '').replace(/\/+$/, '');
    rows.push({
      name: model,
      base: base || '',
      api: api || '',
      runtime: runtime || '',
      on: aiSource() === 'local' && saved?.model === model && sameBase,
    });
  };
  localHits.forEach((hit) => {
    const runtime = hit.runtime || localRuntimeName(hit.base, hit.api);
    (hit.models || []).forEach((name) => add(name, hit.base, hit.api, runtime));
  });
  if (saved?.model) add(saved.model, saved.base, saved.api, saved.runtime || localRuntimeName(saved.base, saved.api));
  return rows;
}

function aiModelChoice(attrs, title, detail, on) {
  const note = detail ? `<span class="ai-model-detail">${escapeHtml(detail)}</span>` : '';
  return `<button type="button" class="ai-model-choice" ${attrs} role="menuitemradio" aria-pressed="${on ? 'true' : 'false'}"><strong>${escapeHtml(title)}</strong>${note}</button>`;
}

function aiModelChoicesHtml() {
  const source = aiSource();
  const remotes = listRemoteAi();
  const activeId = loadAi()?.id || '';
  const parts = [aiModelChoice('data-ai-pick="free"', 'Free', 'Public model', source === 'free')];
  remotes.forEach((item) => {
    const on = source === 'account' && item.id === activeId;
    parts.push(aiModelChoice(`data-ai-pick="remote" data-ai-id="${escapeHtml(item.id)}"`, remoteLabel(item, remotes), item.model, on));
  });
  const locals = localModelChoices();
  if (locals.length) {
    parts.push('<p class="ai-model-note">Local</p>');
    locals.forEach((row) => {
      parts.push(aiModelChoice(
        `data-ai-model="${escapeHtml(row.name)}" data-ai-base="${escapeHtml(row.base)}" data-ai-api="${escapeHtml(row.api)}" data-ai-runtime="${escapeHtml(row.runtime)}"`,
        row.name,
        row.runtime || 'On this computer',
        row.on,
      ));
    });
  } else {
    if (localScanState === 'busy') parts.push('<p class="ai-model-note">Looking for local models…</p>');
    parts.push(aiModelChoice('data-ai-pick="local"', 'Local', 'On this computer', source === 'local'));
  }
  return `<div class="ai-model-list">${parts.join('')}</div><button type="button" class="ai-model-settings" data-act="ai-settings">${icon('gear')}<span>Settings</span></button>`;
}

function closeAiModels() {
  const pop = $('ai-model-pop');
  const button = document.querySelector('[data-act="ai-models"]');
  if (pop) pop.hidden = true;
  if (button) button.setAttribute('aria-expanded', 'false');
}

function toggleAiModels() {
  const pop = $('ai-model-pop');
  const button = document.querySelector('[data-act="ai-models"]');
  if (!pop || !button) return;
  const willOpen = pop.hidden;
  if (willOpen) pop.innerHTML = aiModelChoicesHtml();
  pop.hidden = !willOpen;
  button.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  if (willOpen) scanLocalModels();
}

function openAiSettings() {
  closeAiModels();
  openTune('ai');
}

async function scanLocalModels() {
  const seq = ++localScanSeq;
  localScanState = 'busy';
  try {
    const servers = await detectLocalServers('');
    if (seq !== localScanSeq) return;
    localHits = (servers || []).filter((hit) => hit?.models?.length);
  } catch {
    if (seq !== localScanSeq) return;
  }
  localScanState = 'done';
  const pop = $('ai-model-pop');
  if (pop?.isConnected && !pop.hidden) pop.innerHTML = aiModelChoicesHtml();
}

function showAi() {
  generation += 1;
  setChrome({ title: AI_NAME, nav: 'ai', back: true });
  const saved = activeAi();
  const ready = aiReady(saved);
  const waiting = aiThread.some((turn) => turn.role === 'pending');
  const turns = aiThread.map((turn) => {
    if (turn.role === 'assistant' || turn.role === 'pending') return assistantHtml(turn.content, { kicker: AI_NAME });
    if (turn.role === 'error') return assistantHtml(turn.content, { kicker: 'Could not answer' });
    return `<div class="bubble mine"><p>${richText(turn.content)}</p></div>`;
  }).join('');
  const empty = turns
    ? ''
    : `<div class="ai-hello">${icon('spark')}<p>Ask ${AI_NAME} anything. Free, a remote AI, and Local sit under the box. @ai and @si in a chat use that same choice and stay on your screen.</p></div>`;
  $('view').innerHTML = `<section class="ai-chat">
      <div class="messages ai-thread">${empty}${turns}</div>
      <form class="ai-composer" id="ai-ask">
        <div class="composer-field chat-field"><pre class="field-highlight" id="ai-highlight" aria-hidden="true"></pre><textarea id="ai-text" rows="1" maxlength="4000" placeholder="Ask ${AI_NAME}"${waiting ? ' disabled' : ''}>${escapeHtml(aiComposerText)}</textarea></div>
        <div class="ai-composer-bar">
          <div class="ai-model">
            <button type="button" class="ai-model-btn" data-act="ai-models" aria-haspopup="menu" aria-expanded="false" aria-controls="ai-model-pop"><span>${escapeHtml(aiChoiceLabel())}</span><span class="ai-chev" aria-hidden="true"></span></button>
            <div id="ai-model-pop" class="ai-model-pop" role="menu" hidden>${aiModelChoicesHtml()}</div>
          </div>
          <span class="tip-wrap" data-tip="Shift+Enter asks"><button class="primary icon-btn send-btn" type="submit" aria-label="Ask" aria-keyshortcuts="Shift+Enter" data-tip="Ask"${waiting ? ' disabled' : ''}>${icon('send')}</button></span>
        </div>
        <p class="chat-hint"><span class="chat-hint-keys">Shift+Enter asks. Enter adds a line. Tab completes.</span><span class="chat-hint-touch">Enter adds a line. Tap the arrow.</span></p>
      </form>
    </section>`;
  const area = $('ai-text');
  if (area) {
    paintFieldHighlight(area, $('ai-highlight'));
    applyFieldLanguage(area);
    fitChatInput(area);
  }
  const thread = document.querySelector('.ai-thread');
  if (thread) thread.scrollTop = thread.scrollHeight;
  if (localScanState === 'idle') scanLocalModels();
  const pending = aiPending;
  aiPending = '';
  if (pending && ready) askOnPage(pending);
}

function aiHistory() {
  return aiThread
    .filter((turn) => turn.role === 'user' || turn.role === 'assistant')
    .slice(-8)
    .map((turn) => ({ role: turn.role, content: turn.content }));
}

async function askOnPage(text) {
  const note = aiPendingNote;
  aiPendingNote = 'Page';
  const saved = activeAi();
  if (!aiReady(saved)) {
    toast('AI Assist could not start. Add a key or a local model.');
    openAiSettings();
    return;
  }
  const seq = ++aiSeq;
  aiThread = aiThread.filter((turn) => turn.role !== 'pending');
  aiThread = [...aiThread, { role: 'user', content: text }, { role: 'pending', content: 'Reading…' }].slice(-40);
  if (parseHash()[0] === 'ai') showAi();
  try {
    const answer = await askAi(saved, [
      { role: 'system', content: AI_SYSTEM },
      ...aiHistory(),
    ], AbortSignal.timeout ? AbortSignal.timeout(AI_TIMEOUT_MS) : undefined, note);
    if (seq !== aiSeq) return;
    aiThread = aiThread.filter((turn) => turn.role !== 'pending');
    aiThread = [...aiThread, { role: 'assistant', content: answer }].slice(-40);
    if (parseHash()[0] === 'ai') showAi();
  } catch (error) {
    if (seq !== aiSeq) return;
    const message = error?.message || 'The account did not answer.';
    aiThread = aiThread.filter((turn) => turn.role !== 'pending');
    aiThread = [...aiThread, { role: 'error', content: message }].slice(-40);
    if (parseHash()[0] === 'ai') showAi();
    toast(message);
  }
}

async function showCallLink(rkey) {
  if (!signedIn()) {
    showCalls();
    return requireSignIn();
  }
  try {
    const { main, requests } = await loadConvoPages();
    const { ring, ringing, requests: waiting } = await classifyCalls([...requests, ...main]);
    const match = [...(ringing || []), ring, ...waiting].filter(Boolean).find((row) => row.rkey === rkey);
    if (match) surfaceIncomingCall(match);
  } catch {
    /* the Calls page still opens */
  }
  return showCalls();
}

async function showCalls() {
  const token = ++generation;
  setChrome({ title: 'Voice and video', nav: 'calls' });
  if (!signedIn()) {
    $('view').innerHTML = emptyHtml('Calls', 'Sign in to start a voice or video call.', '<button type="button" class="primary" data-act="signin">Sign in</button>');
    return;
  }
  showSkeletons();
  try {
    const { main, requests } = await loadConvoPages();
    if (token !== generation) return;
    const { ring, ringing, requests: waiting } = await classifyCalls([...requests, ...main]);
    if (token !== generation) return;
    if (ring) surfaceIncomingCall(ring);
    const incomingRows = ringing?.length ? ringing : [];
    const incomingBlock = incomingRows.length ? `<h2 class="section-label">Incoming</h2>${incomingRows.map((offer) => callRequestHtml({ ...offer, ringing: true })).join('')}` : '';
    const requestRows = waiting.map((offer) => callRequestHtml(offer)).join('');
    const requestBlock = requestRows ? `<h2 class="section-label">Call requests</h2>${requestRows}` : '';
    const rows = main.map((convo) => callConvoHtml(convo, myDid())).join('');
    const blocked = canCall() ? '' : '<p class="call-note dim">A call needs https, or http://127.0.0.1.</p>';
    $('view').innerHTML = `${blocked}${callStartHtml()}${incomingBlock}${requestBlock}${rows || emptyHtml('No chats yet', 'Enter a handle above to start a voice or video call.')}`;
    showPresence($('view'));
  } catch (error) {
    if (!cancelled(token, error)) $('view').innerHTML = `${callStartHtml()}${emptyHtml('Calls are unavailable', error.message || 'This sign-in does not include chat access.')}`;
  }
}

async function startCallToHandle(media) {
  if (!signedIn()) return requireSignIn();
  if (!canCall()) {
    toast('Voice and video need a secure page. Open LibreSky over https, or on http://127.0.0.1.');
    return;
  }
  if (isSharing()) {
    toast('Unlock the direct session first.');
    return;
  }
  const input = $('call-handle');
  const handle = input?.value.trim().replace(/^@/, '');
  if (!handle) {
    toast('Enter a handle to call.');
    input?.focus();
    return;
  }
  const buttons = [...(input?.form?.querySelectorAll('button') || [])];
  buttons.forEach((button) => { button.disabled = true; });
  try {
    const did = await api.resolveHandle(handle);
    if (!did) throw new Error('Could not find that account.');
    if (did === myDid()) throw new Error('You cannot call yourself.');
    const convoId = await convoIdFor(did);
    await startCall({ convoId, peerDid: did, media });
  } catch (error) {
    showError(error?.message || 'The call could not start.');
  } finally {
    buttons.forEach((button) => { if (button.isConnected) button.disabled = false; });
  }
}

const PUBLISHED = 'https://libresky.sociallydead.me/';
const DOWNLOADS = [
  ['LibreSky-linux-x64.zip', 'Linux', 'LibreSky-Linux.zip', 'Unzip the folder and run the LibreSky file.'],
  ['LibreSky-windows-x64.zip', 'Windows', 'LibreSky-Windows.zip', 'Unzip the folder and run LibreSky.exe.'],
  ['LibreSky-mac-x64.zip', 'Mac', 'LibreSky-Mac.zip', 'Unzip the folder, then right-click LibreSky.app and choose Open. The Mac app is not signed.'],
];

let desktopManifest = null;

function downloadsHtml(compact) {
  const links = DOWNLOADS.map(([file, label, saveAs]) => `<button type="button" class="download-btn" data-act="desktop-download" data-file="${escapeHtml(file)}" data-save="${escapeHtml(saveAs)}"><strong>${escapeHtml(label)}</strong><span>${escapeHtml(saveAs)}</span></button>`).join('');
  const notes = compact
    ? '<p class="dim download-note">The Mac app is not signed. Right-click it and choose Open the first time. Each button saves a different file.</p>'
    : `<ul class="download-notes">${DOWNLOADS.map(([, label, saveAs, note]) => `<li><strong>${escapeHtml(label)} saves ${escapeHtml(saveAs)}.</strong> ${escapeHtml(note)}</li>`).join('')}</ul>`;
  return `<div class="app-downloads"><p class="download-label">Desktop app</p><div class="download-row">${links}</div>${notes}</div>`;
}

function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

async function saveVideoFile(playlistUrl, name, onProgress) {
  let url = playlistUrl;
  for (let hop = 0; hop < 4; hop += 1) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Could not download that video.');
    const parsed = playlistTargets(await response.text(), url);
    if (parsed.kind === 'master') {
      if (!parsed.href || parsed.href === url) throw new Error('Could not download that video.');
      url = parsed.href;
      continue;
    }
    if (!parsed.segments.length) throw new Error('Could not download that video.');
    if (parsed.segments.length > 2000) throw new Error('That video is too large to download here.');
    const parts = [];
    for (let index = 0; index < parsed.segments.length; index += 1) {
      const piece = await fetch(parsed.segments[index]);
      if (!piece.ok) throw new Error('Could not download that video.');
      parts.push(await piece.arrayBuffer());
      onProgress?.(index + 1, parsed.segments.length);
    }
    return {
      blob: new Blob(parts, { type: parsed.ext === 'mp4' ? 'video/mp4' : 'video/mp2t' }),
      name: fileName(name, parsed.ext),
    };
  }
  throw new Error('Could not download that video.');
}

async function saveProfileMedia(button) {
  const url = button.dataset.url || '';
  const name = button.dataset.name || 'video.ts';
  if (button.dataset.kind !== 'video' || !safeUrl(url)) {
    showError('Could not download that video.');
    return;
  }
  const label = button.getAttribute('aria-label') || 'Download video';
  button.disabled = true;
  button.setAttribute('aria-label', 'Downloading');
  try {
    const saved = await saveVideoFile(url, name, (done, total) => {
      if (button.isConnected && total) button.setAttribute('aria-label', `Downloading ${Math.round((done / total) * 100)}%`);
    });
    saveBlob(saved.blob, saved.name);
    toast('Saved the video.');
  } catch (error) {
    showError(error?.message || 'Could not download that video.');
  } finally {
    if (button.isConnected) {
      button.disabled = false;
      button.setAttribute('aria-label', label);
    }
  }
}

async function loadDesktopManifest() {
  if (desktopManifest) return desktopManifest;
  const response = await fetch('./download/manifest.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error('The desktop downloads are not on this page yet.');
  desktopManifest = await response.json();
  return desktopManifest;
}

async function saveDesktopZip(file, button) {
  if (window.libreskyDesktop) {
    window.open(`${PUBLISHED}#/downloads/${encodeURIComponent(file)}`, '_blank', 'noopener');
    toast('The download opened in your browser.');
    return;
  }
  const label = button?.innerHTML || '';
  const saveAs = button?.dataset.save || DOWNLOADS.find(([name]) => name === file)?.[2] || file;
  if (button) {
    button.disabled = true;
    button.textContent = 'Starting…';
  }
  try {
    const manifest = await loadDesktopManifest();
    const parts = manifest.files?.[file];
    if (!parts?.length) throw new Error('That download is not listed.');
    const chunks = [];
    let got = 0;
    const total = parts.reduce((sum, part) => sum + (part.size || 0), 0);
    for (const part of parts) {
      const response = await fetch(`./download/${part.name}`, { cache: 'no-cache' });
      if (!response.ok) throw new Error('A piece of the download is missing.');
      const data = await response.arrayBuffer();
      chunks.push(data);
      got += data.byteLength;
      if (button && total) button.textContent = `${Math.min(99, Math.round((got / total) * 100))}%`;
    }
    saveBlob(new Blob(chunks, { type: 'application/zip' }), saveAs);
    toast(`Saved ${saveAs}. Unzip it and run LibreSky.`);
  } catch (error) {
    showError(error?.message || 'The download failed.');
  } finally {
    if (button?.isConnected) {
      button.disabled = false;
      button.innerHTML = label;
    }
  }
}

function gameRkey() {
  const alphabet = '234567abcdefghijklmnopqrstuvwxyz';
  const bytes = new Uint8Array(13);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => alphabet[byte % alphabet.length]).join('');
}

function haltGame() {
  gameSeq += 1;
  clearInterval(gamePoll);
  gamePoll = 0;
  stopArcade();
}

function holdGame() {
  if (gameMatch) gameMatch.hold = Date.now() + 2500;
}

function gameOver() {
  if (!gameMatch) return true;
  if (gameMatch.declined || gameMatch.resigned || gameMatch.drawAgreed) return true;
  return resultOf(gameMatch.state).over;
}

function soundMove(prev, next) {
  if (!prev || !next || !gameMatch) return;
  const result = resultOf(next);
  if (result.over) {
    if (result.draw || !result.winner) playGameSound('draw');
    else playGameSound(result.winner === gameMatch.you ? 'win' : 'lose');
    return;
  }
  const before = prev.board.filter(Boolean).length;
  const after = next.board.filter(Boolean).length;
  playGameSound(after < before ? 'capture' : 'move');
}

function canPlay() {
  if (!gameMatch || gameMatch.thinking || gameMatch.mode === 'pick') return false;
  if (gameMatch.mode === 'net' && !gameMatch.accepted) return false;
  if (gameOver()) return false;
  return gameMatch.state.turn === gameMatch.you;
}

function youLabel() {
  const found = gameById(gameMatch.game).sides.find(([side]) => side === gameMatch.you);
  return found ? found[1] : '';
}

function statusLine() {
  return describe(gameMatch.state, {
    you: gameMatch.you,
    opponent: gameMatch.opponent || 'Opponent',
    declined: gameMatch.declined,
    waiting: gameMatch.mode === 'net' && !gameMatch.accepted && !gameMatch.declined,
    resigned: gameMatch.resigned,
    drawAgreed: gameMatch.drawAgreed,
    thinking: gameMatch.thinking,
    drawFrom: gameMatch.drawFrom,
  }).line;
}

function sideHtml() {
  if (!gameMatch || gameMatch.mode === 'net' || gameMatch.state.moves.length) return '';
  const buttons = gameById(gameMatch.game).sides.map(([side, label]) => (
    `<button type="button" data-act="game-side" data-side="${side}" aria-pressed="${gameMatch.you === side ? 'true' : 'false'}">${escapeHtml(label)}</button>`
  )).join('');
  return `<div class="segmented" role="group" aria-label="Your side">${buttons}</div>`;
}

function gameControls() {
  if (!gameMatch || gameMatch.mode === 'pick') return '';
  if (gameMatch.mode === 'net' && !gameMatch.accepted && !gameMatch.declined) return '<p class="dim">The board waits until they accept.</p>';
  if (gameOver()) return '<button type="button" class="primary small" data-act="game-again">Play again</button>';
  const answer = gameMatch.drawFrom === 'them'
    ? '<button type="button" class="primary small" data-act="game-draw-yes">Accept draw</button><button type="button" class="text-btn" data-act="game-draw-no">Decline</button>'
    : '';
  const offer = gameMatch.drawFrom ? '' : '<button type="button" class="text-btn" data-act="game-draw">Offer draw</button>';
  return `${answer}${offer}<button type="button" class="danger mini" data-act="game-resign">Resign</button>`;
}

function personRow(row) {
  const pressed = gameMatch.picked === row.convoId ? 'true' : 'false';
  const who = whoHtml({ displayName: row.name, handle: row.handle, did: row.did, verification: row.verification }, { live: true, plain: true });
  return `<button type="button" class="person" data-act="game-pick" data-convo="${escapeHtml(row.convoId)}" aria-pressed="${pressed}">${avatar(row.avatar, row.name)}<span class="person-link">${who}</span><span class="dim">${row.kind}</span></button>`;
}

function peopleHtml(rows, label) {
  if (!rows.length) return '';
  return `<h3 class="game-group">${label}</h3>${rows.map(personRow).join('')}`;
}

function pickerHtml() {
  const preview = boardView(gameMatch.state, {
    you: gameMatch.you,
    flip: flipped(gameMatch.game, gameMatch.you),
    interactive: false,
    quiet: true,
  });
  let list = '<p class="dim">Looking for people who are available…</p>';
  if (gameMatch.people) {
    const chats = gameMatch.people.filter((row) => row.kind === 'Chat');
    const calls = gameMatch.people.filter((row) => row.kind === 'Call');
    list = gameMatch.people.length
      ? `${peopleHtml(chats, 'From chats')}${peopleHtml(calls, 'From calls')}`
      : '<p class="dim">Nobody is available until someone in your chats or calls has LibreSky open.</p>';
  }
  const ready = gameMatch.picked ? '' : ' disabled';
  return `<div class="game-play"><div class="game-board">${preview}</div><aside class="game-panel"><p class="game-status">Pick a side, then someone who is available.</p>${sideHtml()}<div class="game-people">${list}</div><div class="game-foot"><button type="button" class="primary" data-act="game-push"${ready}>Push</button></div></aside></div>`;
}

function playHtml() {
  const playable = canPlay();
  const board = boardView(gameMatch.state, {
    you: gameMatch.you,
    flip: flipped(gameMatch.game, gameMatch.you),
    interactive: playable,
    locked: !playable,
    selected: gameMatch.selected,
    prefix: gameMatch.prefix,
  });
  const promo = gameMatch.promos?.length ? promoHtml(gameMatch.promos) : '';
  const side = youLabel();
  const opponent = gameMatch.mode === 'net' && gameMatch.peerDid
    ? whoHtml({
      displayName: gameMatch.opponent,
      handle: gameMatch.peerHandle || '',
      did: gameMatch.peerDid,
      verification: gameMatch.peerVerification,
    }, { live: true, plain: true })
    : '';
  const facing = opponent ? `<div class="game-opponent">${opponent}</div>` : '';
  return `<div class="game-play"><div class="game-board">${promo}${board}</div><aside class="game-panel">${facing}<p class="game-status">${escapeHtml(statusLine())}</p>${side ? `<p class="dim game-you">You play ${escapeHtml(side)}</p>` : ''}${sideHtml()}${logHtml(gameMatch.state)}<div class="game-foot">${gameControls()}</div></aside></div>`;
}

function gameChromeHead(name, full) {
  const fullLabel = full ? 'Exit full screen' : 'Full screen';
  return `<div class="game-head"><h2 id="game-title">${escapeHtml(name)}</h2><div class="game-head-actions"><button type="button" class="icon-btn" data-act="game-full" aria-label="${escapeHtml(fullLabel)}" data-tip="${escapeHtml(fullLabel)}">${icon('expand')}</button><button type="button" class="icon-btn" data-act="game-close" aria-label="Close" data-tip="Close">${icon('close')}</button></div></div>`;
}

function paintMatch() {
  const stage = $('game-stage');
  if (!stage || !gameMatch) return;
  const full = $('game')?.classList.contains('is-full');
  const name = gameById(gameMatch.game).name;
  stage.innerHTML = `${gameChromeHead(name, full)}${gameMatch.mode === 'pick' ? pickerHtml() : playHtml()}`;
  if (gameMatch.mode === 'pick' || gameMatch.mode === 'net') showPresence(stage);
  paintGameChrome();
}

function openGameDialog() {
  const dialog = $('game');
  if (!dialog || dialog.open) return;
  try { dialog.showModal(); } catch { dialog.show(); }
}

function freshMatch(gameId, extra) {
  const game = gameById(gameId);
  haltGame();
  gameMatch = {
    seq: gameSeq,
    mode: 'ai',
    game: game.id,
    state: startGame(game.id),
    you: game.sides[0][0],
    opponent: 'LibreSky',
    convoId: '',
    rkey: '',
    accepted: true,
    declined: false,
    resigned: '',
    drawAgreed: false,
    drawFrom: '',
    thinking: false,
    selected: -1,
    prefix: [],
    promos: null,
    picked: '',
    people: null,
    hold: 0,
    brokeNoted: false,
    ...extra,
  };
  return gameMatch.seq;
}

function maybeThink() {
  if (!gameMatch || gameMatch.mode !== 'ai' || gameMatch.thinking || gameOver()) return;
  if (gameMatch.state.turn === gameMatch.you) return;
  const seq = gameMatch.seq;
  const state = gameMatch.state;
  gameMatch.thinking = true;
  paintMatch();
  const started = performance.now();
  setTimeout(() => {
    if (!gameMatch || gameMatch.seq !== seq) return;
    let move = '';
    try { move = chooseMove(state); } catch { move = ''; }
    const wait = Math.max(0, 280 - (performance.now() - started));
    setTimeout(() => {
      if (!gameMatch || gameMatch.seq !== seq) return;
      gameMatch.thinking = false;
      if (move) {
        const prev = gameMatch.state;
        const next = applyMove(prev, move);
        if (next) {
          gameMatch.state = next;
          soundMove(prev, next);
        }
      }
      gameMatch.selected = -1;
      gameMatch.prefix = [];
      gameMatch.promos = null;
      paintMatch();
    }, wait);
  }, 30);
}

function startAi(gameId) {
  freshMatch(gameId, { mode: 'ai', accepted: true, opponent: 'LibreSky' });
  paintMatch();
  openGameDialog();
  maybeThink();
}

function peerOf(convoId, preferDid) {
  const convo = convoById.get(convoId);
  const mine = myDid();
  const members = convo?.members || [];
  const other = members.find((member) => member?.did && member.did === preferDid && member.did !== mine)
    || members.find((member) => member?.did && member.did !== mine);
  return {
    did: other?.did || preferDid || '',
    name: other?.displayName || (other?.handle ? `@${other.handle}` : 'Someone'),
    avatar: other?.avatar || '',
    handle: other?.handle || '',
    verification: other?.verification,
  };
}

function beginNet(replay, convoId) {
  const peer = peerOf(convoId, replay.inviter === myDid() ? '' : replay.inviter);
  freshMatch(replay.game, {
    mode: 'net',
    state: replay.state,
    you: replay.you,
    opponent: peer.name,
    peerDid: peer.did,
    peerHandle: peer.handle,
    peerVerification: peer.verification,
    convoId,
    rkey: replay.rkey,
    accepted: replay.accepted,
    declined: replay.declined,
    resigned: replay.resigned || '',
    drawAgreed: Boolean(replay.drawAgreed),
    drawFrom: replay.drawOffer === 'you' || replay.drawOffer === 'them' ? replay.drawOffer : '',
  });
  paintMatch();
  openGameDialog();
  armGamePoll();
}

async function availablePlayers() {
  const { main } = await loadConvoPages();
  const mine = myDid();
  const seen = new Set();
  const rows = [];
  (main || []).forEach((convo) => {
    if (!convo?.id || convoIsRequest(convo)) return;
    const other = (convo.members || []).find((member) => member?.did && member.did !== mine);
    if (!other?.did || seen.has(other.did) || accountGone(other)) return;
    seen.add(other.did);
    rows.push({
      convoId: convo.id,
      did: other.did,
      name: other.displayName || (other.handle ? `@${other.handle}` : 'Someone'),
      handle: other.handle || '',
      avatar: other.avatar || '',
      verification: other.verification,
      kind: parseCallMessage(convo.lastMessage?.text) ? 'Call' : 'Chat',
    });
  });
  const slice = rows.slice(0, 40);
  await Promise.all(slice.map(async (row) => {
    if (cachedPresence(row.did)) return;
    try { await loadPresence(row.did); } catch { /* an unread presence stays off the list */ }
  }));
  return slice
    .filter((row) => cachedPresence(row.did)?.state === 'available')
    .sort((a, b) => a.name.localeCompare(b.name));
}

async function startPerson(gameId) {
  if (!signedIn()) {
    requireSignIn();
    return;
  }
  const seq = freshMatch(gameId, { mode: 'pick', accepted: false, opponent: '', people: null, picked: '' });
  paintMatch();
  openGameDialog();
  try {
    const people = await availablePlayers();
    if (!gameMatch || gameMatch.seq !== seq) return;
    gameMatch.people = people;
    paintMatch();
  } catch (error) {
    if (!gameMatch || gameMatch.seq !== seq) return;
    gameMatch.people = [];
    paintMatch();
    showError(error?.message || 'Could not load people.');
  }
}

async function pushInvite() {
  if (!gameMatch || gameMatch.mode !== 'pick' || !gameMatch.picked) return;
  const person = (gameMatch.people || []).find((row) => row.convoId === gameMatch.picked);
  if (!person) return;
  const seq = gameMatch.seq;
  const rkey = gameRkey();
  const button = $('game-stage')?.querySelector('[data-act="game-push"]');
  if (button) button.disabled = true;
  try {
    await api.sendMessage(person.convoId, gameLine(rkey, gameMatch.game, 'invite', gameMatch.you));
  } catch (error) {
    if (button?.isConnected) button.disabled = false;
    showError(error?.message || 'Could not push the invite.');
    return;
  }
  if (!gameMatch || gameMatch.seq !== seq) return;
  gameMatch.mode = 'net';
  gameMatch.convoId = person.convoId;
  gameMatch.rkey = rkey;
  gameMatch.opponent = person.name;
  gameMatch.accepted = false;
  gameMatch.state = startGame(gameMatch.game);
  holdGame();
  paintMatch();
  armGamePoll();
}

function setGameSide(side) {
  if (!gameMatch || gameMatch.mode === 'net' || gameMatch.state.moves.length) return;
  if (!gameById(gameMatch.game).sides.some(([id]) => id === side)) return;
  gameMatch.you = side;
  gameMatch.thinking = false;
  gameMatch.seq = ++gameSeq;
  paintMatch();
  maybeThink();
}

async function commitMove(move) {
  if (!gameMatch || !canPlay()) return;
  const next = applyMove(gameMatch.state, move);
  if (!next) return;
  const prev = gameMatch.state;
  const seq = gameMatch.seq;
  const convoId = gameMatch.convoId;
  const rkey = gameMatch.rkey;
  const game = gameMatch.game;
  const net = gameMatch.mode === 'net';
  gameMatch.state = next;
  gameMatch.selected = -1;
  gameMatch.prefix = [];
  gameMatch.promos = null;
  gameMatch.drawFrom = '';
  holdGame();
  soundMove(prev, next);
  paintMatch();
  if (!net) {
    maybeThink();
    return;
  }
  try {
    await api.sendMessage(convoId, gameLine(rkey, game, 'move', move));
    if (gameMatch?.seq === seq) holdGame();
  } catch (error) {
    if (gameMatch?.seq === seq && gameMatch.state === next) {
      gameMatch.state = prev;
      paintMatch();
    }
    showError(error?.message || 'The move did not send.');
  }
}

function onGameSquare(node) {
  if (!gameMatch || !canPlay()) return;
  const index = Number(node?.dataset.sq);
  if (!Number.isInteger(index)) return;
  const pick = pickSquare(gameMatch.state, gameMatch.selected, gameMatch.prefix, index);
  if (pick.promos) {
    gameMatch.promos = pick.promos;
    gameMatch.selected = pick.selected;
    gameMatch.prefix = pick.prefix;
    paintMatch();
    return;
  }
  if (pick.move) {
    commitMove(pick.move);
    return;
  }
  gameMatch.selected = pick.selected;
  gameMatch.prefix = pick.prefix;
  gameMatch.promos = null;
  paintMatch();
}

async function sendGame(kind, data = '') {
  if (!gameMatch || gameMatch.mode !== 'net') return;
  await api.sendMessage(gameMatch.convoId, gameLine(gameMatch.rkey, gameMatch.game, kind, data));
  holdGame();
}

async function resignGame() {
  if (!gameMatch || gameOver()) return;
  if (gameMatch.mode === 'net') {
    if (!gameMatch.accepted) return;
    try { await sendGame('resign'); } catch (error) {
      showError(error?.message || 'Could not resign.');
      return;
    }
  }
  if (!gameMatch) return;
  gameMatch.resigned = 'you';
  gameMatch.thinking = false;
  gameMatch.seq = ++gameSeq;
  playGameSound('lose');
  paintMatch();
}

async function offerDraw() {
  if (!gameMatch || gameOver() || gameMatch.drawFrom) return;
  if (gameMatch.mode === 'ai') {
    gameMatch.drawAgreed = true;
    gameMatch.thinking = false;
    gameMatch.seq = ++gameSeq;
    playGameSound('draw');
    paintMatch();
    return;
  }
  if (!gameMatch.accepted) return;
  try { await sendGame('draw'); } catch (error) {
    showError(error?.message || 'Could not offer a draw.');
    return;
  }
  if (!gameMatch) return;
  gameMatch.drawFrom = 'you';
  paintMatch();
}

async function answerDraw(yes) {
  if (!gameMatch || gameMatch.mode !== 'net' || gameMatch.drawFrom !== 'them') return;
  try { await sendGame(yes ? 'yes' : 'no'); } catch (error) {
    showError(error?.message || 'Could not answer the draw.');
    return;
  }
  if (!gameMatch) return;
  if (yes) {
    gameMatch.drawAgreed = true;
    playGameSound('draw');
  }
  gameMatch.drawFrom = '';
  paintMatch();
}

function rematch() {
  if (!gameMatch || gameMatch.mode === 'pick') return;
  if (gameMatch.mode === 'net') {
    const convoId = gameMatch.convoId;
    const game = gameMatch.game;
    const you = gameMatch.you;
    const rkey = gameRkey();
    gameMatch.state = startGame(game);
    gameMatch.rkey = rkey;
    gameMatch.resigned = '';
    gameMatch.drawAgreed = false;
    gameMatch.drawFrom = '';
    gameMatch.declined = false;
    gameMatch.thinking = false;
    gameMatch.accepted = false;
    gameMatch.selected = -1;
    gameMatch.prefix = [];
    gameMatch.promos = null;
    gameMatch.seq = ++gameSeq;
    paintMatch();
    armGamePoll();
    api.sendMessage(convoId, gameLine(rkey, game, 'invite', you)).catch((error) => {
      showError(error?.message || 'Could not offer a rematch.');
    });
    return;
  }
  gameMatch.state = startGame(gameMatch.game);
  gameMatch.resigned = '';
  gameMatch.drawAgreed = false;
  gameMatch.drawFrom = '';
  gameMatch.declined = false;
  gameMatch.thinking = false;
  gameMatch.selected = -1;
  gameMatch.prefix = [];
  gameMatch.promos = null;
  gameMatch.seq = ++gameSeq;
  paintMatch();
  maybeThink();
}

async function toggleGameFull() {
  const dialog = $('game');
  if (!dialog) return;
  if (dialog.classList.contains('is-full')) {
    dialog.classList.remove('is-full');
    if (document.fullscreenElement) await document.exitFullscreen?.().catch(() => {});
  } else {
    dialog.classList.add('is-full');
    try { await dialog.requestFullscreen?.(); } catch { /* the dialog still fills the window */ }
  }
  paintMatch();
}

async function loadGameLog(convoId, rkey = '') {
  const all = [];
  let cursor = '';
  for (let page = 0; page < 4; page += 1) {
    const data = await api.getMessages(convoId, cursor || undefined);
    const batch = data?.messages || [];
    all.push(...batch);
    const seen = !rkey || all.some((message) => {
      const parsed = parseGameMessage(message?.text);
      return parsed?.rkey === rkey && parsed.kind === 'invite';
    });
    if (seen || !data?.cursor || data.cursor === cursor || !batch.length) break;
    cursor = data.cursor;
  }
  return all;
}

function adoptNet(replay) {
  let changed = false;
  const setFlag = (key, value) => {
    if (gameMatch[key] !== value) {
      gameMatch[key] = value;
      changed = true;
    }
  };
  if (replay.accepted) setFlag('accepted', true);
  if (replay.declined) setFlag('declined', true);
  if (replay.resigned && gameMatch.resigned !== replay.resigned) {
    playGameSound(replay.resigned === 'you' ? 'lose' : 'win');
  }
  if (replay.resigned) setFlag('resigned', replay.resigned);
  if (replay.drawAgreed && !gameMatch.drawAgreed) playGameSound('draw');
  if (replay.drawAgreed) setFlag('drawAgreed', true);
  const held = Date.now() < (gameMatch.hold || 0);
  const serverMoves = replay.state?.moves?.length || 0;
  const localMoves = gameMatch.state?.moves?.length || 0;
  if (held && serverMoves <= localMoves) return changed;
  if (serverMoves >= localMoves) {
    const same = serverMoves === localMoves && gameMatch.state.moves.every((move, index) => move === replay.state.moves[index]);
    if (!same) {
      const prev = gameMatch.state;
      gameMatch.state = replay.state;
      gameMatch.selected = -1;
      gameMatch.prefix = [];
      gameMatch.promos = null;
      changed = true;
      if (serverMoves > localMoves) soundMove(prev, replay.state);
    }
    const offer = replay.drawOffer === 'you' || replay.drawOffer === 'them' ? replay.drawOffer : '';
    if (gameMatch.drawFrom !== offer) {
      gameMatch.drawFrom = offer;
      changed = true;
    }
  }
  if (replay.broken && !gameMatch.brokeNoted) {
    gameMatch.brokeNoted = true;
    toast('That game could not be read.');
  }
  return changed;
}

function armGamePoll() {
  clearInterval(gamePoll);
  gamePoll = setInterval(() => { syncGame(); }, 2000);
}

async function syncGame() {
  if (!gameMatch || gameMatch.mode !== 'net' || !gameMatch.convoId || !gameMatch.rkey) return;
  const seq = gameMatch.seq;
  const convoId = gameMatch.convoId;
  const rkey = gameMatch.rkey;
  let messages = [];
  try {
    messages = await loadGameLog(convoId, rkey);
  } catch {
    return;
  }
  if (!gameMatch || gameMatch.seq !== seq) return;
  const replay = replayGame(messages, rkey, myDid());
  if (!replay) return;
  if (adoptNet(replay)) paintMatch();
  const newest = messages[0];
  if (parseGameMessage(newest?.text)) api.markConvoRead(convoId).catch(() => {});
}

async function acceptGame(convoId, rkey) {
  if (!convoId || !rkey) return;
  const key = `${convoId}:${rkey}`;
  settledGames.add(key);
  if (gameInvite?.key === key) {
    gameInvite = null;
    badgeMemory.game = '';
    paintGameChrome();
  }
  try {
    const messages = await loadGameLog(convoId, rkey);
    const replay = replayGame(messages, rkey, myDid());
    if (!replay || replay.declined) {
      settledGames.delete(key);
      toast('That invite is no longer open.');
      return;
    }
    if (!replay.accepted) {
      await api.sendMessage(convoId, gameLine(rkey, replay.game, 'accept'));
      replay.accepted = true;
    }
    beginNet(replay, convoId);
    api.markConvoRead(convoId).catch(() => {});
  } catch (error) {
    settledGames.delete(key);
    showError(error?.message || 'Could not accept the game.');
  }
}

async function declineGame(convoId, rkey, gameId) {
  if (!convoId || !rkey) return;
  const key = `${convoId}:${rkey}`;
  ignoredGames.add(key);
  if (gameInvite?.key === key) {
    gameInvite = null;
    badgeMemory.game = '';
  }
  paintGameChrome();
  const thread = $('view')?.querySelector('.chat-thread');
  thread?.querySelectorAll('.game-banner').forEach((node) => node.remove());
  try {
    await api.sendMessage(convoId, gameLine(rkey, gameId || 'chess', 'decline'));
    api.markConvoRead(convoId).catch(() => {});
  } catch (error) {
    ignoredGames.delete(key);
    showError(error?.message || 'Could not decline.');
  }
}

async function openSavedGame(convoId, rkey) {
  if (!convoId || !rkey) return;
  try {
    const messages = await loadGameLog(convoId, rkey);
    const replay = replayGame(messages, rkey, myDid());
    if (!replay || replay.declined) {
      toast('That game is not in the chat.');
      return;
    }
    beginNet(replay, convoId);
  } catch (error) {
    showError(error?.message || 'Could not open the game.');
  }
}

function inviteName(id) {
  if (isArcade(id)) return arcadeTitle(id);
  return gameById(id).name;
}

function findGameInvite(convos) {
  const mine = myDid();
  let best = null;
  (convos || []).forEach((convo) => {
    const last = convo?.lastMessage;
    const play = parsePlayMessage(last?.text);
    if (play && convo?.id) {
      const sender = messageSender(last);
      if (!sender || sender === mine) return;
      const sent = new Date(last.sentAt || 0).getTime();
      if (!Number.isFinite(sent) || Date.now() - sent > 6 * 60 * 60 * 1000) return;
      const key = `${convo.id}:${play.room}`;
      if (ignoredGames.has(key) || settledGames.has(key)) return;
      const other = (convo.members || []).find((member) => member?.did === sender)
        || (convo.members || []).find((member) => member?.did && member.did !== mine);
      const offer = {
        key,
        rkey: play.room,
        room: play.room,
        game: play.game,
        convoId: convo.id,
        name: other?.displayName || (other?.handle ? `@${other.handle}` : 'Someone'),
        avatar: other?.avatar || '',
        sentAt: last.sentAt || '',
      };
      if (!best || String(offer.sentAt) > String(best.sentAt)) best = offer;
      return;
    }
    const parsed = parseGameMessage(last?.text);
    if (!parsed || parsed.kind !== 'invite' || !convo?.id) return;
    const sender = messageSender(last);
    if (!sender || sender === mine) return;
    const sent = new Date(last.sentAt || 0).getTime();
    if (!Number.isFinite(sent) || Date.now() - sent > 6 * 60 * 60 * 1000) return;
    const key = `${convo.id}:${parsed.rkey}`;
    if (ignoredGames.has(key) || settledGames.has(key)) return;
    const other = (convo.members || []).find((member) => member?.did === sender)
      || (convo.members || []).find((member) => member?.did && member.did !== mine);
    const offer = {
      key,
      rkey: parsed.rkey,
      game: parsed.game,
      convoId: convo.id,
      name: other?.displayName || (other?.handle ? `@${other.handle}` : 'Someone'),
      avatar: other?.avatar || '',
      sentAt: last.sentAt || '',
    };
    if (!best || String(offer.sentAt) > String(best.sentAt)) best = offer;
  });
  return best;
}

function considerTurn(live, convoId, messageId, sentAt) {
  if (!live) return;
  const done = !live.accepted || live.declined || live.resigned || live.drawAgreed || resultOf(live.state).over || live.state.turn !== live.you;
  if (done) {
    if (gameTurn?.rkey === live.rkey) {
      gameTurn = null;
      paintGameChrome();
    }
    return;
  }
  const key = `${convoId}:${live.rkey}`;
  if (ignoredGames.has(key)) return;
  const peer = peerOf(convoId, live.inviter === myDid() ? '' : live.inviter);
  const id = messageId || `${live.rkey}:${live.state.moves.length}`;
  const fresh = id !== badgeMemory.gameTurn;
  gameTurn = {
    key,
    rkey: live.rkey,
    game: live.game,
    convoId,
    name: peer.name,
    avatar: peer.avatar,
    id,
  };
  badgeMemory.gameTurn = id;
  paintGameChrome();
  const looking = $('game')?.open && gameMatch?.rkey === live.rkey;
  const sent = new Date(sentAt || 0).getTime();
  const freshEnough = Number.isFinite(sent) && Date.now() - sent < 2 * 60 * 1000;
  if (fresh && !looking && freshEnough) {
    playSound('notifications');
    toast(`Your move in ${gameById(live.game).name}.`);
    api.markConvoRead(convoId).catch(() => {});
  }
}

async function noteGameTurn(convos) {
  const mine = myDid();
  const hit = (convos || []).find((convo) => {
    const parsed = parseGameMessage(convo?.lastMessage?.text);
    if (!parsed || parsed.kind === 'invite' || parsed.kind === 'decline') return false;
    const sender = messageSender(convo.lastMessage);
    return Boolean(sender && sender !== mine && convo.id);
  });
  if (!hit) {
    if (gameTurn) {
      const convo = (convos || []).find((row) => row.id === gameTurn.convoId);
      const parsed = parseGameMessage(convo?.lastMessage?.text);
      const sender = messageSender(convo?.lastMessage);
      if (!parsed || sender === mine || parsed.kind === 'resign' || parsed.kind === 'decline') {
        gameTurn = null;
        paintGameChrome();
      }
    }
    return;
  }
  const messageId = hit.lastMessage?.id || hit.lastMessage?.sentAt || '';
  if (messageId && messageId === badgeMemory.gameTurn && gameTurn) {
    paintGameChrome();
    return;
  }
  try {
    const messages = await loadGameLog(hit.id);
    const live = activeMatch(messages, mine);
    if (live) considerTurn(live, hit.id, messageId || `${live.rkey}:${live.state.moves.length}`, hit.lastMessage?.sentAt);
  } catch {
    /* the next pass can try */
  }
}

function surfaceGames(convos) {
  const invite = findGameInvite(convos);
  const fresh = Boolean(invite) && invite.key !== badgeMemory.game;
  gameInvite = invite;
  badgeMemory.game = invite ? invite.key : '';
  paintGameChrome();
  if (fresh) {
    playSound('notifications');
    if (invite.convoId) api.markConvoRead(invite.convoId).catch(() => {});
  }
  noteGameTurn(convos);
}

function paintPageInvites() {
  const slot = $('game-invites');
  if (!slot) return;
  const cards = [];
  if (gameInvite) {
    const name = inviteName(gameInvite.game);
    const room = escapeHtml(gameInvite.room || '');
    cards.push(`<div class="game-invite-card">${avatar(gameInvite.avatar, gameInvite.name)}<span><strong>${escapeHtml(name)}</strong><span>${escapeHtml(gameInvite.name)} wants to play</span></span><button type="button" class="primary small" data-act="game-accept" data-convo="${escapeHtml(gameInvite.convoId)}" data-rkey="${escapeHtml(gameInvite.rkey)}" data-room="${room}" data-game="${escapeHtml(gameInvite.game)}">Accept</button><button type="button" class="danger mini" data-act="game-decline" data-convo="${escapeHtml(gameInvite.convoId)}" data-rkey="${escapeHtml(gameInvite.rkey)}" data-room="${room}" data-game="${escapeHtml(gameInvite.game)}">Decline</button></div>`);
  }
  if (gameTurn && gameTurn.key !== gameInvite?.key) {
    const name = gameById(gameTurn.game).name;
    cards.push(`<div class="game-invite-card">${avatar(gameTurn.avatar, gameTurn.name)}<span><strong>Your move</strong><span>${escapeHtml(name)} with ${escapeHtml(gameTurn.name)}</span></span><button type="button" class="primary small" data-act="game-open" data-convo="${escapeHtml(gameTurn.convoId)}" data-rkey="${escapeHtml(gameTurn.rkey)}">Open</button></div>`);
  }
  slot.innerHTML = cards.join('');
}

function paintGameChrome() {
  const bar = $('game-invite');
  const turn = gameTurn && !($('game')?.open && gameMatch?.rkey === gameTurn.rkey) ? gameTurn : null;
  if (bar) {
    if (gameInvite) {
      const name = inviteName(gameInvite.game);
      const room = escapeHtml(gameInvite.room || '');
      bar.hidden = false;
      bar.innerHTML = `${avatar(gameInvite.avatar, gameInvite.name)}<span class="incoming-call-copy"><strong>${escapeHtml(name)}</strong><span>${escapeHtml(gameInvite.name)} wants to play</span></span><button type="button" class="primary small" data-act="game-accept" data-convo="${escapeHtml(gameInvite.convoId)}" data-rkey="${escapeHtml(gameInvite.rkey)}" data-room="${room}" data-game="${escapeHtml(gameInvite.game)}">Accept</button><button type="button" class="danger mini" data-act="game-decline" data-convo="${escapeHtml(gameInvite.convoId)}" data-rkey="${escapeHtml(gameInvite.rkey)}" data-room="${room}" data-game="${escapeHtml(gameInvite.game)}">Decline</button>`;
    } else if (turn) {
      const name = gameById(turn.game).name;
      bar.hidden = false;
      bar.innerHTML = `${avatar(turn.avatar, turn.name)}<span class="incoming-call-copy"><strong>Your move</strong><span>${escapeHtml(name)} with ${escapeHtml(turn.name)}</span></span><button type="button" class="primary small" data-act="game-open" data-convo="${escapeHtml(turn.convoId)}" data-rkey="${escapeHtml(turn.rkey)}">Open</button>`;
    } else {
      bar.hidden = true;
      bar.innerHTML = '';
    }
  }
  paintPageInvites();
}

function gameBannerHtml(live, convoId) {
  const name = gameById(live.game).name;
  const key = `${convoId}:${live.rkey}`;
  if (ignoredGames.has(key) || settledGames.has(key) || live.declined) return '';
  if (!live.accepted && live.inviter !== myDid()) {
    return `<div class="game-banner"><span>${escapeHtml(name)} invite</span><button type="button" class="primary small" data-act="game-accept" data-convo="${escapeHtml(convoId)}" data-rkey="${escapeHtml(live.rkey)}">Accept</button><button type="button" class="danger mini" data-act="game-decline" data-convo="${escapeHtml(convoId)}" data-rkey="${escapeHtml(live.rkey)}" data-game="${escapeHtml(live.game)}">Decline</button></div>`;
  }
  const openHere = $('game')?.open && gameMatch?.rkey === live.rkey;
  if (live.accepted && !live.resigned && !live.drawAgreed && !resultOf(live.state).over && live.state.turn === live.you && !openHere) {
    return `<div class="game-banner"><span>Your move in ${escapeHtml(name)}</span><button type="button" class="primary small" data-act="game-open" data-convo="${escapeHtml(convoId)}" data-rkey="${escapeHtml(live.rkey)}">Open</button></div>`;
  }
  return '';
}

function newestGameSignal(messages, rkey) {
  return (messages || []).reduce((best, message) => {
    const parsed = parseGameMessage(message?.text);
    if (!parsed || (rkey && parsed.rkey !== rkey)) return best;
    if (!best || String(message?.sentAt || '') > String(best.sentAt || '')) return message;
    return best;
  }, null);
}

async function paintGameChat(messages, peerDid, convoId, announce) {
  const thread = $('view')?.querySelector('.chat-thread');
  if (!thread || !convoId) return;
  const token = ++gameChatToken;
  let source = messages || [];
  let live = activeMatch(source, myDid());
  if (!live && source.some((message) => parseGameMessage(message?.text))) {
    try {
      source = await loadGameLog(convoId);
      if (token !== gameChatToken) return;
      live = activeMatch(source, myDid());
    } catch {
      live = null;
    }
  }
  if (token !== gameChatToken) return;
  thread.querySelectorAll('.game-banner').forEach((node) => node.remove());
  if (live) {
    const html = gameBannerHtml(live, convoId);
    if (html) {
      const reply = thread.querySelector('.reply-bar');
      if (reply) reply.insertAdjacentHTML('beforebegin', html);
      else thread.insertAdjacentHTML('beforeend', html);
    }
  }
  paintPlayBanner(messages, convoId);
  if (!live || !announce) return;
  const newest = newestGameSignal(source, live.rkey);
  if (newest && messageSender(newest) !== myDid()) {
    considerTurn(live, convoId, newest.id || newest.sentAt || `${live.rkey}:${live.state.moves.length}`, newest.sentAt);
  }
}

function releaseArcadeHold() {
  arcadeKeys.clear();
  arcadeButtons.clear();
  if (arcade?.state?.id === 'pong') arcadePress('stop');
  if (arcade?.state?.id === 'hockey') hockeyPress();
  if (arcade?.state?.id === 'soccer') soccerSlide();
  if (arcade?.state?.id === 'tanks') tanksPress();
}

function stopArcade() {
  arcadeKeys.clear();
  arcadeButtons.clear();
  if (arcadeTimer) clearInterval(arcadeTimer);
  arcadeTimer = 0;
  const current = arcade;
  arcade = null;
  if (current?.usesMesh) stopMesh();
}

function arcadeState(id, seed) {
  if (id === 'snakes') return startSnakes(seed);
  if (id === 'hockey') return startHockey(seed);
  if (id === 'soccer') return startSoccer(seed);
  if (id === 'cycles') return startCycles(seed);
  if (id === 'tanks') return startTanks(seed);
  return startPong(seed);
}

function arcadeStatus() {
  if (!arcade) return '';
  if (arcade.mode === 'wait') return 'Waiting for the host…';
  const state = arcade.state;
  if (!state) return '';
  if (state.id === 'pong' || state.id === 'hockey' || state.id === 'soccer' || state.id === 'tanks') {
    if (state.over) return (arcade.role === 'guest' ? state.winner === 'right' : state.winner === 'left') ? 'You win' : 'They win';
    if (state.id === 'soccer') {
      const side = arcade.role === 'guest' ? 'right' : 'left';
      const line = (state.pick?.[side] ?? 0) + 1;
      return `${state.score[0]} – ${state.score[1]} · Rod ${line} · Space kicks`;
    }
    if (state.id === 'tanks') return `${state.score[0]} – ${state.score[1]} · Turn, drive, and fire`;
    return `${state.score[0]} – ${state.score[1]}`;
  }
  if (state.over) {
    if (state.winner === 'draw') return 'Draw';
    const mine = arcade.role === 'guest' ? 'right' : 'left';
    return state.winner === mine ? 'You win' : 'They win';
  }
  if (state.id === 'cycles') return 'Leave a wall. Do not hit one.';
  return state.id === 'snakes' ? 'Eat the food. Do not hit a wall or a snake.' : 'First to five.';
}

function padDir(dir, label, turn) {
  const glyph = icon('back').replace('class="ico"', `class="ico" style="transform:rotate(${turn})"`);
  return `<button type="button" class="icon-btn" data-act="arcade-dir" data-dir="${dir}" aria-label="${label}" data-tip="${label}">${glyph}</button>`;
}

function arcadePad() {
  if (!arcade?.state) return '';
  if (arcade.state.id === 'pong') {
    return `<div class="arcade-pad">${padDir('up', 'Up', '-90deg')}${padDir('down', 'Down', '90deg')}<button type="button" class="icon-btn" data-act="arcade-dir" data-dir="stop" aria-label="Stop" data-tip="Stop">${icon('stop')}</button></div>`;
  }
  if (arcade.state.id === 'tanks') {
    return `<div class="arcade-pad">${padDir('left', 'Left', '0deg')}${padDir('up', 'Drive', '-90deg')}${padDir('right', 'Right', '180deg')}<button type="button" class="arcade-kick" data-act="arcade-fire" aria-label="Fire" data-tip="Fire">Fire</button></div>`;
  }
  const kick = arcade.state.id === 'soccer'
    ? '<button type="button" class="arcade-kick" data-act="arcade-kick" aria-label="Kick" data-tip="Kick">Kick</button>'
    : '';
  return `<div class="arcade-pad">${padDir('up', 'Up', '-90deg')}${padDir('left', 'Left', '0deg')}${padDir('down', 'Down', '90deg')}${padDir('right', 'Right', '180deg')}${kick}</div>`;
}

function paintArcade() {
  const stage = $('game-stage');
  if (!stage || !arcade) return;
  arcadeButtons.clear();
  if (arcade.state?.id === 'pong') arcadePress(pongDir());
  if (arcade.state?.id === 'hockey') hockeyPress();
  if (arcade.state?.id === 'soccer') soccerSlide();
  if (arcade.state?.id === 'tanks') tanksPress();
  if (arcade.state?.over) arcade.paintedOver = true;
  const full = $('game')?.classList.contains('is-full');
  const name = arcadeTitle(arcade.game || arcade.state?.id || 'pong');
  const again = arcade.state?.over && arcade.mode !== 'pick' && arcade.mode !== 'wait'
    ? '<div class="game-foot"><button type="button" class="primary small" data-act="arcade-again">Play again</button></div>'
    : '';
  const room = arcade.room ? `<p class="dim">Room ${escapeHtml(arcade.room)}</p>` : '';
  let people = '';
  if (arcade.mode === 'pick') {
    const rows = (arcade.people || []).map((row) => {
      const pressed = arcade.picked === row.convoId ? 'true' : 'false';
      return `<button type="button" class="person" data-act="arcade-pick" data-convo="${escapeHtml(row.convoId)}" aria-pressed="${pressed}">${avatar(row.avatar, row.name)}<span class="person-link">${escapeHtml(row.name)}</span></button>`;
    }).join('');
    people = `<div class="game-people">${rows || '<p class="dim">Nobody is available. Share the room code.</p>'}</div><div class="game-foot"><button type="button" class="primary" data-act="arcade-push"${arcade.picked ? '' : ' disabled'}>Push</button></div>`;
  }
  const width = arcade.state?.w || 640;
  const height = arcade.state?.h || 360;
  stage.innerHTML = `${gameChromeHead(name, full)}<div class="game-play"><canvas class="arcade-canvas" id="arcade-canvas" width="${width}" height="${height}"></canvas><aside class="game-panel"><p class="game-status" id="arcade-status">${escapeHtml(arcadeStatus())}</p>${room}${arcadePad()}${again}${people}</aside></div>`;
  const canvas = stage.querySelector('#arcade-canvas');
  if (canvas && arcade.state) drawArcade(arcade.state, canvas.getContext('2d'));
}

function drawArcadeNow() {
  const canvas = $('arcade-canvas');
  const status = $('arcade-status');
  if (status) status.textContent = arcadeStatus();
  if (canvas && arcade?.state) drawArcade(arcade.state, canvas.getContext('2d'));
}

function arcadeCueState(state) {
  if (!state) return null;
  if (state.id === 'snakes') {
    return {
      id: 'snakes',
      over: Boolean(state.over),
      winner: state.winner || '',
      tick: state.tick || 0,
      snakes: (state.snakes || []).map((snake) => ({ alive: Boolean(snake.alive), length: snake.body?.length || 0 })),
    };
  }
  if (state.id === 'cycles') {
    return {
      id: 'cycles',
      over: Boolean(state.over),
      winner: state.winner || '',
      tick: state.tick || 0,
      riders: (state.riders || []).map((rider) => ({ alive: Boolean(rider.alive) })),
    };
  }
  if (state.id === 'hockey') {
    return {
      id: 'hockey',
      over: Boolean(state.over),
      winner: state.winner || '',
      h: state.h,
      score: [state.score?.[0] || 0, state.score?.[1] || 0],
      puck: { y: state.puck?.y, vx: state.puck?.vx, vy: state.puck?.vy },
    };
  }
  if (state.id === 'tanks') {
    const shot = (state.shots || []).find((item) => item.alive) || {};
    return {
      id: 'tanks',
      over: Boolean(state.over),
      winner: state.winner || '',
      h: state.h,
      score: [state.score?.[0] || 0, state.score?.[1] || 0],
      ball: { y: shot.y, vx: shot.vx, vy: shot.vy },
    };
  }
  return {
    id: state.id === 'soccer' ? 'soccer' : 'pong',
    over: Boolean(state.over),
    winner: state.winner || '',
    h: state.h,
    score: [state.score?.[0] || 0, state.score?.[1] || 0],
    ball: { y: state.ball?.y, vx: state.ball?.vx, vy: state.ball?.vy },
  };
}

function hearArcade(before, after) {
  if (!before || !after) return;
  arcadeCues(before, after, arcade?.role || 'host').forEach(playArcadeSound);
}

function runArcade() {
  if (arcadeTimer) clearInterval(arcadeTimer);
  const pace = arcade?.state?.id === 'snakes' ? 140 : arcade?.state?.id === 'cycles' ? 110 : 32;
  arcadeTimer = setInterval(() => {
    if (!arcade || arcade.mode === 'wait' || !arcade.state) return;
    if (arcade.role !== 'guest' && !arcade.state.over) {
      const before = arcadeCueState(arcade.state);
      if (arcade.state.id === 'pong') stepPong(arcade.state);
      else if (arcade.state.id === 'hockey') stepHockey(arcade.state);
      else if (arcade.state.id === 'soccer') stepSoccer(arcade.state);
      else if (arcade.state.id === 'tanks') stepTanks(arcade.state);
      else if (arcade.state.id === 'cycles') stepCycles(arcade.state, { ai: arcade.role === 'ai' });
      else stepSnakes(arcade.state, { ai: arcade.role === 'ai' });
      hearArcade(before, arcadeCueState(arcade.state));
      const paced = arcade.state.id === 'pong' || arcade.state.id === 'hockey' || arcade.state.id === 'soccer' || arcade.state.id === 'tanks';
      if (arcade.role === 'host' && arcade.usesMesh && arcade.state.tick % (paced ? 2 : 1) === 0) {
        sendMesh(JSON.stringify({ t: 'st', s: arcade.state }));
      }
    }
    if (arcade.state?.over && !arcade.paintedOver) {
      arcade.paintedOver = true;
      paintArcade();
      return;
    }
    drawArcadeNow();
  }, pace);
}

function onArcadeData(raw) {
  if (!arcade) return;
  let message = null;
  try { message = JSON.parse(raw); } catch { message = null; }
  if (!message) return;
  if (arcade.role === 'guest' && message.t === 'st' && message.s?.id) {
    const first = arcade.mode === 'wait';
    const wasOver = Boolean(arcade.state?.over);
    const before = arcadeCueState(arcade.state);
    arcade.state = message.s;
    arcade.game = message.s.id;
    arcade.mode = 'play';
    const nowOver = Boolean(arcade.state.over);
    if (!first) hearArcade(before, arcadeCueState(arcade.state));
    if (first || wasOver !== nowOver) {
      arcade.paintedOver = nowOver;
      paintArcade();
    } else drawArcadeNow();
    return;
  }
  if (arcade.role === 'host' && message.t === 'again') {
    if (arcade.state?.over) restartArcade();
    return;
  }
  if (arcade.role === 'host' && message.t === 'in' && arcade.state) {
    if (arcade.state.id === 'pong') queuePong(arcade.state, 'right', Number(message.pad) || 0);
    else if (arcade.state.id === 'hockey') {
      queueHockey(arcade.state, 'right', 'x', Number(message.x) || 0);
      queueHockey(arcade.state, 'right', 'y', Number(message.y) || 0);
    } else if (arcade.state.id === 'soccer') {
      if (message.rod) queueSoccer(arcade.state, 'right', 'rod', Number(message.rod) || 0);
      queueSoccer(arcade.state, 'right', 'y', Number(message.y) || 0);
      if (message.kick) queueSoccer(arcade.state, 'right', 'kick', 1);
    } else if (arcade.state.id === 'tanks') {
      queueTanks(arcade.state, 'right', 'turn', Number(message.turn) || 0);
      queueTanks(arcade.state, 'right', 'go', Number(message.go) || 0);
      if (message.fire) queueTanks(arcade.state, 'right', 'fire', 1);
    } else if (arcade.state.id === 'cycles') queueDir(arcade.state.riders[1], Number(message.dir));
    else queueDir(arcade.state.snakes[1], Number(message.dir));
  }
}

function pongDir() {
  const up = arcadeKeys.has('up') || arcadeButtons.has('up');
  const down = arcadeKeys.has('down') || arcadeButtons.has('down');
  if (up && !down) return 'up';
  if (down && !up) return 'down';
  return 'stop';
}

function hockeyAxes() {
  const up = arcadeKeys.has('up') || arcadeButtons.has('up');
  const down = arcadeKeys.has('down') || arcadeButtons.has('down');
  const left = arcadeKeys.has('left') || arcadeButtons.has('left');
  const right = arcadeKeys.has('right') || arcadeButtons.has('right');
  return {
    x: left && !right ? -1 : right && !left ? 1 : 0,
    y: up && !down ? -1 : down && !up ? 1 : 0,
  };
}

function hockeyPress() {
  if (!arcade?.state || arcade.state.id !== 'hockey' || arcade.mode === 'wait') return;
  const guest = arcade.role === 'guest';
  const side = guest ? 'right' : 'left';
  const axes = hockeyAxes();
  queueHockey(arcade.state, side, 'x', axes.x);
  queueHockey(arcade.state, side, 'y', axes.y);
  if (guest && arcade.usesMesh) sendMesh(JSON.stringify({ t: 'in', x: axes.x, y: axes.y }));
}

function soccerSide() {
  return arcade?.role === 'guest' ? 'right' : 'left';
}

function soccerSlide() {
  if (!arcade?.state || arcade.state.id !== 'soccer' || arcade.mode === 'wait') return;
  const y = (arcadeKeys.has('up') || arcadeButtons.has('up')) && !(arcadeKeys.has('down') || arcadeButtons.has('down'))
    ? -1
    : (arcadeKeys.has('down') || arcadeButtons.has('down')) && !(arcadeKeys.has('up') || arcadeButtons.has('up'))
      ? 1
      : 0;
  queueSoccer(arcade.state, soccerSide(), 'y', y);
  if (arcade.role === 'guest' && arcade.usesMesh) sendMesh(JSON.stringify({ t: 'in', y, rod: 0 }));
}

function soccerKickNow() {
  if (!arcade?.state || arcade.state.id !== 'soccer' || arcade.mode === 'wait' || arcade.state.over) return;
  if (arcade.role !== 'guest') queueSoccer(arcade.state, soccerSide(), 'kick', 1);
  if (arcade.role === 'guest' && arcade.usesMesh) {
    const y = (arcadeKeys.has('up') || arcadeButtons.has('up')) && !(arcadeKeys.has('down') || arcadeButtons.has('down'))
      ? -1
      : (arcadeKeys.has('down') || arcadeButtons.has('down')) && !(arcadeKeys.has('up') || arcadeButtons.has('up'))
        ? 1
        : 0;
    sendMesh(JSON.stringify({ t: 'in', y, rod: 0, kick: 1 }));
  }
}

function soccerNudge(dir) {
  if (!arcade?.state || arcade.state.id !== 'soccer' || arcade.mode === 'wait') return;
  const rod = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
  if (!rod) return;
  queueSoccer(arcade.state, soccerSide(), 'rod', rod);
  if (arcade.role === 'guest' && arcade.usesMesh) {
    const y = (arcadeKeys.has('up') || arcadeButtons.has('up')) && !(arcadeKeys.has('down') || arcadeButtons.has('down'))
      ? -1
      : (arcadeKeys.has('down') || arcadeButtons.has('down')) && !(arcadeKeys.has('up') || arcadeButtons.has('up'))
        ? 1
        : 0;
    sendMesh(JSON.stringify({ t: 'in', y, rod }));
  }
  const status = $('arcade-status');
  if (status) status.textContent = arcadeStatus();
}

function restartArcade() {
  if (!arcade) return;
  if (arcade.role === 'guest') {
    if (arcade.usesMesh) sendMesh(JSON.stringify({ t: 'again' }));
    return;
  }
  const next = arcadeState(arcade.game || arcade.state?.id, (Date.now() % 100000) + 1);
  if (arcade.role === 'ai') next.ai = true;
  arcade.state = next;
  arcade.mode = 'play';
  arcade.paintedOver = false;
  if (arcade.usesMesh) sendMesh(JSON.stringify({ t: 'st', s: arcade.state }));
  paintArcade();
}

function arcadePress(dir) {
  if (!arcade?.state || arcade.mode === 'wait') return;
  const guest = arcade.role === 'guest';
  if (arcade.state.id === 'pong') {
    const pad = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
    const side = guest ? 'right' : 'left';
    queuePong(arcade.state, side, pad);
    if (guest) sendMesh(JSON.stringify({ t: 'in', pad }));
    return;
  }
  const map = { up: 0, right: 1, down: 2, left: 3 };
  if (map[dir] == null) return;
  const rider = arcade.state.id === 'cycles'
    ? (guest ? arcade.state.riders[1] : arcade.state.riders[0])
    : (guest ? arcade.state.snakes[1] : arcade.state.snakes[0]);
  queueDir(rider, map[dir]);
  if (guest) sendMesh(JSON.stringify({ t: 'in', dir: map[dir] }));
}

function tanksAxes() {
  const left = arcadeKeys.has('left') || arcadeButtons.has('left');
  const right = arcadeKeys.has('right') || arcadeButtons.has('right');
  const go = arcadeKeys.has('up') || arcadeButtons.has('up');
  return {
    turn: left && !right ? -1 : right && !left ? 1 : 0,
    go: go ? 1 : 0,
  };
}

function tanksPress(fire) {
  if (!arcade?.state || arcade.state.id !== 'tanks' || arcade.mode === 'wait') return;
  const side = arcade.role === 'guest' ? 'right' : 'left';
  const axes = tanksAxes();
  queueTanks(arcade.state, side, 'turn', axes.turn);
  queueTanks(arcade.state, side, 'go', axes.go);
  if (fire) queueTanks(arcade.state, side, 'fire', 1);
  if (arcade.role === 'guest' && arcade.usesMesh) sendMesh(JSON.stringify({ t: 'in', turn: axes.turn, go: axes.go, fire: fire ? 1 : 0 }));
}

async function openArcade(gameId, role, extra = {}) {
  if (isInCall()) {
    toast('Hang up the call first.');
    return;
  }
  haltGame();
  const seed = (Date.now() % 100000) + 1;
  const state = arcadeState(gameId, seed);
  if (role === 'ai') state.ai = true;
  arcade = {
    role,
    game: gameId,
    state,
    room: '',
    usesMesh: false,
    mode: role === 'guest' ? 'wait' : 'play',
    people: null,
    picked: '',
    ...extra,
    paintedOver: false,
  };
  if (role === 'guest') arcade.state = null;
  paintArcade();
  openGameDialog();
  if (role !== 'guest') runArcade();
}

async function startArcadeAi(gameId) {
  await openArcade(gameId, 'ai');
}

async function startArcadePerson(gameId) {
  if (!signedIn()) {
    requireSignIn();
    return;
  }
  const room = signalCode(12);
  await openArcade(gameId, 'host', { room, mode: 'pick' });
  if (!arcade) return;
  try {
    await startMesh({ room, name: gameId, onData: (_id, body) => onArcadeData(body) });
    if (arcade) arcade.usesMesh = true;
  } catch (error) {
    showError(error?.message || 'The room could not open.');
  }
  if (!arcade) return;
  try { arcade.people = await availablePlayers(); } catch { arcade.people = []; }
  paintArcade();
}

async function joinArcadeRoom(code, gameId) {
  const room = String(code || '').trim().toLowerCase();
  if (!/^[a-z2-9]{8,24}$/.test(room)) {
    toast('That room code is not valid.');
    return;
  }
  if (isInCall()) {
    toast('Hang up the call first.');
    return;
  }
  await openArcade(gameId || 'pong', 'guest', { room, mode: 'wait', game: gameId || '' });
  if (!arcade) return;
  try {
    await startMesh({
      room,
      name: 'guest',
      onData: (_id, body) => onArcadeData(body),
      onPeers: (peers) => {
        if (!arcade || arcade.game) return;
        const named = (peers || []).find((peer) => isArcade(peer.name));
        if (named) arcade.game = named.name;
      },
    });
    if (arcade) arcade.usesMesh = true;
  } catch (error) {
    showError(error?.message || 'That room could not be joined.');
    $('game')?.close();
  }
}

async function pushArcade() {
  if (!arcade || arcade.role !== 'host' || !arcade.picked) return;
  const person = (arcade.people || []).find((row) => row.convoId === arcade.picked);
  if (!person) return;
  try {
    await api.sendMessage(person.convoId, playLine(arcade.game, arcade.room));
    toast(`Invited ${person.name}. Room ${arcade.room}.`);
  } catch (error) {
    showError(error?.message || 'Could not push the invite.');
  }
}

function paintPlayBanner(messages, convoId) {
  const thread = $('view')?.querySelector('.chat-thread');
  if (!thread || !convoId) return;
  thread.querySelectorAll('.play-banner').forEach((node) => node.remove());
  let best = null;
  (messages || []).forEach((message) => {
    const parsed = parsePlayMessage(message?.text);
    if (!parsed || messageSender(message) === myDid()) return;
    if (!best || String(message?.sentAt || '') > String(best.sentAt || '')) best = { ...parsed, sentAt: message.sentAt || '' };
  });
  if (!best) return;
  const then = new Date(best.sentAt).getTime();
  if (!Number.isFinite(then) || Date.now() - then > 6 * 60 * 60 * 1000) return;
  const key = `${convoId}:${best.room}`;
  if (ignoredGames.has(key)) return;
  const html = `<div class="game-banner play-banner"><span>${escapeHtml(arcadeTitle(best.game))} invite</span><button type="button" class="primary small" data-act="game-accept" data-convo="${escapeHtml(convoId)}" data-rkey="${escapeHtml(best.room)}" data-room="${escapeHtml(best.room)}" data-game="${escapeHtml(best.game)}">Join</button><button type="button" class="danger mini" data-act="game-decline" data-convo="${escapeHtml(convoId)}" data-rkey="${escapeHtml(best.room)}" data-room="${escapeHtml(best.room)}" data-game="${escapeHtml(best.game)}">Decline</button></div>`;
  const reply = thread.querySelector('.reply-bar');
  if (reply) reply.insertAdjacentHTML('beforebegin', html);
  else thread.insertAdjacentHTML('beforeend', html);
}

function handleGameAct(act, node) {
  if (act === 'game-ai') {
    const id = node?.dataset.game || 'chess';
    if (isArcade(id)) return startArcadeAi(id);
    return startAi(id);
  }
  if (act === 'game-person') {
    const id = node?.dataset.game || 'chess';
    if (isArcade(id)) return startArcadePerson(id);
    return startPerson(id);
  }
  if (act === 'game-sq') return onGameSquare(node);
  if (act === 'game-promo') return commitMove(node?.dataset.move || '');
  if (act === 'game-side') return setGameSide(node?.dataset.side || '');
  if (act === 'game-pick') {
    if (!gameMatch) return undefined;
    gameMatch.picked = node?.dataset.convo || '';
    paintMatch();
    return undefined;
  }
  if (act === 'game-push') return pushInvite();
  if (act === 'game-full') return toggleGameFull();
  if (act === 'game-resign') return resignGame();
  if (act === 'game-draw') return offerDraw();
  if (act === 'game-draw-yes') return answerDraw(true);
  if (act === 'game-draw-no') return answerDraw(false);
  if (act === 'game-accept') {
    const game = node?.dataset.game || '';
    if (isArcade(game)) return joinArcadeRoom(node?.dataset.room || node?.dataset.rkey || '', game);
    return acceptGame(node?.dataset.convo || '', node?.dataset.rkey || '');
  }
  if (act === 'game-decline') {
    if (isArcade(node?.dataset.game || '')) {
      const key = `${node?.dataset.convo || ''}:${node?.dataset.rkey || node?.dataset.room || ''}`;
      ignoredGames.add(key);
      if (gameInvite?.key === key) {
        gameInvite = null;
        badgeMemory.game = '';
        paintGameChrome();
      }
      return undefined;
    }
    return declineGame(node?.dataset.convo || '', node?.dataset.rkey || '', node?.dataset.game || '');
  }
  if (act === 'arcade-join') return joinArcadeRoom($('arcade-code')?.value || '', '');
  if (act === 'arcade-pick') {
    if (!arcade) return undefined;
    arcade.picked = node?.dataset.convo || '';
    paintArcade();
    return undefined;
  }
  if (act === 'arcade-push') return pushArcade();
  if (act === 'arcade-kick') return soccerKickNow();
  if (act === 'arcade-fire') return tanksPress(true);
  if (act === 'arcade-dir') {
    const id = arcade?.state?.id;
    if (id === 'pong' || id === 'hockey' || id === 'soccer' || id === 'tanks') return undefined;
    return arcadePress(node?.dataset.dir || '');
  }
  if (act === 'arcade-again') return restartArcade();
  if (act === 'game-again') return rematch();
  if (act === 'game-open') return openSavedGame(node?.dataset.convo || '', node?.dataset.rkey || '');
  if (act === 'game-close') $('game')?.close();
  return undefined;
}

function showGames() {
  generation += 1;
  setChrome({ title: 'Games', nav: 'games' });
  $('view').innerHTML = gamesPageHtml();
  paintPageInvites();
}

let verifyGen = 0;
let payPopup = null;
let payWatch = 0;
let payOrderId = '';
let payDone = false;
let verifyQuiet = false;

function verifyLead() {
  return `<p>Basic verification is a green check beside your name. Supporter is an orange check. You pay once. The check stays on the account you are signed in to. It does not expire, and it cannot be given away or moved.</p><p>A Bluesky check, a domain, and an admin mark are different. This one is the LibreSky check. It is offered to every signed-in account.</p>`;
}

function paintVerify(html) {
  const body = $('verify-body');
  if (!body || !$('verify')?.open) return;
  body.innerHTML = html;
}

function giftCents(raw) {
  const text = String(raw ?? '').trim();
  const match = text.match(/^(\d+)(?:\.(\d+))?$/);
  if (!match || match[1].length > 6) return null;
  const frac = match[2] || '';
  if (frac.length > 2 && /[1-9]/.test(frac.slice(2))) return null;
  return Number(match[1]) * 100 + Number((frac + '00').slice(0, 2));
}

function giftAmount(raw) {
  const cents = giftCents(raw);
  if (cents == null) return '';
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

function paintGiftTier(input) {
  if (!input) return;
  const card = input.closest('.verify-choice');
  const tier = card?.querySelector('[data-gift-tier]');
  if (!card || !tier) return;
  const cents = giftCents(input.value);
  card.classList.remove('basic', 'supporter');
  if (cents != null && cents > 2000) {
    card.classList.add('supporter');
    tier.textContent = 'More than $20. Supporter, the orange check.';
    return;
  }
  if (cents != null && cents > 100) {
    card.classList.add('basic');
    tier.textContent = 'More than $1. Basic verification, the green check.';
    return;
  }
  if (String(input.value || '').trim()) tier.textContent = 'Give more than $1.';
}

function verifyChoice(product, choice) {
  if (product?.id === 'custom' || product?.custom) {
    const available = !choice || choice.available !== false;
    const hint = choice?.reason || 'More than $1 is a green check. More than $20 is an orange check.';
    return `<div class="verify-choice custom"><strong>Your amount</strong><label class="gift-line"><span class="price">$</span><input id="verify-amount" name="amount" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0.00" aria-label="Amount in dollars"${available ? '' : ' disabled'}></label><span data-gift-tier>${escapeHtml(hint)}</span><button type="button" class="primary" data-act="verify-gift"${available ? '' : ' disabled'}>Pay this amount</button></div>`;
  }
  const id = product?.id === 'supporter' ? 'supporter' : 'basic';
  const available = !choice || choice.available !== false;
  const reason = choice?.reason ? `<span>${escapeHtml(choice.reason)}</span>` : `<span>${id === 'supporter' ? 'An orange check. Once.' : 'A green check. Once.'}</span>`;
  const amount = escapeHtml(String(product?.amount || (id === 'supporter' ? '20.00' : '1.00')));
  const name = escapeHtml(product?.name || (id === 'supporter' ? 'Supporter' : 'Basic verification'));
  return `<button type="button" class="verify-choice ${id}" data-act="verify-buy" data-product="${id}"${available ? '' : ' disabled'}><strong>${name}</strong><span class="price">$${amount}</span>${reason}</button>`;
}

function paintVerifyProducts(offer, note = '') {
  const products = Array.isArray(offer?.products) ? offer.products.slice() : [];
  if (!products.some((item) => item?.id === 'custom' || item?.custom)) products.push({ id: 'custom', name: 'Your amount', custom: true });
  const choices = Array.isArray(offer?.account?.choices) ? offer.account.choices : [];
  const handle = offer?.account?.handle || me.profile?.handle || getPassword()?.handle || '';
  const who = handle ? `<p class="dim">Signed in as @${escapeHtml(String(handle).replace(/^@/, ''))}. That account receives the check.</p>` : '';
  const rows = products.map((product) => verifyChoice(product, choices.find((item) => item.id === product.id))).join('');
  const problem = note ? `<p class="form-error">${escapeHtml(note)}</p>` : '';
  paintVerify(`${verifyLead()}${who}${problem}<div class="verify-choices">${rows}</div>`);
}

function paintVerifySignedOut() {
  paintVerify(`${verifyLead()}<p>Sign in first. The check goes on the account that is signed in.</p><p><button type="button" class="primary" data-act="verify-signin">Sign in</button></p>`);
}

function paintVerifyWaiting(product, approveUrl = '') {
  const name = product === 'supporter' ? 'Supporter' : 'Basic verification';
  const link = approveUrl
    ? `<p><a class="primary support-pay" href="${escapeHtml(approveUrl)}" target="_blank" rel="noopener noreferrer">Open PayPal</a></p>`
    : '';
  paintVerify(`<div class="verify-wait"><p>${escapeHtml(name)} is waiting on PayPal. Finish the payment there. This dialog stays here.</p>${link}<p class="dim">Close leaves this dialog. A payment you already approved can still finish.</p></div>`);
}

function paintVerifyThanks(product) {
  const orange = product === 'supporter';
  const line = orange
    ? 'Thank you. Supporter is on this account. The orange check stays. You can close this.'
    : 'Thank you. Basic verification is on this account. The green check stays. You can close this.';
  paintVerify(`<div class="verify-thanks"><p>${line}</p><p class="dim">The check does not expire. It stays on this account.</p></div>`);
}

function openVerify() {
  if (verifyStatus().level >= 1) return;
  const dialog = $('verify');
  if (!dialog) return;
  payDone = false;
  if (!dialog.open) dialog.showModal();
  paintVerify('<p class="dim">Loading the checks…</p>');
  const token = ++verifyGen;
  loadVerify(token);
}

async function loadVerify(token) {
  if (!signedIn()) {
    paintVerifySignedOut();
    return;
  }
  try {
    const offer = await api.payOffer();
    if (token !== verifyGen) return;
    if (signedIn() && !offer.account) {
      paintVerify(`${verifyLead()}<p class="form-error">LibreSky could not confirm this sign-in. Sign in again, then try the check.</p>`);
      return;
    }
    paintVerifyProducts(offer);
  } catch (error) {
    if (token !== verifyGen) return;
    paintVerify(`${verifyLead()}<p class="form-error">${escapeHtml(error?.message || 'Could not load verification.')}</p><p><button type="button" class="primary" data-act="verify">Try again</button></p>`);
  }
}

function watchPayPopup(popup) {
  clearInterval(payWatch);
  payPopup = popup;
  payWatch = setInterval(() => {
    if (!popup || !popup.closed) return;
    clearInterval(payWatch);
    const order = payOrderId;
    setTimeout(() => {
      if (payDone || payOrderId !== order) return;
      if ($('verify')?.open) {
        paintVerify(`${verifyLead()}<p class="form-error">PayPal closed before the payment finished.</p><p><button type="button" class="primary" data-act="verify">Try again</button></p>`);
      }
    }, 700);
  }, 400);
}

function paintPaidCheck() {
  if (!certsMayRepaint()) return;
  verifyQuiet = true;
  try {
    route({ keepScroll: window.scrollY || 0 });
  } finally {
    verifyQuiet = false;
  }
}

function onPayMessage(event) {
  if (event.origin !== 'https://libresky-server.sociallydead.me') return;
  const data = event.data;
  if (!data || data.source !== 'libresky-pay') return;
  if (payOrderId && data.orderId && data.orderId !== payOrderId && !data.ok) return;
  clearInterval(payWatch);
  try { payPopup?.close(); } catch { /* the PayPal window may already be gone */ }
  if (data.ok) {
    payDone = true;
    payOrderId = '';
    const did = data.did;
    const level = data.cert;
    if (did && level) noteCert(did, level);
    paintVerifyChrome();
    if ($('verify')?.open) paintVerifyThanks(data.product);
    else {
      toast(data.product === 'supporter' ? 'Thank you. Supporter is on this account.' : 'Thank you. Basic verification is on this account.');
      paintPaidCheck();
    }
    refreshCerts(false).then(() => {
      if (!(did && level) || !noteCert(did, level) || $('verify')?.open) return;
      paintPaidCheck();
    });
    return;
  }
  if (!$('verify')?.open) return;
  paintVerify(`${verifyLead()}<p class="form-error">${escapeHtml(data.message || 'That payment was not finished.')}</p><p><button type="button" class="primary" data-act="verify">Try again</button></p>`);
}

function startVerify(product, popup, amount) {
  const token = verifyGen;
  payDone = false;
  const waiting = product === 'custom' ? (giftCents(amount) > 2000 ? 'supporter' : 'basic') : product;
  paintVerifyWaiting(waiting);
  const started = product === 'custom' ? api.payStart('custom', amount) : api.payStart(product);
  started.then((order) => {
    if (token !== verifyGen) {
      try { popup?.close(); } catch { /* closed with the dialog */ }
      return;
    }
    payOrderId = order.orderId || '';
    if (!order.approveUrl) throw new Error('PayPal did not open.');
    if (!popup || popup.closed) {
      paintVerifyWaiting(waiting, order.approveUrl);
      return;
    }
    popup.location.href = order.approveUrl;
    watchPayPopup(popup);
  }).catch((error) => {
    try { popup?.close(); } catch { /* the blank window can already be gone */ }
    if (token !== verifyGen || !$('verify')?.open) return;
    paintVerify(`${verifyLead()}<p class="form-error">${escapeHtml(error?.message || 'Could not start that payment.')}</p><p><button type="button" class="primary" data-act="verify">Try again</button></p>`);
  });
}

function showSupport() {
  generation += 1;
  const status = verifyStatus();
  if (status.level >= 1) {
    setChrome({ title: status.label, nav: 'support', back: true });
    $('view').innerHTML = `<div class="support-page"><h2>${escapeHtml(status.label)}</h2><p>This check is already on the account you are signed in to. It stays.</p></div>`;
    return;
  }
  setChrome({ title: 'Get verified', nav: 'support', back: true });
  $('view').innerHTML = `<div class="support-page"><h2>Get verified</h2><p>The check is bought in the dialog, on the account you are signed in to.</p><p><button type="button" class="primary" data-act="verify">Get verified</button></p></div>`;
  if (!verifyQuiet) openVerify();
}

function showUkraine() {
  generation += 1;
  setChrome({ title: 'Support Ukraine', nav: 'ukraine', back: true });
  window.scrollTo(0, 0);
  $('view').innerHTML = `<div class="support-page"><div class="ua-banner" aria-hidden="true"><svg viewBox="0 0 240 160"><rect width="240" height="80" fill="#005BBB"/><rect y="80" width="240" height="80" fill="#FFD500"/></svg></div><h2>Support Ukraine</h2><p>Ukraine is defending itself. This page is where a gift goes. Pick the group, and the payment happens on their site. LibreSky does not see it and does not take a cut.</p><section class="ua-give"><h3>UNITED24</h3><p>The official fundraising platform of Ukraine. Gifts go to defense, medical aid, and rebuilding.</p><p><a class="primary support-pay" href="https://u24.gov.ua/" target="_blank" rel="noopener noreferrer">Give through UNITED24</a></p></section><section class="ua-give"><h3>Come Back Alive</h3><p>A Ukrainian foundation that equips the armed forces and publishes what it bought.</p><p><a class="primary support-pay" href="https://savelife.in.ua/en/donate-en/" target="_blank" rel="noopener noreferrer">Give through Come Back Alive</a></p></section><section class="ua-give"><h3>Prytula Foundation</h3><p>The Serhiy Prytula Charity Foundation funds defense, demining, and humanitarian aid.</p><p><a class="primary support-pay" href="https://prytulafoundation.org/en" target="_blank" rel="noopener noreferrer">Give through the Prytula Foundation</a></p></section><p class="dim">Each group opens in a new tab.</p></div>`;
}

function showDownloads() {
  generation += 1;
  setChrome({ title: 'Download', nav: 'downloads', back: true });
  $('view').innerHTML = `<div class="download-page"><h2>Desktop app</h2><p class="dim">Linux, Windows, and Mac. Each button saves one zip. Unzip it and run the app. Sign-in still uses your Bluesky account.</p>${downloadsHtml(false)}</div>`;
  const requested = parseHash()[1] || '';
  if (!DOWNLOADS.some(([name]) => name === requested)) return;
  const button = [...document.querySelectorAll('[data-act="desktop-download"]')].find((node) => node.dataset.file === requested);
  saveDesktopZip(requested, button);
}

function packList(packs) {
  return (packs || []).map((pack) => packHtml(pack)).join('');
}

async function showPacks() {
  const token = ++generation;
  setChrome({ title: 'Starter packs', nav: 'packs', back: true });
  $('view').innerHTML = `<form class="search-page" id="pack-form"><label class="search"><input id="pack-q" placeholder="Search starter packs" autocomplete="off"></label></form><div id="pack-results">${skeletons(4)}</div>`;
  try {
    const jobs = [api.getSuggestedStarterPacks()];
    if (signedIn()) jobs.push(api.getActorStarterPacks(myDid()).catch(() => ({ starterPacks: [] })));
    const [suggested, mine] = await Promise.all(jobs);
    if (token !== generation) return;
    const yours = packList(mine?.starterPacks);
    const rows = packList(suggested?.starterPacks);
    $('pack-results').innerHTML = `${yours ? `<h2 class="section-label">Yours</h2><div class="packs">${yours}</div>` : ''}${rows ? `<h2 class="section-label">Suggested</h2><div class="packs">${rows}</div>` : ''}` || emptyHtml('No starter packs', 'Search for a topic to find one.');
  } catch (error) {
    if (!cancelled(token, error)) $('pack-results').innerHTML = emptyHtml('Starter packs are unavailable', error.message);
  }
}

async function showPack(uri) {
  const token = ++generation;
  setChrome({ title: 'Starter pack', nav: 'packs', back: true });
  showSkeletons();
  try {
    const data = await api.getStarterPack(uri);
    if (token !== generation) return;
    const pack = data.starterPack;
    if (!pack?.uri) {
      $('view').innerHTML = emptyHtml('Starter pack unavailable', 'This starter pack could not be loaded.');
      return;
    }
    const record = pack.record || {};
    const creator = pack.creator || {};
    const people = (pack.listItemsSample || []).map((item) => actorHtml(item.subject, { follow: signedIn(), self: myDid() })).join('');
    const listUri = pack.list?.uri || record.list || '';
    const follow = signedIn() && listUri
      ? `<button type="button" class="primary small" data-act="pack-follow" data-list="${escapeHtml(listUri)}">Follow these accounts</button>`
      : '';
    const listLink = listUri ? `<a class="text-link" href="#/list/${encodeURIComponent(listUri)}">Open the list</a>` : '';
    const feeds = (pack.feeds || []).map((feed) => {
      const feedUri = feed.uri || feed;
      const label = feed.displayName || feed.cid || 'Feed';
      return `<a class="text-link" href="#/feed/${encodeURIComponent(feedUri)}">${escapeHtml(label)}</a>`;
    }).join('');
    $('title').textContent = record.name || 'Starter pack';
    $('view').innerHTML = `<header class="list-head"><h2>${escapeHtml(record.name || 'Starter pack')}</h2><p class="dim">${escapeHtml(creator.handle ? `by @${creator.handle}` : '')}${pack.list?.listItemCount != null ? ` · ${pack.list.listItemCount} people` : ''}</p>${record.description ? `<p class="bio">${richText(record.description, record.descriptionFacets)}</p>` : ''}</header><div class="toolbar">${follow}${listLink}${feeds}</div>${people ? `<div class="directory">${people}</div>` : ''}`;
  } catch (error) {
    if (!cancelled(token, error)) $('view').innerHTML = emptyHtml('Starter pack unavailable', error.message);
  }
}

async function followPack(listUri, button) {
  if (!signedIn()) return requireSignIn();
  if (!listUri) return;
  if (!window.confirm('Follow the accounts in this starter pack? This stops after 80 accounts.')) return;
  if (button) {
    button.disabled = true;
    button.textContent = 'Following…';
  }
  let followed = 0;
  let cursor;
  let limited = false;
  try {
    for (let page = 0; page < 20 && followed < 80 && !limited; page += 1) {
      const data = await api.getList(listUri, cursor, null, 50);
      const due = [];
      (data.items || []).forEach((item) => {
        const actor = item.subject;
        if (!actor?.did || actor.did === myDid() || actor.viewer?.following) return;
        if (followed + due.length < 80) due.push(actor.did);
      });
      for (let i = 0; i < due.length; i += 4) {
        const results = await Promise.all(due.slice(i, i + 4).map(async (did) => {
          try {
            await api.follow(did);
            return 'ok';
          } catch (error) {
            return error?.status === 429 ? 'limit' : 'skip';
          }
        }));
        results.forEach((result) => {
          if (result === 'ok') followed += 1;
          if (result === 'limit') limited = true;
        });
        if (limited) break;
      }
      if (!data.cursor) break;
      cursor = data.cursor;
    }
    toast(followed ? `Followed ${followed} ${followed === 1 ? 'account' : 'accounts'}` : 'You already follow these accounts.');
    route();
  } catch (error) {
    showError(error.message);
  } finally {
    if (button?.isConnected) {
      button.disabled = false;
      button.textContent = 'Follow these accounts';
    }
  }
}

async function showRepostsAndQuotes(uri) {
  const token = ++generation;
  setChrome({ title: 'Reposts and quotes', nav: 'home', back: true });
  showSkeletons();
  let reposts = [];
  let quotes = [];
  let repostCursor = '';
  let quoteCursor = '';
  const paint = () => {
    if (token !== generation) return;
    const people = reposts.filter(Boolean).map((actor) => actorHtml(actor, { follow: signedIn(), self: myDid() })).join('');
    const posted = feedHtml(quotes);
    const peopleBlock = people ? `<h2 class="section-label">Reposts</h2><div class="directory">${people}</div>` : '';
    const quoteBlock = posted ? `<h2 class="section-label">Quotes</h2>${posted}` : '';
    $('view').innerHTML = (peopleBlock + quoteBlock) || emptyHtml('Nobody yet', 'No reposts or quotes yet.');
    remember();
    showPresence($('view'));
  };
  const more = async () => {
    if (token !== generation) return;
    const jobs = [];
    const repostNow = repostCursor;
    const quoteNow = quoteCursor;
    if (repostNow) jobs.push(api.getRepostedBy(uri, repostNow).then((page) => ({ kind: 'repost', page })).catch(() => ({ kind: 'repost', page: null })));
    if (quoteNow) jobs.push(api.getQuotes(uri, quoteNow).then((page) => ({ kind: 'quote', page })).catch(() => ({ kind: 'quote', page: null })));
    if (!jobs.length) return;
    const parts = await Promise.all(jobs);
    if (token !== generation) return;
    parts.forEach(({ kind, page }) => {
      if (!page) {
        if (kind === 'repost') repostCursor = '';
        else quoteCursor = '';
        return;
      }
      if (kind === 'repost') {
        repostCursor = page.cursor && page.cursor !== repostNow ? page.cursor : '';
        reposts = reposts.concat(page.repostedBy || []);
      } else {
        quoteCursor = page.cursor && page.cursor !== quoteNow ? page.cursor : '';
        quotes = quotes.concat(page.posts || []);
      }
    });
    paint();
    pagerFor(repostCursor || quoteCursor, more);
  };
  try {
    const [reposted, quoted] = await Promise.all([
      api.getRepostedBy(uri),
      api.getQuotes(uri).catch(() => ({ posts: [], cursor: '' })),
    ]);
    if (token !== generation) return;
    reposts = reposted.repostedBy || [];
    quotes = quoted.posts || [];
    repostCursor = reposted.cursor || '';
    quoteCursor = quoted.cursor || '';
    paint();
    pagerFor(repostCursor || quoteCursor, more);
  } catch (error) {
    if (!cancelled(token, error)) $('view').innerHTML = emptyHtml('Could not load this list', error.message);
  }
}

async function showEngagement(kind, uri) {
  if (kind === 'reposts') return showRepostsAndQuotes(uri);
  const token = ++generation;
  setChrome({ title: kind === 'likes' ? 'Likes' : 'Reposts', nav: 'home', back: true });
  showSkeletons();
  try {
    const load = (cursor) => (kind === 'likes' ? api.getLikes(uri, cursor) : api.getRepostedBy(uri, cursor));
    const actorsOf = (data) => (kind === 'likes' ? (data.likes || []).map((item) => item.actor) : (data.repostedBy || []));
    const data = await load();
    if (token !== generation) return;
    const paint = (list, append) => {
      const html = list.filter(Boolean).map((actor) => actorHtml(actor, { follow: signedIn(), self: myDid() })).join('');
      if (append) {
        if (html) $('view').insertAdjacentHTML('beforeend', html);
      } else $('view').innerHTML = html || emptyHtml('Nobody yet', kind === 'likes' ? 'No likes yet.' : 'No reposts yet.');
      showPresence($('view'));
    };
    paint(actorsOf(data), false);
    const more = async (cursor) => {
      const page = await load(cursor);
      if (token !== generation) return;
      paint(actorsOf(page), true);
      pagerFor(page.cursor, more);
    };
    pagerFor(data.cursor, more);
  } catch (error) {
    if (!cancelled(token, error)) $('view').innerHTML = emptyHtml('Could not load this list', error.message);
  }
}

function noteNav() {
  const hash = location.hash || '#/';
  if (navStack[navStack.length - 1] === hash) return;
  if (navStack.length > 1 && navStack[navStack.length - 2] === hash) {
    navStack.pop();
    return;
  }
  navStack.push(hash);
  if (navStack.length > 40) navStack.shift();
}

let tourIndex = 0;
const TOUR_SEEN = 'libresky.tour';
const TOUR_AFTER = 'libresky.tourAfter';

function tourSeen() {
  try { return localStorage.getItem(TOUR_SEEN) === '1'; } catch { return false; }
}

function markTourSeen() {
  try { localStorage.setItem(TOUR_SEEN, '1'); } catch { /* the menu can still open it */ }
}

function armTour() {
  if (tourSeen()) return;
  try { sessionStorage.setItem(TOUR_AFTER, '1'); } catch { /* this visit can still open it */ }
}

function offerTour() {
  let armed = false;
  try { armed = sessionStorage.getItem(TOUR_AFTER) === '1'; } catch { armed = false; }
  if (!armed || tourSeen() || $('login')?.open) return;
  try { sessionStorage.removeItem(TOUR_AFTER); } catch { /* shown once */ }
  requestAnimationFrame(() => {
    if ($('login')?.open || !$('tour')?.hidden) return;
    openTour(0);
  });
}

function tourStepList() {
  const signed = signedIn();
  return [
    {
      kicker: 'LibreSky',
      title: 'A Bluesky client, in this window',
      copy: 'Home, a post, chat, a call, and AI Assist. This short tour shows where each one lives.',
      chips: ['Edit', 'AI', 'Voice', 'Video', 'Chat'],
    },
    {
      kicker: 'Home',
      title: 'The mark brings you home',
      copy: 'The LibreSky mark returns to Home. Back stays inside the app and returns to the page you came from.',
      targets: ['.top-mark'],
    },
    {
      kicker: 'Menu',
      title: 'Help, config, and this tour',
      copy: 'The menu holds Help, Config, About, Downloads, this tour, and the check on this account.',
      targets: ['#app-menu-btn'],
    },
    {
      kicker: 'Move around',
      title: 'The main sections',
      copy: 'Home, Search, Notifications, then Chat. Calls sits under Chat. Bookmarks, Profile, and AI Assist follow. More holds feeds, lists, starter packs, settings, About, Privacy, and Terms.',
      targets: ['.left', '.tabbar'],
    },
    {
      kicker: 'Home',
      title: 'The row of tabs',
      copy: 'Following and Discover stay. Lists and saved feeds you pin sit on the same row. Remove takes one off.',
      targets: ['#tabs', '.sticky-head'],
    },
    {
      kicker: 'Write',
      title: 'A post, then View',
      copy: 'Images, video, a link, a GIF, emoji, and a feed or list. The spark asks AI Assist to rewrite. The mic types what you say in Chrome and Edge. After you post, the bar stays up with View.',
      targets: ['.head-post', '.post-btn', '.fab'],
    },
    {
      kicker: 'Search',
      title: 'Find people and posts',
      copy: 'Search opens on what people are talking about, then finds people, posts, and starter packs. Ukraine on that row shows posts about Ukraine, the same as the other tabs. Latest and Top stay in page config. SociallyDead, with a folder, opens the directory in a new tab. The … edits the row.',
      targets: ['#rail-q', '[data-nav="search"]'],
    },
    {
      kicker: 'Notifications',
      title: 'Likes, replies, and follows',
      copy: 'Likes, replies, mentions, reposts, and follows land here. Settings, under Follows, chooses whether a new follow rings the bell or plays a sound. The page still lists them.',
      targets: ['[data-nav="notifications"]'],
    },
    {
      kicker: 'Chat',
      title: 'Messages on your account',
      copy: 'Chat uses your Bluesky account. Requests wait until you accept them. The lock beside the box opens a direct session, then sends a file. The mic beside Send types what you say.',
      targets: ['[data-nav="messages"]'],
    },
    {
      kicker: 'Calls',
      title: 'Voice and video',
      copy: 'A call connects two LibreSky windows. Mute and the camera stay on your side. The time shows once you are connected.',
      targets: ['[data-nav="calls"]'],
    },
    {
      kicker: 'AI Assist',
      title: 'Ask in the same window',
      copy: '@ai and @si ask from a post or a chat. The AI Assist page keeps the thread. A free model answers before you add a key. Local stays on this computer.',
      targets: ['[data-nav="ai"]'],
    },
    {
      kicker: 'Profile',
      title: 'Your posts, and what you attach',
      copy: 'Posts, Replies, Reposts, Media, and Likes stay on the row. Media is a gallery, and the arrow chooses images or videos. Feeds, lists, and starter packs you attach sit beside them. Remove takes one off.',
      targets: ['[data-nav="profile"]'],
    },
    {
      kicker: 'You are set',
      title: signed ? 'Open it again any time' : 'Sign in when you want your own Home',
      copy: signed
        ? 'Open this tour again from the menu at the top.'
        : 'Sign in with Bluesky when you want Following, chat, and your profile. You can open this tour again from the menu.',
      chips: signed ? ['Menu'] : ['Sign in', 'Menu'],
    },
  ];
}

function tourTarget(step) {
  const list = step?.targets || [];
  for (const selector of list) {
    for (const node of document.querySelectorAll(selector)) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const rect = node.getBoundingClientRect();
      if (rect.width >= 2 && rect.height >= 2) return node;
    }
  }
  return null;
}

const TOUR_LOCK = ['.app-top', '.shell', '.fab'];

function setTourLock(on) {
  TOUR_LOCK.forEach((selector) => document.querySelector(selector)?.toggleAttribute('inert', on));
  document.documentElement.classList.toggle('tour-open', on);
}

function openTour(index = 0) {
  const overlay = $('tour');
  if (!overlay) return;
  closeAppMenu();
  closeMenu();
  closeAlphaMenu();
  const steps = tourStepList();
  tourIndex = Math.max(0, Math.min(index, steps.length - 1));
  overlay.hidden = false;
  setTourLock(true);
  paintTour();
  $('tour-next')?.focus();
}

function closeTour() {
  const overlay = $('tour');
  if (!overlay || overlay.hidden) return;
  markTourSeen();
  overlay.hidden = true;
  setTourLock(false);
  const cut = $('tour-cut');
  if (cut) {
    cut.setAttribute('width', '0');
    cut.setAttribute('height', '0');
  }
  const ring = $('tour-ring');
  if (ring) ring.hidden = true;
}

function stepTour(dir) {
  const steps = tourStepList();
  const next = tourIndex + dir;
  if (next < 0) return;
  if (next >= steps.length) {
    closeTour();
    return;
  }
  tourIndex = next;
  paintTour();
}

function paintTour() {
  const steps = tourStepList();
  const step = steps[tourIndex];
  if (!step) {
    closeTour();
    return;
  }
  const kicker = $('tour-kicker');
  const count = $('tour-count');
  const title = $('tour-title');
  const copy = $('tour-copy');
  if (kicker) kicker.textContent = step.kicker;
  if (count) count.textContent = `${tourIndex + 1} of ${steps.length}`;
  if (title) title.textContent = step.title;
  if (copy) copy.textContent = step.copy;
  const chips = $('tour-chips');
  if (chips) {
    if (step.chips?.length) {
      chips.hidden = false;
      chips.innerHTML = step.chips.map((chip) => `<span>${escapeHtml(chip)}</span>`).join('');
    } else {
      chips.hidden = true;
      chips.innerHTML = '';
    }
  }
  const meter = $('tour-meter');
  if (meter) meter.innerHTML = steps.map((_, index) => `<span class="${index === tourIndex ? 'on' : ''}"></span>`).join('');
  const back = $('tour-back');
  const skip = $('tour-skip');
  const next = $('tour-next');
  if (back) back.hidden = tourIndex === 0;
  if (skip) skip.hidden = tourIndex === steps.length - 1;
  if (next) next.textContent = tourIndex === steps.length - 1 ? 'Done' : 'Next';
  placeTour();
  requestAnimationFrame(() => {
    placeTour();
    requestAnimationFrame(placeTour);
  });
}

function placeTour() {
  const overlay = $('tour');
  if (!overlay || overlay.hidden) return;
  const step = tourStepList()[tourIndex];
  const width = window.innerWidth;
  const height = window.innerHeight;
  const svg = $('tour-svg');
  if (svg) {
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
  }
  [$('tour-mask'), $('tour-mask-bg'), $('tour-dim')].forEach((node) => {
    if (!node) return;
    node.setAttribute('x', '0');
    node.setAttribute('y', '0');
    node.setAttribute('width', String(width));
    node.setAttribute('height', String(height));
  });
  const target = step ? tourTarget(step) : null;
  const cut = $('tour-cut');
  const ring = $('tour-ring');
  const card = $('tour-card');
  const pad = 8;
  let rect = null;
  if (target) {
    const box = target.getBoundingClientRect();
    const x = Math.max(8, box.left - pad);
    const y = Math.max(8, box.top - pad);
    const right = Math.min(width - 8, box.right + pad);
    const bottom = Math.min(height - 8, box.bottom + pad);
    rect = { x, y, width: Math.max(0, right - x), height: Math.max(0, bottom - y) };
  }
  if (cut) {
    cut.setAttribute('x', rect ? String(rect.x) : '0');
    cut.setAttribute('y', rect ? String(rect.y) : '0');
    cut.setAttribute('width', rect ? String(rect.width) : '0');
    cut.setAttribute('height', rect ? String(rect.height) : '0');
    cut.setAttribute('rx', '14');
  }
  if (ring) {
    if (rect) {
      ring.hidden = false;
      ring.style.left = `${rect.x}px`;
      ring.style.top = `${rect.y}px`;
      ring.style.width = `${rect.width}px`;
      ring.style.height = `${rect.height}px`;
    } else ring.hidden = true;
  }
  if (!card) return;
  card.classList.toggle('is-center', !rect);
  if (!rect) {
    card.style.left = '50%';
    card.style.top = '50%';
    card.style.transform = 'translate(-50%, -50%)';
    return;
  }
  card.style.transform = 'none';
  const cardBox = card.getBoundingClientRect();
  const cardWidth = cardBox.width || Math.min(380, width - 24);
  const cardHeight = cardBox.height || 220;
  const gap = 16;
  const roomRight = width - (rect.x + rect.width) - 16;
  const roomLeft = rect.x - 16;
  const tall = rect.height > height * 0.55;
  const beside = rect.x < 280 || tall || rect.x + rect.width < width * 0.45;
  let left = rect.x;
  let top = rect.y + rect.height + gap;
  if (beside && roomRight > cardWidth + gap) {
    left = rect.x + rect.width + gap;
    top = tall ? (height - cardHeight) / 2 : rect.y + (rect.height / 2) - (cardHeight / 2);
  } else if (tall && roomLeft > cardWidth + gap) {
    left = rect.x - gap - cardWidth;
    top = (height - cardHeight) / 2;
  } else if (top + cardHeight > height - 12) {
    top = rect.y - gap - cardHeight;
  }
  left = Math.max(12, Math.min(left, width - cardWidth - 12));
  top = Math.max(12, Math.min(top, height - cardHeight - 12));
  card.style.left = `${left}px`;
  card.style.top = `${top}px`;
}

function openTourFromHash() {
  if ($('login')?.open) $('login').close();
  if (!signedIn()) {
    rememberBrowse();
    document.documentElement.removeAttribute('data-signed-out');
  }
  if (navStack[navStack.length - 1] === '#/tour') navStack.pop();
  const next = `${location.pathname}${location.search}#/`;
  if (`${location.pathname}${location.search}${location.hash}` !== next) history.replaceState(null, '', next);
  if (!navStack.length || navStack[navStack.length - 1] !== '#/') navStack.push('#/');
  showHome({ kind: 'following' });
  openTour(0);
}

function fallbackBack() {
  const [a, b, c] = parseHash();
  if (!a || a === 'discover' || a === 'lane' || a === 'tour') return '#/';
  if (a === 'messages' && b) return '#/messages';
  if (a === 'c') return '#/calls';
  if (a === 'notifications' && b) return '#/notifications';
  if (a === 'profile' && b && c) return `#/profile/${encodeURIComponent(b)}`;
  if (a === 'feed' && b) return '#/feeds';
  if (a === 'list' && b) return '#/lists';
  if (a === 'community' && b) return '#/communities';
  if (a === 'pack' && b) return '#/packs';
  return '#/';
}

function goBack() {
  const here = location.hash || '#/';
  while (navStack.length && navStack[navStack.length - 1] === here) navStack.pop();
  const prev = navStack.length ? navStack[navStack.length - 1] : '';
  const target = prev && prev !== here ? prev : fallbackBack();
  if (!target || target === here) {
    if (here !== '#/') location.hash = '#/';
    return;
  }
  location.hash = target;
}

function scrollPageTop() {
  scrollPin += 1;
  const root = document.scrollingElement || document.documentElement;
  root.scrollTop = 0;
  document.body.scrollTop = 0;
}

let scrollHold = null;
let scrollHoldTimer = 0;
let scrollPin = 0;
let routedHash = '';
let tabScrollY = 0;
let tabScrollAt = 0;

const PROFILE_SECTIONS = new Set(['posts', 'replies', 'reposts', 'highlights', 'articles', 'media', 'likes']);

function hashParts(hash) {
  const raw = String(hash || '').replace(/^#/, '');
  const path = raw.startsWith('/') ? raw : `/${raw}`;
  return path.split('/').filter(Boolean).map((part) => {
    try { return decodeURIComponent(part); } catch { return part; }
  });
}

// Posts, Replies, Reposts, and the notification filters are one page. A new post or a new person is not.
function viewSectionKey(hash) {
  const [page, id, section] = hashParts(hash);
  if (page === 'notifications') return 'notifications';
  if (page === 'profile' && id && (!section || PROFILE_SECTIONS.has(section))) return `profile:${id.toLowerCase()}`;
  return '';
}

function rememberTabScroll() {
  tabScrollY = window.scrollY || document.documentElement.scrollTop || 0;
  tabScrollAt = Date.now();
}

function sectionTabOn(linkHash, pageHash) {
  if (linkHash === pageHash) return true;
  const link = hashParts(linkHash);
  const page = hashParts(pageHash);
  if (link[0] !== 'profile' || page[0] !== 'profile') return false;
  if ((link[1] || '').toLowerCase() !== (page[1] || '').toLowerCase()) return false;
  return (link[2] || 'posts') === (page[2] || 'posts');
}

function markSectionTab(hash) {
  document.querySelectorAll('.tab-strip a[role="tab"]').forEach((link) => {
    link.setAttribute('aria-selected', sectionTabOn(link.getAttribute('href') || '', hash) ? 'true' : 'false');
  });
}

function sectionKeepScroll(previous, next) {
  const key = viewSectionKey(next);
  const here = previous || '#/';
  const dest = next || '#/';
  if (!key || key !== viewSectionKey(here) || here === dest) return null;
  const live = window.scrollY || document.documentElement.scrollTop || 0;
  if (Date.now() - tabScrollAt < 1500) return Math.max(live, tabScrollY);
  return live;
}

function dropTabFocus() {
  const active = document.activeElement;
  if (!active || active === document.body) return;
  // Removing the focused tab sends the page to the top. Blur it first.
  if (!active.closest?.('.tab-strip, #tabs, #profile-tabs')) return;
  active.blur();
}

function applyScroll(y) {
  const root = document.scrollingElement || document.documentElement;
  if (root.scrollTop !== y) root.scrollTop = y;
  if (document.body.scrollTop !== y) document.body.scrollTop = y;
}

function holdPageScroll(y) {
  scrollPin += 1;
  dropTabFocus();
  scrollHold = { y, armed: false };
  clearTimeout(scrollHoldTimer);
  scrollHoldTimer = setTimeout(() => { scrollHold = null; }, 4000);
  // Arm after this turn, so removing the new-posts link does not count as the reload.
  setTimeout(() => { if (scrollHold) scrollHold.armed = true; }, 0);
  applyScroll(y);
  let frames = 0;
  const pin = () => {
    if (!scrollHold || scrollHold.y !== y) return;
    applyScroll(y);
    frames += 1;
    if (frames < 10) requestAnimationFrame(pin);
  };
  requestAnimationFrame(pin);
}

function releaseScrollHold() {
  if (!scrollHold?.armed) return;
  const y = scrollHold.y;
  const root = document.scrollingElement || document.documentElement;
  const view = $('view');
  if (!view || view.childElementCount < 1) return;
  const max = Math.max(0, root.scrollHeight - root.clientHeight);
  // A reload that has not laid out yet reports no height. A shorter page keeps the lowest place that still exists.
  if (max < 1 && y > 0 && view.scrollHeight < 80) return;
  root.scrollTop = Math.min(y, max);
  document.body.scrollTop = root.scrollTop;
  const applied = root.scrollTop;
  scrollHold = null;
  const pinId = ++scrollPin;
  let frames = 0;
  const pin = () => {
    if (pinId !== scrollPin) return;
    const rootNow = document.scrollingElement || document.documentElement;
    const maxNow = Math.max(0, rootNow.scrollHeight - rootNow.clientHeight);
    const want = Math.min(applied, maxNow);
    const now = rootNow.scrollTop || 0;
    if (want > 80 && now < 8) {
      rootNow.scrollTop = want;
      document.body.scrollTop = want;
    }
    frames += 1;
    if (frames < 6) requestAnimationFrame(pin);
  };
  requestAnimationFrame(pin);
}

function watchScrollHold() {
  const view = $('view');
  if (!view) return;
  new MutationObserver(() => {
    if (!scrollHold) return;
    if (!scrollHold.armed) {
      const root = document.scrollingElement || document.documentElement;
      root.scrollTop = scrollHold.y;
      document.body.scrollTop = scrollHold.y;
      return;
    }
    releaseScrollHold();
    requestAnimationFrame(releaseScrollHold);
  }).observe(view, { childList: true });
}

function route(options = {}) {
  const nextHash = location.hash || '#/';
  let keep = options.keepScroll;
  if (!Number.isFinite(keep)) {
    const held = sectionKeepScroll(routedHash, nextHash);
    if (held != null) keep = held;
  }
  routedHash = nextHash;
  if (Number.isFinite(keep)) {
    if (viewSectionKey(nextHash)) markSectionTab(nextHash);
    holdPageScroll(keep);
  } else {
    scrollHold = null;
    clearTimeout(scrollHoldTimer);
    scrollPageTop();
    requestAnimationFrame(scrollPageTop);
  }
  stopVideo();
  noteNav();
  closeMenu();
  closeAppMenu();
  closeAlphaMenu();
  if (designOn()) paintDesignReadout();
  hideSuggest();
  closeHover();
  stopSpeech();
  stopHomeWatch();
  if ($('view')) delete $('view').dataset.convoStatus;
  openChatGroup = null;
  stopChatTimer();
  pager?.disconnect();
  selected = -1;
  const [a, b, c, d] = parseHash();
  if (a === 'tour') return openTourFromHash();
  if (!a) return showHome({ kind: 'following' });
  if (a === 'discover') return showHome({ kind: 'discover' });
  if (a === 'lane' && (b === 'list' || b === 'feed') && c) return showHome({ kind: 'lane', type: b, value: c });
  if (a === 'search') return showSearch(b || '');
  if (a === 'notifications') return showNotifications(b || '');
  if ((a === 'likes' || a === 'reposts') && b) return showEngagement(a, b);
  if (a === 'messages' && b === 'join' && c) return showJoin(c);
  if (a === 'join' && b) return showJoin(b);
  if (a === 'messages') return showMessages(b || '');
  if (a === 'ai') return showAi();
  if (a === 'c' && b) return showCallLink(b);
  if (a === 'calls') return showCalls();
  if (a === 'games') return showGames();
  if (a === 'articles' && b === 'new') return openNewArticle();
  if (a === 'articles') return showArticles();
  if (a === 'bookmarks') return showBookmarks();
  if (a === 'feeds') return showFeeds();
  if (a === 'feed' && b) return showCustomFeed(b);
  if (a === 'lists') return showLists();
  if (a === 'list' && b) return showList(b);
  if (a === 'communities') return showCommunities();
  if (a === 'community' && b) return showCommunity(b);
  if (a === 'packs') return showPacks();
  if (a === 'pack' && b) return showPack(b);
  if (a === 'downloads') return showDownloads();
  if (a === 'support') return showSupport();
  if (a === 'ukraine') return showUkraine();
  if (a === 'settings') return showSettings();
  if (a === 'profile' && b && c === 'post' && d) return showThread(b, d);
  if (a === 'profile' && b && c === 'article' && d) return showArticle(b, d);
  if (a === 'profile' && b && (c === 'followers' || c === 'following')) return showPeople(b, c);
  if (a === 'profile' && b && c === 'media' && (d === 'images' || d === 'videos')) return showProfile(b, d);
  if (a === 'profile' && b) return showProfile(b, c || 'posts');
  return showHome({ kind: 'following' });
}

function postFrom(node) {
  const embedded = node?.closest?.('.embed-post[data-uri]');
  if (embedded) {
    const item = posts.get(embedded.dataset.uri);
    if (item) return { article: embedded, item, post: item.post || item };
    return { article: embedded, item: null, post: null };
  }
  const article = node?.closest?.('.post') || node?.closest?.('article.note[data-uri]');
  if (!article) return null;
  const item = posts.get(article.dataset.uri);
  return { article, item, post: item?.post || item || null };
}

function postStub(found, act) {
  if (!found?.article?.dataset?.uri) return found;
  if (found.post) return found;
  if (!['like', 'bookmark', 'repost', 'more'].includes(act || '')) return found;
  return {
    ...found,
    post: { uri: found.article.dataset.uri, cid: found.article.dataset.cid || '' },
  };
}

function articlesFor(uri) {
  const id = String(uri || '');
  if (!id) return [];
  const escape = window.CSS?.escape || ((value) => String(value).replace(/"/g, '\\"'));
  return [...document.querySelectorAll(`[data-uri="${escape(id)}"]`)].filter((node) => (
    node.dataset.uri === id && (node.classList.contains('post') || node.classList.contains('note') || node.classList.contains('embed-post'))
  ));
}

function paintViewerButton(article, name, on, count) {
  if (!article) return;
  const button = ownAction(article, name);
  if (name === 'like') {
    article.dataset.like = on || '';
    if (count != null) article.dataset.likeCount = String(count);
  } else if (name === 'repost') {
    article.dataset.repost = on || '';
    if (count != null) article.dataset.repostCount = String(count);
  } else if (name === 'bookmark') {
    article.dataset.bookmarked = on ? '1' : '0';
  }
  if (!button) return;
  const pressed = Boolean(on);
  button.classList.toggle('on', pressed);
  button.setAttribute('aria-pressed', pressed ? 'true' : 'false');
  button.closest('.action-group')?.classList.toggle('on', pressed);
  const slot = button.closest('.action-group')?.querySelector('.count-link, .count');
  if (slot && count != null) slot.textContent = compactCount(count);
}

function ownAction(root, name) {
  if (!root?.querySelectorAll) return null;
  return [...root.querySelectorAll(`.action.${name}`)].find((button) => button.closest('[data-uri]') === root) || null;
}

function gifEmbed(external) {
  const url = String(external?.url || '').toLowerCase();
  const title = String(external?.title || '').toLowerCase();
  return title === 'gif' || /giphy|tenor|klipy|gifs\.bsky/.test(url);
}

function replyGate(post) {
  const allow = post?.threadgate?.record?.allow || post?.threadgate?.allow;
  if (!Array.isArray(allow)) return 'everyone';
  if (!allow.length) return 'none';
  const types = allow.map((rule) => String(rule?.$type || ''));
  if (types.some((type) => type.includes('followingRule'))) return 'following';
  if (types.some((type) => type.includes('mentionRule'))) return 'mentioned';
  return 'everyone';
}

function editDraft(post) {
  const record = post?.record || {};
  const embed = record.embed || {};
  const type = String(embed.$type || '');
  const media = type.includes('recordWithMedia') ? (embed.media || {}) : embed;
  const mediaType = String(media.$type || '');
  const quoted = type.includes('recordWithMedia') ? embed.record : (mediaType === 'app.bsky.embed.record' ? embed : null);
  const view = post?.embed || {};
  const viewMedia = String(view.$type || '').includes('recordWithMedia') ? (view.media || {}) : view;
  const images = mediaType === 'app.bsky.embed.images'
    ? (media.images || []).map((image, index) => ({
      kept: true,
      alt: image.alt || '',
      blob: image.image,
      url: viewMedia.images?.[index]?.thumb || viewMedia.images?.[index]?.fullsize || '',
    })).filter((image) => image.blob)
    : [];
  const video = mediaType === 'app.bsky.embed.video' && media.video
    ? {
      kept: true,
      blob: media.video,
      alt: media.alt || '',
      aspectRatio: media.aspectRatio || viewMedia.aspectRatio || null,
      poster: viewMedia.thumbnail || '',
      presentation: media.presentation === 'gif' || viewMedia.presentation === 'gif' ? 'gif' : '',
    }
    : null;
  const externalRecord = mediaType === 'app.bsky.embed.external' ? (media.external || null) : null;
  const viewExternal = String(viewMedia.$type || '').includes('external') ? (viewMedia.external || null) : null;
  const external = externalRecord?.uri
    ? {
      url: externalRecord.uri,
      title: externalRecord.title || '',
      description: externalRecord.description || '',
      thumbBlob: externalRecord.thumb || null,
      thumbUrl: viewExternal?.thumb || '',
    }
    : null;
  const ref = quoted?.record;
  const viewQuote = view.record || viewMedia.record || {};
  const quote = ref?.uri && ref?.cid
    ? { uri: ref.uri, cid: ref.cid, author: viewQuote.author || null, record: viewQuote.value || { text: '' } }
    : null;
  const parent = record.reply?.parent;
  const root = record.reply?.root;
  const reply = parent?.uri && parent?.cid && root?.uri
    ? {
      uri: parent.uri,
      cid: parent.cid,
      author: post?.reply?.parent?.author || {},
      record: { text: '', reply: { root } },
    }
    : null;
  return {
    text: record.text || '',
    images,
    video,
    external,
    quote,
    reply,
    langs: Array.isArray(record.langs) ? record.langs.slice(0, 3) : [],
    gate: replyGate(post),
  };
}

function editFingerprint(dialog) {
  const files = (dialog?._files || []).map((file) => `${file.blob?.ref?.$link || file.url || ''}:${file.alt || ''}`);
  const video = dialog?._video ? `${dialog._video.kept ? 'kept' : 'new'}:${dialog._video.alt || ''}:${dialog._video.poster || dialog._video.url || ''}` : '';
  return JSON.stringify({
    text: $('compose-text')?.value || '',
    files,
    video,
    quote: dialog?.dataset.quote || '',
    reply: dialog?.dataset.reply || '',
    gate: $('compose-replies')?.value || 'everyone',
    gif: dialog?._gif?.url || '',
    link: dialog?._keptExternal?.url || '',
  });
}

function ensureTrailingLink(text, url) {
  const clean = String(url || '').trim();
  const source = String(text ?? '').replace(/\s+$/u, '');
  if (!clean) return source;
  const short = toShortUrl(clean);
  const breakAt = source.lastIndexOf('\n');
  const head = breakAt >= 0 ? source.slice(0, breakAt).replace(/\r$/u, '') : '';
  const line = (breakAt >= 0 ? source.slice(breakAt + 1) : source).trim();
  if (line === clean || line === short || trimLink(line) === clean) return head ? `${head}\n${clean}` : clean;
  return source ? `${source}\n${clean}` : clean;
}

function openComposer({ reply = null, quote = null, text = '', edit = null } = {}) {
  if (!signedIn()) return requireSignIn();
  clearComposeTypos();
  hideAiDraft();
  const dialog = $('compose');
  const source = edit?.record ? editDraft(edit) : null;
  const replySource = source?.reply || reply;
  const quoteSource = source?.quote || quote;
  dialog.dataset.edit = edit?.uri || '';
  dialog.dataset.reply = replySource ? JSON.stringify({ uri: replySource.uri, cid: replySource.cid, root: replySource.record?.reply?.root || { uri: replySource.uri, cid: replySource.cid } }) : '';
  dialog.dataset.quote = quoteSource ? JSON.stringify({ uri: quoteSource.uri, cid: quoteSource.cid }) : '';
  const context = $('compose-context');
  if (source) context.innerHTML = '<p class="dim">Editing replaces this post. The original is deleted and the new one is posted. Likes and replies stay on the original.</p>';
  else if (replySource) context.innerHTML = `<p class="dim">Replying to <strong>@${escapeHtml(replySource.author?.handle || '')}</strong></p><p>${escapeHtml((replySource.record?.text || '').slice(0, 160))}</p>`;
  else if (quoteSource) context.innerHTML = `<p class="dim">Quoting <strong>@${escapeHtml(quoteSource.author?.handle || '')}</strong></p><p>${escapeHtml((quoteSource.record?.text || '').slice(0, 160))}</p>`;
  else context.innerHTML = '';
  const area = $('compose-text');
  area.placeholder = "What's up?";
  const keepExternal = source?.external?.url && !quoteSource && !gifEmbed(source.external) ? source.external : null;
  area.value = source
    ? ensureTrailingLink(source.text, keepExternal?.url || '')
    : (text || (!replySource && !quoteSource ? loadDraft() : ''));
  dialog._linkWatch = trailingUrl(area.value);
  const replies = $('reply-control');
  if (replies) replies.hidden = Boolean(replySource);
  if (!replySource && $('compose-replies')) $('compose-replies').value = source?.gate || 'everyone';
  if (dialog._video?.url) URL.revokeObjectURL(dialog._video.url);
  dialog._files = source?.images || [];
  dialog._card = null;
  dialog._gif = null;
  dialog._video = source?.video || null;
  dialog._attach = null;
  dialog._langs = source?.langs?.length ? source.langs.slice() : languagePrefs().posts.slice();
  dialog._dismissedUrl = '';
  dialog._keptExternal = null;
  dialog._linkMiss = '';
  if (source?.external?.url && !quoteSource) {
    const external = source.external;
    if (gifEmbed(external)) {
      dialog._gif = {
        url: external.url,
        title: external.title || 'GIF',
        description: external.description || gifDescription(external.title || 'GIF', ''),
        thumb: external.thumbUrl || external.url,
        thumbBlob: external.thumbBlob || null,
      };
    } else if (keepExternal) {
      dialog._keptExternal = keepExternal;
      dialog._card = {
        kind: 'external',
        url: keepExternal.url,
        title: keepExternal.title || keepExternal.url,
        description: keepExternal.description || '',
        image: keepExternal.thumbUrl || '',
        sourceUrl: keepExternal.url,
        kept: true,
      };
    }
  }
  closePicker();
  const leave = $('compose-leave');
  if (leave) leave.hidden = true;
  $('compose-previews').innerHTML = '';
  paintAttach();
  const videoBox = $('compose-video');
  if (videoBox && !dialog._video) {
    videoBox.hidden = true;
    videoBox.innerHTML = '';
  }
  const linkBox = $('compose-link');
  if (linkBox) {
    linkBox.hidden = true;
    linkBox.innerHTML = '';
  }
  renderPreviews();
  renderVideo();
  if (dialog._gif) {
    const gif = dialog._gif;
    chooseGif({ url: gif.url, title: gif.title || 'GIF', thumb: gif.thumb || gif.url, description: gif.description || '' });
    if (dialog._gif) dialog._gif.thumbBlob = gif.thumbBlob || null;
  } else paintLinkPreview();
  paintComposeAvatar();
  paintLangChip();
  applyFieldLanguage(area);
  styleHold.delete('compose-text');
  area._before = area.value;
  updateCount();
  paintStyleButtons(area);
  scheduleLinkPreview();
  dialog._editBase = source ? editFingerprint(dialog) : '';
  const send = $('compose-send');
  if (send) send.textContent = source ? 'Update' : 'Post';
  if (!dialog.open) dialog.showModal();
  area.focus();
}

function paintComposeAvatar() {
  const node = $('compose-avatar');
  const profile = me.profile || {};
  if (!node) return;
  const name = profile.displayName || profile.handle || 'You';
  node.dataset.initial = (String(name).trim().charAt(0) || 'L').toUpperCase();
  const src = profile.avatar || '';
  node.innerHTML = src ? `<img src="${escapeHtml(src)}" alt="" onerror="this.remove()">` : '';
}

function paintLangChip() {
  const button = $('compose-lang');
  if (!button) return;
  const codes = ($('compose')?._langs || languagePrefs().posts).slice(0, 3);
  const label = codes.map((code) => code.toUpperCase()).join(' · ') || 'EN';
  button.textContent = label;
  button.setAttribute('aria-label', `Post languages ${label}`);
}

function applyFieldLanguage(area) {
  if (!area) return;
  const code = ($('compose')?.open && area.id === 'compose-text' ? $('compose')._langs : languagePrefs().posts)[0] || 'en';
  area.lang = code;
  area.spellcheck = true;
}

let dictateCaret = null;

function rememberDictateCaret(area) {
  const field = area || $('compose-text');
  if (!field) return;
  dictateCaret = {
    start: field.selectionStart ?? field.value.length,
    end: field.selectionEnd ?? field.value.length,
  };
}

function dictateMic(area) {
  return area?.id === 'chat-text' ? $('chat-mic') : $('compose-mic');
}

function dictateLimit(area) {
  return area?.id === 'chat-text' ? 1000 : 2000;
}

function dictateLang(area) {
  if (area?.id === 'compose-text') return ($('compose')?._langs || languagePrefs().posts)[0] || area.lang || 'en';
  return languagePrefs().posts[0] || area?.lang || 'en';
}

function stopDictate() {
  const rec = dictateRec;
  dictateRec = null;
  dictateTargetId = '';
  $('compose-mic')?.setAttribute('aria-pressed', 'false');
  $('chat-mic')?.setAttribute('aria-pressed', 'false');
  if (!rec) return;
  rec.onresult = null;
  rec.onerror = null;
  rec.onend = null;
  try { rec.stop(); } catch { /* already stopped */ }
}

function toggleDictate(area) {
  const field = area?.id === 'chat-text' || area?.id === 'compose-text' ? area : null;
  if (dictateRec && (!field || dictateTargetId === field.id)) {
    stopDictate();
    return;
  }
  if (dictateRec) stopDictate();
  if (!field) return;
  const kind = field.id === 'chat-text' ? 'message' : 'post';
  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Ctor) {
    toast(`Chrome or Edge can dictate a ${kind}.`);
    return;
  }
  const start = dictateCaret?.start ?? field.selectionStart ?? field.value.length;
  const end = dictateCaret?.end ?? field.selectionEnd ?? start;
  const before = field.value.slice(0, Math.min(start, field.value.length));
  const after = field.value.slice(Math.min(end, field.value.length));
  const lead = before && !/\s$/.test(before) ? `${before} ` : before;
  const tail = after.replace(/^\s+/, '');
  const finals = [];
  let rec;
  try {
    rec = new Ctor();
  } catch {
    toast(`Chrome or Edge can dictate a ${kind}.`);
    return;
  }
  rec.continuous = true;
  rec.interimResults = true;
  rec.lang = dictateLang(field);
  rec.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const piece = event.results[i][0]?.transcript || '';
      if (event.results[i].isFinal) finals.push(piece);
      else interim += piece;
    }
    const words = `${finals.join(' ')} ${interim}`.replace(/\s+/g, ' ').trim();
    const next = `${lead}${words}${words && tail ? ' ' : ''}${tail}`.slice(0, dictateLimit(field));
    field.value = next;
    const caret = Math.min(`${lead}${words}`.length, field.value.length);
    field.setSelectionRange(caret, caret);
    rememberDictateCaret(field);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  };
  rec.onerror = (event) => {
    const code = event?.error || '';
    if (code === 'aborted' || code === 'no-speech') return;
    stopDictate();
    if (code === 'not-allowed' || code === 'service-not-allowed') toast('Allow the microphone to dictate.');
    else toast('Dictation stopped.');
  };
  rec.onend = () => {
    if (dictateRec !== rec) return;
    dictateRec = null;
    dictateTargetId = '';
    dictateMic(field)?.setAttribute('aria-pressed', 'false');
  };
  dictateRec = rec;
  dictateTargetId = field.id;
  dictateMic(field)?.setAttribute('aria-pressed', 'true');
  try {
    rec.start();
  } catch {
    stopDictate();
    toast('Dictation stopped.');
  }
}

let linkEpoch = 0;
let linkTimer = 0;

function syncComposerLink(dialog, value) {
  if (!dialog || dialog._gif) return;
  const url = trailingUrl(value);
  if (dialog._linkWatch === url) return;
  const previous = dialog._linkWatch || '';
  dialog._linkWatch = url;
  if (!previous || previous === url) return;
  if (dialog._card && dialog._card.sourceUrl !== url) dialog._card = null;
  if (dialog._keptExternal && dialog._keptExternal.url !== url) dialog._keptExternal = null;
  if (dialog._linkMiss && dialog._linkMiss !== url) dialog._linkMiss = '';
  linkEpoch += 1;
  const box = $('compose-link');
  if (!box) return;
  box.hidden = true;
  box.innerHTML = '';
}

function linkState(dialog, value) {
  const url = trailingUrl(value);
  if (dialog?._linkMiss && dialog._linkMiss !== url) dialog._linkMiss = '';
  const card = dialog?._card?.sourceUrl === url ? dialog._card.kind : '';
  return {
    url,
    images: (dialog?._files || []).length > 0,
    video: Boolean(dialog?._video),
    gif: Boolean(dialog?._gif),
    quote: Boolean(dialog?.dataset.quote || dialog?._attach?.uri),
    dismissed: Boolean(url && dialog?._dismissedUrl === url),
    missed: Boolean(url && dialog?._linkMiss === url),
    card,
  };
}

// Last-line card URLs are left out only once the card is the thing that will be posted.
// Until then the link stays in the count, same as the text that Post would send.
function composerBody(dialog, value) {
  const state = linkState(dialog, value);
  if (!omitTrailingPostLink(value, state)) return value;
  const cardDrops = state.card === 'quote' || (state.card === 'external' && !state.images && !state.video && !state.gif);
  if (!cardDrops) return value;
  return withoutTrailingUrl(value);
}

function updateCount() {
  const dialog = $('compose');
  const area = $('compose-text');
  const value = area?.value || '';
  syncComposerLink(dialog, value);
  const body = composerBody(dialog, value);
  const used = graphemeLength(applyShortLinks(body).text);
  const left = 300 - used;
  const over = used > 300;
  const files = dialog?._files || [];
  const gif = dialog?._gif;
  const video = dialog?._video;
  const attached = Boolean(dialog?._attach?.uri);
  const quoted = Boolean(dialog?.dataset.quote);
  const holdingLink = body !== value && Boolean(trailingUrl(value));
  const count = $('compose-count');
  const shown = over ? used : left;
  if (count) {
    count.style.setProperty('--p', String(over ? 100 : (Math.min(used, 300) / 300) * 100));
    const figure = count.querySelector('b');
    if (figure) figure.textContent = String(shown);
    else count.textContent = String(shown);
    count.title = over ? `${used} characters. The limit is 300.` : `${left} characters left`;
  }
  count?.classList.toggle('near', !over && left <= 50);
  count?.classList.toggle('over', over);
  const send = $('compose-send');
  if (send) {
    const empty = used === 0 && !files.length && !holdingLink && !gif && !video && !attached && !quoted;
    send.disabled = over || empty;
    send.classList.toggle('over', over);
    if (over) send.setAttribute('aria-invalid', 'true');
    else send.removeAttribute('aria-invalid');
  }
  paintFieldHighlight(area, $('compose-highlight'));
  scheduleSuggest(area);
}

function composeTypos(area) {
  const langs = $('compose')?._langs?.length ? $('compose')._langs : languagePrefs().posts;
  const caret = document.activeElement === area ? area.selectionStart : null;
  return new Set(typoWords(area?.value || '', langs, caret));
}

let typoTimer = 0;
let settledTypos = new Set();
const TYPO_SETTLE_MS = 600;

function sameWords(a, b) {
  if (a.size !== b.size) return false;
  for (const word of a) if (!b.has(word)) return false;
  return true;
}

function clearComposeTypos() {
  clearTimeout(typoTimer);
  typoTimer = 0;
  settledTypos = new Set();
  paintComposeWarn(settledTypos);
}

function scheduleComposeTypos(area, pre) {
  clearTimeout(typoTimer);
  typoTimer = setTimeout(() => {
    typoTimer = 0;
    if (!$('compose')?.open || !area) return;
    const next = composeTypos(area);
    const same = sameWords(next, settledTypos);
    settledTypos = next;
    paintComposeWarn(settledTypos);
    if (!same) paintFieldHighlight(area, pre, { settled: true });
  }, TYPO_SETTLE_MS);
}

function paintComposeWarn(typos) {
  const send = $('compose-send');
  if (!send) return;
  const bad = Boolean(typos?.size);
  send.classList.toggle('warn', bad);
  send.removeAttribute('title');
  const tip = bad ? 'A word looks misspelled. You can still post. Shift+Enter sends.' : 'Shift+Enter sends';
  send.dataset.tip = tip;
  const host = send.closest('.tip-wrap');
  if (host) host.dataset.tip = tip;
}

function paintFieldHighlight(area, pre, options = {}) {
  if (!area || !pre) return;
  const value = area.value || '';
  const start = area.selectionStart ?? 0;
  const end = area.selectionEnd ?? 0;
  const typos = area.id === 'compose-text' ? settledTypos : null;
  const opts = { links: false, breaks: false, typos };
  const markSelection = area.id !== 'compose-text' && document.activeElement === area && end > start;
  const body = markSelection
    ? `${richText(value.slice(0, start), null, opts)}<mark class="field-selection">${richText(value.slice(start, end), null, opts)}</mark>${richText(value.slice(end), null, opts)}`
    : richText(value, null, opts);
  pre.innerHTML = `${body}\n`;
  const overflowY = area.style.overflowY || getComputedStyle(area).overflowY;
  if (overflowY) pre.style.overflowY = overflowY;
  pre.scrollTop = area.scrollTop;
  if (area.id !== 'compose-text') return;
  if (options.settled) paintComposeWarn(typos);
  else scheduleComposeTypos(area, pre);
}

function hideFloat(node) {
  if (!node) return;
  if (typeof node.hidePopover === 'function' && node.matches(':popover-open')) {
    try { node.hidePopover(); } catch { /* already closed */ }
  }
  node.hidden = true;
}

function showFloat(node) {
  if (!node) return;
  node.hidden = false;
  if (typeof node.showPopover === 'function') {
    try {
      if (!node.matches(':popover-open')) node.showPopover();
    } catch { /* the layer stays in the page */ }
  }
}

function mountFloat(node, area) {
  const host = area?.closest?.('dialog[open]') || document.body;
  const plain = node.id === 'suggest' || node.id === 'type-ghost';
  if (node.parentElement !== host || (plain && node.hasAttribute('popover'))) {
    hideFloat(node);
    if (plain) node.removeAttribute('popover');
    host.append(node);
  }
  if (!plain && !node.hasAttribute('popover')) node.setAttribute('popover', 'manual');
  showFloat(node);
}

function hideSuggest() {
  const box = $('suggest');
  if (!box) return;
  box.innerHTML = '';
  suggestArea = null;
  hideFloat(box);
  hideGhost();
}

function hideGhost() {
  const ghost = $('type-ghost');
  if (!ghost) return;
  ghost.textContent = '';
  hideFloat(ghost);
}

function paintGhost(area) {
  const ghost = $('type-ghost');
  const box = $('suggest');
  if (!ghost || !area || !box || box.hidden) return hideGhost();
  const token = area.id === 'new-chat-handle'
    ? { query: String(area.value || '').replace(/^@+/, '') }
    : (caretToken(area.value, area.selectionStart) || caretWord(area.value, area.selectionStart));
  const insert = box.querySelector('.suggest-row.on')?.dataset.insert || '';
  const query = token?.query || '';
  if (!token || !insert || !query || !insert.toLowerCase().startsWith(query.toLowerCase())) return hideGhost();
  const rest = insert.slice(query.length);
  if (!rest) return hideGhost();
  const style = getComputedStyle(area);
  ghost.textContent = rest;
  ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing'].forEach((key) => {
    ghost.style[key] = style[key];
  });
  let point;
  try { point = caretPoint(area); } catch { return hideGhost(); }
  ghost.style.left = `${point.x}px`;
  ghost.style.top = `${point.top}px`;
  mountFloat(ghost, area);
}

function caretPoint(area) {
  const mirror = document.createElement('div');
  const style = getComputedStyle(area);
  const rect = area.getBoundingClientRect();
  mirror.style.position = 'fixed';
  mirror.style.visibility = 'hidden';
  mirror.style.whiteSpace = 'pre-wrap';
  mirror.style.overflowWrap = 'anywhere';
  mirror.style.wordBreak = 'break-word';
  mirror.style.top = `${rect.top - area.scrollTop}px`;
  mirror.style.left = `${rect.left}px`;
  mirror.style.width = `${area.offsetWidth}px`;
  ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing', 'textTransform', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'borderTopStyle', 'borderRightStyle', 'borderBottomStyle', 'borderLeftStyle', 'boxSizing'].forEach((key) => {
    mirror.style[key] = style[key];
  });
  const mark = document.createElement('span');
  mark.textContent = '\u200b';
  mirror.textContent = area.value.slice(0, area.selectionStart || 0);
  mirror.append(mark);
  document.body.append(mirror);
  try {
    const markRect = mark.getBoundingClientRect();
    return { x: markRect.left, y: markRect.bottom, top: markRect.top };
  } finally {
    mirror.remove();
  }
}

function showSuggest(box, area) {
  let point;
  try {
    point = caretPoint(area);
  } catch {
    const rect = area.getBoundingClientRect();
    point = { x: rect.left, y: rect.bottom, top: rect.top };
  }
  const frame = viewportFrame();
  const width = Math.min(320, frame.width - 16);
  const left = Math.max(8, Math.min(point.x, frame.width - width - 8));
  box.style.width = `${Math.round(width)}px`;
  box.style.right = 'auto';
  box.style.bottom = 'auto';
  box.style.transform = 'none';
  mountFloat(box, area);
  const height = box.offsetHeight || 200;
  const spaceBelow = frame.height - point.y;
  const spaceAbove = point.top;
  let top;
  if (spaceBelow < 220 && spaceAbove > spaceBelow) top = point.top - height - 4;
  else top = point.y + 4;
  top = Math.max(8, Math.min(top, frame.height - height - 8));
  pinBox(box, left, top);
}

function scheduleSuggest(area) {
  if (!area) return;
  clearTimeout(suggestTimer);
  suggestTimer = setTimeout(() => refreshSuggest(area), 180);
}

function aiSuggestRows(query) {
  const q = String(query || '').toLowerCase();
  const rows = [];
  if ('ai'.startsWith(q)) rows.push(suggestRow(rows.length, '@ai', `${AI_NAME}<span class="handle">@ai</span>`));
  if ('si'.startsWith(q)) rows.push(suggestRow(rows.length, '@si', `${AI_NAME}<span class="handle">@si</span>`));
  return rows;
}

function paintSuggest(area, rows) {
  const box = $('suggest');
  if (!box || !rows.length) return hideSuggest();
  box.innerHTML = `<p class="suggest-hint">Click a row, or press Tab</p>${rows.join('')}`;
  box.querySelectorAll('button').forEach((button, index) => button.classList.toggle('on', index === 0));
  suggestArea = area;
  showSuggest(box, area);
  paintGhost(area);
}

function wordSuggestRows(area) {
  const word = caretWord(area.value, area.selectionStart);
  if (!word) return [];
  const langs = area.id === 'compose-text' && $('compose')?._langs?.length ? $('compose')._langs : languagePrefs().posts;
  return completeWord(word.query, langs).map((item, index) => suggestRow(index, item, escapeHtml(item)));
}

async function refreshHandleSuggest(area) {
  const query = String(area.value || '').trim().replace(/^@+/, '');
  if (query.length < 1) return hideSuggest();
  const seq = ++suggestSeq;
  const signal = AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined;
  try {
    const items = (await api.searchActorsTypeahead(query, signal)).actors || [];
    if (seq !== suggestSeq) return;
    if (document.activeElement !== area) return hideSuggest();
    const rows = items.filter((actor) => actor?.handle).slice(0, 6).map((actor, index) => suggestRow(
      index,
      actor.handle,
      `${escapeHtml(actor.displayName || actor.handle)}<span class="handle">@${escapeHtml(actor.handle)}</span>`,
    ));
    paintSuggest(area, rows);
  } catch {
    if (seq !== suggestSeq) return;
    if (document.activeElement !== area) return;
    hideSuggest();
  }
}

async function refreshSuggest(area) {
  if (!area?.isConnected) return hideSuggest();
  if (area.id === 'new-chat-handle') return refreshHandleSuggest(area);
  const token = caretToken(area.value, area.selectionStart);
  if (!token) return paintSuggest(area, wordSuggestRows(area));
  const leads = token.sigil === '@' ? aiSuggestRows(token.query) : [];
  if (token.query.length < 1) return paintSuggest(area, leads);
  const seq = ++suggestSeq;
  const signal = AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined;
  try {
    const items = token.sigil === '@'
      ? (await api.searchActorsTypeahead(token.query, signal)).actors || []
      : await api.suggestTags(token.query, signal);
    if (seq !== suggestSeq) return;
    if (document.activeElement !== area) return hideSuggest();
    const rows = token.sigil === '@'
      ? items.slice(0, 6).map((actor, index) => suggestRow(index, `@${actor.handle}`, `${escapeHtml(actor.displayName || actor.handle)}<span class="handle">@${escapeHtml(actor.handle || '')}</span>`))
      : tagSuggestRows(token.query, items);
    paintSuggest(area, [...leads, ...rows].slice(0, 8));
  } catch {
    if (seq !== suggestSeq) return;
    if (document.activeElement !== area) return;
    if (token.sigil === '#') {
      const rows = tagSuggestRows(token.query, []);
      if (rows.length) return paintSuggest(area, rows);
    }
    if (leads.length) paintSuggest(area, leads);
    else hideSuggest();
  }
}

function tagSuggestRows(query, tags) {
  const rows = [];
  const seen = new Set();
  const typed = tagFromQuery(query);
  if (typed) {
    seen.add(typed.toLowerCase());
    rows.push(suggestRow(rows.length, `#${typed}`, `#${escapeHtml(typed)}<span class="handle">Hashtag</span>`));
  }
  for (const tag of tags || []) {
    const name = String(tag || '').replace(/^[#＃]/, '');
    const key = name.toLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    rows.push(suggestRow(rows.length, `#${name}`, `#${escapeHtml(name)}<span class="handle">Hashtag</span>`));
    if (rows.length >= 8) break;
  }
  return rows;
}

function suggestRow(index, insert, body) {
  return `<button type="button" class="suggest-row${index === 0 ? ' on' : ''}" data-insert="${escapeHtml(insert)}">${body}</button>`;
}

function applySuggest(insert) {
  const area = suggestArea;
  if (!area || !insert) return;
  if (area.id === 'new-chat-handle') {
    area.value = String(insert).replace(/^@+/, '');
    hideSuggest();
    const end = area.value.length;
    area.focus();
    area.setSelectionRange?.(end, end);
    return;
  }
  const token = caretToken(area.value, area.selectionStart) || caretWord(area.value, area.selectionStart);
  if (!token) return hideSuggest();
  const after = area.value.slice(area.selectionStart);
  const gap = after.startsWith(' ') || after.startsWith('\n') ? '' : ' ';
  area.value = `${area.value.slice(0, token.start)}${insert}${gap}${after}`;
  const caret = token.start + insert.length + gap.length;
  area.setSelectionRange(caret, caret);
  hideSuggest();
  area.dispatchEvent(new Event('input', { bubbles: true }));
  area.focus();
}

function shiftEnterSends(event) {
  if (event.key !== 'Enter' || !event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return false;
  if (event.repeat || event.isComposing || event.keyCode === 229) return false;
  const area = event.target;
  const form = area?.form;
  const button = form?.querySelector('button[type="submit"]');
  if (!form || !button || area.disabled || button.disabled) return false;
  event.preventDefault();
  form.requestSubmit(button);
  return true;
}

function onSuggestKey(event) {
  const box = $('suggest');
  if (!box || box.hidden) return false;
  const items = [...box.querySelectorAll('button')];
  if (!items.length) return false;
  const current = items.findIndex((button) => button.classList.contains('on'));
  const token = event.target?.id === 'new-chat-handle'
    ? { sigil: '@', query: String(event.target.value || '').replace(/^@+/, '') }
    : caretToken(event.target.value, event.target.selectionStart);
  if (!token && (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'ArrowLeft' || event.key === 'ArrowRight')) return false;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    event.stopPropagation();
    const next = event.key === 'ArrowDown' ? Math.min(items.length - 1, current + 1) : Math.max(0, current - 1);
    items.forEach((button, index) => button.classList.toggle('on', index === (next < 0 ? 0 : next)));
    paintGhost(suggestArea);
    return true;
  }
  if (event.key === 'Tab' || (event.key === 'Enter' && !event.shiftKey && token)) {
    event.preventDefault();
    event.stopPropagation();
    applySuggest((items[Math.max(current, 0)] || items[0]).dataset.insert || '');
    return true;
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    composerEscapeLock = true;
    queueMicrotask(() => { composerEscapeLock = false; });
    hideSuggest();
    return true;
  }
  return false;
}

function scheduleLinkPreview() {
  clearTimeout(linkTimer);
  linkTimer = setTimeout(refreshLinkPreview, 400);
}

function paintLinkPreview() {
  const dialog = $('compose');
  const box = $('compose-link');
  const card = dialog?._card;
  const images = (dialog?._files || []).length > 0;
  if (!box) return;
  if (dialog?._video) {
    box.hidden = true;
    return;
  }
  if (!card || (images && card.kind !== 'quote')) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  box.innerHTML = `<div class="link-preview">${linkPreviewHtml(card)}<button type="button" class="card-dismiss" data-act="dismiss-link" aria-label="Remove preview">×</button></div>`;
}

async function refreshLinkPreview() {
  const dialog = $('compose');
  const box = $('compose-link');
  if (!dialog?.open || !box) return;
  if (dialog._gif) return;
  const url = trailingUrl($('compose-text').value);
  if (!url || dialog.dataset.quote || dialog._attach || dialog._dismissedUrl === url) {
    linkEpoch += 1;
    dialog._card = null;
    dialog._keptExternal = null;
    box.hidden = true;
    box.innerHTML = '';
    updateCount();
    return;
  }
  if (dialog._keptExternal && dialog._keptExternal.url !== url) dialog._keptExternal = null;
  if (dialog._card?.sourceUrl === url) {
    paintLinkPreview();
    updateCount();
    return;
  }
  const token = ++linkEpoch;
  const images = (dialog._files || []).length > 0;
  if (!images && !dialog._video) {
    box.hidden = false;
    box.innerHTML = `<div class="card"><span class="card-body"><span class="domain">${escapeHtml(hostOf(url))}</span><strong>Loading preview…</strong></span></div>`;
  }
  let card = null;
  try { card = await api.inspectLink(url); } catch { card = null; }
  if (token !== linkEpoch || !dialog.open) return;
  if (trailingUrl($('compose-text').value) !== url || dialog._dismissedUrl === url || dialog.dataset.quote || dialog._attach) return;
  if (!card) {
    dialog._card = null;
    dialog._keptExternal = null;
    dialog._linkMiss = url;
    box.hidden = true;
    box.innerHTML = '';
    updateCount();
    return;
  }
  card.sourceUrl = url;
  if (dialog._keptExternal?.url === url) card.kept = true;
  dialog._linkMiss = '';
  dialog._card = card;
  paintLinkPreview();
  updateCount();
}

function imageCandidates(imageUrl) {
  const value = String(imageUrl || '');
  const list = [];
  const push = (url) => {
    if (url && !list.includes(url)) list.push(url);
  };
  push(value);
  try {
    const parsed = new URL(value);
    if (parsed.hostname === 'cardyb.bsky.app' && parsed.pathname === '/v1/image') push(parsed.searchParams.get('url') || '');
  } catch {
    /* keep the address we already have */
  }
  const original = list.find((url) => !url.startsWith('https://cardyb.bsky.app/'));
  if (original) push(`https://cardyb.bsky.app/v1/image?url=${encodeURIComponent(original)}`);
  return list;
}

async function thumbFile(imageUrl) {
  const load = async (target) => {
    const res = await fetch(target);
    if (!res.ok) return null;
    const blob = await res.blob();
    const type = blob.type || '';
    if (!blob.size || blob.size > 8000000 || !type.startsWith('image/') || type === 'image/svg+xml') return null;
    const file = new File([blob], 'thumb', { type });
    if ((type === 'image/jpeg' || type === 'image/png') && file.size < 1000000) return file;
    return compress(file);
  };
  for (const target of imageCandidates(imageUrl)) {
    try {
      const file = await load(target);
      if (file) return file;
    } catch {
      /* the next address may still be a readable image */
    }
  }
  return null;
}

async function compress(file) {
  if (file.size < 900000 && !file.type.startsWith('image/')) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  if (!blob || blob.size > 1000000) throw new Error('That image is still over 1 MB after resizing.');
  return new File([blob], 'image.jpg', { type: 'image/jpeg' });
}

function renderPreviews() {
  const files = $('compose')._files || [];
  $('compose-previews').innerHTML = files.map((file, index) => `<label class="preview"><img src="${escapeHtml(file.url)}" alt=""><button type="button" class="card-dismiss" data-act="remove-image" data-index="${index}" aria-label="Remove image">×</button><input data-alt="${index}" value="${escapeHtml(file.alt)}" placeholder="Alt text"></label>`).join('');
  updateCount();
}

function isGifFile(file) {
  return file?.type === 'image/gif' || /\.gif$/i.test(file?.name || '');
}

async function addGifFile(file) {
  const dialog = $('compose');
  if (!file || !dialog) return;
  closePicker();
  if ((dialog._files || []).length || dialog._gif || dialog._video) {
    toast('Remove the images or video before adding a GIF.');
    return;
  }
  const sizeLimit = api.videoLimitMessage(file);
  if (sizeLimit) {
    showError(sizeLimit, 'GIF was not added');
    return;
  }
  const upload = file.type === 'image/gif' ? file : new File([file], file.name || 'animation.gif', { type: 'image/gif' });
  let aspectRatio = null;
  try {
    const bitmap = await createImageBitmap(upload);
    if (bitmap.width && bitmap.height) aspectRatio = { width: bitmap.width, height: bitmap.height };
    bitmap.close?.();
  } catch {
    /* the video service can still read the file */
  }
  if (dialog._video?.url) URL.revokeObjectURL(dialog._video.url);
  dialog._video = { file: upload, url: URL.createObjectURL(upload), alt: '', aspectRatio, presentation: 'gif' };
  renderVideo();
  paintLinkPreview();
  scheduleLinkPreview();
}

async function addFiles(list) {
  closePicker();
  const incoming = [...(list || [])];
  if (!incoming.length) return;
  if ($('compose')._gif) {
    toast('Remove the GIF before adding images.');
    return;
  }
  if ($('compose')._video) {
    toast('Remove the video before adding images.');
    return;
  }
  const bucket = $('compose')._files || [];
  if (bucket.length >= 4) {
    toast('A post can have 4 images.');
    return;
  }
  let animated = null;
  const rest = [];
  for (const file of incoming) {
    if (!animated && isGifFile(file)) {
      try {
        const info = isAnimatedGif(await file.arrayBuffer());
        if (info.isGif && info.isAnimated) {
          animated = file;
          continue;
        }
      } catch {
        /* a file named .gif can still be a still image */
      }
    }
    rest.push(file);
  }
  if (animated) {
    if (rest.length || bucket.length) toast('An animated GIF is posted on its own.');
    if (!bucket.length) await addGifFile(animated);
    return;
  }
  let skipped = false;
  for (const file of rest) {
    if (bucket.length >= 4) {
      skipped = true;
      break;
    }
    try {
      const image = await compress(file);
      bucket.push({ file: image, alt: '', url: URL.createObjectURL(image) });
    } catch (error) {
      showError(error.message);
    }
  }
  $('compose')._files = bucket;
  renderPreviews();
  paintLinkPreview();
  if (skipped) toast('A post can have 4 images.');
}

async function publish(event) {
  event.preventDefault();
  stopDictate();
  const dialog = $('compose');
  let text = $('compose-text').value.trim();
  const files = dialog._files || [];
  const gif = dialog._gif;
  const draftVideo = dialog._video;
  if ((gif && files.length) || (gif && draftVideo) || (files.length && draftVideo)) {
    toast('Use images, a video, or a GIF, not more than one.');
    return;
  }
  if (gif && (dialog.dataset.quote || dialog._attach)) {
    toast('Remove the quote or attachment before adding a GIF.');
    return;
  }
  $('compose-send').disabled = true;
  $('compose-send').textContent = dialog.dataset.edit ? 'Updating…' : 'Posting…';
  try {
    const editing = dialog.dataset.edit || '';
    let gateWarning = '';
    if (editing && dialog._editBase && editFingerprint(dialog) === dialog._editBase) {
      dialog.close();
      toast('Nothing changed');
      return;
    }
    let quote = dialog.dataset.quote ? JSON.parse(dialog.dataset.quote) : null;
    if (dialog._attach?.uri && dialog._attach?.cid) {
      quote = { uri: dialog._attach.uri, cid: dialog._attach.cid };
    }
    let link = null;
    const url = trailingUrl(text);
    let card = dialog._card?.sourceUrl === url ? dialog._card : null;
    let linkPlan = null;
    const media = files.length > 0 || Boolean(draftVideo);
    if (gif && !files.length && !quote) linkPlan = { kind: 'gif' };
    else if (url && !gif && dialog._dismissedUrl !== url && !quote && dialog._linkMiss !== url) {
      if (!card) {
        try { card = await api.inspectLink(url); } catch { card = null; }
        if (card) card.sourceUrl = url;
      }
      if (card?.kind === 'quote' && card.post?.uri) {
        quote = { uri: card.post.uri, cid: card.post.cid };
        text = withoutTrailingUrl(text).trim();
        dialog._card = card;
        dialog._linkMiss = '';
      } else if (card?.kind === 'external' && !media) {
        linkPlan = { kind: 'external', card };
        text = withoutTrailingUrl(text).trim();
        dialog._card = card;
        dialog._linkMiss = '';
      } else if (card) {
        dialog._card = card;
        dialog._linkMiss = '';
      } else {
        dialog._card = null;
        dialog._keptExternal = null;
        dialog._linkMiss = url;
      }
    }
    if (graphemeLength(applyShortLinks(text).text) > 300) {
      toast(url && trailingUrl(text) === url
        ? 'That link stays in the post, so this is over 300 characters.'
        : 'This post is over 300 characters.');
      return;
    }
    const images = [];
    for (const item of files) {
      if (item.kept && item.blob) images.push({ alt: item.alt, blob: item.blob });
      else images.push({ alt: item.alt, blob: await api.uploadBlob(item.file) });
    }
    let video = null;
    if (draftVideo?.kept && draftVideo.blob) {
      video = { blob: draftVideo.blob, alt: draftVideo.alt || '', aspectRatio: draftVideo.aspectRatio, presentation: draftVideo.presentation };
    } else if (draftVideo?.file) {
      const blob = await api.uploadVideo(draftVideo.file, {
        onProgress: (label) => {
          if ($('compose-send')) $('compose-send').textContent = label;
        },
      });
      video = { blob, alt: draftVideo.alt || '', aspectRatio: draftVideo.aspectRatio, presentation: draftVideo.presentation };
      if ($('compose-send')) $('compose-send').textContent = 'Posting…';
    }
    let reply = null;
    if (dialog.dataset.reply) {
      const raw = JSON.parse(dialog.dataset.reply);
      reply = { root: raw.root, parent: { uri: raw.uri, cid: raw.cid } };
    }
    if (linkPlan?.kind === 'gif') {
      let thumb = gif.thumbBlob || null;
      if (!thumb) {
        try {
          const file = await thumbFile(gif.thumb || gif.url);
          if (file) thumb = await api.uploadBlob(file);
        } catch {
          thumb = null;
        }
      }
      link = api.externalEmbed({
        url: gif.url,
        title: gif.title || 'GIF',
        description: gif.description || gifDescription(gif.title || 'GIF', ''),
        thumb,
      });
    } else if (linkPlan?.kind === 'external') {
      const external = linkPlan.card;
      let thumb = dialog._keptExternal?.url === url && dialog._keptExternal.thumbBlob ? dialog._keptExternal.thumbBlob : null;
      if (!thumb && external.kept && dialog._keptExternal?.thumbBlob) thumb = dialog._keptExternal.thumbBlob;
      if (!thumb && external.image) {
        try {
          const file = await thumbFile(external.image);
          if (file) thumb = await api.uploadBlob(file);
        } catch {
          thumb = null;
        }
      }
      link = api.externalEmbed({ ...external, url: external.url || url, thumb });
    }
    if (!text && !images.length && !video && !quote && !link) return;
    rememberWords(text);
    const created = await api.createPost({ text, images, video, reply, quote, link, langs: dialog._langs || languagePrefs().posts });
    if (editing && created?.uri) {
      try {
        if (me.profile?.pinnedPost?.uri === editing && created.cid) {
          await api.updateProfile({ pinnedPost: { uri: created.uri, cid: created.cid } });
          me.profile.pinnedPost = { uri: created.uri, cid: created.cid };
        }
      } catch {
        gateWarning = ' The profile pin still points at the original.';
      }
      try {
        await api.deleteRecord(editing);
      } catch {
        gateWarning = `${gateWarning} The original post is still up.`;
      }
    }
    const gate = $('compose-replies')?.value || 'everyone';
    if (!reply && gate !== 'everyone' && created?.uri) {
      const allow = gate === 'none'
        ? []
        : gate === 'following'
          ? [{ $type: 'app.bsky.feed.threadgate#followingRule' }]
          : [{ $type: 'app.bsky.feed.threadgate#mentionRule' }];
      try {
        await api.createThreadgate(created.uri, allow);
      } catch {
        gateWarning = `${gateWarning} Reply limits were not saved.`;
      }
    }
    if (!reply && !quote && !editing) saveDraft('');
    const keptScroll = reply ? (window.scrollY || document.documentElement.scrollTop || 0) : null;
    dialog.close();
    const href = created?.uri
      ? postHash({ uri: created.uri, author: { handle: account()?.handle || myDid(), did: myDid() } })
      : '';
    showPosted(editing ? 'Updated' : 'Posted', href);
    if (gateWarning.trim()) toast(gateWarning.trim());
    if (keptScroll != null) route({ keepScroll: keptScroll });
    else route();
  } catch (error) {
    const video = Boolean($('compose')?._video?.file || $('compose')?._video?.blob);
    showError(error.message, video ? 'Video was not posted' : 'Post was not sent');
  } finally {
    const send = $('compose-send');
    if (send) send.textContent = $('compose')?.dataset.edit ? 'Update' : 'Post';
    updateCount();
  }
}

let layerOpenedAt = 0;

function noteLayerOpen() {
  layerOpenedAt = performance.now();
}

function showLayer(node) {
  if (!node) return;
  // Opening a popover can scroll the page. Mark the time first so that
  // scroll does not close the menu that is just opening.
  noteLayerOpen();
  node.hidden = false;
  node.style.position = 'fixed';
  if (!node.style.left) node.style.left = '8px';
  if (!node.style.top) node.style.top = '8px';
  if (typeof node.showPopover === 'function') {
    try {
      if (!node.matches(':popover-open')) node.showPopover();
    } catch {
      node.removeAttribute('popover');
    }
  }
}

function hideLayer(node) {
  if (!node) return;
  if (typeof node.hidePopover === 'function' && node.matches(':popover-open')) {
    try { node.hidePopover(); } catch { /* already closed */ }
  }
  node.hidden = true;
}

function layerOpen(node) {
  if (!node) return false;
  if (node.hidden && !(typeof node.matches === 'function' && node.matches(':popover-open'))) return false;
  return true;
}

function closeAppMenu(focus) {
  const menu = $('app-menu');
  const button = $('app-menu-btn');
  if (!layerOpen(menu)) return;
  hideLayer(menu);
  button?.setAttribute('aria-expanded', 'false');
  if (focus) button?.focus();
}

function toggleAppMenu() {
  const menu = $('app-menu');
  const button = $('app-menu-btn');
  if (!menu || !button) return;
  if (layerOpen(menu)) {
    closeAppMenu();
    return;
  }
  closeMenu();
  closeAlphaMenu();
  hideTip();
  showLayer(menu);
  button.setAttribute('aria-expanded', 'true');
  placeAppMenu();
  requestAnimationFrame(() => { if (layerOpen(menu)) placeAppMenu(); });
}

function viewportFrame() {
  const root = document.documentElement;
  const view = window.visualViewport;
  return {
    width: Math.round(view?.width || root.clientWidth || window.innerWidth),
    height: Math.round(view?.height || root.clientHeight || window.innerHeight),
  };
}

function pinBox(box, left, top) {
  box.style.margin = '0';
  box.style.left = `${Math.round(left)}px`;
  box.style.top = `${Math.round(top)}px`;
}

function placeAppMenu() {
  const menu = $('app-menu');
  const button = $('app-menu-btn');
  if (!menu || !button || !layerOpen(menu)) return;
  const rect = button.getBoundingClientRect();
  const frame = viewportFrame();
  const width = menu.offsetWidth || 248;
  const height = menu.offsetHeight || 0;
  let left = rect.left;
  let top = rect.bottom + 4;
  if (left + width > frame.width - 8) left = frame.width - width - 8;
  if (top + height > frame.height - 8 && rect.top - height - 4 >= 8) top = rect.top - height - 4;
  menu.style.position = 'fixed';
  menu.style.right = 'auto';
  pinBox(menu, Math.max(8, left), Math.max(8, top));
}

function closeMenu() {
  const menu = $('menu');
  if (!menu || !layerOpen(menu)) return;
  const anchor = menu._anchor;
  hideLayer(menu);
  menu._anchor = null;
  menu._post = null;
  if (anchor?.isConnected) anchor.setAttribute('aria-expanded', 'false');
}

function placeMenu(menu, anchor) {
  const rect = anchor.getBoundingClientRect();
  const frame = viewportFrame();
  const width = menu.offsetWidth || 250;
  const height = menu.offsetHeight || 0;
  const gap = 4;
  const center = rect.left + rect.width / 2;
  let left = center > frame.width / 2 ? rect.right - width : rect.left;
  left = Math.max(8, Math.min(left, frame.width - width - 8));
  let top = rect.bottom + gap;
  const above = rect.top - height - gap;
  if (top + height > frame.height - 8 && above >= 8) top = above;
  top = Math.max(8, Math.min(top, frame.height - height - 8));
  menu.style.bottom = 'auto';
  menu.style.right = 'auto';
  pinBox(menu, left, top);
}

function openMenu(anchor, items) {
  const menu = $('menu');
  hideTip();
  if (menu._anchor && menu._anchor !== anchor && menu._anchor.isConnected) menu._anchor.setAttribute('aria-expanded', 'false');
  menu._post = null;
  menu._anchor = anchor || null;
  const seen = new Set();
  menu.innerHTML = items.filter((item) => {
    if (!item?.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  }).map((item) => {
    const mark = item.icon ? icon(item.icon) : '';
    const classes = [item.danger ? 'is-danger' : '', item.selected ? 'is-on' : ''].filter(Boolean).join(' ');
    const classAttr = classes ? ` class="${classes}"` : '';
    const checked = item.selected ? ' aria-checked="true"' : '';
    return `<button type="button"${classAttr} data-menu="${escapeHtml(item.id)}"${checked}${item.disabled ? ' disabled' : ''}>${mark}${escapeHtml(item.label)}</button>`;
  }).join('');
  showLayer(menu);
  if (anchor?.getBoundingClientRect) {
    placeMenu(menu, anchor);
    requestAnimationFrame(() => { if (layerOpen(menu) && menu._anchor === anchor) placeMenu(menu, anchor); });
  }
  if (anchor) anchor.setAttribute('aria-expanded', 'true');
}

function toggleMenu(anchor, items) {
  const menu = $('menu');
  if (menu && layerOpen(menu) && anchor && menu._anchor === anchor) {
    closeMenu();
    return false;
  }
  openMenu(anchor, items);
  return true;
}

const MORE_LINKS = [
  { id: 'go-communities', label: 'Communities' },
  { id: 'go-lists', label: 'Lists' },
  { id: 'go-feeds', label: 'Feeds' },
  { id: 'go-packs', label: 'Starter packs' },
  { id: 'go-settings', label: 'Settings' },
  { id: 'go-about', label: 'About' },
  { id: 'go-privacy', label: 'Privacy' },
  { id: 'go-terms', label: 'Terms' },
];

function openMediaFilter(anchor) {
  const actor = profileTab.actor;
  if (!actor) return;
  const filter = mediaFilter(profileTab.media);
  const choice = (id, label) => ({ id: `media-filter:${id}`, label, selected: filter === id });
  toggleMenu(anchor, [
    choice('all', 'Media'),
    choice('images', 'Images'),
    choice('videos', 'Videos'),
  ]);
}

function openMoreMenu(anchor) {
  const sidebarOpen = window.matchMedia('(min-width: 721px)').matches;
  const overflow = sidebarOpen ? [] : [
    { id: 'go-bookmarks', label: 'Bookmarks' },
    { id: 'go-calls', label: 'Calls' },
    { id: 'go-ai', label: 'AI Assist' },
    { id: 'go-article', label: 'New article' },
  ];
  toggleMenu(anchor, [...overflow, ...MORE_LINKS]);
}

function accountMenuItems() {
  const current = myDid();
  const rows = listAccounts().map((entry) => ({
    id: `switch-account:${entry.did}`,
    label: `${entry.did === current ? '✓ ' : ''}${entry.displayName || entry.handle || entry.did}`,
  }));
  return [
    ...rows,
    { id: 'add-account', label: 'Add account' },
    { id: 'settings-go', label: 'Settings' },
    { id: 'signout-go', label: 'Sign out', danger: true },
  ];
}

function recentEmoji() {
  try {
    const list = JSON.parse(localStorage.getItem('libresky.emoji') || '[]');
    return Array.isArray(list) ? list.filter((item) => typeof item === 'string').slice(0, 24) : [];
  } catch {
    return [];
  }
}

function rememberEmoji(char) {
  const next = [char, ...recentEmoji().filter((item) => item !== char)].slice(0, 24);
  localStorage.setItem('libresky.emoji', JSON.stringify(next));
  syncClientPrefs();
}

function styleButtons() {
  return [
    ['bold', 'B', 'Bold'],
    ['italic', 'I', 'Italic'],
    ['strike', 'S', 'Strikethrough'],
    ['mono', 'M', 'Monospace'],
  ].map(([style, label, name]) => `<button type="button" class="icon-btn style-btn" data-act="style" data-style="${style}" aria-pressed="false" aria-label="${name}" data-tip="${name}">${label}</button>`).join('');
}

function buttonHost(button) {
  return button?.closest?.('#chat-form') ? 'chat' : 'compose';
}

function pickerArea() {
  return pickerHost === 'chat' ? $('chat-text') : $('compose-text');
}

function paintStyleButtons(area) {
  const host = area?.id === 'chat-text' ? $('chat-form') : $('compose-form');
  if (!host || !area) return;
  const start = area.selectionStart ?? 0;
  const end = area.selectionEnd ?? start;
  const flags = end > start ? styleFlags(area.value, start, end) : null;
  const hold = styleHold.get(area.id) || new Set();
  host.querySelectorAll('[data-act="style"]').forEach((button) => {
    const on = flags ? Boolean(flags[button.dataset.style]) : hold.has(button.dataset.style);
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
    button.classList.toggle('on', on);
  });
}

function syncToolState() {
  document.querySelectorAll('[data-act="emoji"], [data-act="flags"], [data-act="gif"], [data-act="link"], [data-act="post-lang"]').forEach((button) => {
    const open = Boolean(pickerMode) && pickerMode === button.dataset.act && pickerHost === buttonHost(button);
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    button.classList.toggle('on', open);
  });
  $('compose')?.classList.toggle('picker-open', pickerHost === 'compose' && Boolean(pickerMode));
  const active = document.activeElement;
  const area = active?.id === 'compose-text' || active?.id === 'chat-text' ? active : pickerArea();
  if (area) paintStyleButtons(area);
}

function closePicker() {
  pickerMode = '';
  for (const id of ['compose-picker', 'chat-picker']) {
    const box = $(id);
    if (!box) continue;
    box.hidden = true;
    box.innerHTML = '';
  }
  syncToolState();
}

function preparePicker(act, button) {
  const host = buttonHost(button);
  if (host === 'chat' && act !== 'emoji' && act !== 'flags') return null;
  const box = host === 'chat' ? $('chat-picker') : $('compose-picker');
  if (!box) return null;
  pickerHost = host;
  pickerMode = act;
  const other = $(host === 'chat' ? 'compose-picker' : 'chat-picker');
  if (other) {
    other.hidden = true;
    other.innerHTML = '';
  }
  box.hidden = false;
  syncToolState();
  return box;
}

function toggleStyleHold(area, style) {
  const hold = new Set(styleHold.get(area.id) || []);
  if (hold.has(style)) hold.delete(style);
  else {
    hold.add(style);
    if (style === 'mono') {
      hold.delete('bold');
      hold.delete('italic');
    }
    if (style === 'bold' || style === 'italic') hold.delete('mono');
  }
  if (hold.size) styleHold.set(area.id, hold);
  else styleHold.delete(area.id);
}

function applyComposerStyle(area, style, range) {
  if (!area || !style) return;
  const start = range?.start ?? area.selectionStart ?? 0;
  const end = range?.end ?? area.selectionEnd ?? start;
  if (end > start) {
    const next = toggleStyle(area.value, start, end, style);
    area.value = next.text;
    area._before = next.text;
    area.setSelectionRange(next.start, next.end);
    area.dispatchEvent(new Event('input', { bubbles: true }));
    area.focus();
    paintStyleButtons(area);
    return;
  }
  toggleStyleHold(area, style);
  area.focus();
  paintStyleButtons(area);
}

function snapshotField(area) {
  if (!area) return;
  area._before = area.value;
  area._insertAt = area.selectionStart ?? area.value.length;
  area._insertEnd = area.selectionEnd ?? area._insertAt;
}

function applyHeldStyles(area) {
  if (!area) return;
  const hold = styleHold.get(area.id);
  const before = area._before;
  const after = area.value;
  if (!hold?.size || before == null || before === after) {
    area._before = after;
    return;
  }
  const at = Math.max(0, Math.min(before.length, area._insertAt ?? 0));
  const end = Math.max(at, Math.min(before.length, area._insertEnd ?? at));
  const insertedLength = after.length - (before.length - (end - at));
  if (insertedLength <= 0) {
    area._before = after;
    return;
  }
  const next = forceStyles(after, at, at + insertedLength, hold);
  if (next.text !== after) {
    area.value = next.text;
    area.setSelectionRange(next.end, next.end);
  }
  area._before = area.value;
}

function onPickerKey(event) {
  const box = event.target.closest?.('#compose-picker, #chat-picker');
  if (!box || box.hidden) return false;
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    closePicker();
    pickerArea()?.focus();
    return true;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    if (event.target.id === 'link-url') addComposerLink();
    return true;
  }
  return false;
}

const attachBag = new Map();
let attachKind = 'feed';
let attachMode = 'post';
let attachSeq = 0;
let attachTimer = 0;
let attachBusy = false;

function paintAttach() {
  const box = $('compose-attach');
  const view = $('compose')?._attach?.view;
  if (!box) return;
  if (!view) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }
  box.hidden = false;
  box.innerHTML = collectionCardHtml(view, { remove: true });
}

function attachTargetFromText(value) {
  const text = String(value || '').trim();
  if (!text) return null;
  if (text.startsWith('at://')) {
    const uri = text.split(/[\s?#]/)[0];
    if (uri.includes('/app.bsky.feed.generator/')) return { kind: 'feed', uri };
    if (uri.includes('/app.bsky.graph.starterpack/')) return { kind: 'pack', uri };
    if (uri.includes('/app.bsky.graph.list/')) return { kind: 'list', uri };
    return null;
  }
  try {
    const url = new URL(text);
    const host = url.hostname.replace(/^www\./, '');
    if (host !== 'bsky.app' && !host.endsWith('.bsky.app')) return null;
    const parts = url.pathname.split('/').filter(Boolean).map((part) => {
      try { return decodeURIComponent(part); } catch { return part; }
    });
    if (parts[0] === 'profile' && parts[2] === 'feed' && parts[3]) return { kind: 'feed', actor: parts[1], rkey: parts[3] };
    if (parts[0] === 'profile' && parts[2] === 'lists' && parts[3]) return { kind: 'list', actor: parts[1], rkey: parts[3] };
    if (parts[0] === 'starter-pack' && parts[1] && parts[2]) return { kind: 'pack', actor: parts[1], rkey: parts[2] };
    if (parts[0] === 'profile' && parts[2] === 'starter-pack' && parts[3]) return { kind: 'pack', actor: parts[1], rkey: parts[3] };
  } catch {
    return null;
  }
  return null;
}

async function resolveAttachRef(target) {
  let uri = target.uri || '';
  if (!uri && target.actor && target.rkey) {
    const did = target.actor.startsWith('did:') ? target.actor : await api.resolveHandle(target.actor);
    const collection = target.kind === 'feed'
      ? 'app.bsky.feed.generator'
      : target.kind === 'list'
        ? 'app.bsky.graph.list'
        : 'app.bsky.graph.starterpack';
    uri = `at://${did}/${collection}/${target.rkey}`;
  }
  if (target.kind === 'feed') return (await api.getFeedGenerator(uri))?.view || null;
  if (target.kind === 'list') return (await api.getList(uri, null, null, 1))?.list || null;
  return (await api.getStarterPack(uri))?.starterPack || null;
}

async function loadListChoices(query) {
  const q = query.trim().replace(/^@/, '');
  if (q.includes('.') || q.startsWith('did:')) {
    const data = await api.getLists(q);
    return data.lists || [];
  }
  if (!signedIn()) return [];
  const data = await api.getLists(myDid());
  const lists = data.lists || [];
  const needle = q.toLowerCase();
  if (!needle) return lists;
  return lists.filter((list) => `${list.name || ''} ${list.description || ''}`.toLowerCase().includes(needle));
}

function paintAttachKinds() {
  document.querySelectorAll('[data-attach-kind]').forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.attachKind === attachKind ? 'true' : 'false');
  });
  const title = $('attach-title');
  const note = $('attach-note');
  if (title) title.textContent = attachMode === 'profile' ? 'Attach to your profile' : 'Attach to this post';
  if (note) {
    note.textContent = attachMode === 'profile'
      ? 'Added links sit on your profile row. Remove takes one off. Posts, Replies, Reposts, Media, and Likes stay.'
      : 'This is embedded in the post, so other Bluesky apps show it too.';
  }
  paintAttachCurrent();
}

function openAttachPicker(mode) {
  closePicker();
  if (mode === 'post') {
    const dialog = $('compose');
    if (!dialog?.open) return openComposer();
    if (dialog.dataset.quote) {
      toast('Remove the quote before attaching a feed, list, or starter pack.');
      return;
    }
  } else if (!signedIn()) return requireSignIn();
  attachMode = mode;
  attachKind = 'feed';
  paintAttachKinds();
  const input = $('attach-q');
  if (input) input.value = '';
  const dialog = $('attach');
  if (!dialog) return;
  if (!dialog.open) dialog.showModal();
  input?.focus();
  refreshAttach('');
}

async function refreshAttach(query) {
  const seq = ++attachSeq;
  const box = $('attach-results');
  if (!box) return;
  box.innerHTML = '<p class="dim">Loading…</p>';
  const q = String(query || '').trim();
  try {
    const direct = attachTargetFromText(q);
    let items = [];
    if (direct) {
      const view = await resolveAttachRef(direct);
      if (view?.uri) items = [view];
    } else if (attachKind === 'feed') {
      const data = await api.searchFeedGenerators(q);
      items = data.feeds || [];
    } else if (attachKind === 'pack') {
      const data = q
        ? await api.searchStarterPacks(q)
        : await api.getSuggestedStarterPacks().catch(() => ({ starterPacks: [] }));
      items = data.starterPacks || [];
    } else items = await loadListChoices(q);
    if (seq !== attachSeq || !$('attach-results')) return;
    items.forEach((item) => { if (item?.uri) attachBag.set(item.uri, item); });
    const rows = items.map((item) => collectionCardHtml(item, { button: true })).filter(Boolean).join('');
    const hint = attachKind === 'list'
      ? 'Nothing matched. Search a handle, or paste a list link.'
      : 'Nothing matched. Try another search, or paste a Bluesky link.';
    $('attach-results').innerHTML = rows || `<p class="dim">${hint}</p>`;
  } catch (error) {
    if (seq === attachSeq && $('attach-results')) $('attach-results').innerHTML = `<p class="dim">${escapeHtml(error.message || 'Could not search.')}</p>`;
  }
}

async function pinFeatured(view) {
  if (attachBusy) return;
  attachBusy = true;
  try {
    const current = await api.readFeatured(myDid());
    if (current.some((item) => item.uri === view.uri)) {
      toast('That is already attached to your profile.');
      $('attach')?.close();
      return;
    }
    const next = [{ uri: view.uri, cid: view.cid }, ...current].slice(0, 8);
    await api.writeFeatured(next);
    $('attach')?.close();
    toast(current.length >= 8 ? 'Attached. The oldest pin was dropped.' : 'Attached to your profile.');
    if (parseHash()[0] === 'profile') loadProfileShelf({ did: myDid() }, generation);
  } catch (error) {
    showError(error.message || 'Could not attach that.');
  } finally {
    attachBusy = false;
  }
}

async function unpinFeatured(uri) {
  if (!uri || attachBusy) return;
  attachBusy = true;
  const previousViews = profileLinkViews;
  const previousFeatured = profileFeatured;
  profileLinkViews = profileLinkViews.filter((view) => view.uri !== uri);
  profileFeatured = new Set([...profileFeatured].filter((item) => item !== uri));
  paintProfileTabs();
  if ($('attach')?.open) paintAttachCurrent();
  try {
    const current = await api.readFeatured(myDid());
    await api.writeFeatured(current.filter((item) => item.uri !== uri));
    toast('Removed.');
    loadProfileShelf({ did: myDid() }, generation);
  } catch (error) {
    profileLinkViews = previousViews;
    profileFeatured = previousFeatured;
    paintProfileTabs();
    if ($('attach')?.open) paintAttachCurrent();
    showError(error.message || 'Could not remove that.');
  } finally {
    attachBusy = false;
  }
}

function chooseAttach(uri) {
  const view = attachBag.get(uri);
  if (!view?.uri || !view?.cid) {
    toast('That record has no id yet. Try another.');
    return;
  }
  if (attachMode === 'profile') {
    pinFeatured(view);
    return;
  }
  const dialog = $('compose');
  if (!dialog) return;
  dialog._attach = { uri: view.uri, cid: view.cid, view };
  dialog._card = null;
  const linkBox = $('compose-link');
  if (linkBox) {
    linkBox.hidden = true;
    linkBox.innerHTML = '';
  }
  $('attach')?.close();
  paintAttach();
  updateCount();
}

function emojiButtons(list) {
  return `<div class="emoji-grid">${list.map(([char, name]) => `<button type="button" data-emoji="${escapeHtml(char)}" aria-label="${escapeHtml(name || char)}">${char}</button>`).join('')}</div>`;
}

function emojiGroupOpen(name, searching, index, hasRecent) {
  if (searching) return true;
  if (collapsedEmoji.has(name)) return false;
  if (openedEmoji.has(name)) return true;
  if (name === 'Recent') return true;
  return index === (hasRecent ? 1 : 0);
}

function paintEmojiList(query) {
  const box = $('emoji-groups');
  if (!box) return;
  const groups = [];
  const recent = recentEmoji();
  const needle = String(query || '').trim().toLowerCase();
  if (recent.length && !needle) groups.push(['Recent', recent.map((char) => [char, char])]);
  emojiGroups(query).forEach(([name, list]) => groups.push([name, list]));
  const searching = Boolean(needle);
  const hasRecent = groups[0]?.[0] === 'Recent';
  const quick = !needle
    ? `<div class="emoji-quick" aria-label="Popular">${emojiButtons(POPULAR_EMOJI)}</div>`
    : '';
  box.innerHTML = groups.length
    ? `${quick}${groups.map(([name, list], index) => {
      const open = emojiGroupOpen(name, searching, index, hasRecent);
      const body = open ? emojiButtons(list) : '';
      return `<details class="emoji-group" data-emoji-group="${escapeHtml(name)}"${open ? ' open' : ''}><summary>${escapeHtml(name)}</summary>${body}</details>`;
    }).join('')}`
    : (quick || '<p class="picker-note">No emoji matched.</p>');
}

function pickerShell(title, { search = '', body = '', tall = false } = {}) {
  const kind = tall ? ' picker-tall' : '';
  return `<div class="picker${kind}"><div class="picker-head"><p class="picker-title">${escapeHtml(title)}</p><button type="button" class="picker-x" data-act="close-picker" aria-label="Close" data-tip="Close">${icon('close')}</button></div>${search}<div class="picker-scroll">${body}</div></div>`;
}

function openEmojiPicker(button, query = '') {
  const box = preparePicker('emoji', button);
  if (!box) return;
  box.innerHTML = pickerShell('Emoji', {
    tall: true,
    search: `<input id="emoji-find" placeholder="Search emoji" autocomplete="off" value="${escapeHtml(query)}">`,
    body: '<div id="emoji-groups"></div>',
  });
  paintEmojiList(query);
  pickerArea()?.focus({ preventScroll: true });
}

function paintFlagList(query) {
  const box = $('flag-grid');
  if (!box) return;
  const list = flagEmoji(query);
  box.innerHTML = list.length
    ? emojiButtons(list)
    : '<p class="picker-note">No flags matched.</p>';
}

function openFlagsPicker(button, query = '') {
  const box = preparePicker('flags', button);
  if (!box) return;
  box.innerHTML = pickerShell('Flags', {
    tall: true,
    search: `<input id="flag-find" placeholder="Search flags" autocomplete="off" value="${escapeHtml(query)}">`,
    body: '<div id="flag-grid"></div>',
  });
  paintFlagList(query);
  pickerArea()?.focus({ preventScroll: true });
}

function insertEmoji(char) {
  const area = pickerArea();
  if (!area || !char) return;
  const start = area.selectionStart ?? area.value.length;
  const end = area.selectionEnd ?? start;
  area.value = `${area.value.slice(0, start)}${char}${area.value.slice(end)}`;
  const caret = start + char.length;
  area._before = area.value;
  area.setSelectionRange(caret, caret);
  rememberEmoji(char);
  area.dispatchEvent(new Event('input', { bubbles: true }));
  area.focus({ preventScroll: true });
  area.setSelectionRange(caret, caret);
}

function gifMedia(item, names) {
  const media = item?.media_formats || {};
  for (const name of names) {
    if (media[name]?.url) return media[name].url;
  }
  return '';
}

function openGifPicker(button) {
  const box = preparePicker('gif', button);
  if (!box) return;
  box.innerHTML = pickerShell('GIF', {
    tall: true,
    search: '<input id="gif-q" placeholder="Search GIFs" autocomplete="off">',
    body: '<p class="picker-note">GIFs by KLIPY</p><div id="gif-grid" class="gif-grid"></div>',
  });
  const input = $('gif-q');
  input?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') event.preventDefault();
  });
  input?.addEventListener('input', () => {
    clearTimeout(gifTimer);
    gifTimer = setTimeout(() => refreshGifs(input.value), 280);
  });
  input?.focus();
  refreshGifs('');
}

async function refreshGifs(query) {
  const seq = ++gifSeq;
  const grid = $('gif-grid');
  if (!grid) return;
  grid.innerHTML = '<p class="picker-note">Loading GIFs…</p>';
  const q = String(query || '').trim();
  const url = q
    ? `https://gifs.bsky.app/klipy/v2/search?q=${encodeURIComponent(q)}&limit=24&contentfilter=medium`
    : 'https://gifs.bsky.app/klipy/v2/featured?limit=24';
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('GIFs are unavailable right now.');
    const data = await res.json();
    if (seq !== gifSeq || pickerMode !== 'gif' || !$('gif-grid')) return;
    const items = data.results || [];
    const cards = items.map((item) => {
      const title = item.content_description || item.title || 'GIF';
      const record = gifRecordUrl(item);
      const grid = gifMedia(item, ['tinygif', 'gif', 'mediumgif']);
      const thumb = gifMedia(item, ['preview', 'tinygif', 'gif']) || grid;
      if (!record || !grid) return '';
      const chosen = $('compose')?._gif?.url === record;
      const description = gifDescription(title);
      return `<button type="button" class="${chosen ? 'on' : ''}" aria-pressed="${chosen ? 'true' : 'false'}" data-gif="${escapeHtml(record)}" data-gif-title="${escapeHtml(title)}" data-gif-thumb="${escapeHtml(thumb || grid)}" data-gif-desc="${escapeHtml(description)}"><img src="${escapeHtml(grid)}" alt="${escapeHtml(title)}"></button>`;
    }).join('');
    $('gif-grid').innerHTML = cards || '<p class="picker-note">No GIFs found.</p>';
  } catch (error) {
    if (seq === gifSeq && $('gif-grid')) $('gif-grid').innerHTML = `<p class="picker-note">${escapeHtml(error.message || 'GIFs are unavailable right now.')}</p>`;
  }
}

function renderVideo() {
  const box = $('compose-video');
  const video = $('compose')._video;
  if (!box) return;
  if (!video) {
    box.hidden = true;
    box.innerHTML = '';
    updateCount();
    return;
  }
  box.hidden = false;
  const picture = video.presentation === 'gif'
    ? `<img src="${escapeHtml(video.url || video.poster || '')}" alt="">`
    : (video.url
      ? `<video src="${escapeHtml(video.url)}" controls muted playsinline></video>`
      : `<img src="${escapeHtml(video.poster || '')}" alt="">`);
  box.innerHTML = `<div class="video-draft">${picture}<input id="video-alt" value="${escapeHtml(video.alt || '')}" placeholder="Alt text" maxlength="1000"><button type="button" class="card-dismiss" data-act="dismiss-video" aria-label="Remove video">×</button></div>`;
  updateCount();
}

function videoMeta(url) {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    const finish = (meta) => {
      video.removeAttribute('src');
      video.load();
      resolve(meta);
    };
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      const width = video.videoWidth || 0;
      const height = video.videoHeight || 0;
      finish({
        duration: Number.isFinite(video.duration) ? video.duration : 0,
        aspectRatio: width && height ? { width, height } : null,
      });
    };
    video.onerror = () => finish({ duration: 0, aspectRatio: null });
    video.src = url;
  });
}

async function addVideo(file) {
  const dialog = $('compose');
  if (!file || !dialog) return;
  closePicker();
  if ((dialog._files || []).length || dialog._gif) {
    toast('Remove the images or GIF before adding a video.');
    return;
  }
  const allowed = /^video\/(mp4|webm|quicktime)$/.test(file.type) || /\.(mp4|webm|mov)$/i.test(file.name || '');
  if (!allowed) {
    showError('Use an MP4, WebM, or MOV video.', 'Video was not added');
    return;
  }
  const sizeLimit = api.videoLimitMessage(file);
  if (sizeLimit) {
    showError(sizeLimit, 'Video was not added');
    return;
  }
  const url = URL.createObjectURL(file);
  const meta = await videoMeta(url);
  const lengthLimit = api.videoLimitMessage(file, meta);
  if (lengthLimit) {
    URL.revokeObjectURL(url);
    showError(lengthLimit, 'Video was not added');
    return;
  }
  if (dialog._video?.url) URL.revokeObjectURL(dialog._video.url);
  dialog._video = { file, url, alt: '', aspectRatio: meta.aspectRatio };
  closePicker();
  renderVideo();
  paintLinkPreview();
  scheduleLinkPreview();
}

function openLinkPicker(button) {
  const box = preparePicker('link', button);
  if (!box) return;
  box.innerHTML = pickerShell('Link', {
    body: '<div class="link-add"><input id="link-url" placeholder="https://" inputmode="url" autocomplete="off" spellcheck="false"><button type="button" class="primary small" data-act="add-link">Add</button></div><p class="picker-note">A link on the last line is the preview. That line does not count toward the 300 characters. With an image, a video, or a GIF, the line stays in the post and counts.</p>',
  });
  $('link-url')?.focus();
}

function addComposerLink() {
  let url = $('link-url')?.value.trim() || '';
  if (!url) return;
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  try { new URL(url); } catch {
    toast('Enter a full link.');
    return;
  }
  const area = $('compose-text');
  if (!area) return;
  const current = area.value.replace(/\s+$/u, '');
  if (trailingUrl(current) !== url) area.value = current ? `${current}\n${url}` : url;
  const caret = area.value.length;
  area.setSelectionRange(caret, caret);
  closePicker();
  area.dispatchEvent(new Event('input', { bubbles: true }));
  scheduleLinkPreview();
  area.focus();
}

function openPostLangPicker(button) {
  const box = preparePicker('post-lang', button);
  if (!box) return;
  const selected = $('compose')._langs || languagePrefs().posts;
  box.innerHTML = pickerShell('Languages', {
    search: '<input id="post-lang-find" placeholder="Find a language" autocomplete="off">',
    body: `<p class="picker-note">Up to three. Tab completes words in these languages.</p><div class="lang-grid">${languageButtons('posts', selected)}</div>`,
  });
  box.querySelector('#post-lang-find')?.focus();
}

function toggleLanguage(kind, code) {
  if (kind === 'translate') {
    const next = saveTranslationPrefs({ lang: code });
    syncClientPrefs();
    document.querySelectorAll('[data-lang-kind="translate"]').forEach((button) => {
      button.setAttribute('aria-pressed', button.dataset.lang === next.lang ? 'true' : 'false');
    });
    return;
  }
  if (kind !== 'content' && kind !== 'posts') return;
  const prefs = languagePrefs();
  const list = prefs[kind].slice();
  const index = list.indexOf(code);
  if (index >= 0) {
    if (kind === 'posts' && list.length <= 1) {
      toast('Keep at least one post language.');
      return;
    }
    list.splice(index, 1);
  } else if (list.length >= (kind === 'posts' ? 3 : 8)) {
    toast(kind === 'posts' ? 'A post can have 3 languages.' : 'You can pick 8 content languages.');
    return;
  } else list.push(code);
  const next = saveLanguagePrefs({ ...prefs, [kind]: list });
  syncClientPrefs();
  document.querySelectorAll(`[data-lang-kind="${kind}"][data-lang="${code}"]`).forEach((button) => {
    button.setAttribute('aria-pressed', next[kind].includes(code) ? 'true' : 'false');
  });
  const dialog = $('compose');
  if (kind === 'posts' && dialog) {
    dialog._langs = next.posts.slice();
    paintLangChip();
    applyFieldLanguage($('compose-text'));
  }
  if (kind === 'content' && parseHash()[0] === 'discover') route();
}

function filterLanguageButtons(input) {
  const q = input.value.trim().toLowerCase();
  const root = input.closest('.picker, .settings') || document;
  root.querySelectorAll('.lang-pick').forEach((button) => {
    button.hidden = Boolean(q) && !button.textContent.toLowerCase().includes(q);
  });
}

function avatarHoverTarget(node) {
  const button = node?.closest?.('[data-act="account-card"]');
  if (!button || button.disabled) return null;
  if (button.closest('#hovercard, #menu, #suggest, #app-menu, dialog')) return null;
  const id = button.dataset.actor || '';
  if (!id) return null;
  return { id, link: button };
}

function placeHover(card, anchor) {
  const rect = anchor.getBoundingClientRect();
  const frame = viewportFrame();
  const width = Math.min(320, frame.width - 16);
  card.style.width = `${Math.round(width)}px`;
  card.style.right = 'auto';
  showFloat(card);
  const height = card.offsetHeight || 220;
  const left = Math.max(8, Math.min(rect.left, frame.width - width - 8));
  const below = rect.bottom + 6;
  const above = rect.top - height - 6;
  let top = below;
  if (below + height > frame.height - 8 && above >= 8) top = above;
  else if (below + height > frame.height - 8) top = Math.max(8, frame.height - height - 8);
  if (top < 8) top = 8;
  pinBox(card, left, top);
}

function closeHover() {
  clearTimeout(hoverTimer);
  clearTimeout(hoverHideTimer);
  hoverActor = '';
  hoverWait = '';
  hoverWaitLink = null;
  document.querySelectorAll('[data-act="account-card"][aria-expanded="true"]').forEach((node) => {
    node.setAttribute('aria-expanded', 'false');
  });
  const card = $('hovercard');
  if (!card) return;
  card._anchor = null;
  card.innerHTML = '';
  hideFloat(card);
}

function toggleAccountCard(button) {
  if (!button) return;
  const id = button.dataset.actor || '';
  if (!id) return;
  const card = $('hovercard');
  if (card && !card.hidden && card._anchor === button) {
    closeHover();
    return;
  }
  openHover({ id, link: button });
}

function scheduleHover(event) {
  if (event.pointerType && event.pointerType !== 'mouse') return;
  if (window.matchMedia('(hover: none)').matches) return;
  const found = avatarHoverTarget(event.target);
  if (!found) return;
  clearTimeout(hoverHideTimer);
  const card = $('hovercard');
  const open = Boolean(card && !card.hidden);
  if (open && card._anchor === found.link) return;
  if (!open && hoverWaitLink === found.link) return;
  clearTimeout(hoverTimer);
  hoverWait = found.id;
  hoverWaitLink = found.link;
  if (open) {
    hoverWait = '';
    hoverWaitLink = null;
    openHover(found);
    return;
  }
  hoverTimer = setTimeout(() => {
    if (hoverWaitLink !== found.link) return;
    hoverWait = '';
    hoverWaitLink = null;
    if (!found.link.isConnected) return;
    openHover(found);
  }, 380);
}

function scheduleHoverHide(event) {
  const next = event.relatedTarget;
  const card = $('hovercard');
  if (next instanceof Element) {
    if (card?.contains(next)) return;
    const nextTarget = avatarHoverTarget(next);
    if (nextTarget && (nextTarget.link === card?._anchor || nextTarget.link === hoverWaitLink)) return;
  }
  hoverWait = '';
  hoverWaitLink = null;
  clearTimeout(hoverTimer);
  clearTimeout(hoverHideTimer);
  if (!hoverActor && !(card && !card.hidden)) return;
  hoverHideTimer = setTimeout(closeHover, 240);
}

async function openHover(found) {
  const card = $('hovercard');
  if (!card || !found?.link || found.link.closest('#hovercard, #menu, #suggest')) return closeHover();
  clearTimeout(hoverTimer);
  clearTimeout(hoverHideTimer);
  hoverWait = '';
  hoverWaitLink = null;
  hoverActor = found.id;
  card._anchor = found.link;
  hideTip();
  document.querySelectorAll('[data-act="account-card"][aria-expanded="true"]').forEach((node) => {
    if (node !== found.link) node.setAttribute('aria-expanded', 'false');
  });
  found.link.setAttribute('aria-expanded', 'true');
  const cached = hoverProfiles.get(found.id);
  card.innerHTML = cached
    ? hoverCardHtml(cached, myDid())
    : `<div class="hover-body"><strong>@${escapeHtml(found.id)}</strong><p class="dim">Loading…</p></div>`;
  if (cached) showPresence(card);
  placeHover(card, found.link);
  const seq = ++hoverSeq;
  try {
    let profile = cached;
    if (!profile) {
      profile = await api.getProfile(found.id);
      if (profile?.did) hoverProfiles.set(profile.did, profile);
      if (profile?.handle) hoverProfiles.set(profile.handle, profile);
      hoverProfiles.set(found.id, profile);
      if (seq !== hoverSeq || hoverActor !== found.id || card._anchor !== found.link) return;
      card.innerHTML = hoverCardHtml(profile, myDid());
      showPresence(card);
      if (found.link?.isConnected) placeHover(card, found.link);
    }
    if (profile?.did && profile.did !== myDid()) {
      await loadKnownFollowers(profile, null);
      if (seq !== hoverSeq || hoverActor !== found.id || card._anchor !== found.link) return;
      card.innerHTML = hoverCardHtml(profile, myDid());
      showPresence(card);
      if (found.link?.isConnected) placeHover(card, found.link);
    }
  } catch {
    if (seq !== hoverSeq || hoverActor !== found.id || card._anchor !== found.link) return;
    card.innerHTML = `<div class="hover-body"><p class="dim">Could not load this account.</p></div>`;
  }
}

function syncFollow(did, uri) {
  const escape = window.CSS?.escape || ((value) => String(value).replace(/"/g, '\\"'));
  document.querySelectorAll(`[data-act="follow"][data-did="${escape(did)}"]`).forEach((button) => {
    button.dataset.following = uri || '';
    button.classList.toggle('on', Boolean(uri));
    button.textContent = uri ? 'Following' : 'Follow';
  });
  hoverProfiles.forEach((profile) => {
    if (profile?.did !== did) return;
    profile.viewer = { ...(profile.viewer || {}), following: uri || '' };
  });
}

function chooseGif(gif) {
  const dialog = $('compose');
  if (!dialog || !gif?.url) return;
  if ((dialog._files || []).length || dialog._video) {
    toast('Remove the images or video to attach a GIF.');
    return;
  }
  if (dialog.dataset.quote || dialog._attach) {
    toast('Remove the quote or attachment before adding a GIF.');
    return;
  }
  dialog._gif = {
    url: gif.url,
    title: gif.title || 'GIF',
    thumb: gif.thumb || gif.url,
    description: gif.description || gifDescription(gif.title || 'GIF', ''),
  };
  dialog._card = null;
  const box = $('compose-link');
  if (box) {
    box.hidden = false;
    const preview = /\.gif(\?|$)/i.test(gif.url) ? gif.url : (gif.thumb || gif.url);
    box.innerHTML = `<div class="link-preview"><a class="card gif-card" href="${escapeHtml(gif.url)}" target="_blank" rel="noopener noreferrer"><img src="${escapeHtml(preview)}" alt="${escapeHtml(gif.title || 'GIF')}"></a><button type="button" class="card-dismiss" data-act="dismiss-gif" aria-label="Remove GIF">×</button></div>`;
  }
  document.querySelectorAll('#gif-grid [data-gif]').forEach((button) => {
    const on = button.dataset.gif === gif.url;
    button.classList.toggle('on', on);
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  updateCount();
}

function openAbout() {
  const dialog = $('about');
  if (dialog && !dialog.open) dialog.showModal();
}

function openHelp() {
  const dialog = $('help');
  if (dialog && !dialog.open) dialog.showModal();
}

function profileIsSelf(actor) {
  const id = String(actor || '').replace(/^@/, '').toLowerCase();
  if (!id) return false;
  const did = String(myDid() || '').toLowerCase();
  if (did && id === did) return true;
  const handle = String(me.profile?.handle || '').toLowerCase();
  return Boolean(handle && id === handle);
}

function openPageConfig() {
  const [a, b, c] = parseHash();
  const active = homeActive();
  if (a === 'settings') {
    openTune('settings');
    return;
  }
  if (active && (active.kind === 'following' || active.kind === 'discover')) {
    openTune('home');
    return;
  }
  if (active?.kind === 'lane' && active.type === 'list') {
    openTune('list', active.value);
    return;
  }
  if (active?.kind === 'lane' && active.type === 'feed') {
    openTune('feed', active.value);
    return;
  }
  if (a === 'feed' && b) {
    openTune('feed', b);
    return;
  }
  if (a === 'list' && b) {
    openTune('list', b);
    return;
  }
  if (a === 'search') {
    openTune('search');
    return;
  }
  if (a === 'profile' && c === 'post') {
    openTune('thread');
    return;
  }
  if (a === 'profile' && (c === 'followers' || c === 'following')) {
    openTune('people');
    return;
  }
  if (a === 'profile' && profileIsSelf(b)) {
    openTune('account');
    return;
  }
  if (a === 'profile') {
    openTune('profile');
    return;
  }
  if (a === 'notifications') {
    openTune('notifications');
    return;
  }
  if (a === 'messages') {
    openTune('messages');
    return;
  }
  if (a === 'calls') {
    openTune('calls');
    return;
  }
  if (a === 'ai') {
    openAiSettings();
    return;
  }
  openTune('page');
}

function openLegal(which) {
  const privacy = $('legal-privacy');
  const terms = $('legal-terms');
  if (privacy) privacy.hidden = which !== 'privacy';
  if (terms) terms.hidden = which !== 'terms';
  const dialog = $('legal');
  if (dialog && !dialog.open) dialog.showModal();
}

function fitChatInput(box) {
  if (!box) return;
  const pre = box.id === 'chat-text' ? $('chat-highlight') : (box.id === 'ai-text' ? $('ai-highlight') : null);
  const floor = box.id === 'ai-text' ? 44 : 40;
  const cap = box.id === 'ai-text' ? 160 : 76;
  box.style.height = 'auto';
  const full = Math.max(box.scrollHeight, pre?.scrollHeight || 0);
  const next = Math.min(Math.max(full, floor), cap);
  box.style.height = `${next}px`;
  box.style.overflowY = full > cap ? 'auto' : 'hidden';
  if (pre) {
    pre.style.overflowY = box.style.overflowY;
    pre.scrollTop = box.scrollTop;
  }
}

function chatLines() {
  return [...document.querySelectorAll('#view .messages .bubble')].slice(-8).map((node) => {
    const who = node.classList.contains('assistant') ? 'Assistant' : (node.classList.contains('mine') ? 'You' : 'Them');
    const text = node.querySelector('p')?.textContent || '';
    return text ? `${who}: ${text}` : '';
  }).filter(Boolean).join('\n').slice(0, 4000);
}

async function deliverChat(convoId, text) {
  rememberWords(text);
  if ($('view')?.dataset.convoStatus === 'request') {
    await api.acceptConvo(convoId);
    noteRequestAccepted(convoId);
  }
  const sent = await api.sendMessage(convoId, text);
  const message = normalizeSentMessage(sent, text, myDid());
  const list = $('view').querySelector('.messages');
  const escapeId = window.CSS?.escape || ((value) => String(value).replace(/"/g, '\\"'));
  if (message.id && list?.querySelector(`[data-id="${escapeId(message.id)}"]`)) {
    if (list) list.scrollTop = list.scrollHeight;
    api.markConvoRead(convoId).then(refreshBadge).catch(() => {});
    return;
  }
  list?.insertAdjacentHTML('beforeend', messageHtml(message, myDid()));
  if (list) list.scrollTop = list.scrollHeight;
  api.markConvoRead(convoId).then(refreshBadge).catch(() => {});
}

function appendAssistant(text) {
  const id = `ai-${Date.now()}`;
  aiDrafts.set(id, text);
  const list = $('view').querySelector('.messages');
  list?.insertAdjacentHTML('beforeend', assistantHtml(text, { id, kicker: `Not sent · ${AI_NAME}`, actions: true }));
  if (list) list.scrollTop = list.scrollHeight;
}

let aiDraftSeq = 0;

function hideAiDraft() {
  const box = $('compose-ai');
  if (box) box.hidden = true;
  const node = $('compose-ai-text');
  if (node) node.textContent = '';
  const use = box?.querySelector('[data-act="use-ai-draft"]');
  if (use) use.disabled = false;
}

function showAiDraft(text, pending = false) {
  const box = $('compose-ai');
  const node = $('compose-ai-text');
  if (!box || !node) return;
  node.textContent = text;
  const use = box.querySelector('[data-act="use-ai-draft"]');
  if (use) use.disabled = pending;
  box.hidden = false;
}

async function rewriteDraft() {
  const dialog = $('compose');
  const area = $('compose-text');
  if (!dialog?.open) return;
  const body = (area?.value || '').trim();
  if (!body) {
    toast('Write a draft first. AI Assist rewrites what is in the box.');
    area?.focus();
    return;
  }
  const saved = activeAi();
  if (!aiReady(saved)) {
    toast('AI Assist could not start. Add a key or a local server on the AI page.');
    return;
  }
  const button = dialog.querySelector('[data-act="compose-ai"]');
  const seq = ++aiDraftSeq;
  if (button) button.disabled = true;
  showAiDraft('Reading…', true);
  try {
    const answer = await askAi(
      saved,
      draftRewriteMessages(body),
      AbortSignal.timeout ? AbortSignal.timeout(AI_TIMEOUT_MS) : undefined,
      'Draft',
    );
    if (seq !== aiDraftSeq || !$('compose')?.open) return;
    const fitted = fitDraft(answer);
    if (!fitted) throw new Error('The account sent an empty reply.');
    showAiDraft(fitted);
  } catch (error) {
    if (seq !== aiDraftSeq) return;
    hideAiDraft();
    showError(error?.message || 'The account did not answer.');
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

function useAiDraft() {
  const raw = $('compose-ai-text')?.textContent || '';
  const fitted = fitDraft(raw);
  const area = $('compose-text');
  if (!area || !fitted || raw === 'Reading…') return;
  area.value = fitted;
  area._before = fitted;
  hideAiDraft();
  updateCount();
  paintStyleButtons(area);
  area.focus();
}

async function askInChat(input, text) {
  const saved = activeAi();
  if (!aiReady(saved)) {
    toast('AI Assist could not start. Add a key or a local server on the AI page.');
    return;
  }
  const button = input.form?.querySelector('button[type="submit"]');
  input.disabled = true;
  if (button) button.disabled = true;
  const recent = chatLines();
  try {
    const answer = await askAi(saved, [
      { role: 'system', content: AI_SYSTEM },
      { role: 'user', content: recent ? `Recent chat:\n${recent}\n\nQuestion:\n${text}` : text },
    ], AbortSignal.timeout ? AbortSignal.timeout(AI_TIMEOUT_MS) : undefined, 'Chat');
    if (parseHash()[0] !== 'messages') return;
    appendAssistant(answer);
  } catch (error) {
    const message = error?.message || 'The account did not answer.';
    if (parseHash()[0] === 'messages') {
      const list = $('view').querySelector('.messages');
      list?.insertAdjacentHTML('beforeend', assistantHtml(message, { kicker: 'Could not answer' }));
      if (list) list.scrollTop = list.scrollHeight;
    }
    toast(message);
  } finally {
    if (input.isConnected) {
      input.disabled = false;
      input.focus();
    }
    if (button?.isConnected) button.disabled = false;
  }
}

function chatSized(text) {
  const value = String(text || '').trim();
  if (value.length <= 1000) return { text: value, trimmed: false };
  const cut = value.slice(0, 1000);
  const line = cut.lastIndexOf('\n');
  return { text: (line > 700 ? cut.slice(0, line) : cut).trim(), trimmed: true };
}

function onAiDraft(act, id) {
  const text = aiDrafts.get(id) || '';
  const bubble = [...document.querySelectorAll('.bubble.assistant')].find((node) => node.dataset.ai === id);
  if (act === 'dismiss-ai') {
    aiDrafts.delete(id);
    bubble?.remove();
    return;
  }
  if (!text) return;
  if (act === 'insert-ai') {
    const area = $('chat-text');
    if (!area) return;
    const sized = chatSized(text);
    area.value = sized.text;
    area._before = sized.text;
    paintFieldHighlight(area, $('chat-highlight'));
    fitChatInput(area);
    paintStyleButtons(area);
    area.focus();
    if (sized.trimmed) toast('The reply is longer than a chat message, so the box has the first part.');
    return;
  }
  if (act !== 'send-ai') return;
  const [page, convoId] = parseHash();
  if (page !== 'messages' || !convoId) return;
  const sized = chatSized(text);
  if (!sized.text) return;
  const button = bubble?.querySelector('[data-act="send-ai"]');
  if (button) button.disabled = true;
  deliverChat(convoId, sized.text).then(() => {
    aiDrafts.delete(id);
    bubble?.remove();
    if (sized.trimmed) toast('Sent the first part. A chat message stops at 1000 characters.');
  }).catch((error) => {
    showError(error.message);
    if (button?.isConnected) button.disabled = false;
  });
}

function openManage({ mode, uri = '', title, name = '', description = '', purpose = '' }) {
  const form = $('manage-form');
  form.dataset.mode = mode;
  form.dataset.uri = uri;
  $('manage-title').textContent = title;
  $('manage-name').value = name;
  $('manage-name').maxLength = mode === 'feed-edit' ? 240 : 64;
  $('manage-desc').value = description;
  $('manage-desc').maxLength = mode === 'feed-edit' ? 3000 : 300;
  const kind = $('manage-kind-label');
  kind.hidden = mode === 'feed-edit';
  const select = $('manage-kind');
  [...select.querySelectorAll('option[data-custom]')].forEach((option) => option.remove());
  if (mode !== 'feed-edit') {
    const next = purpose || 'app.bsky.graph.defs#curatelist';
    if (![...select.options].some((option) => option.value === next)) {
      const extra = document.createElement('option');
      extra.value = next;
      extra.dataset.custom = '1';
      extra.textContent = 'Custom';
      select.append(extra);
    }
    select.value = next;
  }
  if (!$('manage').open) $('manage').showModal();
  $('manage-name').focus();
}

async function writeDescription(record, description) {
  if (description) {
    record.description = description;
    const facets = await api.facetsFor(description);
    if (facets.length) record.descriptionFacets = facets;
    else delete record.descriptionFacets;
  } else {
    delete record.description;
    delete record.descriptionFacets;
  }
}

async function saveManage(event) {
  event.preventDefault();
  const form = event.target;
  const button = $('manage-save');
  const name = $('manage-name').value.trim();
  const description = $('manage-desc').value.trim();
  const purpose = $('manage-kind').value;
  if (!name) {
    toast('Add a name.');
    return;
  }
  button.disabled = true;
  try {
    if (form.dataset.mode === 'list-new') {
      const descriptionFacets = description ? await api.facetsFor(description) : [];
      await api.createList({ name, description, purpose, descriptionFacets });
      toast('List created');
    } else if (form.dataset.mode === 'list-edit') {
      await api.updateRecord(form.dataset.uri, async (record) => {
        record.name = name;
        record.purpose = purpose || record.purpose;
        await writeDescription(record, description);
        return record;
      });
      toast('List saved');
    } else if (form.dataset.mode === 'feed-edit') {
      await api.updateRecord(form.dataset.uri, async (record) => {
        record.displayName = name;
        await writeDescription(record, description);
        return record;
      });
      toast('Feed saved');
    }
    $('manage').close();
    route();
  } catch (error) {
    showError(error.message);
  } finally {
    button.disabled = false;
  }
}

function refreshHere() {
  const [page] = parseHash();
  if (['feeds', 'feed', 'lists', 'list', 'bookmarks', 'notifications', 'messages'].includes(page)) return route();
}

async function followedSubjects() {
  const subjects = new Map();
  const extras = [];
  let cursor = '';
  for (let page = 0; page < 100; page += 1) {
    const data = await api.listRecords('app.bsky.graph.follow', cursor || undefined);
    (data.records || []).forEach((record) => {
      const subject = record?.value?.subject;
      if (!subject) return;
      if (subjects.has(subject)) {
        if (record.uri) extras.push(record.uri);
      } else {
        subjects.set(subject, record.uri || '');
      }
    });
    if (!data.cursor || data.cursor === cursor) break;
    cursor = data.cursor;
  }
  return { known: new Set(subjects.keys()), extras };
}

async function followAllBack(button) {
  if (!signedIn()) return requireSignIn();
  if (button?.disabled) return;
  followBackBusy = true;
  if (button) {
    button.disabled = true;
    labelIcon(button, 'Checking…');
  }
  let followed = 0;
  let removed = 0;
  let cursor;
  let capped = false;
  let limited = false;
  let lastPage = '';
  try {
    const found = await followedSubjects().catch(() => ({ known: new Set(), extras: [] }));
    const already = found.known;
    for (const uri of found.extras.slice(0, 200)) {
      try {
        await api.deleteRecord(uri);
        removed += 1;
      } catch {
        /* that extra follow stays until the next run */
      }
    }
    if (button?.isConnected) labelIcon(button, 'Following…');
    for (let page = 0; page < 30 && followed < 80 && !limited; page += 1) {
      const data = await api.getFollowers(myDid(), cursor);
      const ids = (data.followers || []).map((actor) => actor?.did || '').filter(Boolean);
      const pageKey = ids.join(',');
      if (pageKey && pageKey === lastPage) break;
      lastPage = pageKey;
      const due = [];
      (data.followers || []).forEach((actor) => {
        if (followed + due.length >= 80) return;
        if (!actor?.did || actor.did === myDid() || already.has(actor.did)) return;
        if (actor.viewer?.following || actor.viewer?.blocking || actor.viewer?.blockedBy) {
          already.add(actor.did);
          return;
        }
        already.add(actor.did);
        due.push(actor.did);
      });
      for (let i = 0; i < due.length && !limited; i += 4) {
        const slice = due.slice(i, i + 4);
        const results = await Promise.all(slice.map(async (did) => {
          try {
            await api.follow(did);
            return 'ok';
          } catch (error) {
            already.delete(did);
            return error?.status === 429 ? 'limit' : 'skip';
          }
        }));
        results.forEach((result) => {
          if (result === 'ok') followed += 1;
          if (result === 'limit') limited = true;
        });
      }
      if (followed >= 80 && data.cursor) capped = true;
      if (!data.cursor || capped || data.cursor === cursor) break;
      cursor = data.cursor;
    }
    const tail = capped ? ' Run it again to continue.' : (limited ? ' Bluesky asked for a pause. Run it again in a little while.' : '');
    const cleaned = removed ? ` Removed ${removed} extra ${removed === 1 ? 'follow' : 'follows'}.` : '';
    toast(followed ? `Followed ${followed} ${followed === 1 ? 'person' : 'people'} back.${tail}${cleaned}` : `You already follow them back.${cleaned}`);
    followBackCache.did = myDid();
    followBackCache.due = Boolean(capped);
    followBackCache.at = Date.now();
    await refreshHere();
  } catch (error) {
    showError(error.message);
  } finally {
    followBackBusy = false;
    const live = document.querySelector('#page-tools [data-act="follow-back"]');
    if (live) {
      labelIcon(live, 'Follow all back');
      live.disabled = followBackCache.did === myDid() ? !followBackCache.due : true;
    }
  }
}

async function markEveryChatRead(button) {
  if (!signedIn()) return requireSignIn();
  if (button) button.disabled = true;
  try {
    let count = 0;
    try {
      const data = await api.markAllConvosRead();
      count = data?.updatedCount || 0;
    } catch {
      let cursor;
      for (let page = 0; page < 20; page += 1) {
        const data = await api.listConvos(cursor);
        const unread = (data.convos || []).filter((convo) => convo.unreadCount);
        for (const convo of unread) {
          await api.markConvoRead(convo.id);
          count += 1;
        }
        if (!data.cursor) break;
        cursor = data.cursor;
      }
    }
    toast(count ? `Marked ${count} ${count === 1 ? 'chat' : 'chats'} as read` : 'All chats are already read');
    refreshBadge();
    await refreshHere();
  } catch (error) {
    showError(error.message);
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

async function cleanupDeletedChats(button) {
  if (!signedIn()) return requireSignIn();
  if (button) button.disabled = true;
  try {
    let cursor;
    const ids = [];
    for (let page = 0; page < 20; page += 1) {
      const data = await api.listConvos(cursor);
      (data.convos || []).forEach((convo) => {
        if (groupInfo(convo)) return;
        const other = (convo.members || []).find((member) => member.did !== myDid()) || convo.members?.[0];
        if (accountGone(other)) ids.push(convo.id);
      });
      if (!data.cursor) break;
      cursor = data.cursor;
    }
    if (!ids.length) {
      toast('No deleted accounts in your chats');
      return;
    }
    if (!window.confirm(`Leave ${ids.length} ${ids.length === 1 ? 'chat' : 'chats'} with deleted accounts?`)) return;
    for (const id of ids) await api.leaveConvo(id);
    toast(`Removed ${ids.length} ${ids.length === 1 ? 'chat' : 'chats'}`);
    refreshBadge();
    await refreshHere();
  } catch (error) {
    showError(error.message);
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

async function cleanupBookmarks(button) {
  if (!signedIn()) return requireSignIn();
  if (!window.confirm('Remove bookmarks whose posts are unavailable?')) return;
  if (button) button.disabled = true;
  try {
    let cursor;
    let removed = 0;
    for (let page = 0; page < 30; page += 1) {
      const data = await api.getBookmarks(cursor);
      const gone = [];
      (data.bookmarks || []).forEach((mark) => {
        const subject = mark.subject || mark.item || mark.post;
        if (!subject?.uri) return;
        const type = subject.$type || '';
        if (subject.notFound || subject.blocked || type.includes('NotFound') || type.includes('Blocked')) gone.push(subject.uri);
      });
      for (const uri of gone) {
        await api.removeBookmark(uri);
        removed += 1;
      }
      if (!data.cursor) break;
      cursor = data.cursor;
    }
    toast(removed ? `Removed ${removed} unavailable ${removed === 1 ? 'bookmark' : 'bookmarks'}` : 'No unavailable bookmarks');
    await refreshHere();
  } catch (error) {
    showError(error.message);
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

async function handleChromeAct(act, event) {
  const button = event.target.closest('[data-act]');
  if (act === 'help') {
    event.preventDefault();
    openHelp();
    return true;
  }
  if (act === 'about') {
    event.preventDefault();
    openAbout();
    return true;
  }
  if (act === 'config') {
    event.preventDefault();
    openPageConfig();
    return true;
  }
  if (act === 'help-about') {
    event.preventDefault();
    $('help')?.close();
    openAbout();
    return true;
  }
  if (act === 'help-privacy' || act === 'help-terms') {
    event.preventDefault();
    $('help')?.close();
    openLegal(act === 'help-privacy' ? 'privacy' : 'terms');
    return true;
  }
  if (act === 'tab-scroll') {
    event.preventDefault();
    const scroller = button?.closest('.tab-strip')?.querySelector('.tab-scroller');
    if (scroller) {
      const dir = Number(button.dataset.dir) || 1;
      const amount = Math.max(140, Math.round(scroller.clientWidth * 0.65));
      scroller.scrollBy({ left: dir * amount, behavior: 'smooth' });
    }
    return true;
  }
  if (act === 'tab-menu' || act === 'profile-menu' || act === 'nav-more' || act === 'more' || act === 'repost' || act === 'search-menu' || act === 'media-filter') return true;
  if (act === 'lane-up' || act === 'lane-down' || act === 'lane-remove' || act === 'lane-add') {
    event.preventDefault();
    editLaneDraft(act, button);
    return true;
  }
  if (act === 'lane-save') {
    event.preventDefault();
    await queueLaneSave({ close: true, note: 'Home tabs saved' });
    return true;
  }
  if (act === 'search-up' || act === 'search-down' || act === 'search-remove' || act === 'search-topic' || act === 'search-posts' || act === 'search-link') {
    event.preventDefault();
    editSearchDraft(act, button);
    return true;
  }
  if (act === 'search-add') {
    event.preventDefault();
    addSearchTerm();
    return true;
  }
  if (act === 'search-save') {
    event.preventDefault();
    await queueSearchSave({ close: true, note: 'Search tabs saved' });
    return true;
  }
  if (act === 'tour') {
    event.preventDefault();
    openTour(0);
    return true;
  }
  if (act === 'soon') {
    event.preventDefault();
    location.hash = '#/ai';
    return true;
  }
  if (act === 'calls-page') {
    event.preventDefault();
    location.hash = '#/calls';
    return true;
  }
  if (act === 'close-picker') {
    event.preventDefault();
    const area = pickerArea();
    closePicker();
    area?.focus();
    return true;
  }
  if (act === 'emoji' || act === 'flags' || act === 'gif' || act === 'link' || act === 'post-lang') {
    event.preventDefault();
    const host = buttonHost(button);
    if (host === 'chat' && act !== 'emoji' && act !== 'flags') return true;
    if (pickerMode === act && pickerHost === host) closePicker();
    else if (act === 'emoji') openEmojiPicker(button);
    else if (act === 'flags') openFlagsPicker(button);
    else if (act === 'gif') openGifPicker(button);
    else if (act === 'link') openLinkPicker(button);
    else openPostLangPicker(button);
    return true;
  }
  if (act === 'style') {
    event.preventDefault();
    const area = button?.closest('#chat-form') ? $('chat-text') : $('compose-text');
    applyComposerStyle(area, button?.dataset.style || '', button?._range);
    return true;
  }
  if (act === 'compose-ai') {
    event.preventDefault();
    rewriteDraft();
    return true;
  }
  if (act === 'use-ai-draft') {
    event.preventDefault();
    useAiDraft();
    return true;
  }
  if (act === 'dismiss-ai-draft') {
    event.preventDefault();
    hideAiDraft();
    $('compose-text')?.focus();
    return true;
  }
  if (act === 'add-link') {
    event.preventDefault();
    addComposerLink();
    return true;
  }
  if (act === 'lang-toggle') {
    event.preventDefault();
    toggleLanguage(button?.dataset.langKind || '', button?.dataset.lang || '');
    return true;
  }
  if (act === 'add-account') {
    event.preventDefault();
    addAccount();
    return true;
  }
  if (act === 'switch-account') {
    event.preventDefault();
    await switchAccount(button?.dataset.did || '');
    return true;
  }
  if (act === 'remove-account') {
    event.preventDefault();
    await removeAccount(button?.dataset.did || '');
    return true;
  }
  if (act === 'copy-token') {
    event.preventDefault();
    try {
      await navigator.clipboard.writeText(button?.dataset.token || '');
      toast('App password copied');
    } catch (error) { showError(error.message); }
    return true;
  }
  if (act === 'add-app-password') {
    event.preventDefault();
    openAddAppPassword();
    return true;
  }
  if (act === 'dismiss-app-pass') {
    event.preventDefault();
    const reveal = $('app-pass-reveal');
    if (reveal) {
      reveal.hidden = true;
      reveal.innerHTML = '';
    }
    return true;
  }
  if (act === 'revoke-token') {
    event.preventDefault();
    const name = button?.dataset.name || '';
    if (!name || !window.confirm(`Are you sure you want to delete the app password “${name}”?`)) return true;
    try {
      await api.revokeAppPassword(name);
      toast('App password deleted');
      await loadAppPasswords();
    } catch (error) {
      if (error?.code === 'AppPassAuth') paintAppPasswords('locked');
      showError(error.message);
    }
    return true;
  }
  if (act === 'unmute-account') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    try {
      await api.unmuteActor(button?.dataset.did || '');
      toast('Unmuted');
      await loadMutedAccounts();
    } catch (error) { showError(error.message); }
    return true;
  }
  if (act === 'unblock-account') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    const uri = button?.dataset.uri || '';
    if (!uri) {
      toast('This block has no record to remove.');
      return true;
    }
    try {
      await api.deleteRecord(uri);
      toast('Unblocked');
      await loadBlockedAccounts();
    } catch (error) { showError(error.message); }
    return true;
  }
  if (act === 'pack-follow') {
    event.preventDefault();
    await followPack(button?.dataset.list, button);
    return true;
  }
  if (act === 'group-audio' || act === 'group-video') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    if (!canCall()) {
      toast('Voice and video need a secure page. Open LibreSky over https, or on http://127.0.0.1.');
      return true;
    }
    const convoId = button?.dataset.convo || '';
    const dids = [...(openChatGroup?.names?.keys() || [])].filter((did) => did && did !== myDid());
    startGroupCall({ convoId, media: act === 'group-video' ? 'video' : 'audio', dids }).catch((error) => {
      showError(error?.message || 'The group call could not start.');
    });
    return true;
  }
  if (act === 'call-audio' || act === 'call-video') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    if (!canCall()) {
      toast('Voice and video need a secure page. Open LibreSky over https, or on http://127.0.0.1.');
      return true;
    }
    if (isSharing()) {
      toast('Unlock the direct session first.');
      return true;
    }
    const peer = button?.dataset.peer || document.querySelector('.chat-head')?.dataset.peer;
    const media = act === 'call-video' ? 'video' : 'audio';
    try {
      const [page, id] = parseHash();
      const convoId = page === 'messages' && id ? id : await convoIdFor(peer);
      if (!convoId || !peer) throw new Error('Could not open that conversation.');
      await startCall({ convoId, peerDid: peer, media });
    } catch (error) {
      showError(error?.message || 'The call could not start.');
    }
    return true;
  }
  if (act === 'message-profile') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    try {
      const id = await convoIdFor(button?.dataset.did || '');
      location.hash = `#/messages/${encodeURIComponent(id)}`;
    } catch (error) {
      showError(error.message);
    }
    return true;
  }
  if (act === 'send-chat-to') {
    event.preventDefault();
    return deliverPostToChat(button?.dataset.convo || '', sendChatPost), true;
  }
  if (act === 'send-chat-handle') {
    event.preventDefault();
    return sendPostToChatHandle(button?.dataset.handle || ''), true;
  }
  if (act === 'call-accept') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    const peer = button?.dataset.peer || document.querySelector('.chat-head')?.dataset.peer || '';
    const [page, id] = parseHash();
    let convoId = button?.dataset.convo || (page === 'messages' ? id : '');
    const rkey = button?.dataset.rkey || '';
    const room = button?.dataset.room || '';
    if (!convoId && peer && button?.dataset.group !== '1') {
      try { convoId = await convoIdFor(peer); } catch { convoId = ''; }
    }
    const requested = $('view')?.dataset.convoStatus === 'request' || button?.dataset.request === '1' || Boolean(button?.closest('.request-row'));
    silenceRing(convoId, rkey, room);
    clearCallRow(button);
    if (requested && convoId) {
      api.acceptConvo(convoId).then(() => {
        noteRequestAccepted(convoId);
      }).catch(() => {});
    }
    const joining = button?.dataset.group === '1'
      ? joinGroupCall({ convoId, rkey, media: button?.dataset.media || 'audio', room })
      : acceptCall({
        convoId,
        peerDid: peer,
        rkey,
        media: button?.dataset.media || 'audio',
        room,
      });
    const forgetRing = () => {
      if (rkey) ignoredRings.delete(`call:${rkey}`);
      if (convoId && rkey) ignoredRings.delete(`${convoId}:${rkey}`);
      if (room && rkey) ignoredRings.delete(`${room}:${rkey}`);
    };
    joining.then(() => {
      if (!isInCall()) forgetRing();
    }).catch((error) => {
      forgetRing();
      showError(error.message);
    });
    return true;
  }
  if (act === 'call-decline') {
    event.preventDefault();
    const [page, id] = parseHash();
    const convoId = button?.dataset.convo || (page === 'messages' ? id : '');
    const rkey = button?.dataset.rkey || '';
    const room = button?.dataset.room || '';
    silenceRing(convoId, rkey, room);
    declineCall(convoId, rkey, room).then((ok) => {
      if (!ok) {
        if (rkey) ignoredRings.delete(`call:${rkey}`);
        if (convoId && rkey) ignoredRings.delete(`${convoId}:${rkey}`);
        if (room && rkey) ignoredRings.delete(`${room}:${rkey}`);
      }
      clearCallRow(button);
    });
    return true;
  }
  if (act === 'chat-file') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    if (isInCall()) {
      toast('Hang up the call first.');
      return true;
    }
    if (!canShare()) {
      toast('A direct session needs a secure page. Open LibreSky over https, or on http://127.0.0.1.');
      return true;
    }
    const form = $('chat-form');
    const peer = form?.dataset.peer || '';
    const convoId = form?.dataset.convo || '';
    const mine = sharePeer();
    const here = mine && mine.peerDid === peer;
    if (here && sharePhase() === 'locked') {
      $('chat-file')?.click();
      return true;
    }
    if (here && sharePhase() === 'locking') {
      hangShare(true);
      return true;
    }
    if (mine && !here) {
      toast('Unlock the other direct session first.');
      return true;
    }
    const banner = $('view')?.querySelector('.share-banner [data-act="share-accept"]');
    if (banner) {
      banner.click();
      return true;
    }
    if (!(await ensureChatAccepted())) return true;
    openShare({ convoId, peerDid: peer, me: myDid() }).catch((error) => showError(error?.message || 'The direct session could not start.'));
    return true;
  }
  if (act === 'share-accept') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    if (isInCall()) {
      toast('Hang up the call first.');
      return true;
    }
    const peer = button?.dataset.peer || $('chat-form')?.dataset.peer || '';
    const [page, id] = parseHash();
    const convoId = button?.dataset.convo || (page === 'messages' ? id : '');
    const rkey = button?.dataset.rkey || '';
    button?.closest('.share-banner')?.remove();
    const requested = $('view')?.dataset.convoStatus === 'request';
    if (requested && convoId) {
      api.acceptConvo(convoId).then(() => {
        noteRequestAccepted(convoId);
      }).catch(() => {});
    }
    acceptShare({
      convoId,
      peerDid: peer,
      rkey,
      me: myDid(),
      legacy: button?.dataset.legacy === '1',
    }).catch((error) => showError(error.message));
    return true;
  }
  if (act === 'share-decline') {
    event.preventDefault();
    const [page, id] = parseHash();
    const convoId = button?.dataset.convo || (page === 'messages' ? id : '');
    const rkey = button?.dataset.rkey || '';
    declineShare(convoId, rkey).then(() => {
      button?.closest('.share-banner')?.remove();
    });
    return true;
  }
  if (act === 'share-cancel') {
    event.preventDefault();
    hangShare(true);
    return true;
  }
  if (act === 'follow-back') {
    event.preventDefault();
    await followAllBack(button);
    return true;
  }
  if (act === 'chat-read') {
    event.preventDefault();
    await markEveryChatRead(button);
    return true;
  }
  if (act === 'chat-cleanup') {
    event.preventDefault();
    await cleanupDeletedChats(button);
    return true;
  }
  if (act === 'accept-convo') {
    event.preventDefault();
    const id = button?.dataset.convo;
    if (!id) return true;
    const row = button.closest('.person, .request-banner');
    row?.querySelectorAll('button').forEach((node) => { node.disabled = true; });
    try {
      await api.acceptConvo(id);
      noteRequestAccepted(id);
      toast('Request accepted');
      refreshBadge();
    } catch (error) {
      showError(error.message);
      row?.querySelectorAll('button').forEach((node) => { node.disabled = false; });
    }
    return true;
  }
  if (act === 'decline-convo') {
    event.preventDefault();
    const id = button?.dataset.convo;
    if (!id) return true;
    if (!window.confirm('Delete this message request?')) return true;
    const row = button.closest('.person, .request-banner');
    row?.querySelectorAll('button').forEach((node) => { node.disabled = true; });
    try {
      await api.leaveConvo(id);
      settleRequest(id, 'deleted');
      toast('Request deleted');
      refreshBadge();
      const [page, openId] = parseHash();
      if (page === 'messages' && openId === id) location.hash = '#/messages/requests';
      else dropRequestRow(id);
    } catch (error) {
      showError(error.message);
      row?.querySelectorAll('button').forEach((node) => { node.disabled = false; });
    }
    return true;
  }
  if (act === 'withdraw-join') {
    event.preventDefault();
    const id = button?.dataset.convo;
    if (!id) return true;
    if (!window.confirm('Withdraw this request to join?')) return true;
    try {
      await api.withdrawJoinRequest(id);
      button.closest('.person')?.remove();
      toast('Request withdrawn');
      refreshBadge();
      if (!$('view')?.querySelector('.person')) route();
    } catch (error) { showError(error.message); }
    return true;
  }
  if (act === 'leave-convo') {
    event.preventDefault();
    const id = button?.dataset.convo;
    if (!id) return true;
    const group = button?.dataset.leave === 'group';
    if (!window.confirm(group ? 'Leave this group?' : 'Remove this chat with a deleted account?')) return true;
    try {
      await api.leaveConvo(id);
      toast(group ? 'Left the group' : 'Chat removed');
      refreshBadge();
      if (group || parseHash()[1] === id) location.hash = '#/messages';
      else button.closest('.person')?.remove();
    } catch (error) { showError(error.message); }
    return true;
  }
  if (act === 'new-group') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    openGroupForm({ mode: 'create', title: 'New group', save: 'Create' });
    return true;
  }
  if (act === 'group-add' || act === 'group-rename' || act === 'group-members' || act === 'group-requests' || act === 'group-link') {
    event.preventDefault();
    const id = button?.dataset.convo || '';
    if (!id) return true;
    if (act === 'group-add') openGroupForm({ mode: 'add', convoId: id, title: 'Add people', save: 'Add' });
    else if (act === 'group-rename') openGroupForm({ mode: 'rename', convoId: id, title: 'Rename group', save: 'Save', name: openChatGroup?.info?.name || '', people: false });
    else if (act === 'group-members') openGroupMembers(id);
    else if (act === 'group-requests') openGroupRequests(id);
    else openGroupLink(id);
    return true;
  }
  if (act === 'group-remove' || act === 'group-approve' || act === 'group-reject' || act === 'group-off' || act === 'group-make' || act === 'copy-join') {
    event.preventDefault();
    await onGroupButton(act, button);
    return true;
  }
  if (act === 'join-group') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    const code = button?.dataset.code || '';
    if (!code) return true;
    button.disabled = true;
    try {
      const data = await api.requestJoin(code);
      if (data?.status === 'pending') {
        toast('Request sent');
        location.hash = '#/messages/requests';
      } else if (data?.convo?.id) {
        toast('Joined');
        location.hash = `#/messages/${encodeURIComponent(data.convo.id)}`;
      } else {
        toast('Joined');
        location.hash = '#/messages';
      }
    } catch (error) {
      showError(groupError(error));
      if (button?.isConnected) button.disabled = false;
    }
    return true;
  }
  if (act === 'watch-live') {
    event.preventDefault();
    openLivePlayer(button?.dataset.live || '', button);
    return true;
  }
  if (act === 'bookmarks-cleanup') {
    event.preventDefault();
    await cleanupBookmarks(button);
    return true;
  }
  if (act === 'cleanup-select' || act === 'cleanup-select-spam') {
    event.preventDefault();
    cleanupMatches().forEach((person) => {
      if (!person.followingUri) return;
      if (act === 'cleanup-select-spam' && !followSpam(person).likely) return;
      followCleanup.selected.add(person.did);
    });
    paintFollowCleanup();
    return true;
  }
  if (act === 'cleanup-clear') {
    event.preventDefault();
    followCleanup.selected.clear();
    paintFollowCleanup();
    return true;
  }
  if (act === 'cleanup-spam') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    const picked = followCleanup.people.filter((person) => person.followingUri && followSpam(person).likely);
    if (!picked.length) {
      toast('No loaded accounts look like spam.');
      return true;
    }
    followCleanup.selected = new Set(picked.map((person) => person.did));
    paintFollowCleanup();
    await unfollowCleanup(picked, button);
    return true;
  }
  if (act === 'cleanup-undo') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    await undoCleanup(button);
    return true;
  }
  if (act === 'followback-now') {
    event.preventDefault();
    await runFollowBack(true);
    return true;
  }
  if (act === 'followback-release') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    releaseFollowHold(myDid());
    followBack.note = 'Held accounts can be followed back again.';
    paintFollowBack();
    toast('Held accounts released.');
    return true;
  }
  if (act === 'cleanup-more') {
    event.preventDefault();
    followCleanup.shown += 200;
    paintFollowCleanup();
    return true;
  }
  if (act === 'cleanup-unfollow' || act === 'cleanup-one') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    const picked = act === 'cleanup-one'
      ? followCleanup.people.filter((person) => person.did === (button?.dataset.did || ''))
      : cleanupPicked(cleanupMatches());
    await unfollowCleanup(picked, button);
    return true;
  }
  if (act === 'list-new') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    openManage({ mode: 'list-new', title: 'New list', purpose: 'app.bsky.graph.defs#curatelist' });
    return true;
  }
  if (act === 'community-new') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    openCommunityForm(null);
    return true;
  }
  if (act === 'community-edit') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    openCommunityForm(communityOpen);
    return true;
  }
  if (act === 'community-join' || act === 'community-leave') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    const id = button?.dataset.id || parseHash()[1];
    if (!id) return true;
    try {
      await api.communityPost({ op: act === 'community-join' ? 'join' : 'leave', id });
      toast(act === 'community-join' ? 'Joined' : 'Left');
      route();
    } catch (error) { showError(error.message); }
    return true;
  }
  if (act === 'community-delete') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    const name = button?.dataset.name || 'this community';
    if (!window.confirm(`Delete ${name}? The posts stay on Bluesky. The community itself is removed.`)) return true;
    try {
      await api.communityPost({ op: 'delete', id: button?.dataset.id || '' });
      toast('Community deleted');
      location.hash = '#/communities';
    } catch (error) { showError(error.message); }
    return true;
  }
  if (act === 'community-remove') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    try {
      await api.communityPost({ op: 'remove', id: button?.dataset.id || '', did: button?.dataset.did || '' });
      toast('Removed');
      route();
    } catch (error) { showError(error.message); }
    return true;
  }
  if (act === 'community-share') {
    event.preventDefault();
    const link = communityLink(button?.dataset.id || parseHash()[1] || '');
    try {
      await navigator.clipboard.writeText(link);
      toast('Link copied');
    } catch {
      showError('Could not copy the link.');
    }
    return true;
  }
  if (act === 'community-pin') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    const view = communityOpen;
    if (!view?.uri || !view?.cid) {
      toast('That community has no id yet.');
      return true;
    }
    pinFeatured({ uri: view.uri, cid: view.cid, displayName: view.title, name: view.title });
    return true;
  }
  if (act === 'community-post') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    const tag = button?.dataset.tag || communityOpen?.hashtag || '';
    if (tag) openComposer({ text: `#${tag} ` });
    return true;
  }
  if (act === 'list-edit' || act === 'feed-edit') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    openManage({
      mode: act === 'list-edit' ? 'list-edit' : 'feed-edit',
      uri: button.dataset.uri,
      title: act === 'list-edit' ? 'Edit list' : 'Edit feed',
      name: button.dataset.name || '',
      description: button.dataset.description || '',
      purpose: button.dataset.purpose || '',
    });
    return true;
  }
  if (act === 'list-delete') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    const name = button.dataset.name || 'this list';
    if (!window.confirm(`Delete ${name}? People on the list stay on Bluesky. The list itself is removed.`)) return true;
    try {
      await api.deleteList(button.dataset.uri);
      toast('List deleted');
      if (parseHash()[0] === 'list') location.hash = '#/lists';
      else route();
    } catch (error) { showError(error.message); }
    return true;
  }
  if (act === 'list-mute') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    try {
      if (button.dataset.muted === '1') await api.unmuteList(button.dataset.uri);
      else await api.muteList(button.dataset.uri);
      toast(button.dataset.muted === '1' ? 'List unmuted' : 'List muted');
      route();
    } catch (error) { showError(error.message); }
    return true;
  }
  if (act === 'list-more') {
    event.preventDefault();
    button.disabled = true;
    try {
      const page = await api.getList(button.dataset.uri, button.dataset.cursor);
      const mine = button.dataset.mine === '1';
      const rows = (page.items || []).map((item) => actorHtml(item.subject, {
        follow: signedIn(),
        self: myDid(),
        extra: mine ? miniButton('list-remove-member', 'Remove', { uri: item.uri }, true) : '',
      })).join('');
      let box = $('view').querySelector('.directory');
      if (!box && rows) {
        button.closest('.toolbar')?.insertAdjacentHTML('beforebegin', `<div class="directory">${rows}</div>`);
      } else if (rows) box.insertAdjacentHTML('beforeend', rows);
      if (page.cursor) {
        button.dataset.cursor = page.cursor;
        button.disabled = false;
      } else button.closest('.toolbar')?.remove();
    } catch (error) {
      button.disabled = false;
      showError(error.message);
    }
    return true;
  }
  if (act === 'list-remove-member') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    try {
      await api.deleteRecord(button.dataset.uri);
      button.closest('.person')?.remove();
      toast('Removed from list');
    } catch (error) { showError(error.message); }
    return true;
  }
  if (act === 'feed-pin' || act === 'feed-save' || act === 'feed-remove') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    const uri = button.dataset.uri;
    try {
      if (act === 'feed-remove') {
        await changeFeeds((items) => items.filter((item) => item.value !== uri));
        toast('Removed from your feeds');
      } else if (act === 'feed-save') {
        await changeFeeds((items) => (items.some((item) => item.value === uri) ? items : [...items, { type: 'feed', value: uri, pinned: false }]));
        toast('Feed saved');
      } else {
        const type = button.dataset.type || 'feed';
        const pinned = button.dataset.pinned === '1';
        await changeFeeds((items) => {
          const found = items.find((item) => item.value === uri);
          if (!found) return [...items, { type, value: uri, pinned: true }];
          return items.map((item) => (item.value === uri ? { ...item, pinned: !pinned } : item));
        });
        toast(pinned ? 'Unpinned' : 'Pinned');
      }
      route();
    } catch (error) { showError(error.message); }
    return true;
  }
  if (act === 'feed-delete') {
    event.preventDefault();
    if (!signedIn()) return requireSignIn(), true;
    if (!window.confirm('Delete this feed from your account?')) return true;
    try {
      await api.deleteRecord(button.dataset.uri);
      await changeFeeds((items) => items.filter((item) => item.value !== button.dataset.uri)).catch(() => {});
      toast('Feed deleted');
      if (parseHash()[0] === 'feeds') route();
      else location.hash = '#/feeds';
    } catch (error) { showError(error.message); }
    return true;
  }
  return false;
}

function selectedText() {
  const selection = window.getSelection?.();
  if (!selection || selection.isCollapsed) return '';
  return selection.toString();
}

async function onClick(event) {
  if (!event.target.closest?.('.ai-model')) closeAiModels();
  const note = event.target.closest?.('.note[data-href]');
  if (note && !event.target.closest('a, button')) {
    if (selectedText().trim()) return;
    const href = note.getAttribute('data-href');
    if (!href) return;
    if (location.hash === href) route();
    else location.hash = href;
    return;
  }
  const facet = event.target.closest?.('a.facet');
  if (facet) {
    if (selectedText().trim()) return;
    closeHover();
    const href = facet.getAttribute('href') || '';
    const joinCode = joinCodeFromText(href);
    if (joinCode) {
      event.preventDefault();
      location.hash = `#/join/${encodeURIComponent(joinCode)}`;
      return;
    }
    if (href.startsWith('#')) {
      event.preventDefault();
      if (location.hash === href) route();
      else location.hash = href;
    }
    return;
  }
  const plainLink = event.target.closest?.('a[href]');
  if (plainLink && !event.target.closest('button')) {
    const joinCode = joinCodeFromText(plainLink.getAttribute('href') || '');
    if (joinCode) {
      event.preventDefault();
      location.hash = `#/join/${encodeURIComponent(joinCode)}`;
      return;
    }
  }
  const act = event.target.closest('[data-act]')?.dataset.act;
  if (act?.startsWith('game-') || act?.startsWith('arcade-')) {
    event.preventDefault();
    Promise.resolve(handleGameAct(act, event.target.closest('[data-act]'))).catch((error) => {
      showError(error?.message || 'That did not work.');
    });
    return;
  }
  if (act === 'account-card') {
    event.preventDefault();
    toggleAccountCard(event.target.closest('[data-act="account-card"]'));
    return;
  }
  if (act === 'more' || act === 'repost' || act === 'profile-menu' || act === 'tab-menu' || act === 'nav-more' || act === 'search-menu' || act === 'media-filter') {
    event.preventDefault();
    const button = event.target.closest('[data-act]');
    if (act === 'more' || act === 'repost') {
      const found = postStub(postFrom(event.target), act);
      if (found?.post) {
        if (act === 'more') moreMenu(button, found);
        else repostMenu(button, found);
      }
    } else if (act === 'media-filter') openMediaFilter(button);
    else if (act === 'profile-menu') openProfileMenu(button);
    else if (act === 'tab-menu') openHomeTabMenu(button);
    else if (act === 'search-menu') openSearchMenu(button);
    else openMoreMenu(button);
    return;
  }
  if (act === 'desktop-download') {
    event.preventDefault();
    const button = event.target.closest('[data-file]');
    if (button?.dataset.file) saveDesktopZip(button.dataset.file, button);
    return;
  }
  if (act === 'media-download') {
    event.preventDefault();
    const button = event.target.closest('[data-act="media-download"]');
    if (button) saveProfileMedia(button);
    return;
  }
  if (act === 'profile-older') {
    event.preventDefault();
    const button = event.target.closest('[data-act="profile-older"]');
    if (button) button.disabled = true;
    Promise.resolve(profileOlder?.()).catch((error) => showError(error?.message || 'Could not load more.'));
    return;
  }
  if (act === 'dictate') {
    event.preventDefault();
    const button = event.target.closest('[data-act="dictate"]');
    toggleDictate(button?.closest('#chat-form') ? $('chat-text') : $('compose-text'));
    return;
  }
  if (act && await handleChromeAct(act, event)) return;
  if (event.target.closest('[data-act="image"], .shot, .action, .more, .follow, .card, .facet')) {
    /* buttons handle themselves below */
  }
  if (act === 'remove-image') {
    event.preventDefault();
    const index = Number(event.target.closest('[data-index]')?.dataset.index);
    const dialog = $('compose');
    const files = dialog?._files || [];
    if (!Number.isInteger(index) || !files[index]) return;
    const [gone] = files.splice(index, 1);
    if (gone?.url && !gone.kept) URL.revokeObjectURL(gone.url);
    dialog._files = files;
    renderPreviews();
    scheduleLinkPreview();
    return;
  }
  if (act === 'dismiss-video') {
    event.preventDefault();
    const dialog = $('compose');
    if (dialog?._video?.url) URL.revokeObjectURL(dialog._video.url);
    if (dialog) dialog._video = null;
    renderVideo();
    scheduleLinkPreview();
    return;
  }
  if (act === 'dismiss-gif') {
    event.preventDefault();
    const dialog = $('compose');
    if (dialog) dialog._gif = null;
    const box = $('compose-link');
    if (box) {
      box.hidden = true;
      box.innerHTML = '';
    }
    updateCount();
    scheduleLinkPreview();
    return;
  }
  if (act === 'dismiss-link') {
    event.preventDefault();
    const dialog = $('compose');
    dialog._dismissedUrl = dialog._card?.sourceUrl || trailingUrl($('compose-text').value);
    dialog._keptExternal = null;
    dialog._card = null;
    dialog._linkMiss = '';
    linkEpoch += 1;
    const box = $('compose-link');
    if (box) {
      box.hidden = true;
      box.innerHTML = '';
    }
    updateCount();
    return;
  }
  if (act === 'remove-bookmark') {
    event.preventDefault();
    const uri = event.target.closest('[data-uri]')?.dataset.uri;
    if (!uri) return;
    if (!signedIn()) return requireSignIn();
    try {
      await api.removeBookmark(uri);
      event.target.closest('.note, .post')?.remove();
      if (parseHash()[0] === 'bookmarks' && !$('view').querySelector('.post, .note')) {
        $('view').insertAdjacentHTML('beforeend', emptyHtml('No bookmarks', 'Tap the bookmark on a post to save it here.'));
      }
      toast('Bookmark removed');
    } catch (error) { showError(error.message); }
    return;
  }
  if (act === 'expand-names') {
    event.preventDefault();
    const more = event.target.nextElementSibling;
    if (more) more.hidden = false;
    event.target.remove();
    return;
  }
  if (act === 'signin') return requireSignIn();
  if (act === 'to-top') {
    event.preventDefault();
    scrollToTop();
    return;
  }
  if (act === 'compose') return openComposer();
  if (act === 'search-settings') {
    event.preventDefault();
    openTune('search');
    return;
  }
  if (act === 'home-settings') {
    event.preventDefault();
    openTune('home');
    return;
  }
  if (act === 'thread-settings') {
    event.preventDefault();
    openTune('thread');
    return;
  }
  if (act === 'feed-settings') {
    event.preventDefault();
    openTune('feed', event.target.closest('[data-feed]')?.dataset.feed || '');
    return;
  }
  if (act === 'voice-sample') {
    event.preventDefault();
    speakAloud('This is how LibreSky reads a post.');
    return;
  }
  if (act === 'fresh-update') {
    event.preventDefault();
    applyFresh();
    return;
  }
  if (act === 'ai-post') {
    event.preventDefault();
    checkPostAi(event.target);
    return;
  }
  if (act === 'debug') {
    event.preventDefault();
    openDebug();
    return;
  }
  if (act === 'verify') {
    event.preventDefault();
    openVerify();
    return;
  }
  if (act === 'verify-signin') {
    event.preventDefault();
    $('verify')?.close();
    requireSignIn();
    return;
  }
  if (act === 'verify-buy') {
    event.preventDefault();
    const product = event.target.closest('[data-product]')?.dataset.product;
    if (product !== 'basic' && product !== 'supporter') return;
    if (!signedIn()) {
      $('verify')?.close();
      requireSignIn();
      return;
    }
    const popup = window.open('about:blank', 'libresky-pay', 'popup=yes,width=480,height=760');
    startVerify(product, popup);
    return;
  }
  if (act === 'verify-gift') {
    event.preventDefault();
    const input = $('verify-amount');
    const cents = giftCents(input?.value);
    if (cents == null || cents <= 100) {
      paintGiftTier(input);
      return;
    }
    if (!signedIn()) {
      $('verify')?.close();
      requireSignIn();
      return;
    }
    const popup = window.open('about:blank', 'libresky-pay', 'popup=yes,width=480,height=760');
    startVerify('custom', popup, giftAmount(input.value));
    return;
  }
  if (act === 'design') {
    event.preventDefault();
    applyDesign(!designOn());
    return;
  }
  if (act === 'attach') {
    event.preventDefault();
    openAttachPicker('post');
    return;
  }
  if (act === 'profile-attach') {
    event.preventDefault();
    openAttachPicker('profile');
    return;
  }
  if (act === 'attach-pick') {
    event.preventDefault();
    const uri = event.target.closest('[data-uri]')?.dataset.uri;
    if (uri) chooseAttach(uri);
    return;
  }
  if (act === 'dismiss-attach') {
    event.preventDefault();
    const dialog = $('compose');
    if (dialog) dialog._attach = null;
    paintAttach();
    updateCount();
    scheduleLinkPreview();
    return;
  }
  if (act === 'shelf-unpin') {
    event.preventDefault();
    unpinFeatured(event.target.closest('[data-uri]')?.dataset.uri || '');
    return;
  }
  if (act === 'social-remove') {
    const dialog = $('profile-edit');
    const index = Number(event.target.closest('[data-index]')?.dataset.index);
    if (dialog?._links && Number.isInteger(index)) dialog._links.splice(index, 1);
    paintSocialDraft();
    return;
  }
  if (act === 'social-kind') return toggleSocialKind(event.target.closest('[data-kind]')?.dataset.kind || '');
  if (act === 'social-custom') return addCustomLink();
  if (act === 'new-article') return openArticleEditor();
  if (act === 'edit-article') return openArticleEditor(event.target.closest('[data-uri]')?.dataset.uri || '');
  if (act === 'delete-article') return removeArticle(event.target.closest('[data-uri]')?.dataset.uri || '');
  if (act === 'unhighlight' && !postFrom(event.target)?.post) {
    const uri = event.target.closest('[data-uri]')?.dataset.uri || '';
    if (!uri) return;
    try {
      await api.removeHighlight(uri);
      toast('Removed from Highlights');
      route();
    } catch (error) { showError(error.message); }
    return;
  }
  if (act === 'shelf-more') {
    event.preventDefault();
    const more = event.target.nextElementSibling;
    if (more) more.hidden = false;
    event.target.remove();
    return;
  }
  if (act === 'retry') return route();
  if (act === 'signout') return signOut();
  if (act === 'show-warn') {
    event.preventDefault();
    event.target.closest('.content')?.classList.remove('blurred');
    event.target.remove();
    return;
  }
  if (act === 'show-muted') {
    const article = event.target.closest('.post');
    const item = posts.get(article?.dataset.uri);
    if (item) {
      resetPosts();
      article.outerHTML = postHtml(item, { force: true });
      remember();
    }
    return;
  }
  if (act === 'image') {
    event.preventDefault();
    const shot = event.target.closest('.shot');
    const shots = [...shot.closest('.gallery').querySelectorAll('.shot')];
    openLightbox(shots.map((node) => ({ src: node.dataset.full, alt: node.dataset.alt })), shots.indexOf(shot));
    return;
  }
  if (act === 'video') {
    if (event.target.closest('video')) return;
    event.preventDefault();
    playVideo(event.target.closest('.video'));
    return;
  }
  if (act === 'new-chat') return newChat();
  if (act === 'send-ai' || act === 'insert-ai' || act === 'dismiss-ai') {
    event.preventDefault();
    onAiDraft(act, event.target.closest('[data-ai]')?.dataset.ai || '');
    return;
  }
  if (act === 'ai-models') {
    event.preventDefault();
    toggleAiModels();
    return;
  }
  if (act === 'ai-settings') {
    event.preventDefault();
    openAiSettings();
    return;
  }
  if (act === 'ai-clear') {
    event.preventDefault();
    commitAiAccount(null).then(() => {
      toast('AI account removed from your Bluesky account');
      refreshAiSettingsView();
    }).catch((error) => showError(error.message || 'Could not remove the key from your Bluesky account.'));
    return;
  }
  if (act === 'ai-local-clear') {
    event.preventDefault();
    clearLocalAi();
    if (aiSource() === 'local') setAiSource('account');
    toast('Local AI removed from this browser');
    refreshAiSettingsView();
    return;
  }
  if (act === 'ai-check') {
    event.preventDefault();
    checkAiAccount();
    return;
  }
  if (act === 'ai-local-check') {
    event.preventDefault();
    checkAiLocal();
    return;
  }
  if (act === 'ai-find') {
    event.preventDefault();
    findLocalAi({ replaceBase: true });
    return;
  }
  if (act === 'thread-reply') {
    const item = posts.get(event.target.closest('[data-uri]')?.dataset.uri);
    if (item?.post) openComposer({ reply: item.post });
    return;
  }
  const found = postStub(postFrom(event.target), act);
  if (!found?.post) {
    if (act === 'follow') return toggleFollow(event.target.closest('[data-act="follow"]'));
    if (act === 'profile-posts') return togglePostNotes();
    if (act === 'block-profile') return toggleBlock(event.target.closest('[data-act="block-profile"]'));
    if (act === 'report-profile') return openReport({ did: event.target.closest('[data-did]')?.dataset.did });
    if (act === 'edit-profile') return openProfileEditor();
    return;
  }
  if (act === 'show-original') return showOriginal(found);
  if (act === 'speak') return speakPost(found);
  if (act === 'reply') return openComposer({ reply: found.post });
  if (act === 'like') return toggleLike(found);
  if (act === 'bookmark') return toggleBookmark(found);
  if (act === 'share') return sharePost(found);
  if (act === 'likes' || act === 'reposts') {
    location.hash = `#/${act}/${encodeURIComponent(found.article.dataset.uri)}`;
    return;
  }
  if (act === 'follow') return toggleFollow(event.target.closest('[data-act="follow"]'));
  if (!act && event.target.closest('a, button, .card, .shot, .video')) return;
  const quote = event.target.closest?.('.quote[data-href]');
  if (quote && !event.target.closest('a, button')) {
    location.hash = quote.getAttribute('data-href');
    return;
  }
  if (selectedText().trim() && event.target.closest('.text, .bio, .quote-text, .bubble, .snip, .said, .ai-note')) return;
  if (event.target.closest('.post') && !event.target.closest('a, button, .ai-note')) {
    const link = found.article.querySelector('.time');
    const href = link?.getAttribute('href');
    if (!href || !found.article.classList.contains('feed-post')) return;
    if (location.hash === href) route();
    else location.hash = href;
  }
}

function repostMenu(anchor, found) {
  const on = Boolean(found.article.dataset.repost);
  if (!toggleMenu(anchor, [
    { id: on ? 'unrepost' : 'repost', label: on ? 'Undo repost' : 'Repost' },
    { id: 'quote', label: 'Quote' },
  ])) return;
  $('menu')._post = found;
}

const translatedPosts = new WeakMap();

function translateNodes(article) {
  const content = article?.querySelector?.('.post-main > .content');
  if (!content) return [];
  const nodes = [];
  const text = content.querySelector(':scope > .text');
  if (text) nodes.push(text);
  content.querySelectorAll('.live-card strong, .live-card .desc').forEach((node) => {
    if (node.closest('.quote')) return;
    nodes.push(node);
  });
  return nodes;
}

function markTranslated(article) {
  const content = article.querySelector('.post-main > .content');
  if (!content || content.querySelector(':scope > .translated-line')) return;
  const line = document.createElement('p');
  line.className = 'translated-line';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'text-btn';
  button.dataset.act = 'show-original';
  button.textContent = 'Show original';
  line.append('Translated · ', button);
  const text = content.querySelector(':scope > .text');
  if (text) text.after(line);
  else content.prepend(line);
}

function showOriginal(found) {
  const article = found?.article;
  if (!article) return;
  (translatedPosts.get(article) || []).forEach((item) => {
    if (item.node?.isConnected) item.node.innerHTML = item.html;
  });
  translatedPosts.delete(article);
  delete article.dataset.translated;
  article.querySelector('.translated-line')?.remove();
}

async function translateWithChrome(text, target) {
  const Detector = globalThis.LanguageDetector;
  const Translator = globalThis.Translator;
  if (typeof Detector?.create !== 'function' || typeof Translator?.create !== 'function') return '';
  try {
    const detector = await Detector.create();
    const found = await detector.detect(text);
    const source = languageCode(found?.[0]?.detectedLanguage || found?.[0]?.language || '');
    if (source && source === target) return text;
    const pair = { sourceLanguage: source || 'en', targetLanguage: target };
    if (typeof Translator.availability === 'function') {
      const availability = await Translator.availability(pair);
      if (availability === 'unavailable') return '';
    }
    const translator = await Translator.create(pair);
    return String(await translator.translate(text) || '').trim();
  } catch {
    return '';
  }
}

async function translateWithGoogle(text, target) {
  try {
    const sample = text.length > 1800 ? `${text.slice(0, 1800)}…` : text;
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(sample)}`;
    const res = await fetch(url);
    if (!res.ok) return '';
    return readGoogleTranslation(await res.json()).trim();
  } catch {
    return '';
  }
}

async function translateWithMemory(text, target, source) {
  const from = languageCode(source);
  if (!from || from === target) return '';
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 450))}&langpair=${encodeURIComponent(from)}|${encodeURIComponent(target)}`;
    const res = await fetch(url);
    if (!res.ok) return '';
    const payload = await res.json();
    const out = String(payload?.responseData?.translatedText || '').trim();
    if (!out || /MYMEMORY WARNING|QUERY LENGTH|INVALID/i.test(out)) return '';
    return out;
  } catch {
    return '';
  }
}

async function translateText(text, target, source) {
  const clean = String(text || '').trim();
  if (!clean) return '';
  const chrome = await translateWithChrome(clean, target);
  if (chrome) return chrome;
  const google = await translateWithGoogle(clean, target);
  if (google) return google;
  const memory = await translateWithMemory(clean, target, source);
  if (memory) return memory;
  throw new Error('translate');
}

function openTranslator(text, target) {
  const sample = String(text || '').trim().slice(0, 1500);
  const url = `https://translate.google.com/?sl=auto&tl=${encodeURIComponent(target || 'en')}&text=${encodeURIComponent(sample)}&op=translate`;
  const opened = typeof window !== 'undefined' && window.open ? window.open(url, '_blank', 'noopener') : null;
  toast(opened ? 'Opened Google Translate' : 'Translation is unavailable right now.');
}

async function translatePost(found) {
  if (!translationPrefs().on) return;
  const article = found?.article;
  if (!article || article.dataset.translated === '1' || article.dataset.translating === '1') return;
  const nodes = translateNodes(article);
  const pieces = nodes.map((node) => ({ node, html: node.innerHTML, text: node.textContent || '' })).filter((item) => item.text.trim());
  if (!pieces.length) {
    toast('Nothing to translate.');
    return;
  }
  const target = translationPrefs().lang || 'en';
  const source = languageCode((found.post?.record?.langs || [])[0] || '');
  article.dataset.translating = '1';
  try {
    const results = await Promise.all(pieces.map((piece) => translateText(piece.text, target, source)));
    const saved = [];
    results.forEach((text, index) => {
      const piece = pieces[index];
      const next = String(text || '').trim();
      if (!next || next === piece.text.trim()) return;
      saved.push({ node: piece.node, html: piece.html });
      piece.node.textContent = next;
    });
    if (!saved.length) {
      toast('Already in that language.');
      return;
    }
    translatedPosts.set(article, saved);
    article.dataset.translated = '1';
    markTranslated(article);
  } catch {
    openTranslator(pieces[0].text, target);
  } finally {
    delete article.dataset.translating;
  }
}

async function moreMenu(anchor, found) {
  const author = found.post.author || {};
  const own = author.did && author.did === myDid();
  if (own && !myHighlights) {
    try { rememberMyHighlights(await api.readShelf(myDid())); } catch { myHighlights = new Map(); }
  }
  const pinnedUri = me.profile?.pinnedPost?.uri || me.profile?.pinnedPost?.post?.uri || '';
  const items = [];
  if (translationPrefs().on) {
    const showing = found.article?.dataset.translated === '1';
    items.push({ id: showing ? 'show-original' : 'translate', label: showing ? 'Show original' : 'Translate' });
  }
  items.push(
    { id: 'share', label: 'Share' },
    { id: 'copy', label: 'Copy link' },
    { id: 'copy-text', label: 'Copy text' },
    { id: 'quote', label: 'Quote' },
  );
  items.push({ id: 'send-chat', label: 'Send in chat' });
  if (found.article.dataset.bookmarked === '1') items.push({ id: 'unbookmark', label: 'Remove bookmark', danger: true });
  if (own) {
    const marked = myHighlights?.has(found.post.uri);
    items.push({ id: marked ? 'unhighlight' : 'highlight', label: marked ? 'Remove from Highlights' : 'Add to Highlights' });
    items.push({ id: 'edit-post', label: 'Edit' });
    items.push({ id: pinnedUri === found.post.uri ? 'unpin' : 'pin', label: pinnedUri === found.post.uri ? 'Unpin from profile' : 'Pin to profile' });
    items.push({ id: 'delete', label: 'Delete', danger: true });
  } else {
    items.push({ id: author.viewer?.muted ? 'unmute' : 'mute', label: author.viewer?.muted ? 'Unmute account' : 'Mute account' });
    if (!author.viewer?.blocking) items.push({ id: 'block', label: 'Block account' });
    items.push({ id: 'report', label: 'Report post' });
  }
  items.push({ id: 'mute-thread', label: 'Mute thread' });
  if (!toggleMenu(anchor, items)) return;
  $('menu')._post = found;
}

function postLink(found) {
  const handle = found.post.author?.handle;
  const rkey = found.post.uri?.split('/').pop();
  if (handle && rkey) return `https://bsky.app/profile/${handle}/post/${rkey}`;
  const link = new URL(location.href);
  link.hash = found.article.querySelector('.time')?.getAttribute('href') || location.hash;
  return link.href;
}

function threadRoot(post) {
  return post?.record?.reply?.root?.uri || post?.uri || '';
}

async function sharePost(found) {
  const url = postLink(found);
  const text = (found.post.record?.text || '').slice(0, 180);
  const title = found.post.author?.handle ? `@${found.post.author.handle} on Bluesky` : 'Bluesky';
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return;
    } catch (error) {
      if (error?.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast('Link copied');
  } catch {
    toast(url);
  }
}

function openReport(target) {
  if (!signedIn()) return requireSignIn();
  if (!target?.post && !target?.did) return;
  reportTarget = target;
  if ($('report-text')) $('report-text').value = '';
  if (!$('report').open) $('report').showModal();
}

const SOCIAL_PICKS = ['x', 'youtube', 'github', 'linkedin', 'instagram', 'tiktok', 'facebook', 'threads', 'mastodon', 'bluesky', 'discord', 'twitch', 'reddit', 'spotify', 'telegram', 'patreon', 'paypal'];

function looseUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) return raw;
  return `https://${raw}`;
}

function paintBannerSlot(img, clear, src) {
  if (!img) return;
  if (src) {
    img.src = src;
    img.hidden = false;
    if (clear) clear.hidden = false;
  } else {
    img.hidden = true;
    img.removeAttribute('src');
    if (clear) clear.hidden = true;
  }
}

function paintAvatarFace(url, name) {
  const face = $('profile-avatar-face');
  if (face) face.innerHTML = avatar(url, name || 'You');
}

function socialRoom() {
  const dialog = $('profile-edit');
  const website = String($('profile-website')?.value || '').trim() ? 1 : 0;
  return 8 - website - (dialog?._links || []).length;
}

function paintSocialDraft() {
  const dialog = $('profile-edit');
  const host = $('social-current');
  const kinds = $('social-kinds');
  if (!dialog || !host || !kinds) return;
  const links = dialog._links || [];
  kinds.innerHTML = SOCIAL_PICKS.map((kind) => {
    const on = links.some((link) => link.kind === kind);
    const label = api.LINK_LABEL[kind] || kind;
    return `<button type="button" class="kind-chip" data-act="social-kind" data-kind="${escapeHtml(kind)}" aria-pressed="${on ? 'true' : 'false'}" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}">${icon(kind)}</button>`;
  }).join('');
  host.innerHTML = links.map((link, index) => {
    const label = api.LINK_LABEL[link.kind] || 'Link';
    const named = link.kind === 'other'
      ? `<input class="link-label" data-index="${index}" maxlength="40" placeholder="Label" value="${escapeHtml(link.label || '')}" aria-label="Label">`
      : '';
    return `<div class="link-row"><span class="link-ico">${icon(link.kind || 'link')}</span>${named}<input class="link-url" data-index="${index}" type="text" inputmode="url" placeholder="https://" value="${escapeHtml(link.url || '')}" aria-label="${escapeHtml(label)}"><button type="button" class="link-x" data-act="social-remove" data-index="${index}" aria-label="Remove ${escapeHtml(label)}">×</button></div>`;
  }).join('');
}

function toggleSocialKind(kind) {
  const dialog = $('profile-edit');
  if (!dialog || !kind) return;
  const links = dialog._links || [];
  const index = links.findIndex((link) => link.kind === kind);
  if (index >= 0) {
    if (!String(links[index].url || '').trim()) {
      links.splice(index, 1);
      paintSocialDraft();
    } else {
      hostFocus(index);
    }
    return;
  }
  if (socialRoom() < 1) {
    toast('A profile can show 8 social links.');
    return;
  }
  links.push({ url: '', label: '', kind });
  dialog._links = links;
  paintSocialDraft();
  hostFocus(links.length - 1);
}

function hostFocus(index) {
  const input = $('social-current')?.querySelector(`.link-url[data-index="${index}"]`);
  input?.focus();
}

function addCustomLink() {
  const dialog = $('profile-edit');
  if (!dialog) return;
  if (socialRoom() < 1) {
    toast('A profile can show 8 social links.');
    return;
  }
  dialog._links = dialog._links || [];
  dialog._links.push({ url: '', label: '', kind: 'other' });
  paintSocialDraft();
  const row = $('social-current')?.querySelector('.link-row:last-child .link-label, .link-row:last-child .link-url');
  row?.focus();
}

function collectSocialLinks() {
  const website = looseUrl($('profile-website')?.value || '');
  const rows = ($('profile-edit')?._links || []).filter((link) => String(link.url || '').trim());
  const links = [];
  if (website) links.push(api.normalizeLink({ url: website, kind: 'website', label: '' }));
  rows.forEach((row) => {
    links.push(api.normalizeLink({
      url: looseUrl(row.url),
      kind: row.kind || '',
      label: row.kind === 'other' ? row.label : '',
    }));
  });
  if (links.length > 8) throw new Error('A profile can show 8 social links.');
  return links;
}

async function openProfileEditor() {
  const profile = me.profile;
  if (!profile) return;
  const dialog = $('profile-edit');
  $('profile-name').value = profile.displayName || '';
  $('profile-bio').value = profile.description || '';
  $('profile-avatar').value = '';
  $('profile-banner').value = '';
  dialog.dataset.clearBanner = '';
  paintBannerSlot($('profile-banner-preview'), $('profile-banner-clear'), profileBannerSrc(profile.banner || ''));
  paintAvatarFace(profile.avatar, profile.displayName || profile.handle);
  let links = shownProfile?.did === myDid() ? (profileShelf.links || []) : [];
  if (shownProfile?.did !== myDid()) {
    try { links = (await api.readShelf(myDid())).links || []; } catch { links = []; }
  }
  const copy = (links || []).map((link) => ({ ...link }));
  const siteAt = copy.findIndex((link) => link.kind === 'website');
  if ($('profile-website')) $('profile-website').value = siteAt >= 0 ? copy[siteAt].url : '';
  dialog._links = copy.filter((_, index) => index !== siteAt);
  paintSocialDraft();
  if (!dialog.open) dialog.showModal();
}

function resetArticleCover(dialog, cover, did) {
  dialog._cover = cover || null;
  dialog._clearCover = false;
  if ($('article-cover')) $('article-cover').value = '';
  const src = cover && did ? imageUrl(did, cover) : '';
  paintBannerSlot($('article-cover-preview'), $('article-cover-clear'), src);
}

function articleShareOn() {
  try {
    const saved = localStorage.getItem('libresky.articleShare');
    if (saved === '0') return false;
    if (saved === '1') return true;
  } catch {
    /* this browser is not keeping the choice */
  }
  return true;
}

function rememberArticleShare(on) {
  try { localStorage.setItem('libresky.articleShare', on ? '1' : '0'); } catch { /* ignore */ }
}

function setArticleMode(mode) {
  const write = mode !== 'preview';
  const area = $('article-text');
  const preview = $('article-preview');
  if (area) area.hidden = !write;
  if (preview) {
    preview.hidden = write;
    if (!write) preview.innerHTML = renderMarkdown(area?.value || '');
  }
  document.querySelectorAll('#article-edit [data-md-mode]').forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.mdMode === (write ? 'write' : 'preview') ? 'true' : 'false');
  });
}

function articleClientUrl(actor, rkey) {
  const host = location.hostname;
  const local = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  const origin = local ? 'https://libresky.sociallydead.me' : location.origin;
  return `${origin}/#/profile/${encodeURIComponent(actor)}/article/${encodeURIComponent(rkey)}`;
}

function fitArticlePost(title, summary, url) {
  const head = String(title || 'Article').trim() || 'Article';
  const body = String(summary || '').trim();
  const link = String(url || '').trim();
  const text = body && body !== head ? `${head}\n\n${body}` : head;
  const withLink = link ? `${text}\n\n${link}` : text;
  if (graphemeLength(withLink) <= 300) return withLink;
  if (graphemeLength(text) <= 300) return text;
  const titled = link && graphemeLength(`${head}\n\n${link}`) <= 300 ? `${head}\n\n${link}` : head;
  if (graphemeLength(titled) <= 300) return titled;
  return `${[...head].slice(0, 299).join('').trimEnd()}…`;
}

async function shareArticlePost(article, cover) {
  const actor = me.profile?.handle || myDid();
  const url = articleClientUrl(actor, article.rkey);
  const title = String(article.title || '').trim();
  const summary = String(article.summary || '').trim() || markdownPlain(article.text || '').slice(0, 280);
  const description = summary || 'Read this article in LibreSky.';
  await api.createPost({
    text: fitArticlePost(title, description, url),
    link: api.externalEmbed({
      url,
      title: title || 'Article',
      description,
      ...(cover ? { thumb: cover } : {}),
    }),
  });
}

function replaceSlice(area, start, end, text, selStart, selEnd) {
  area.value = area.value.slice(0, start) + text + area.value.slice(end);
  const from = selStart ?? start + text.length;
  const to = selEnd ?? from;
  area.setSelectionRange(from, to);
  area.focus();
  area.dispatchEvent(new Event('input', { bubbles: true }));
}

function prefixLines(area, prefix) {
  const start = area.selectionStart ?? 0;
  const end = area.selectionEnd ?? start;
  const value = area.value;
  const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  const lineEnd = value.indexOf('\n', end);
  const blockEnd = lineEnd < 0 ? value.length : lineEnd;
  const rows = value.slice(lineStart, blockEnd).split('\n');
  const all = rows.length > 0 && rows.every((line) => line.startsWith(prefix));
  const next = rows.map((line) => (
    all ? line.slice(prefix.length) : (line.startsWith(prefix) ? line : `${prefix}${line}`)
  )).join('\n');
  const delta = next.length - (blockEnd - lineStart);
  replaceSlice(area, lineStart, blockEnd, next, start + (all ? -prefix.length : prefix.length), end + delta);
}

function applyMarkdown(area, kind) {
  if (!area) return;
  const start = area.selectionStart ?? 0;
  const end = area.selectionEnd ?? start;
  const selected = area.value.slice(start, end);
  if (kind === 'bold' || kind === 'italic' || kind === 'code' || kind === 'link') {
    if (kind === 'code' && selected.includes('\n')) {
      const text = `\`\`\`\n${selected}\n\`\`\``;
      replaceSlice(area, start, end, text, start + 4, start + 4 + selected.length);
      return;
    }
    const wrap = {
      bold: ['**', '**', 'bold'],
      italic: ['*', '*', 'italic'],
      code: ['`', '`', 'code'],
      link: ['[', '](https://)', 'link text'],
    }[kind];
    const inner = selected || wrap[2];
    const text = `${wrap[0]}${inner}${wrap[1]}`;
    const from = start + wrap[0].length;
    const urlAt = kind === 'link' ? from + inner.length + 2 : from;
    const sel = kind === 'link' ? urlAt : from;
    const selEnd = kind === 'link' ? urlAt + 'https://'.length : from + inner.length;
    replaceSlice(area, start, end, text, sel, selEnd);
    return;
  }
  if (kind === 'h2') {
    const lineStart = area.value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
    const prefix = '## ';
    if (area.value.slice(lineStart, lineStart + prefix.length) === prefix) {
      replaceSlice(area, lineStart, lineStart + prefix.length, '', Math.max(lineStart, start - prefix.length), Math.max(lineStart, end - prefix.length));
    } else {
      replaceSlice(area, lineStart, lineStart, prefix, start + prefix.length, end + prefix.length);
    }
    return;
  }
  prefixLines(area, kind === 'quote' ? '> ' : '- ');
}

async function openNewArticle() {
  if ($('article-edit')?.open) return;
  await showArticles();
  if (parseHash()[0] !== 'articles' || !signedIn()) return;
  openArticleEditor();
}

async function openArticleEditor(uri) {
  if (!signedIn()) return requireSignIn();
  const dialog = $('article-edit');
  if (!dialog) return;
  if (!uri && dialog.open && !dialog._uri) return;
  dialog._uri = '';
  dialog._createdAt = '';
  dialog._shareConfig = !uri;
  resetArticleCover(dialog, null, '');
  $('article-title').value = '';
  $('article-summary').value = '';
  $('article-text').value = '';
  const share = $('article-share');
  if (share) share.checked = uri ? false : articleShareOn();
  setArticleMode('write');
  $('article-heading').textContent = 'New article';
  const submit = dialog.querySelector('button[type="submit"]');
  if (submit) submit.textContent = 'Publish';
  if (uri) {
    const article = await api.readArticle(myDid(), String(uri).split('/').pop());
    if (!article) {
      toast('That article is gone.');
      return;
    }
    dialog._uri = article.uri;
    dialog._createdAt = article.createdAt;
    $('article-title').value = article.title;
    $('article-summary').value = article.summary || '';
    $('article-text').value = article.text;
    $('article-heading').textContent = 'Edit article';
    if (submit) submit.textContent = 'Save';
    resetArticleCover(dialog, article.cover, myDid());
  }
  if (!dialog.open) dialog.showModal();
  $('article-title')?.focus();
}

async function saveArticle(event) {
  event.preventDefault();
  const dialog = $('article-edit');
  const button = event.target.querySelector('button[type="submit"]');
  if (!$('article-text').value.trim()) {
    toast('Write the article.');
    setArticleMode('write');
    $('article-text')?.focus();
    return;
  }
  button.disabled = true;
  const editing = Boolean(dialog._uri);
  const share = Boolean($('article-share')?.checked);
  if (dialog._shareConfig) rememberArticleShare(share);
  try {
    let cover = dialog._clearCover ? null : dialog._cover;
    const file = $('article-cover')?.files?.[0];
    if (file) cover = await api.uploadBlob(await compress(file));
    const saved = await api.saveArticle({
      uri: dialog._uri || undefined,
      title: $('article-title').value,
      summary: $('article-summary').value,
      text: $('article-text').value,
      cover,
      createdAt: dialog._createdAt || undefined,
    });
    let note = editing ? 'Article saved' : 'Article published';
    if (share) {
      try {
        await shareArticlePost(saved, cover);
        note = editing ? 'Article saved and posted' : 'Article published and posted';
      } catch (error) {
        note = `Article saved. The post did not send. ${error.message}`;
      }
    }
    const actor = shownProfile?.handle || me.profile?.handle || myDid();
    const next = `#/profile/${encodeURIComponent(actor)}/article/${encodeURIComponent(saved.rkey)}`;
    dialog.close();
    toast(note);
    if (location.hash === next) route();
    else location.hash = next;
  } catch (error) {
    showError(error.message);
  } finally {
    button.disabled = false;
  }
}

async function removeArticle(uri) {
  if (!uri || !window.confirm('Delete this article?')) return;
  try {
    await api.deleteArticle(uri);
    toast('Article deleted');
    const actor = shownProfile?.handle || parseHash()[1] || myDid();
    const next = `#/profile/${encodeURIComponent(actor)}/articles`;
    if (location.hash === next) route();
    else location.hash = next;
  } catch (error) {
    showError(error.message);
  }
}

async function toggleHighlight(found, remove) {
  if (!signedIn()) return requireSignIn();
  if (!found?.post?.uri) return;
  try {
    if (remove) await api.removeHighlightPost(found.post.uri);
    else await api.addHighlight(found.post.uri, found.post.cid);
    if (!myHighlights) myHighlights = new Map();
    if (remove) myHighlights.delete(found.post.uri);
    else myHighlights.set(found.post.uri, '1');
    toast(remove ? 'Removed from Highlights' : 'Added to Highlights');
    const [page, , tab] = parseHash();
    if (page === 'profile' && tab !== 'post' && tab !== 'article' && (tab === 'highlights' || shownProfile?.did === myDid())) route();
  } catch (error) {
    showError(error.message);
  }
}

async function saveProfile(event) {
  event.preventDefault();
  const button = event.target.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    const links = collectSocialLinks();
    let avatarBlob = null;
    const file = $('profile-avatar').files?.[0];
    if (file) avatarBlob = await api.uploadBlob(await compress(file));
    const bannerFile = $('profile-banner').files?.[0];
    const changes = {
      displayName: $('profile-name').value.trim(),
      description: $('profile-bio').value.trim(),
      avatar: avatarBlob,
    };
    if (bannerFile) changes.banner = await api.uploadBlob(await compress(bannerFile));
    else if ($('profile-edit').dataset.clearBanner === '1') changes.banner = null;
    await api.updateProfile(changes);
    await api.writeSocialLinks(links);
    $('profile-edit').close();
    toast('Profile saved');
    await loadMe();
    route();
  } catch (error) {
    showError(error.message);
  } finally {
    button.disabled = false;
  }
}

async function submitReport(event) {
  event.preventDefault();
  const target = reportTarget;
  if (!target) return;
  const reasonType = $('report-reason').value;
  const reason = $('report-text').value.trim();
  const button = event.target.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    if (target.post) await api.reportPost(target.post.uri, target.post.cid, reasonType, reason);
    else await api.reportAccount(target.did, reasonType, reason);
    $('report').close();
    reportTarget = null;
    toast('Report sent');
  } catch (error) {
    showError(error.message);
  } finally {
    button.disabled = false;
  }
}

async function onMenu(event) {
  const id = event.target.closest?.('[data-menu]')?.dataset.menu;
  const found = $('menu')._post;
  closeMenu();
  if (!id) return;
  if (id.startsWith('media-filter:')) {
    const filter = id.slice('media-filter:'.length);
    const actor = profileTab.actor;
    if (!actor) return;
    const next = filter === 'images' || filter === 'videos'
      ? `#/profile/${encodeURIComponent(actor)}/media/${filter}`
      : `#/profile/${encodeURIComponent(actor)}/media`;
    rememberTabScroll();
    if ((location.hash || '#') === next) route({ keepScroll: tabScrollY });
    else location.hash = next;
    return;
  }
  if (id === 'go-communities') return void (location.hash = '#/communities');
  if (id === 'go-lists') return void (location.hash = '#/lists');
  if (id === 'go-feeds') return void (location.hash = '#/feeds');
  if (id === 'go-packs') return void (location.hash = '#/packs');
  if (id === 'go-bookmarks') return void (location.hash = '#/bookmarks');
  if (id === 'go-calls') return void (location.hash = '#/calls');
  if (id === 'go-downloads') return void (location.hash = '#/downloads');
  if (id === 'go-settings' || id === 'settings-go') return openSettingsForPage();
  if (id === 'go-about') return openAbout();
  if (id === 'go-privacy') return openLegal('privacy');
  if (id === 'go-terms') return openLegal('terms');
  if (id === 'edit-tabs') return openLaneEditor();
  if (id === 'edit-searches' || id === 'search-add-open') return openSearchEditor({ focusAdd: id === 'search-add-open' });
  if (id === 'search-save') return saveCurrentSearch();
  if (id === 'search-forget') return forgetCurrentSearch();
  if (id === 'home-settings') return openTune('home');
  if (id === 'feed-settings') return openTune('feed', homeActive()?.value || '');
  if (id === 'open-list') {
    const uri = homeActive()?.value || '';
    if (uri) location.hash = `#/list/${encodeURIComponent(uri)}`;
    return;
  }
  if (id === 'edit-profile') return openProfileEditor();
  if (id === 'go-live') return openLiveDialog();
  if (id === 'end-live') return endLive();
  if (id === 'social-links') return openProfileEditor();
  if (id === 'new-article') return openArticleEditor();
  if (id === 'edit-links') return openAttachPicker('profile');
  if (id === 'highlight' || id === 'unhighlight') return toggleHighlight(found, id === 'unhighlight');
  if (id === 'message-profile') {
    if (!signedIn()) return requireSignIn();
    try {
      const convo = await convoIdFor(shownProfile?.did || '');
      location.hash = `#/messages/${encodeURIComponent(convo)}`;
    } catch (error) { showError(error.message); }
    return;
  }
  if (id === 'profile-voice' || id === 'profile-video') {
    if (!signedIn()) return requireSignIn();
    if (!canCall()) {
      toast('Voice and video need a secure page. Open LibreSky over https, or on http://127.0.0.1.');
      return;
    }
    if (isSharing()) {
      toast('Unlock the direct session first.');
      return;
    }
    const peer = shownProfile?.did || '';
    try {
      const convoId = await convoIdFor(peer);
      if (!convoId || !peer) throw new Error('Could not open that conversation.');
      await startCall({ convoId, peerDid: peer, media: id === 'profile-video' ? 'video' : 'audio' });
    } catch (error) {
      showError(error?.message || 'The call could not start.');
    }
    return;
  }
  if (id === 'profile-posts') return togglePostNotes();
  if (id === 'profile-mute') {
    const profile = shownProfile;
    if (!profile?.did || !signedIn()) return requireSignIn();
    try {
      if (profile.viewer?.muted) await api.unmuteActor(profile.did);
      else await api.muteActor(profile.did);
      toast(profile.viewer?.muted ? 'Unmuted' : `Muted @${profile.handle || 'account'}`);
      route();
    } catch (error) { showError(error.message); }
    return;
  }
  if (id === 'profile-block') {
    const profile = shownProfile;
    if (!profile?.did || !signedIn()) return requireSignIn();
    const existing = profile.viewer?.blocking || '';
    try {
      if (existing) {
        await api.deleteRecord(existing);
        toast('Unblocked');
      } else {
        const handle = profile.handle ? `@${profile.handle}` : 'this account';
        if (!window.confirm(`Block ${handle}? You will not see each other’s posts.`)) return;
        await api.block(profile.did);
        toast('Blocked');
      }
      route();
    } catch (error) { showError(error.message); }
    return;
  }
  if (id === 'profile-report') return openReport({ did: shownProfile?.did });
  if (id === 'profile-copy' || id === 'profile-share') {
    const profile = shownProfile;
    if (!profile) return;
    if (id === 'profile-share') return shareProfile(profile);
    try {
      await navigator.clipboard.writeText(profileLink(profile));
      toast('Link copied');
    } catch (error) { showError(error.message); }
    return;
  }
  if (id === 'go-ai') return void (location.hash = '#/ai');
  if (id === 'go-article') {
    if (location.hash === '#/articles/new') {
      if (!$('article-edit')?.open) openNewArticle();
      return;
    }
    location.hash = '#/articles/new';
    return;
  }
  if (id === 'add-account') return addAccount();
  if (id.startsWith('switch-account:')) return switchAccount(id.slice('switch-account:'.length));
  if (id === 'signout-go') return signOut();
  if (!found) return;
  if (id === 'translate') return translatePost(found);
  if (id === 'show-original') return showOriginal(found);
  if (!['copy', 'copy-text', 'share', 'quote'].includes(id) && !signedIn()) return requireSignIn();
  if (id === 'quote') return openComposer({ quote: found.post });
  if (id === 'unbookmark') return toggleBookmark(found);
  if (id === 'send-chat') return openSendToChat(found);
  if (id === 'share') return sharePost(found);
  if (id === 'copy' || id === 'copy-text') {
    const value = id === 'copy' ? postLink(found) : (found.post.record?.text || '');
    try {
      await navigator.clipboard.writeText(value);
      toast(id === 'copy' ? 'Link copied' : 'Text copied');
    } catch (error) { showError(error.message); }
    return;
  }
  if (id === 'repost' || id === 'unrepost') return toggleRepost(found);
  if (id === 'edit-post') {
    if (!found.post?.record || !found.post?.uri) {
      toast('This post cannot be edited.');
      return;
    }
    return openComposer({ edit: found.post });
  }
  if (id === 'delete') return deletePost(found);
  if (id === 'report') return openReport(found);
  if (id === 'mute' || id === 'unmute') {
    try {
      if (id === 'mute') await api.muteActor(found.post.author.did);
      else await api.unmuteActor(found.post.author.did);
      toast(id === 'mute' ? `Muted @${found.post.author.handle}` : 'Unmuted');
    } catch (error) { showError(error.message); }
    return;
  }
  if (id === 'block') {
    const handle = found.post.author?.handle || 'this account';
    if (!window.confirm(`Block @${handle}? You will not see each other’s posts.`)) return;
    try {
      await api.block(found.post.author.did);
      found.article.remove();
      toast('Blocked');
    } catch (error) { showError(error.message); }
    return;
  }
  if (id === 'mute-thread') {
    try {
      await api.muteThread(threadRoot(found.post));
      toast('Thread muted');
    } catch (error) { showError(error.message); }
    return;
  }
  if (id === 'pin' || id === 'unpin') {
    try {
      const ref = id === 'pin' ? { uri: found.post.uri, cid: found.post.cid } : null;
      await api.updateProfile({ pinnedPost: ref });
      try { me.profile = await api.getProfile(myDid()); } catch { if (me.profile) me.profile.pinnedPost = ref; }
      toast(id === 'pin' ? 'Pinned to your profile' : 'Unpinned');
      if (parseHash()[0] === 'profile') route();
    } catch (error) { showError(error.message); }
  }
}

function paintViewer(uri, name, on, count) {
  articlesFor(uri).forEach((node) => paintViewerButton(node, name, on, count));
}

async function toggleLike(found) {
  if (!signedIn()) return requireSignIn();
  const article = found?.article;
  const uri = article?.dataset?.uri || found?.post?.uri || '';
  const cid = article?.dataset?.cid || found?.post?.cid || '';
  if (!uri) return;
  if (article && !ownAction(article, 'like')) return;
  const existing = article?.dataset?.like || '';
  const removing = Boolean(existing) && existing !== 'pending';
  if (!removing && !cid) {
    showError('This post is still loading.');
    return;
  }
  const previous = Number(article?.dataset?.likeCount || found?.post?.likeCount || 0);
  const nextCount = Math.max(0, previous + (removing ? -1 : 1));
  const optimistic = removing ? '' : 'pending';
  rememberViewer(uri, { like: optimistic, likeCount: nextCount });
  paintViewer(uri, 'like', optimistic, nextCount);
  try {
    let record = '';
    if (removing) await api.deleteRecord(existing);
    else {
      const made = await api.like(uri, cid);
      if (!made?.uri) throw new Error('The like did not save.');
      record = made.uri;
    }
    rememberViewer(uri, { like: record, likeCount: nextCount });
    paintViewer(uri, 'like', record, nextCount);
  } catch (error) {
    rememberViewer(uri, { like: existing, likeCount: previous });
    paintViewer(uri, 'like', existing, previous);
    showError(error.message);
  }
}

function compactCount(value) {
  const n = Number(value) || 0;
  if (n < 1) return '';
  if (n < 1000) return String(n);
  return `${(n / 1000).toFixed(n < 10000 ? 1 : 0).replace(/\.0$/, '')}K`;
}

async function toggleRepost(found) {
  if (!signedIn()) return requireSignIn();
  const article = found?.article;
  const uri = article?.dataset?.uri || found?.post?.uri || '';
  const cid = article?.dataset?.cid || found?.post?.cid || '';
  if (!uri) return;
  if (article && !ownAction(article, 'repost')) return;
  const existing = article?.dataset?.repost || '';
  const removing = Boolean(existing) && existing !== 'pending';
  if (!removing && !cid) {
    showError('This post is still loading.');
    return;
  }
  const previous = Number(article?.dataset?.repostCount || found?.post?.repostCount || 0);
  const nextCount = Math.max(0, previous + (removing ? -1 : 1));
  const optimistic = removing ? '' : 'pending';
  rememberViewer(uri, { repost: optimistic, repostCount: nextCount });
  paintViewer(uri, 'repost', optimistic, nextCount);
  try {
    let record = '';
    if (removing) await api.deleteRecord(existing);
    else {
      const made = await api.repost(uri, cid);
      if (!made?.uri) throw new Error('The repost did not save.');
      record = made.uri;
    }
    rememberViewer(uri, { repost: record, repostCount: nextCount });
    paintViewer(uri, 'repost', record, nextCount);
  } catch (error) {
    rememberViewer(uri, { repost: existing, repostCount: previous });
    paintViewer(uri, 'repost', existing, previous);
    showError(error.message);
  }
}

async function toggleBlock(button) {
  if (!button) return;
  if (!signedIn()) return requireSignIn();
  const did = button.dataset.did;
  const existing = button.dataset.blocking;
  try {
    if (existing) {
      await api.deleteRecord(existing);
      button.dataset.blocking = '';
      button.classList.remove('danger');
      button.classList.add('text-btn');
      button.textContent = 'Block';
      toast('Unblocked');
      route();
    } else {
      const handle = button.closest('.profile')?.querySelector('.handle')?.textContent || 'this account';
      if (!window.confirm(`Block ${handle}? You will not see each other’s posts.`)) return;
      button.dataset.blocking = (await api.block(did)).uri;
      button.classList.add('danger');
      button.classList.remove('text-btn');
      button.textContent = 'Blocked';
      toast('Blocked');
      route();
    }
  } catch (error) { showError(error.message); }
}

async function toggleBookmark(found) {
  if (!signedIn()) return requireSignIn();
  const article = found?.article;
  const uri = article?.dataset?.uri || found?.post?.uri || '';
  const cid = article?.dataset?.cid || found?.post?.cid || '';
  if (!uri) return;
  const on = article?.dataset?.bookmarked === '1';
  if (!on && !cid) {
    showError('This post is still loading.');
    return;
  }
  rememberViewer(uri, { bookmarked: !on });
  paintViewer(uri, 'bookmark', on ? '' : '1');
  try {
    if (on) await api.removeBookmark(uri);
    else await api.bookmark(uri, cid);
    rememberViewer(uri, { bookmarked: !on });
    if (on && parseHash()[0] === 'bookmarks') {
      article?.remove();
      if (!$('view').querySelector('.post')) {
        $('view').insertAdjacentHTML('beforeend', emptyHtml('No bookmarks', 'Tap the bookmark on a post to save it here.'));
      }
      toast('Bookmark removed');
      return;
    }
    paintViewer(uri, 'bookmark', on ? '' : '1');
    toast(on ? 'Bookmark removed' : 'Bookmarked');
  } catch (error) {
    rememberViewer(uri, { bookmarked: on });
    paintViewer(uri, 'bookmark', on ? '1' : '');
    showError(error.message);
  }
}

let sendChatPost = null;

function sendChatPeople(query) {
  const needle = String(query || '').trim().replace(/^@/, '').toLowerCase();
  const mine = myDid();
  const rows = [];
  const seen = new Set();
  convoById.forEach((convo) => {
    if (!convo?.id || convoIsRequest(convo) || seen.has(convo.id)) return;
    const other = (convo.members || []).find((member) => member?.did && member.did !== mine);
    if (!other?.did) return;
    const name = other.displayName || other.handle || '';
    const handle = String(other.handle || '').replace(/^@/, '');
    if (needle && !name.toLowerCase().includes(needle) && !handle.toLowerCase().includes(needle)) return;
    seen.add(convo.id);
    rows.push({ convo, other, name: name || handle || 'Chat', handle });
  });
  rows.sort((a, b) => a.name.localeCompare(b.name));
  return rows;
}

function paintSendChatList() {
  const list = $('send-chat-list');
  if (!list) return;
  const query = $('send-chat-find')?.value || '';
  const people = sendChatPeople(query);
  const handle = String(query || '').trim().replace(/^@/, '');
  const extra = handle && !people.some((row) => row.handle.toLowerCase() === handle.toLowerCase())
    ? `<button type="button" class="person send-chat-row" data-act="send-chat-handle" data-handle="${escapeHtml(handle)}">${avatar('', handle)}<span class="person-link"><strong>@${escapeHtml(handle)}</strong><span class="handle">Send to this handle</span></span></button>`
    : '';
  const rows = people.map((row) => {
    const who = whoHtml({ displayName: row.name, handle: row.handle, did: row.other.did, verification: row.other.verification }, { live: true, plain: true });
    const extra = row.handle ? '' : '<span class="handle">Chat</span>';
    return `<button type="button" class="person send-chat-row" data-act="send-chat-to" data-convo="${escapeHtml(row.convo.id)}">${avatar(row.other.avatar, row.name)}<span class="person-link">${who}${extra}</span></button>`;
  }).join('');
  list.innerHTML = extra + rows || '<p class="dim">No chats yet. Enter a handle above.</p>';
  showPresence(list);
}

async function openSendToChat(found) {
  if (!signedIn()) return requireSignIn();
  sendChatPost = found;
  const dialog = $('send-chat');
  const list = $('send-chat-list');
  const find = $('send-chat-find');
  if (find) find.value = '';
  if (list) list.innerHTML = '<p class="dim">Loading chats…</p>';
  if (dialog && !dialog.open) dialog.showModal();
  find?.focus();
  try {
    await loadConvoPages();
    if (sendChatPost !== found) return;
    paintSendChatList();
  } catch (error) {
    if (list && sendChatPost === found) {
      list.innerHTML = `<p class="dim">${escapeHtml(error.message || 'Could not load chats.')}</p>`;
    }
  }
}

async function deliverPostToChat(convoId, found) {
  if (!convoId || !found?.post) return;
  const url = postLink(found);
  const embed = {
    $type: 'app.bsky.embed.record',
    record: { uri: found.post.uri, cid: found.post.cid },
  };
  try {
    try {
      await api.sendMessage(convoId, { text: '', embed });
    } catch {
      await api.sendMessage(convoId, { text: url, embed });
    }
    $('send-chat')?.close();
    sendChatPost = null;
    toast('Sent in chat');
    location.hash = `#/messages/${encodeURIComponent(convoId)}`;
  } catch (error) { showError(error.message); }
}

async function sendPostToChatHandle(handle) {
  const found = sendChatPost;
  if (!found) return;
  const who = String(handle || '').trim().replace(/^@/, '');
  if (!who) {
    toast('Enter a handle.');
    $('send-chat-find')?.focus();
    return;
  }
  try {
    const did = await api.resolveHandle(who);
    const id = await convoIdFor(did);
    await deliverPostToChat(id, found);
  } catch (error) { showError(error.message); }
}

async function toggleFollow(button) {
  if (!button) return;
  if (!signedIn()) return requireSignIn();
  const did = button.dataset.did;
  const existing = button.dataset.following;
  try {
    if (existing) {
      await api.deleteRecord(existing);
      syncFollow(did, '');
      holdFollowTargets(myDid(), [did]);
      const row = followCleanup.people.find((person) => person.did === did);
      if (row) {
        writeFollowUndo(followCleanup.did || myDid(), [undoPerson(row), ...followCleanup.undo.filter((person) => person.did !== did)]);
        followCleanup.people = followCleanup.people.filter((person) => person.did !== did);
        followCleanup.selected.delete(did);
        if ($('cleanup-list')) paintFollowCleanup();
      }
    } else {
      syncFollow(did, (await api.follow(did)).uri);
      dropFollowHold(myDid(), did);
      if ($('followback-status')) paintFollowBack();
    }
  } catch (error) { showError(error.message); }
}

async function deletePost(found) {
  if (!window.confirm('Delete this post?')) return;
  try {
    await api.deleteRecord(found.post.uri);
    found.article.remove();
    toast('Deleted');
  } catch (error) { showError(error.message); }
}

async function convoIdFor(peerDid) {
  if (!peerDid) throw new Error('Could not open that conversation.');
  const data = await api.convoForMember(peerDid);
  const id = data.convo?.id;
  if (!id) throw new Error('Could not open that conversation.');
  return id;
}

function groupError(error) {
  const text = String(error?.message || error?.data?.error || '');
  if (/NewAccountCannotCreateGroup/i.test(text)) return 'This account is too new to create a group.';
  if (/UserForbidsGroups/i.test(text)) return 'That account does not accept group invites.';
  if (/MemberLimitReached/i.test(text)) return 'This group is full.';
  if (/InsufficientRole/i.test(text)) return 'You do not have permission to do that.';
  if (/FollowRequired/i.test(text)) return 'Follow the owner before you join.';
  if (/LinkDisabled|InvalidCode|NoJoinLink/i.test(text)) return 'This join link is off.';
  if (/UserKicked/i.test(text)) return 'You cannot rejoin this group.';
  if (/ConvoLocked/i.test(text)) return 'This group is locked.';
  if (/NotFollowedBySender|Blocked/i.test(text)) return 'One of those accounts cannot be added.';
  return text || 'That did not work.';
}

function openGroupForm({ mode, convoId = '', title, save, name = '', people = true, body = '' }) {
  const dialog = $('group');
  if (!dialog) return;
  dialog.dataset.mode = mode;
  dialog.dataset.convo = convoId;
  $('group-heading').textContent = title;
  const submit = $('group-save');
  submit.textContent = save;
  submit.hidden = mode === 'members' || mode === 'requests' || mode === 'link';
  const nameLabel = $('group-name-label');
  const peopleLabel = $('group-people-label');
  nameLabel.hidden = mode !== 'create' && mode !== 'rename';
  peopleLabel.hidden = !people;
  $('group-name').value = name;
  $('group-people').value = '';
  $('group-body').innerHTML = body;
  if (!dialog.open) dialog.showModal();
  if (!nameLabel.hidden) $('group-name').focus();
  else if (!peopleLabel.hidden) $('group-people').focus();
}

async function didsFromHandles(text) {
  const lines = String(text || '').split(/[\s,]+/).map((part) => part.trim().replace(/^@+/, '')).filter(Boolean);
  const dids = [];
  for (const handle of lines) {
    if (handle.startsWith('did:')) dids.push(handle);
    else dids.push(await api.resolveHandle(handle));
  }
  return [...new Set(dids)].filter((did) => did && did !== myDid());
}

async function saveGroup(event) {
  event.preventDefault();
  const dialog = $('group');
  const mode = dialog?.dataset.mode || '';
  const convoId = dialog?.dataset.convo || '';
  if (mode === 'members' || mode === 'requests' || mode === 'link') return;
  const button = $('group-save');
  if (button) button.disabled = true;
  try {
    if (mode === 'create' || mode === 'rename') {
      const name = $('group-name').value.trim();
      if (!name) throw new Error('Name the group.');
      if (mode === 'rename') {
        await api.editGroup(convoId, name);
        dialog.close();
        toast('Group renamed');
        route();
        return;
      }
      const members = await didsFromHandles($('group-people').value);
      if (!members.length) throw new Error('Add at least one handle.');
      const data = await api.createGroup({ name, members });
      dialog.close();
      const id = data?.convo?.id;
      if (id) location.hash = `#/messages/${encodeURIComponent(id)}`;
      else location.hash = '#/messages';
      return;
    }
    if (mode === 'add') {
      const members = await didsFromHandles($('group-people').value);
      if (!members.length) throw new Error('Add at least one handle.');
      await api.addGroupMembers(convoId, members);
      dialog.close();
      toast('Invites sent. They accept the group from Message requests.');
      route();
    }
  } catch (error) {
    showError(groupError(error));
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

async function openGroupMembers(convoId) {
  try {
    const data = await api.getConvoMembers(convoId);
    const mine = myDid();
    const owner = (data.members || []).some((member) => member.did === mine && memberRole(member) === 'owner') || groupOwner({ members: data.members }, openChatGroup?.info);
    const rows = (data.members || []).map((member) => {
      const name = member.displayName || member.handle || 'Account';
      const handle = member.handle ? `@${member.handle}` : '';
      const role = memberRole(member) === 'owner' ? 'Owner' : 'Member';
      const remove = owner && member.did !== mine
        ? `<button type="button" class="danger mini" data-act="group-remove" data-did="${escapeHtml(member.did)}" data-convo="${escapeHtml(convoId)}">Remove</button>`
        : '';
      return `<div class="person">${avatar(member.avatar, name)}<span class="person-link"><strong>${escapeHtml(name)}</strong><span class="handle">${escapeHtml(handle)} · ${role}</span></span><span class="row-actions">${remove}</span></div>`;
    }).join('');
    openGroupForm({
      mode: 'members',
      convoId,
      title: 'Members',
      save: 'Close',
      people: false,
      body: rows || '<p class="dim">No members loaded.</p>',
    });
  } catch (error) {
    showError(groupError(error));
  }
}

async function openGroupRequests(convoId) {
  try {
    const data = await api.listJoinRequests(convoId);
    const rows = (data.requests || []).map((item) => {
      const person = item.requestedBy || {};
      const name = person.displayName || person.handle || 'Account';
      const handle = person.handle ? `@${person.handle}` : '';
      return `<div class="person">${avatar(person.avatar, name)}<span class="person-link"><strong>${escapeHtml(name)}</strong><span class="handle">${escapeHtml(handle)}</span></span><span class="row-actions"><button type="button" class="primary mini" data-act="group-approve" data-did="${escapeHtml(person.did || '')}" data-convo="${escapeHtml(convoId)}">Approve</button><button type="button" class="danger mini" data-act="group-reject" data-did="${escapeHtml(person.did || '')}" data-convo="${escapeHtml(convoId)}">Reject</button></span></div>`;
    }).join('');
    openGroupForm({
      mode: 'requests',
      convoId,
      title: 'Requests',
      save: 'Close',
      people: false,
      body: rows || '<p class="dim">No one is waiting to join.</p>',
    });
  } catch (error) {
    showError(groupError(error));
  }
}

function joinLinksHtml(code) {
  const here = `${location.origin}${location.pathname}#/join/${encodeURIComponent(code)}`;
  const there = `https://bsky.app/messages/join/${encodeURIComponent(code)}`;
  const row = (label, url) => `<p class="join-url"><span>${escapeHtml(label)}</span><a href="${escapeHtml(url)}">${escapeHtml(url)}</a><button type="button" class="text-btn mini" data-act="copy-join" data-url="${escapeHtml(url)}">Copy</button></p>`;
  return `${row('LibreSky', here)}${row('Bluesky', there)}`;
}

async function openGroupLink(convoId) {
  try {
    const wrap = await api.getConvoView(convoId);
    const info = groupInfo(wrap?.convo);
    const link = info?.joinLink;
    if (link?.code && link.enabledStatus !== 'disabled') {
      openGroupForm({
        mode: 'link',
        convoId,
        title: 'Join link',
        save: 'Close',
        people: false,
        body: `${joinLinksHtml(link.code)}<p><button type="button" class="danger" data-act="group-off" data-convo="${escapeHtml(convoId)}">Turn link off</button></p>`,
      });
      return;
    }
    if (link?.code && link.enabledStatus === 'disabled') {
      openGroupForm({
        mode: 'link',
        convoId,
        title: 'Join link',
        save: 'Close',
        people: false,
        body: `<p class="dim">The join link is off.</p><p><button type="button" class="primary small" data-act="group-make" data-convo="${escapeHtml(convoId)}" data-enable="1">Turn link on</button></p>`,
      });
      return;
    }
    openGroupForm({
      mode: 'link',
      convoId,
      title: 'Join link',
      save: 'Close',
      people: false,
      body: `<label class="check"><input type="checkbox" id="group-approve"> Ask before someone joins</label><p><button type="button" class="primary small" data-act="group-make" data-convo="${escapeHtml(convoId)}">Create link</button></p>`,
    });
  } catch (error) {
    showError(groupError(error));
  }
}

async function onGroupButton(act, button) {
  const convoId = button?.dataset.convo || $('group')?.dataset.convo || '';
  const did = button?.dataset.did || '';
  try {
    if (act === 'copy-join') {
      const url = button?.dataset.url || '';
      await navigator.clipboard.writeText(url);
      toast('Link copied');
      return;
    }
    if (act === 'group-remove') {
      if (!did || !window.confirm('Remove this person from the group?')) return;
      await api.removeGroupMembers(convoId, [did]);
      button.closest('.person')?.remove();
      toast('Removed');
      return;
    }
    if (act === 'group-approve') {
      await api.approveJoinRequest(convoId, did);
      button.closest('.person')?.remove();
      toast('Approved');
      return;
    }
    if (act === 'group-reject') {
      await api.rejectJoinRequest(convoId, did);
      button.closest('.person')?.remove();
      toast('Rejected');
      return;
    }
    if (act === 'group-off') {
      await api.disableJoinLink(convoId);
      toast('Join link off');
      $('group')?.close();
      return;
    }
    if (act === 'group-make') {
      if (button?.dataset.enable === '1') await api.enableJoinLink(convoId);
      else {
        const requireApproval = Boolean($('group-approve')?.checked);
        await api.createJoinLink(convoId, { requireApproval, joinRule: 'anyone' });
      }
      toast('Join link on');
      await openGroupLink(convoId);
    }
  } catch (error) {
    showError(groupError(error));
  }
}

async function showJoin(code) {
  const token = ++generation;
  setChrome({ title: 'Join group', nav: 'messages', back: true });
  if (!signedIn()) {
    $('view').innerHTML = emptyHtml('Join a group', 'Sign in to join this group.', '<button type="button" class="primary" data-act="signin">Sign in</button>');
    return;
  }
  showSkeletons();
  try {
    const data = await api.getJoinLinkPreviews([code]);
    if (token !== generation) return;
    const item = data?.joinLinkPreviews?.[0] || {};
    const type = String(item.$type || '');
    if (type.includes('invalid') || (!item.name && !item.convoId)) {
      $('view').innerHTML = emptyHtml('Join link unavailable', 'This link is off, or it does not match a group.');
      return;
    }
    if (type.includes('disabled')) {
      $('view').innerHTML = emptyHtml('Join link off', 'The owner turned this link off.');
      return;
    }
    if (item.convo?.id) {
      location.hash = `#/messages/${encodeURIComponent(item.convo.id)}`;
      return;
    }
    const owner = item.owner || {};
    const who = owner.displayName || (owner.handle ? `@${owner.handle}` : 'the owner');
    const count = Number(item.memberCount) || 0;
    const label = item.viewer?.requestedAt ? 'Requested' : (item.requireApproval ? 'Ask to join' : 'Join');
    $('view').innerHTML = `<div class="empty"><h2>${escapeHtml(item.name || 'Group')}</h2><p>${escapeHtml(`${who} · ${count} ${count === 1 ? 'person' : 'people'}`)}</p>${item.viewer?.requestedAt ? '<p>You already asked to join.</p>' : `<button type="button" class="primary" data-act="join-group" data-code="${escapeHtml(code)}">${label}</button>`}</div>`;
  } catch (error) {
    if (!cancelled(token, error)) $('view').innerHTML = emptyHtml('Could not open that link', groupError(error));
  }
}

async function loadLiveHosts() {
  try {
    const data = await api.getLiveNowConfig();
    const mine = myDid();
    const extra = [];
    (data?.liveNow || []).forEach((row) => {
      if (row?.did !== mine) return;
      (row.domains || []).forEach((domain) => extra.push(domain));
    });
    liveExtraHosts = extra;
  } catch {
    liveExtraHosts = [];
  }
}

function openLiveDialog() {
  if (!signedIn()) return requireSignIn();
  const dialog = $('live');
  if (!dialog) return;
  $('live-url').value = '';
  if ($('live-duration')) $('live-duration').value = '60';
  const known = 'Twitch, YouTube, Streamplace, Bluecast, Substack, or beehiiv.';
  $('live-hosts').textContent = known;
  if (!dialog.open) dialog.showModal();
  $('live-url').focus();
  loadLiveHosts().then(() => {
    if (!$('live')?.open) return;
    if (liveExtraHosts.length) $('live-hosts').textContent = `${known} This account can also use ${liveExtraHosts.join(', ')}.`;
  });
}

async function saveLive(event) {
  event.preventDefault();
  const button = $('live-save');
  const uri = $('live-url').value.trim();
  const durationMinutes = Number($('live-duration')?.value) || 60;
  if (!liveUriAllowed(uri, liveExtraHosts)) {
    showError('Use a Twitch, YouTube, Streamplace, Bluecast, Substack, or beehiiv link.');
    return;
  }
  if (button) button.disabled = true;
  try {
    await api.writeLiveStatus({ uri, durationMinutes });
    $('live')?.close();
    toast('You are live');
    route();
  } catch (error) {
    showError(error.message || 'Could not go live.');
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

async function endLive() {
  try {
    await api.clearLiveStatus();
    toast('Live badge removed');
    route();
  } catch (error) {
    const missing = error?.status === 404 || /RecordNotFound|not found/i.test(String(error?.message || ''));
    if (missing) {
      toast('Live badge removed');
      route();
      return;
    }
    showError(error.message || 'Could not end the live badge.');
  }
}

function openLivePlayer(uri, button) {
  const player = streamPlayer(uri, location.hostname || 'localhost');
  if (!player || player.kind === 'link') {
    const href = player?.href || uri;
    if (href) window.open(href, '_blank', 'noopener');
    return;
  }
  const card = button?.closest?.('.live-card');
  if (!card) {
    window.open(player.href, '_blank', 'noopener');
    return;
  }
  if (player.kind === 'frame') {
    card.innerHTML = `<iframe class="live-frame" src="${escapeHtml(player.frame)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="Live stream"></iframe>`;
    return;
  }
  const node = document.createElement('button');
  node.type = 'button';
  node.className = 'video';
  node.dataset.act = 'video';
  node.dataset.playlist = player.href;
  card.replaceWith(node);
  playVideo(node);
}

async function newChat() {
  const input = $('new-chat-handle');
  const handle = (input?.value || '').trim().replace(/^@+/, '');
  hideSuggest();
  if (!handle) {
    toast('Enter a handle.');
    input?.focus();
    return;
  }
  if (!signedIn()) return requireSignIn();
  const button = input?.form?.querySelector('button[type="submit"]');
  if (button) button.disabled = true;
  if (input) input.disabled = true;
  try {
    const did = await api.resolveHandle(handle);
    const id = await convoIdFor(did);
    location.hash = `#/messages/${encodeURIComponent(id)}`;
  } catch (error) {
    showError(error.message || 'Could not open that chat.');
    if (button?.isConnected) button.disabled = false;
    if (input?.isConnected) {
      input.disabled = false;
      input.focus();
    }
  }
}

let lightbox = { images: [], index: 0 };

function openLightbox(images, index) {
  lightbox = { images, index };
  paintLightbox();
  if (!$('lightbox').open) $('lightbox').showModal();
}

function paintLightbox() {
  const image = lightbox.images[lightbox.index];
  if (!image) return;
  $('lightbox-img').src = image.src;
  $('lightbox-img').alt = image.alt || '';
  $('lightbox-alt').hidden = !image.alt;
  $('lightbox-alt').textContent = image.alt || '';
}

// Bluesky video is MPEG-TS HLS (H.264 + AAC). Chrome answers "maybe" for
// application/vnd.apple.mpegurl and then leaves the controls at 0:00.
// hls.js plays that playlist. Native HLS is only the fallback.
function canPlayBskyVideoCodecs() {
  const mediaSource = globalThis.ManagedMediaSource || globalThis.MediaSource || globalThis.WebKitMediaSource;
  if (!mediaSource || typeof mediaSource.isTypeSupported !== 'function') return false;
  return mediaSource.isTypeSupported('video/mp4; codecs="avc1.42E01E"')
    && mediaSource.isTypeSupported('audio/mp4; codecs="mp4a.40.2"');
}

let activeHls = null;

function stopVideo() {
  activeHls?.destroy();
  activeHls = null;
}

function mountVideo(node) {
  const player = document.createElement('div');
  player.className = 'video playing';
  if (node.style.cssText) player.style.cssText = node.style.cssText;
  const video = document.createElement('video');
  video.controls = true;
  video.playsInline = true;
  video.preload = 'metadata';
  const poster = node.querySelector('img')?.getAttribute('src') || '';
  if (poster) video.poster = poster;
  const alt = node.dataset.alt || '';
  if (alt) video.setAttribute('aria-label', alt);
  player.append(video);
  node.replaceWith(player);
  return { player, video };
}

function failVideo(player) {
  stopVideo();
  player.replaceChildren();
  player.textContent = 'This browser could not play the video.';
}

function playNativeVideo(player, video, playlist) {
  // Native HLS is for players with no Media Source, such as iOS Safari.
  // Where Media Source exists, Chrome's native HLS reports 0:00 for these playlists.
  if (canPlayBskyVideoCodecs() || !video.canPlayType('application/vnd.apple.mpegurl')) {
    failVideo(player);
    return;
  }
  video.src = playlist;
  video.play().catch(() => {});
}

async function playVideo(node) {
  if (!node || node.dataset.playing || node.classList.contains('playing')) return;
  const playlist = node.dataset.playlist;
  if (!playlist) return;
  node.dataset.playing = '1';
  stopVideo();
  const { player, video } = mountVideo(node);
  if (canPlayBskyVideoCodecs()) {
    try {
      const mod = await import('https://cdn.jsdelivr.net/npm/hls.js@1.6.13/+esm');
      const Hls = mod.default;
      if (!player.isConnected) return;
      if (Hls?.isSupported()) {
        const hls = new Hls({ maxMaxBufferLength: 30 });
        activeHls = hls;
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          video.play().catch(() => {});
        });
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (!data?.fatal || activeHls !== hls) return;
          hls.destroy();
          if (activeHls === hls) activeHls = null;
          failVideo(player);
        });
        hls.attachMedia(video);
        hls.loadSource(playlist);
        return;
      }
    } catch {
      /* fall through */
    }
  }
  if (!player.isConnected) return;
  playNativeVideo(player, video, playlist);
}

const gifPlays = new Set();

function releaseGifPlays() {
  for (const entry of gifPlays) {
    if (entry.player?.isConnected) continue;
    entry.hls?.destroy();
    gifPlays.delete(entry);
  }
}

function mountGif(node) {
  const player = document.createElement('div');
  player.className = 'video playing is-gif';
  if (node.style.cssText) player.style.cssText = node.style.cssText;
  const video = document.createElement('video');
  video.muted = true;
  video.defaultMuted = true;
  video.loop = true;
  video.autoplay = true;
  video.playsInline = true;
  video.controls = false;
  video.preload = 'auto';
  const poster = node.querySelector('img')?.getAttribute('src') || '';
  if (poster) video.poster = poster;
  video.setAttribute('aria-label', node.dataset.alt || 'GIF');
  const badge = document.createElement('span');
  badge.className = 'note-badge';
  badge.textContent = 'GIF';
  player.append(video, badge);
  node.replaceWith(player);
  return { player, video };
}

async function playGif(node) {
  if (!node || node.classList.contains('playing')) return;
  const playlist = node.dataset.playlist;
  if (!playlist) return;
  node.classList.add('playing');
  const { player, video } = mountGif(node);
  const entry = { player, video, hls: null };
  gifPlays.add(entry);
  const replay = () => {
    try { video.currentTime = 0; } catch { /* the stream restarts from the playlist */ }
    entry.hls?.startLoad(0);
    video.play().catch(() => {});
  };
  video.addEventListener('ended', replay);
  if (canPlayBskyVideoCodecs()) {
    try {
      const mod = await import('https://cdn.jsdelivr.net/npm/hls.js@1.6.13/+esm');
      const Hls = mod.default;
      if (!player.isConnected) return;
      if (Hls?.isSupported()) {
        const hls = new Hls({ maxMaxBufferLength: 12 });
        entry.hls = hls;
        hls.on(Hls.Events.MANIFEST_PARSED, () => { video.play().catch(() => {}); });
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (!data?.fatal || entry.hls !== hls) return;
          hls.destroy();
          entry.hls = null;
        });
        hls.attachMedia(video);
        hls.loadSource(playlist);
        return;
      }
    } catch {
      /* a browser without the player keeps the still */
    }
  }
  if (!player.isConnected) return;
  if (!canPlayBskyVideoCodecs() && video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = playlist;
    video.play().catch(() => {});
  }
}

function scanGifPlayers() {
  const root = $('view');
  if (!root) return;
  releaseGifPlays();
  root.querySelectorAll('.video.is-gif:not(.playing)').forEach((node) => { playGif(node); });
  if (document.visibilityState === 'hidden') return;
  root.querySelectorAll('video.gif-live, .video.is-gif video').forEach((video) => {
    if (video.paused) video.play().catch(() => {});
  });
}

function watchGifPlayers() {
  if (watchGifPlayers.on) return;
  const root = $('view');
  if (!root) return;
  watchGifPlayers.on = true;
  new MutationObserver(() => scanGifPlayers()).observe(root, { childList: true, subtree: true });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') scanGifPlayers();
  });
}

async function startOAuth(event) {
  event?.preventDefault();
  const error = $('login-error');
  error.hidden = true;
  if (!client) {
    error.hidden = false;
    error.textContent = oauthReady || 'Sign in with Bluesky is unavailable here. Use an app password.';
    $('app-password-box').hidden = false;
    return;
  }
  const typed = $('login-handle').value.trim().replace(/^@/, '');
  if (typed && !typed.startsWith('http')) setLastHandle(typed);
  const button = $('login-oauth');
  button.disabled = true;
  button.textContent = 'Opening Bluesky…';
  try {
    rememberCurrent();
    await client.signInRedirect(typed || 'https://bsky.social');
  } catch (err) {
    error.hidden = false;
    error.textContent = err.message || 'Bluesky did not open the login page.';
    button.disabled = false;
    button.textContent = 'Sign in';
  }
}

async function startSignup() {
  const error = $('login-error');
  error.hidden = true;
  if (!client) {
    error.hidden = false;
    error.textContent = 'Open Bluesky to create an account, then come back and sign in.';
    window.open('https://bsky.app', '_blank', 'noopener');
    return;
  }
  const button = $('login-signup');
  button.disabled = true;
  button.textContent = 'Opening Bluesky…';
  try {
    rememberCurrent();
    // No handle is sent, so Bluesky’s page can offer account creation.
    await client.signInRedirect('https://bsky.social');
  } catch (err) {
    error.hidden = false;
    error.textContent = err.message || 'Bluesky did not open the signup page.';
    button.disabled = false;
    button.textContent = 'Create an account';
  }
}

async function startPassword() {
  const error = $('login-error');
  const identifier = $('login-handle').value.trim();
  const password = $('login-password').value;
  error.hidden = true;
  if (!identifier || !password) {
    error.hidden = false;
    error.textContent = 'Enter your handle and app password.';
    return;
  }
  const button = $('login-password-btn');
  button.disabled = true;
  const leaving = myDid();
  const previousOauth = getOauth();
  const previousPassword = getPassword();
  rememberCurrent();
  setOauth(null);
  try {
    await api.loginWithPassword(identifier, password);
    setOauth(null);
    setActiveDid(getPassword()?.did || '');
    $('login-password').value = '';
    closeGate();
    await loadMe();
    resetViewer();
    if (leaving && leaving !== myDid()) await reportClosed(leaving);
    reportOpen();
    if (!location.hash || location.hash === '#' || location.hash === '#/') location.hash = '#/';
    route();
    toast(`Signed in as @${getPassword().handle}`);
  } catch (err) {
    setOauth(previousOauth);
    if (previousPassword && getPassword()?.did !== previousPassword.did) setPassword(previousPassword);
    else if (!getPassword() && previousPassword) setPassword(previousPassword);
    error.hidden = false;
    error.textContent = err.message;
  } finally {
    button.disabled = false;
  }
}

async function useAccount(entry) {
  if (!entry?.did) throw new Error('That account is not saved on this browser.');
  resetViewer();
  if (entry.kind === 'password') {
    setOauth(null);
    const session = getPasswordBook(entry.did) || entry.session;
    if (!session?.accessJwt) throw new Error('That sign-in expired. Add the account again.');
    setPassword(session);
    const ok = await api.ensurePasswordSession();
    if (!ok) {
      setPassword(null);
      throw new Error('That sign-in expired. Add the account again.');
    }
  } else {
    if (!client) throw new Error('Sign in with Bluesky is unavailable in this browser.');
    const session = await client.restore(entry.did);
    setPassword(null);
    setOauth(session);
  }
  setActiveDid(entry.did);
  await loadMe();
  reportOpen();
}

async function switchAccount(did) {
  if (!did || did === myDid()) {
    if (parseHash()[0] !== 'settings') location.hash = '#/';
    return;
  }
  const leaving = myDid();
  switchLock += 1;
  rememberCurrent();
  const previous = listAccounts().find((item) => item.did === leaving);
  const entry = listAccounts().find((item) => item.did === did);
  if (!entry) {
    switchLock -= 1;
    toast('That account is not saved on this browser.');
    return;
  }
  try {
    if (leaving && leaving !== did) await reportClosed(leaving);
    await useAccount(entry);
    closeGate();
    location.hash = '#/';
    route();
    toast(`Signed in as @${me.profile?.handle || entry.handle || 'account'}`);
  } catch (error) {
    if (previous && previous.did !== did) {
      try { await useAccount(previous); } catch { /* the previous session stays saved */ }
    }
    if (sessionLost(error?.message)) {
      await recoverLostSession(entry);
      return;
    }
    showError(error.message || 'Could not switch accounts.');
  } finally {
    switchLock -= 1;
  }
}

function addAccount() {
  rememberCurrent();
  const error = $('login-error');
  if (error) error.hidden = true;
  const dialog = $('login');
  if (dialog && !dialog.open) {
    paintLoginDownloads();
    dialog.hidden = false;
    dialog.showModal();
  }
  $('login-handle')?.focus();
}

async function removeAccount(did) {
  if (!did) return;
  if (did === myDid()) return signOut();
  const entry = listAccounts().find((item) => item.did === did);
  if (!entry) return;
  const name = entry.handle ? `@${entry.handle}` : 'this account';
  if (!window.confirm(`Remove ${name} from this browser?`)) return;
  await api.clearAppPassAdmin(did);
  if (entry.kind === 'oauth') await revokeOauth(did);
  if (entry.kind === 'password') await api.deletePasswordSession(getPasswordBook(did) || entry.session);
  forgetAccount(did);
  toast('Account removed');
  if (parseHash()[0] === 'settings') showSettings();
}

async function signOut() {
  const did = myDid();
  if (did) {
    reportClosed(did);
    resetViewer();
    try {
      await Promise.race([
        api.writePresence('away'),
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ]);
    } catch {
      /* sign out still continues */
    }
  }
  presenceWrote = null;
  presenceDid = '';
  const oauthSub = getOauth()?.sub;
  const password = getPassword();
  if (password?.did === did) {
    try { await api.logoutPassword(); } catch { setPassword(null); }
  }
  if (oauthSub && oauthSub === did) {
    setOauth(null);
    await revokeOauth(oauthSub);
  }
  await api.clearAppPassAdmin(did);
  forgetAccount(did);
  me.profile = null;
  const next = listAccounts()[0];
  if (next) {
    try {
      await useAccount(next);
      closeGate();
      location.hash = '#/';
      route();
      toast(`Switched to @${me.profile?.handle || next.handle || 'another account'}`);
      return;
    } catch {
      /* no saved session could be restored */
    }
  }
  setOauth(null);
  setPassword(null);
  updateAccount();
  loadRail();
  $('view').innerHTML = '';
  location.hash = '#/';
  browsing = false;
  try { sessionStorage.removeItem('libresky.browse'); } catch { /* the sign-in screen still opens */ }
  openGate();
  route();
}

let composerEscapeLock = false;

function composerHasWork() {
  const dialog = $('compose');
  if (!dialog) return false;
  if (($('compose-text')?.value || '').trim()) return true;
  if ((dialog._files || []).length) return true;
  if (dialog._gif || dialog._video || dialog._attach?.uri) return true;
  if (dialog._card) return true;
  if (dialog.dataset.quote) return true;
  return false;
}

function requestCloseComposer() {
  if (composerEscapeLock) return;
  composerEscapeLock = true;
  queueMicrotask(() => { composerEscapeLock = false; });
  const dialog = $('compose');
  if (!dialog?.open) return;
  const suggest = $('suggest');
  if (suggest && !suggest.hidden && suggestArea?.id === 'compose-text') {
    hideSuggest();
    return;
  }
  if (pickerMode && $('compose-picker') && !$('compose-picker').hidden) {
    closePicker();
    return;
  }
  const leave = $('compose-leave');
  if (leave && !leave.hidden) {
    leave.hidden = true;
    $('compose-text')?.focus();
    return;
  }
  const unchanged = Boolean(dialog.dataset.edit && dialog._editBase && editFingerprint(dialog) === dialog._editBase);
  if (!composerHasWork() || unchanged) {
    if (!dialog.dataset.reply && !dialog.dataset.quote && !dialog.dataset.edit && !($('compose-text')?.value || '').trim()) saveDraft('');
    dialog.close();
    return;
  }
  const note = $('compose-leave-note');
  if (note) note.hidden = !((dialog._files || []).length || dialog._gif || dialog._video);
  if (!leave) {
    dialog.close();
    return;
  }
  leave.hidden = false;
  $('compose-continue')?.focus();
}

function dismissComposer(mode) {
  const dialog = $('compose');
  const leave = $('compose-leave');
  if (leave) leave.hidden = true;
  if (!dialog) return;
  if (mode === 'draft') saveDraft($('compose-text')?.value || '');
  if (mode === 'discard' && !dialog.dataset.reply && !dialog.dataset.quote && !dialog.dataset.edit) saveDraft('');
  dialog.close();
}

function scrollToTop() {
  document.querySelectorAll('#view .post.selected').forEach((post) => post.classList.remove('selected'));
  selected = -1;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function onKey(event) {
  if (!$('tour')?.hidden) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeTour();
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepTour(1);
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepTour(-1);
      return;
    }
    if (event.key === 'Tab') {
      const nodes = [...($('tour-card')?.querySelectorAll('button:not([hidden])') || [])];
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const inside = nodes.includes(document.activeElement);
      if (event.shiftKey && (document.activeElement === first || !inside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !inside)) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') return;
    event.preventDefault();
    return;
  }
  if (event.key === 'Escape') {
    const appMenu = $('app-menu');
    if (layerOpen(appMenu)) {
      event.preventDefault();
      closeAppMenu(true);
      return;
    }
    if (document.querySelector('.alpha-wrap.is-open')) {
      event.preventDefault();
      closeAlphaMenu(true);
      return;
    }
    const menu = $('menu');
    if (layerOpen(menu)) {
      event.preventDefault();
      closeMenu();
      return;
    }
    const hover = $('hovercard');
    if (hover && !hover.hidden) {
      event.preventDefault();
      closeHover();
      return;
    }
    const aiPop = $('ai-model-pop');
    if (aiPop && !aiPop.hidden) {
      event.preventDefault();
      closeAiModels();
      document.querySelector('[data-act="ai-models"]')?.focus();
      return;
    }
    const open = [...document.querySelectorAll('dialog[open]')];
    const dialog = open[open.length - 1];
    if (!dialog || dialog.id === 'call') return;
    event.preventDefault();
    event.stopPropagation();
    if (dialog.id === 'compose') requestCloseComposer();
    else dialog.close();
    return;
  }
  const typing = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
  if (typing || document.querySelector('dialog[open]')) return;
  const postsOnPage = () => [...document.querySelectorAll('#view .post.feed-post')];
  const plainShift = event.shiftKey && !event.metaKey && !event.ctrlKey && !event.altKey && !event.isComposing;
  if (plainShift && event.key === 'ArrowUp') {
    if (event.repeat) return;
    event.preventDefault();
    scrollToTop();
    return;
  }
  if (plainShift && event.key === 'Enter') {
    if (event.repeat) return;
    event.preventDefault();
    openComposer();
    return;
  }
  if (event.key === 'n') return openComposer();
  if (event.key === '/') {
    event.preventDefault();
    ( $('search-q') || $('rail-q') )?.focus();
    return;
  }
  if (event.key === 'j' || event.key === 'k') {
    const list = postsOnPage();
    if (!list.length) return;
    selected = Math.max(0, Math.min(list.length - 1, selected + (event.key === 'j' ? 1 : -1)));
    list.forEach((post, index) => post.classList.toggle('selected', index === selected));
    list[selected].scrollIntoView({ block: 'nearest' });
  }
  if (event.key === 'Enter') {
    const note = document.activeElement?.closest?.('.note[data-href]');
    if (note) {
      const href = note.getAttribute('data-href');
      if (href) location.hash = href;
      return;
    }
  }
  if (event.key === 'a' && !event.metaKey && !event.ctrlKey && !event.altKey) {
    const article = postsOnPage()[selected];
    if (!article) {
      toast('Press j to select a post, then a to read it.');
      return;
    }
    const found = postFrom(article);
    if (found?.post) speakPost(found);
    return;
  }
  const current = postsOnPage()[selected];
  if (!current) return;
  if (event.key === 'l') ownAction(current, 'like')?.click();
  if (event.key === 'r') ownAction(current, 'reply')?.click();
  if (event.key === 't') ownAction(current, 'repost')?.click();
  if (event.key === 'b') ownAction(current, 'bookmark')?.click();
  if (event.key === 's') ownAction(current, 'share')?.click();
  if (event.key === 'Enter') current.querySelector('.time')?.click();
}

function bind() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  watchScrollHold();
  setPrefsError((error) => showError(error?.message || 'Could not save settings to your account'));
  const synth = window.speechSynthesis;
  if (synth) {
    synth.addEventListener?.('voiceschanged', fillVoiceSelect);
    synth.onvoiceschanged = fillVoiceSelect;
  }
  document.body.addEventListener('click', onClick);
  document.addEventListener('change', (event) => {
    if (event.target?.id !== 'chat-file') return;
    const files = [...(event.target.files || [])];
    event.target.value = '';
    files.forEach((file) => beginShare(file));
  });
  document.addEventListener('pointerdown', () => {
    const ctx = playSound.ctx;
    ctx?.resume?.().catch(() => {});
  }, { once: true });
  document.addEventListener('selectionchange', () => {
    const area = document.activeElement;
    if (area?.id === 'compose-text') {
      rememberDictateCaret(area);
      paintFieldHighlight(area, $('compose-highlight'));
      paintStyleButtons(area);
    } else if (area?.id === 'chat-text') {
      rememberDictateCaret(area);
      paintFieldHighlight(area, $('chat-highlight'));
      paintStyleButtons(area);
    } else if (area?.id === 'ai-text') paintFieldHighlight(area, $('ai-highlight'));
  });
  document.addEventListener('mousedown', (event) => {
    const button = event.target.closest?.('[data-act="style"]');
    if (!button) return;
    const area = button.closest('#chat-form') ? $('chat-text') : $('compose-text');
    if (area) button._range = { start: area.selectionStart, end: area.selectionEnd };
    event.preventDefault();
  });
  document.addEventListener('toggle', (event) => {
    const group = event.target?.dataset?.emojiGroup ? event.target : null;
    if (!group || $('emoji-find')?.value.trim()) return;
    const name = group.dataset.emojiGroup;
    if (group.open) {
      collapsedEmoji.delete(name);
      openedEmoji.add(name);
      if (!group.querySelector('[data-emoji]')) {
        const query = $('emoji-find')?.value || '';
        const list = name === 'Recent'
          ? recentEmoji().map((char) => [char, char])
          : (emojiGroups(query).find(([groupName]) => groupName === name)?.[1] || []);
        group.insertAdjacentHTML('beforeend', emojiButtons(list));
      }
    } else {
      openedEmoji.delete(name);
      collapsedEmoji.add(name);
    }
  }, true);
  document.addEventListener('pointerdown', (event) => {
    const button = event.target.closest?.('#suggest [data-insert]');
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    applySuggest(button.dataset.insert || '');
  }, true);
  window.addEventListener('scroll', (event) => {
    closeHover();
    if (pageScroll(event)) {
      closeMenu();
      closeAppMenu();
      closeAlphaMenu();
    }
    placeFresh();
    syncToTop();
    placeTour();
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseArcadeHold();
    if (!document.hidden && homeWatch.timer) pollHome(homeWatch.token);
  });
  window.addEventListener('blur', () => releaseArcadeHold());
  window.addEventListener('resize', () => {
    if (performance.now() - layerOpenedAt >= 450) {
      closeMenu();
      closeAppMenu();
    } else {
      placeOpenLayers();
    }
    placeFresh();
    syncToTop();
    placeTour();
    if (designOn()) paintDesignReadout();
    measureHead();
    document.querySelectorAll('.tab-scroller').forEach((scroller) => syncStrip(scroller));
  });
  $('menu').addEventListener('click', onMenu);
  $('app-menu-btn')?.addEventListener('click', () => toggleAppMenu());
  $('app-menu')?.addEventListener('click', (event) => {
    if (event.target.closest('a, button')) closeAppMenu();
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.alpha-wrap')) closeAlphaMenu();
    if (!event.target.closest('#app-menu, #app-menu-btn')) closeAppMenu();
    if (!event.target.closest('#menu, [data-act="more"], [data-act="nav-more"], [data-act="tab-menu"], [data-act="search-menu"], [data-act="profile-menu"], [data-act="repost"], [data-act="media-filter"], #account-btn, #more-btn')) closeMenu();
    if (!event.target.closest('#suggest, #compose-text, #chat-text, #ai-text, #new-chat-handle')) hideSuggest();
    if (!event.target.closest('#hovercard, [data-act="account-card"]')) closeHover();
  });
  document.addEventListener('pointerover', scheduleHover);
  document.addEventListener('pointerout', scheduleHoverHide);
  $('hovercard')?.addEventListener('pointerover', (event) => {
    if (event.pointerType && event.pointerType !== 'mouse') return;
    clearTimeout(hoverHideTimer);
  });
  $('hovercard')?.addEventListener('pointerout', scheduleHoverHide);
  document.addEventListener('keydown', onKey);
  const arcadeKey = (key) => ({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', a: 'left', s: 'down', d: 'right' }[key] || '');
  document.addEventListener('keydown', (event) => {
    if (!arcade || !$('game')?.open) return;
    const typing = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);
    if (typing) return;
    if ((event.key === ' ' || event.code === 'Space') && (arcade.state?.id === 'soccer' || arcade.state?.id === 'tanks')) {
      event.preventDefault();
      if (!event.repeat) {
        if (arcade.state.id === 'tanks') tanksPress(true);
        else soccerKickNow();
      }
      return;
    }
    const dir = arcadeKey(event.key);
    if (!dir) return;
    event.preventDefault();
    if (event.repeat) return;
    if (arcade.state?.id === 'pong') {
      if (dir !== 'up' && dir !== 'down') return;
      arcadeKeys.add(dir);
      arcadePress(pongDir());
      return;
    }
    if (arcade.state?.id === 'soccer') {
      if (dir === 'left' || dir === 'right') {
        soccerNudge(dir);
        return;
      }
      arcadeKeys.add(dir);
      soccerSlide();
      return;
    }
    if (arcade.state?.id === 'hockey') {
      arcadeKeys.add(dir);
      hockeyPress();
      return;
    }
    if (arcade.state?.id === 'tanks') {
      if (dir === 'down') return;
      arcadeKeys.add(dir);
      tanksPress();
      return;
    }
    arcadePress(dir);
  });
  document.addEventListener('keyup', (event) => {
    const id = arcade?.state?.id;
    if (id !== 'pong' && id !== 'hockey' && id !== 'soccer' && id !== 'tanks') return;
    const dir = arcadeKey(event.key);
    if (!dir || !arcadeKeys.has(dir)) return;
    if ((id === 'pong' || id === 'soccer') && dir !== 'up' && dir !== 'down') return;
    arcadeKeys.delete(dir);
    if (id === 'hockey') hockeyPress();
    else if (id === 'soccer') soccerSlide();
    else if (id === 'tanks') tanksPress();
    else arcadePress(pongDir());
  });
  document.addEventListener('pointerdown', (event) => {
    const button = event.target.closest?.('[data-act="arcade-dir"]');
    const id = arcade?.state?.id;
    if (!button || (id !== 'pong' && id !== 'hockey' && id !== 'soccer' && id !== 'tanks') || !$('game')?.open) return;
    const dir = button.dataset.dir || '';
    const allowed = id === 'pong' ? ['up', 'down', 'stop'] : id === 'tanks' ? ['up', 'left', 'right'] : ['up', 'down', 'left', 'right'];
    if (!allowed.includes(dir)) return;
    event.preventDefault();
    try { button.setPointerCapture(event.pointerId); } catch { /* the button can leave the page */ }
    if (dir === 'stop') {
      arcadeKeys.clear();
      arcadeButtons.clear();
      arcadePress('stop');
      return;
    }
    if (id === 'soccer' && (dir === 'left' || dir === 'right')) {
      soccerNudge(dir);
      return;
    }
    arcadeButtons.add(dir);
    if (id === 'hockey') hockeyPress();
    else if (id === 'soccer') soccerSlide();
    else if (id === 'tanks') tanksPress();
    else arcadePress(pongDir());
  });
  const releaseArcadeButton = (event) => {
    const button = event.target.closest?.('[data-act="arcade-dir"]');
    const id = arcade?.state?.id;
    if (!button || (id !== 'pong' && id !== 'hockey' && id !== 'soccer' && id !== 'tanks')) return;
    const dir = button.dataset.dir || '';
    if (!arcadeButtons.has(dir)) return;
    arcadeButtons.delete(dir);
    if (id === 'hockey') hockeyPress();
    else if (id === 'soccer') soccerSlide();
    else if (id === 'tanks') tanksPress();
    else arcadePress(pongDir());
  };
  document.addEventListener('pointerup', releaseArcadeButton);
  document.addEventListener('pointercancel', releaseArcadeButton);
  $('back').addEventListener('click', () => goBack());
  document.addEventListener('pointerdown', (event) => {
    const mic = event.target.closest?.('[data-act="dictate"]');
    if (!mic) return;
    event.preventDefault();
    rememberDictateCaret(mic.closest('#chat-form') ? $('chat-text') : $('compose-text'));
  }, true);
  $('account-btn').addEventListener('click', () => {
    if (!signedIn()) requireSignIn();
    else toggleMenu($('account-btn'), accountMenuItems());
  });
  $('about-close')?.addEventListener('click', () => $('about')?.close());
  $('help-close')?.addEventListener('click', () => $('help')?.close());
  $('verify-close')?.addEventListener('click', () => $('verify')?.close());
  $('verify')?.addEventListener('input', (event) => {
    if (event.target?.id === 'verify-amount') paintGiftTier(event.target);
  });
  $('verify')?.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.target?.id !== 'verify-amount') return;
    event.preventDefault();
    event.target.closest('.verify-choice')?.querySelector('[data-act="verify-gift"]')?.click();
  });
  $('verify')?.addEventListener('close', () => {
    verifyGen += 1;
    if (payDone) paintPaidCheck();
  });
  window.addEventListener('message', onPayMessage);
  $('lanes-close')?.addEventListener('click', () => $('lanes')?.close());
  $('searches-close')?.addEventListener('click', () => $('searches')?.close());
  $('searches')?.querySelector('form')?.addEventListener('submit', (event) => event.preventDefault());
  $('searches')?.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.target?.tagName !== 'INPUT') return;
    if (event.target.id !== 'search-add-q' && event.target.id !== 'search-add-label') return;
    event.preventDefault();
    addSearchTerm();
  });
  $('tour-next')?.addEventListener('click', () => stepTour(1));
  $('tour-back')?.addEventListener('click', () => stepTour(-1));
  $('tour-skip')?.addEventListener('click', () => closeTour());
  const posted = $('posted-bar');
  posted?.addEventListener('mouseenter', () => clearTimeout(postedTimer));
  posted?.addEventListener('mouseleave', () => {
    if (!posted.hidden) armPosted(2500);
  });
  posted?.addEventListener('focusin', () => clearTimeout(postedTimer));
  posted?.addEventListener('focusout', () => {
    if (!posted.hidden) armPosted(2500);
  });
  posted?.addEventListener('click', (event) => {
    if (event.target.closest('a')) hidePosted();
  });
  $('help')?.addEventListener('click', (event) => {
    if (event.target.closest('a[href^="#"]')) $('help')?.close();
  });
  $('lanes')?.querySelector('form')?.addEventListener('submit', (event) => event.preventDefault());
  $('legal-close')?.addEventListener('click', () => $('legal')?.close());
  $('call-hangup')?.addEventListener('click', () => hangUp(true));
  $('game')?.addEventListener('close', () => {
    haltGame();
    gameMatch = null;
    const dialog = $('game');
    dialog?.classList.remove('is-full');
    if (document.fullscreenElement === dialog) document.exitFullscreen?.().catch(() => {});
    paintGameChrome();
  });
  document.addEventListener('fullscreenchange', () => {
    const dialog = $('game');
    if (!dialog) return;
    if (document.fullscreenElement === dialog) dialog.classList.add('is-full');
    const button = dialog.querySelector('[data-act="game-full"]');
    if (button) button.textContent = dialog.classList.contains('is-full') ? 'Exit full screen' : 'Full screen';
  });
  $('debug-close')?.addEventListener('click', () => $('debug-log')?.close());
  $('debug-clear')?.addEventListener('click', () => {
    clearAiLog();
    paintDebugLog();
  });
  $('debug-copy')?.addEventListener('click', () => copyDebugLog());
  subscribeAiLog(() => {
    if ($('debug-log')?.open) paintDebugLog();
  });
  $('login-form').addEventListener('submit', (event) => {
    const box = $('app-password-box');
    if (!box.hidden && $('login-password').value) {
      event.preventDefault();
      startPassword();
      return;
    }
    startOAuth(event);
  });
  $('login-app-toggle').addEventListener('click', () => {
    $('app-password-box').hidden = !$('app-password-box').hidden;
  });
  $('login-signup').addEventListener('click', startSignup);
  $('login-password-btn').addEventListener('click', startPassword);
  $('login-browse')?.addEventListener('click', () => startBrowse());
  $('fail-signin')?.addEventListener('click', () => {
    recoverLostSession(reloginEntry || sessionEntry());
  });
  $('login').addEventListener('close', () => {
    $('login').hidden = true;
    clearLoginDownloads();
    if (!recovering) {
      recoverPromise = null;
      reloginEntry = null;
    }
    if (signedIn()) return;
    rememberBrowse();
    document.documentElement.removeAttribute('data-signed-out');
    if (!$('view')?.innerHTML.trim()) route();
  });
  $('report-form').addEventListener('submit', submitReport);
  $('report-cancel').addEventListener('click', () => $('report').close());
  $('profile-form').addEventListener('submit', saveProfile);
  $('profile-cancel').addEventListener('click', () => $('profile-edit').close());
  $('profile-banner-pick')?.addEventListener('click', () => $('profile-banner')?.click());
  $('profile-avatar-pick')?.addEventListener('click', () => $('profile-avatar')?.click());
  $('social-current')?.addEventListener('input', (event) => {
    const input = event.target;
    const index = Number(input.dataset?.index);
    const link = $('profile-edit')?._links?.[index];
    if (!link || !Number.isInteger(index)) return;
    if (input.classList.contains('link-url')) link.url = input.value;
    if (input.classList.contains('link-label')) link.label = input.value;
  });
  $('article-form')?.addEventListener('submit', saveArticle);
  $('article-cancel')?.addEventListener('click', () => $('article-edit')?.close());
  $('article-cover-pick')?.addEventListener('click', () => $('article-cover')?.click());
  $('article-cover')?.addEventListener('change', () => {
    const file = $('article-cover').files?.[0];
    if (!file) return;
    $('article-edit')._clearCover = false;
    paintBannerSlot($('article-cover-preview'), $('article-cover-clear'), URL.createObjectURL(file));
  });
  $('article-cover-clear')?.addEventListener('click', () => {
    const dialog = $('article-edit');
    if (dialog) {
      dialog._clearCover = true;
      dialog._cover = null;
    }
    if ($('article-cover')) $('article-cover').value = '';
    paintBannerSlot($('article-cover-preview'), $('article-cover-clear'), '');
  });
  $('article-edit')?.addEventListener('click', (event) => {
    const mode = event.target.closest('[data-md-mode]')?.dataset.mdMode;
    if (mode) {
      event.preventDefault();
      setArticleMode(mode);
      return;
    }
    const kind = event.target.closest('[data-md]')?.dataset.md;
    if (!kind) return;
    event.preventDefault();
    setArticleMode('write');
    applyMarkdown($('article-text'), kind);
  });
  $('article-text')?.addEventListener('input', () => {
    if (!$('article-preview')?.hidden) $('article-preview').innerHTML = renderMarkdown($('article-text').value);
  });
  $('article-share')?.addEventListener('change', () => {
    if ($('article-edit')?._shareConfig) rememberArticleShare($('article-share').checked);
  });
  $('profile-banner')?.addEventListener('change', () => {
    const file = $('profile-banner').files?.[0];
    if (!file) return;
    $('profile-edit').dataset.clearBanner = '';
    paintBannerSlot($('profile-banner-preview'), $('profile-banner-clear'), URL.createObjectURL(file));
  });
  $('profile-avatar')?.addEventListener('change', () => {
    const file = $('profile-avatar').files?.[0];
    if (!file) return;
    paintAvatarFace(URL.createObjectURL(file), $('profile-name')?.value || me.profile?.displayName || me.profile?.handle);
  });
  $('profile-banner-clear')?.addEventListener('click', () => {
    $('profile-edit').dataset.clearBanner = '1';
    $('profile-banner').value = '';
    paintBannerSlot($('profile-banner-preview'), $('profile-banner-clear'), '');
  });
  $('compose-form').addEventListener('submit', publish);
  $('compose-cancel').addEventListener('click', () => requestCloseComposer());
  $('compose-continue')?.addEventListener('click', () => {
    const leave = $('compose-leave');
    if (leave) leave.hidden = true;
    $('compose-text')?.focus();
  });
  $('compose-save-draft')?.addEventListener('click', () => dismissComposer('draft'));
  $('compose-discard')?.addEventListener('click', () => dismissComposer('discard'));
  $('compose')?.addEventListener('cancel', (event) => {
    event.preventDefault();
    requestCloseComposer();
  });
  $('compose-text').addEventListener('beforeinput', (event) => {
    const area = $('compose-text');
    if (!area || event.isComposing) return;
    snapshotField(area);
  });
  $('compose-text').addEventListener('compositionstart', () => snapshotField($('compose-text')));
  $('compose-text').addEventListener('compositionend', () => {
    const area = $('compose-text');
    applyHeldStyles(area);
    updateCount();
    paintStyleButtons(area);
  });
  $('compose-text').addEventListener('input', (event) => {
    const area = $('compose-text');
    if (event.isTrusted) hideAiDraft();
    if (!event.isComposing) {
      if (event.isTrusted) applyHeldStyles(area);
      else area._before = area.value;
    }
    updateCount();
    paintStyleButtons(area);
    const dialog = $('compose');
    if (!dialog.dataset.reply && !dialog.dataset.quote && !dialog.dataset.edit) saveDraft(area.value);
    scheduleLinkPreview();
  });
  $('compose-text').addEventListener('keydown', (event) => {
    if (onSuggestKey(event)) return;
    shiftEnterSends(event);
  });
  $('compose-text').addEventListener('keyup', () => scheduleSuggest($('compose-text')));
  $('compose-text').addEventListener('click', () => scheduleSuggest($('compose-text')));
  $('compose-text').addEventListener('scroll', () => {
    const pre = $('compose-highlight');
    const area = $('compose-text');
    if (pre) pre.scrollTop = area.scrollTop;
    const box = $('suggest');
    if (box && !box.hidden && suggestArea === area) {
      showSuggest(box, area);
      paintGhost(area);
    }
  });
  $('compose').addEventListener('close', () => {
    stopDictate();
    clearComposeTypos();
    hideSuggest();
    styleHold.delete('compose-text');
    closePicker();
    const leave = $('compose-leave');
    if (leave) leave.hidden = true;
    const video = $('compose')._video;
    if (video?.url) URL.revokeObjectURL(video.url);
    $('compose')._video = null;
    $('compose')._attach = null;
    $('compose')._keptExternal = null;
    $('compose')._card = null;
    $('compose')._linkMiss = '';
    $('compose')._linkWatch = '';
    linkEpoch += 1;
    $('compose').dataset.edit = '';
    const send = $('compose-send');
    if (send) send.textContent = 'Post';
    paintAttach();
  });
  $('send-chat-cancel')?.addEventListener('click', () => $('send-chat')?.close());
  $('send-chat')?.addEventListener('close', () => { sendChatPost = null; });
  $('send-chat-find')?.addEventListener('input', () => paintSendChatList());
  $('send-chat-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    sendPostToChatHandle($('send-chat-find')?.value || '');
  });
  $('attach-cancel')?.addEventListener('click', () => $('attach')?.close());
  $('attach-form')?.addEventListener('submit', (event) => event.preventDefault());
  $('attach')?.addEventListener('click', (event) => {
    const kind = event.target.closest('[data-attach-kind]')?.dataset.attachKind;
    if (!kind) return;
    event.preventDefault();
    attachKind = kind;
    paintAttachKinds();
    refreshAttach($('attach-q')?.value || '');
  });
  $('attach-q')?.addEventListener('input', () => {
    clearTimeout(attachTimer);
    attachTimer = setTimeout(() => refreshAttach($('attach-q').value), 250);
  });
  $('compose-picker')?.addEventListener('input', (event) => {
    if (event.target.id === 'post-lang-find') filterLanguageButtons(event.target);
    if (event.target.id === 'emoji-find') paintEmojiList(event.target.value);
    if (event.target.id === 'flag-find') paintFlagList(event.target.value);
  });
  $('compose-picker')?.addEventListener('keydown', onPickerKey);
  $('compose-picker')?.addEventListener('click', (event) => {
    const emoji = event.target.closest('[data-emoji]');
    if (emoji) {
      event.preventDefault();
      insertEmoji(emoji.dataset.emoji || '');
      return;
    }
    const gif = event.target.closest('[data-gif]');
    if (!gif) return;
    event.preventDefault();
    chooseGif({
      url: gif.dataset.gif || '',
      title: gif.dataset.gifTitle || 'GIF',
      thumb: gif.dataset.gifThumb || '',
      description: gif.dataset.gifDesc || '',
    });
  });
  $('compose-files').addEventListener('change', () => {
    addFiles($('compose-files').files);
    $('compose-files').value = '';
  });
  $('compose-video-file')?.addEventListener('change', () => {
    const file = $('compose-video-file').files?.[0];
    $('compose-video-file').value = '';
    if (file) addVideo(file);
  });
  $('compose-video')?.addEventListener('input', (event) => {
    if (event.target.id === 'video-alt' && $('compose')._video) $('compose')._video.alt = event.target.value;
  });
  $('compose-previews').addEventListener('input', (event) => {
    const index = event.target.dataset.alt;
    if (index == null || !$('compose')._files?.[index]) return;
    $('compose')._files[index].alt = event.target.value;
  });
  $('rail-search').addEventListener('submit', (event) => {
    event.preventDefault();
    const q = $('rail-q').value.trim();
    if (q) location.hash = `#/search/${encodeURIComponent(q)}`;
  });
  $('search-lead')?.addEventListener('submit', (event) => {
    if (event.target.id !== 'search-form') return;
    event.preventDefault();
    const q = $('search-q').value.trim();
    location.hash = q ? `#/search/${encodeURIComponent(q)}` : '#/search';
  });
  $('view').addEventListener('submit', (event) => {
    if (event.target.id === 'chat-form') {
      event.preventDefault();
      const input = $('chat-text');
      const text = input.value.trim();
      const id = parseHash()[1];
      if (!text || !id || input.disabled) return;
      if (aiTag(text)) {
        askInChat(input, text);
        return;
      }
      input.disabled = true;
      deliverChat(id, text).then(() => {
        input.value = '';
        input._before = '';
        styleHold.delete('chat-text');
        paintFieldHighlight(input, $('chat-highlight'));
        fitChatInput(input);
        paintStyleButtons(input);
      }).catch((error) => showError(error.message)).finally(() => {
        if (input.isConnected) {
          input.disabled = false;
          input.focus();
        }
      });
    }
    if (event.target.id === 'ai-ask') {
      event.preventDefault();
      const input = $('ai-text');
      const text = input?.value.trim();
      if (!text || input.disabled) return;
      if (!aiReady(activeAi())) {
        aiComposerText = input.value;
        toast('AI Assist could not start. Add a key or a local model.');
        openAiSettings();
        return;
      }
      aiComposerText = '';
      askOnPage(text);
    }
    if (event.target.id === 'ai-form') saveAiForm(event);
    if (event.target.id === 'ai-local-form') saveLocalForm(event);
    if (event.target.id === 'pack-form') {
      event.preventDefault();
      const q = $('pack-q')?.value.trim();
      const box = $('pack-results');
      if (!q || !box) return;
      box.innerHTML = skeletons(3);
      api.searchStarterPacks(q).then((data) => {
        const rows = packList(data.starterPacks);
        box.innerHTML = rows ? `<div class="packs">${rows}</div>` : emptyHtml('No starter packs', 'Nothing matched that search.');
      }).catch((error) => { box.innerHTML = emptyHtml('Search failed', error.message); });
    }
    if (event.target.id === 'call-start') {
      event.preventDefault();
      const media = event.submitter?.dataset?.media === 'video' ? 'video' : 'audio';
      startCallToHandle(media);
    }
    if (event.target.id === 'new-chat') {
      event.preventDefault();
      newChat();
    }
    if (event.target.id === 'community-find') {
      event.preventDefault();
      paintCommunityRows($('community-q')?.value || '');
    }
    if (event.target.id === 'community-add') {
      event.preventDefault();
      const input = $('community-add-handle');
      const handle = input?.value.trim().replace(/^@/, '');
      const id = event.target.dataset.id || parseHash()[1];
      const role = $('community-add-role')?.value || 'member';
      if (!handle || !id) return;
      input.disabled = true;
      api.communityPost({ op: 'add', id, handle, role }).then(() => {
        toast(`Added @${handle}`);
        route();
      }).catch((error) => showError(error.message)).finally(() => { if (input.isConnected) input.disabled = false; });
    }
    if (event.target.id === 'list-add') {
      event.preventDefault();
      const input = $('list-add-handle');
      const handle = input?.value.trim().replace(/^@/, '');
      const uri = event.target.dataset.list;
      if (!handle || !uri) return;
      input.disabled = true;
      api.resolveHandle(handle).then((did) => api.addListMember(uri, did)).then(() => {
        toast(`Added @${handle}`);
        route();
      }).catch((error) => showError(error.message)).finally(() => { if (input.isConnected) input.disabled = false; });
    }
    if (event.target.id === 'thread-reply') {
      event.preventDefault();
      const uri = event.target.dataset.uri;
      const item = posts.get(uri);
      if (item?.post) openComposer({ reply: item.post });
    }
    if (event.target.id === 'mute-form') {
      event.preventDefault();
      const word = $('mute-input').value.trim();
      if (!word) return;
      const list = [...new Set([...mutedWords(), word])];
      syncMutedWords(list);
      showSettings();
    }
    if (event.target.id === 'app-pass-form') {
      event.preventDefault();
      submitAppPassword();
    }
    if (event.target.id === 'app-pass-unlock-form') {
      event.preventDefault();
      unlockAppPasswords(event);
    }
  });
  $('view').addEventListener('keyup', (event) => {
    if (event.target.id === 'chat-text' || event.target.id === 'ai-text' || event.target.id === 'new-chat-handle') scheduleSuggest(event.target);
  });
  $('view').addEventListener('click', (event) => {
    if (event.target.id === 'chat-text' || event.target.id === 'ai-text' || event.target.id === 'new-chat-handle') scheduleSuggest(event.target);
  });
  $('view').addEventListener('change', (event) => {
    if (event.target?.dataset?.cleanupDid) {
      const did = event.target.dataset.cleanupDid;
      if (event.target.checked) followCleanup.selected.add(did);
      else followCleanup.selected.delete(did);
      event.target.closest('.cleanup-person')?.classList.toggle('on', event.target.checked);
      paintCleanupChrome();
    }
    if (event.target.id === 'ai-provider') syncAiFields();
    if (event.target.id === 'voice-pick') saveVoicePrefs({ voiceURI: event.target.value || '' });
    if (event.target.dataset?.volume) playSound(event.target.dataset.volume, { preview: true });
    const pref = event.target?.dataset?.pref;
    if (pref) onPrefToggle(pref, event.target.checked);
  });
  document.addEventListener('change', (event) => {
    if (event.target?.closest?.('#tune') && event.target.dataset?.pref) onPrefToggle(event.target.dataset.pref, event.target.checked);
    if (event.target?.id === 'voice-pick' && event.target.closest('#tune')) saveVoicePrefs({ voiceURI: event.target.value || '' });
    if (event.target?.id === 'ai-provider' && event.target.closest('#tune')) syncAiFields();
  });
  $('tune')?.addEventListener('click', (event) => { onPanelClick(event); });
  $('tune')?.addEventListener('input', (event) => {
    if (event.target.id === 'ai-model') event.target.dataset.auto = '0';
  });
  $('tune')?.addEventListener('submit', (event) => {
    if (event.target.id === 'ai-form') saveAiForm(event);
    if (event.target.id === 'ai-local-form') saveLocalForm(event);
  });
  $('tune-close')?.addEventListener('click', () => $('tune')?.close());
  $('view').addEventListener('keydown', (event) => {
    if (onPickerKey(event)) return;
    if (event.target.id === 'chat-text' && event.key === 'Escape' && $('chat-picker') && !$('chat-picker').hidden) {
      event.preventDefault();
      event.stopPropagation();
      closePicker();
      return;
    }
    if (event.key === 'Escape' && $('ai-model-pop') && !$('ai-model-pop').hidden) {
      event.preventDefault();
      event.stopPropagation();
      closeAiModels();
      return;
    }
    if (event.target.id === 'new-chat-handle') {
      onSuggestKey(event);
      return;
    }
    const tab = event.target.closest?.('[data-settings-tab]');
    if (tab && (event.key === 'ArrowRight' || event.key === 'ArrowLeft' || event.key === 'Home' || event.key === 'End')) {
      const buttons = [...document.querySelectorAll('[data-settings-tab]')];
      const index = buttons.indexOf(tab);
      let next = index;
      if (event.key === 'ArrowRight') next = (index + 1) % buttons.length;
      else if (event.key === 'ArrowLeft') next = (index - 1 + buttons.length) % buttons.length;
      else if (event.key === 'Home') next = 0;
      else next = buttons.length - 1;
      event.preventDefault();
      buttons[next]?.focus();
      selectSettingsTab(buttons[next]?.dataset.settingsTab || '');
      return;
    }
    if (event.target.id !== 'chat-text' && event.target.id !== 'ai-text') return;
    if (onSuggestKey(event)) return;
    shiftEnterSends(event);
  });
  $('view').addEventListener('input', (event) => {
    if (event.target.id === 'community-q') {
      paintCommunityRows(event.target.value);
      return;
    }
    if (event.target.id === 'cleanup-find') {
      followCleanup.filters.q = event.target.value;
      followCleanup.shown = 200;
      paintFollowCleanup();
      return;
    }
    if (event.target.id === 'ai-model') {
      event.target.dataset.auto = '0';
      return;
    }
    if (event.target.id === 'lang-find') {
      filterLanguageButtons(event.target);
      return;
    }
    if (event.target.id === 'emoji-find') {
      paintEmojiList(event.target.value);
      return;
    }
    if (event.target.id === 'flag-find') {
      paintFlagList(event.target.value);
      return;
    }
    const volumeKey = event.target.dataset?.volume;
    if (volumeKey === 'chat' || volumeKey === 'notifications' || volumeKey === 'posts') {
      const value = Number(event.target.value);
      setSoundPrefs({ volume: { [volumeKey]: value } });
      syncClientPrefs();
      const label = event.target.closest('.vol')?.querySelector('b');
      if (label) label.textContent = `${Math.round(value)}%`;
      return;
    }
    if (event.target.id === 'voice-volume' || event.target.id === 'voice-rate') {
      const value = Number(event.target.value);
      saveVoicePrefs(event.target.id === 'voice-volume' ? { volume: value } : { rate: value });
      const label = event.target.closest('.vol')?.querySelector('b');
      if (label) label.textContent = `${Math.round(value)}%`;
    }
    if (event.target.id === 'post-scale') {
      const saved = saveA11yPrefs({ scale: Number(event.target.value) });
      applyA11y(saved);
      const label = $('post-scale-label');
      if (label) label.textContent = `${saved.scale}%`;
    }
    if (event.target.id === 'new-chat-handle') {
      scheduleSuggest(event.target);
      return;
    }
    if (event.target.id !== 'chat-text' && event.target.id !== 'ai-text') return;
    if (event.target.id === 'ai-text') aiComposerText = event.target.value;
    if (event.target.id === 'chat-text' && !event.isComposing) {
      if (event.isTrusted) applyHeldStyles(event.target);
      else event.target._before = event.target.value;
    }
    paintFieldHighlight(event.target, event.target.id === 'chat-text' ? $('chat-highlight') : $('ai-highlight'));
    fitChatInput(event.target);
    if (event.target.id === 'chat-text') paintStyleButtons(event.target);
    scheduleSuggest(event.target);
  });
  $('view').addEventListener('beforeinput', (event) => {
    if (event.target.id !== 'chat-text' || event.isComposing) return;
    snapshotField(event.target);
  });
  $('view').addEventListener('compositionstart', (event) => {
    if (event.target.id === 'chat-text') snapshotField(event.target);
  });
  $('view').addEventListener('compositionend', (event) => {
    if (event.target.id !== 'chat-text') return;
    applyHeldStyles(event.target);
    paintFieldHighlight(event.target, $('chat-highlight'));
    fitChatInput(event.target);
    paintStyleButtons(event.target);
  });
  $('view').addEventListener('scroll', (event) => {
    if (event.target.id !== 'chat-text' && event.target.id !== 'ai-text') return;
    paintFieldHighlight(event.target, event.target.id === 'chat-text' ? $('chat-highlight') : $('ai-highlight'));
    const box = $('suggest');
    if (box && !box.hidden && suggestArea === event.target) {
      showSuggest(box, event.target);
      paintGhost(event.target);
    }
  }, true);
  $('manage-form').addEventListener('submit', saveManage);
  $('manage-cancel').addEventListener('click', () => $('manage').close());
  $('community-manage')?.addEventListener('submit', saveCommunityForm);
  $('community-cancel')?.addEventListener('click', () => $('community-form')?.close());
  $('group-form')?.addEventListener('submit', saveGroup);
  $('group-cancel')?.addEventListener('click', () => $('group').close());
  $('live-form')?.addEventListener('submit', saveLive);
  $('live-cancel')?.addEventListener('click', () => $('live').close());
  $('view').addEventListener('click', (event) => {
    const emoji = event.target.closest?.('[data-emoji]');
    if (emoji && event.target.closest('#chat-picker')) {
      event.preventDefault();
      insertEmoji(emoji.dataset.emoji || '');
      return;
    }
    if (onPanelClick(event)) return;
    const settingsTabId = event.target.closest('[data-settings-tab]')?.dataset.settingsTab;
    if (settingsTabId) {
      selectSettingsTab(settingsTabId);
      return;
    }
    const cleanupButton = event.target.closest('[data-cleanup]');
    if (cleanupButton?.dataset.value) {
      event.preventDefault();
      setCleanupFilter(cleanupButton.dataset.cleanup, cleanupButton.dataset.value);
      return;
    }
    const followCap = event.target.closest('[data-follow-cap]')?.dataset.followCap;
    if (followCap) {
      event.preventDefault();
      saveFollowDeskPrefs({ cap: Number(followCap) });
      document.querySelectorAll('[data-follow-cap]').forEach((button) => {
        button.setAttribute('aria-pressed', button.dataset.followCap === String(followDeskPrefs().cap) ? 'true' : 'false');
      });
      paintFollowBack();
      return;
    }
    const theme = event.target.dataset?.themeSet;
    if (theme) {
      applyTheme(theme);
      event.target.closest('.segmented')?.querySelectorAll('[data-theme-set]').forEach((button) => {
        button.setAttribute('aria-pressed', button.dataset.themeSet === theme ? 'true' : 'false');
      });
    }
    const soundButton = event.target.closest('[data-sound]');
    if (soundButton?.dataset.sound === 'chat' || soundButton?.dataset.sound === 'notifications' || soundButton?.dataset.sound === 'posts') {
      const key = soundButton.dataset.sound;
      const next = !soundPrefs()[key];
      setSoundPrefs({ [key]: next });
      syncClientPrefs();
      soundButton.setAttribute('aria-pressed', next ? 'true' : 'false');
      soundButton.textContent = next ? 'On' : 'Off';
      if (next) playSound(key);
    }
    const word = event.target.dataset?.unmute;
    if (word) {
      syncMutedWords(mutedWords().filter((item) => item !== word));
      showSettings();
    }
    const explore = event.target.closest('[data-explore]')?.dataset.explore;
    if (explore && EXPLORE_TABS.some((tab) => tab.id === explore)) {
      event.preventDefault();
      exploreTab = explore;
      if ((location.hash || '#/') === '#/search') showSearch('', { focus: false });
      else location.hash = '#/search';
    }
  });
  $('lightbox-close').addEventListener('click', () => $('lightbox').close());
  $('lightbox-prev').addEventListener('click', () => {
    lightbox.index = (lightbox.index + lightbox.images.length - 1) % lightbox.images.length;
    paintLightbox();
  });
  $('lightbox-next').addEventListener('click', () => {
    lightbox.index = (lightbox.index + 1) % lightbox.images.length;
    paintLightbox();
  });
  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      if (dialog.id === 'call') return;
      if (dialog.id === 'send-chat') {
        dialog.close();
        return;
      }
      if (dialog.id === 'compose') {
        requestCloseComposer();
        return;
      }
      dialog.close();
    });
  });
  window.addEventListener('scroll', (event) => {
    const target = event.target;
    if (target?.id === 'suggest' || target?.id === 'chat-text' || target?.id === 'compose-text' || target?.id === 'ai-text' || target?.id === 'new-chat-handle') return;
    hideSuggest();
  }, true);
  bindTips();
  window.addEventListener('hashchange', () => {
    const tune = $('tune');
    if (tune?.open) tune.close();
    route();
  });
  document.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href^="#"]');
    if (!link || link.target === '_blank' || !link.closest('.tab-strip')) return;
    const href = link.getAttribute('href') || '';
    const here = location.hash || '#/';
    if (!viewSectionKey(href) || viewSectionKey(href) !== viewSectionKey(here)) return;
    rememberTabScroll();
    event.preventDefault();
    if (here !== href) location.hash = href;
  }, true);
  document.querySelectorAll('[data-nav]').forEach((link) => {
    link.addEventListener('click', () => {
      const href = link.getAttribute('href');
      if (href === location.hash || (href === '#/' && (!location.hash || location.hash === '#/'))) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        route();
      }
    });
  });
}

const TIP_SELECTOR = '[data-tip], button, a.nav-link, a.tip, a.time, .tabbar a, label.icon-btn';

function tipLabel(node) {
  if (!node || node.getAttribute('aria-disabled') === 'true') return '';
  if (node.closest('.emoji-grid, .gif-grid, [data-act="account-card"]')) return '';
  const explicit = node.dataset.tip || '';
  if (explicit) return explicit;
  if (node.disabled) return '';
  const label = node.getAttribute('aria-label') || '';
  if (!label) return '';
  const visible = (node.innerText || '').replace(/\s+/g, ' ').trim();
  if (visible && visible.toLowerCase().includes(label.toLowerCase())) return '';
  return label;
}

function hideTip() {
  clearTimeout(tipTimer);
  const tip = $('float-tip');
  if (!tip) return;
  if (typeof tip.hidePopover === 'function' && tip.matches(':popover-open')) {
    try { tip.hidePopover(); } catch { /* already closed */ }
  }
  tip.hidden = true;
}

function placeTip(node, text) {
  const tip = $('float-tip');
  if (!tip) return;
  tip.textContent = text;
  tip.hidden = false;
  if (typeof tip.showPopover === 'function') {
    try {
      if (!tip.matches(':popover-open')) tip.showPopover();
    } catch { /* the tip stays in the page */ }
  }
  const rect = node.getBoundingClientRect();
  const frame = viewportFrame();
  const width = tip.offsetWidth || 80;
  const height = tip.offsetHeight || 28;
  const nearBottom = rect.bottom > frame.height - 72;
  let left;
  let top;
  if (nearBottom) {
    left = rect.left + (rect.width / 2) - (width / 2);
    top = rect.top - height - 8;
  } else if (rect.left < 300) {
    left = rect.right + 8;
    top = rect.top + (rect.height / 2) - (height / 2);
  } else {
    left = rect.left + (rect.width / 2) - (width / 2);
    top = rect.bottom + 8;
  }
  left = Math.max(8, Math.min(left, frame.width - width - 8));
  top = Math.max(8, Math.min(top, frame.height - height - 8));
  pinBox(tip, left, top);
}

function bindTips() {
  let current = null;
  const show = (node, immediate) => {
    const text = tipLabel(node);
    if (!text) {
      if (current === node) hideTip();
      return;
    }
    current = node;
    clearTimeout(tipTimer);
    if (immediate) placeTip(node, text);
    else tipTimer = setTimeout(() => { if (current === node) placeTip(node, text); }, 280);
  };
  document.addEventListener('pointerover', (event) => {
    const node = event.target.closest?.(TIP_SELECTOR);
    if (!node || node === current) return;
    show(node, false);
  });
  document.addEventListener('pointerout', (event) => {
    const node = event.target.closest?.(TIP_SELECTOR);
    if (!node) return;
    const next = event.relatedTarget?.closest?.(TIP_SELECTOR);
    if (next === node) return;
    if (current === node) {
      current = null;
      hideTip();
    }
  });
  document.addEventListener('focusin', (event) => {
    const node = event.target.closest?.(TIP_SELECTOR);
    if (node) show(node, true);
  });
  document.addEventListener('focusout', () => {
    current = null;
    hideTip();
  });
  document.addEventListener('pointerdown', () => {
    current = null;
    hideTip();
  });
  window.addEventListener('scroll', () => {
    current = null;
    hideTip();
  }, true);
}

async function revokeOauth(did) {
  if (!did || !client) return;
  const key = '@@atproto/oauth-client-browser(sub)';
  const marked = localStorage.getItem(key);
  await client.revoke(did).catch(() => {});
  if (marked && marked !== did) localStorage.setItem(key, marked);
}

async function unlockAppPasswords(event) {
  if (!signedIn()) return requireSignIn();
  const secret = $('app-pass-secret');
  const code = $('app-pass-code');
  const password = secret?.value || '';
  if (!password) return;
  const factor = code && !code.hidden ? code.value.trim() : '';
  if (code && !code.hidden && !factor) {
    toast('Enter the sign-in code for this account.');
    return;
  }
  const button = event?.target?.querySelector?.('button[type="submit"]');
  if (button) button.disabled = true;
  try {
    await api.loginForAppPasswords(me.profile?.handle || myDid(), password, factor);
    if (secret) secret.value = '';
    if (code) {
      code.value = '';
      code.hidden = true;
    }
    const wantCreate = appPassIntent === 'create';
    appPassIntent = '';
    await loadAppPasswords();
    if (wantCreate && api.appPasswordAccess() === 'full') openAddAppPassword();
  } catch (error) {
    if (error?.code === 'AuthFactorTokenRequired') {
      if (code) {
        code.hidden = false;
        code.focus();
      }
      toast('Enter the sign-in code for this account.');
    } else showError(error.message || 'Could not open app passwords.');
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

async function submitAppPassword() {
  if (!signedIn()) return requireSignIn();
  if (api.appPasswordAccess() !== 'full') {
    appPassIntent = 'create';
    paintAppPasswords(api.appPasswordAccess() === 'none' ? 'locked' : 'create-auth');
    toast('Enter the account password to add an app password.');
    return;
  }
  const input = $('app-pass-name');
  const name = (input?.value.trim() || input?.placeholder || '').trim();
  const problem = appPasswordNameError(name, appPassNames);
  const errorBox = $('app-pass-error');
  if (problem) {
    if (errorBox) {
      errorBox.hidden = false;
      errorBox.textContent = problem;
    }
    return;
  }
  if (errorBox) errorBox.hidden = true;
  const privileged = Boolean($('app-pass-privileged')?.checked);
  const button = $('app-pass-form')?.querySelector('button[type="submit"]');
  if (button) button.disabled = true;
  try {
    const created = await api.createAppPassword(name, privileged);
    const password = created?.password || '';
    const box = $('app-pass-reveal');
    if (box) {
      box.hidden = false;
      box.innerHTML = `<p><strong>Here is your app password.</strong></p><p class="dim">Use this to sign in to the other app along with your handle.</p><p class="token">${escapeHtml(password)}</p><button type="button" class="primary small" data-act="copy-token" data-token="${escapeHtml(password)}">Copy</button><p class="dim">For security reasons, you won't be able to view this again. If you lose this app password, you'll need to generate a new one.</p><button type="button" class="text-btn" data-act="dismiss-app-pass">Done</button>`;
    }
    if (input) {
      input.value = '';
      input.placeholder = '';
    }
    const flag = $('app-pass-privileged');
    if (flag) flag.checked = false;
    const form = $('app-pass-form');
    if (form) form.hidden = true;
    toast('App password created');
    await loadAppPasswords();
  } catch (error) {
    if (error?.code === 'AppPassAuth' || error?.status === 401 || error?.status === 403) {
      appPassIntent = 'create';
      paintAppPasswords(api.appPasswordAccess() === 'none' ? 'locked' : 'create-auth');
      toast('Enter the account password to add an app password.');
      return;
    }
    showError(error.message || 'Could not create an app password.');
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

async function settleSession(result) {
  const fresh = Boolean(result && Object.prototype.hasOwnProperty.call(result, 'state'));
  keepPasswordCopy();
  if (fresh && result.session) {
    setOauth(result.session);
    setPassword(null);
    setActiveDid(result.session.sub);
    return;
  }
  const entry = listAccounts().find((item) => item.did === activeDid());
  if (entry?.kind === 'password' && entry.session?.accessJwt) {
    setOauth(null);
    setPassword(entry.session);
    try {
      const ok = await api.ensurePasswordSession();
      if (!ok) throw new Error('expired');
      setActiveDid(entry.did);
      return;
    } catch {
      setPassword(null);
    }
  } else if (entry?.kind === 'oauth' && client) {
    try {
      const session = await client.restore(entry.did);
      setPassword(null);
      setOauth(session);
      setActiveDid(entry.did);
      return;
    } catch {
      /* the saved Bluesky login could not be restored */
    }
  }
  if (result?.session) {
    keepPasswordCopy();
    setOauth(result.session);
    setPassword(null);
    setActiveDid(result.session.sub);
    return;
  }
  if (getPassword()?.accessJwt) {
    setOauth(null);
    try {
      const ok = await api.ensurePasswordSession();
      if (!ok) setPassword(null);
      else setActiveDid(getPassword().did);
    } catch {
      setPassword(null);
    }
  }
}

const DESIGN_KEY = 'libresky.design';
const AI_CHECK_POST = 'You are AI Assist in LibreSky. Check the post you are given. Say what it is about, note claims you cannot verify from the text alone, and keep it to one short paragraph. Do not invent sources, names, or events. Plain text.';

function designOn() {
  try { return sessionStorage.getItem(DESIGN_KEY) === '1'; } catch { return false; }
}

function paintDesignReadout() {
  const box = $('design-readout');
  if (!box || box.hidden) return;
  const theme = document.documentElement.dataset.theme || 'system';
  const route = location.hash || '#/';
  const ai = aiReady(activeAi()) ? `${AI_NAME} on` : `${AI_NAME} off`;
  const last = aiLog()[0];
  const lastLine = last
    ? `${last.ok ? 'Last reply' : 'Last error'} · ${last.note || 'call'} · ${last.ms} ms`
    : 'No AI calls yet';
  box.textContent = `Design · ${route} · ${window.innerWidth}×${window.innerHeight} · ${theme} · ${ai} · ${lastLine}`;
}

function applyDesign(on) {
  if (on) document.documentElement.dataset.design = 'on';
  else delete document.documentElement.dataset.design;
  const button = $('debug-design');
  if (button) button.setAttribute('aria-pressed', on ? 'true' : 'false');
  const box = $('design-readout');
  if (box) {
    box.hidden = !on;
    if (on) paintDesignReadout();
  }
  try { sessionStorage.setItem(DESIGN_KEY, on ? '1' : '0'); } catch { /* the outline still follows this click */ }
}

function debugWhen(iso) {
  const date = new Date(iso || '');
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function paintDebugLog() {
  const body = $('debug-body');
  if (!body) return;
  const rows = aiLog();
  if (!rows.length) {
    body.innerHTML = `<p class="dim">No ${AI_NAME} calls in this tab yet. Ask on Home, check a post or a profile, or use Check on the AI page. The key is not written here.</p>`;
    return;
  }
  body.innerHTML = rows.map((row) => {
    const meta = [row.provider, row.model, row.kind, row.ms != null ? `${row.ms} ms` : ''].filter(Boolean).join(' · ');
    const asked = row.asked ? `<p class="debug-asked"><span>Asked</span> ${escapeHtml(row.asked)}</p>` : '';
    const bodyText = row.ok ? (row.text || '(empty reply)') : (row.error || 'The call failed.');
    return `<article class="debug-row${row.ok ? '' : ' is-error'}">
      <header><strong>${row.ok ? 'Reply' : 'Error'}</strong><span>${escapeHtml(row.note || 'call')}</span><time>${escapeHtml(debugWhen(row.at))}</time></header>
      <p class="debug-meta">${escapeHtml(meta)}</p>
      ${asked}
      <pre>${escapeHtml(bodyText)}</pre>
    </article>`;
  }).join('');
}

function aiLogText() {
  const rows = aiLog();
  if (!rows.length) return `No ${AI_NAME} calls yet.`;
  return rows.map((row) => {
    const head = [row.ok ? 'OK' : 'ERROR', row.note, row.provider, row.model, row.kind, row.ms != null ? `${row.ms}ms` : '', row.at].filter(Boolean).join(' · ');
    const asked = row.asked ? `Asked: ${row.asked}\n` : '';
    return `${head}\n${asked}${row.ok ? row.text : row.error}`;
  }).join('\n\n');
}

function openDebug() {
  paintDebugLog();
  const dialog = $('debug-log');
  if (dialog && !dialog.open) dialog.showModal();
}

async function copyDebugLog() {
  const text = aiLogText();
  try {
    await navigator.clipboard.writeText(text);
    toast('Debug log copied');
  } catch {
    toast('Could not copy the debug log.');
  }
}

let aiCheckSeq = 0;

function aiNote(after) {
  let panel = after?.nextElementSibling;
  if (!panel?.classList.contains('ai-note')) {
    panel = document.createElement('div');
    panel.className = 'ai-note';
    after.insertAdjacentElement('afterend', panel);
  }
  const token = String(++aiCheckSeq);
  panel.dataset.check = token;
  panel.innerHTML = `<p class="ai-note-kicker">${AI_NAME}</p><p>Reading…</p>`;
  return { panel, token };
}

function paintAiNote(panel, token, text, failed) {
  if (!panel?.isConnected || panel.dataset.check !== token) return;
  const body = failed ? escapeHtml(text) : richText(text);
  panel.innerHTML = `<p class="ai-note-kicker">${AI_NAME}</p><p>${body}</p>`;
}

async function checkPostAi(node) {
  const found = postFrom(node);
  const post = found?.post;
  const article = found?.article;
  const saved = activeAi();
  if (!post || !article || !aiReady(saved)) return;
  const main = article.querySelector('.post-main');
  if (!main) return;
  const anchor = main.querySelector('.actions');
  if (!anchor) return;
  const { panel, token } = aiNote(anchor);
  const body = speechText(post).trim();
  try {
    const answer = await askAi(saved, [
      { role: 'system', content: AI_CHECK_POST },
      { role: 'user', content: body || 'This post has no text.' },
    ], AbortSignal.timeout ? AbortSignal.timeout(AI_TIMEOUT_MS) : undefined, 'Post');
    paintAiNote(panel, token, answer, false);
  } catch (error) {
    const message = error?.name === 'AbortError' ? 'The check took too long.' : (error.message || 'The check did not finish.');
    paintAiNote(panel, token, message, true);
  }
}

function closeAlphaMenu() {}

function revealProfileBanner() {
  const img = document.querySelector('#view .profile .banner img');
  if (!img) return;
  const show = () => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (img.isConnected) img.classList.add('is-in');
      });
    });
  };
  const decoded = () => {
    if (typeof img.decode === 'function') img.decode().then(show, show);
    else show();
  };
  if (img.complete && img.naturalWidth) decoded();
  else img.addEventListener('load', decoded, { once: true });
}

let accountNameSeq = 0;

async function hydrateAccountNames() {
  const seq = ++accountNameSeq;
  const missing = listAccounts().filter((entry) => entry.did && !entry.handle);
  for (const entry of missing) {
    try {
      const profile = await api.getProfile(entry.did);
      if (seq !== accountNameSeq) return;
      if (!profile?.handle && !profile?.displayName) continue;
      const current = listAccounts().find((item) => item.did === entry.did);
      if (!current) continue;
      saveAccount({
        ...current,
        handle: profile.handle || current.handle || '',
        displayName: profile.displayName || current.displayName || profile.handle || '',
        avatar: profile.avatar || current.avatar || '',
      }, { activate: false, front: false });
    } catch {
      /* the account still shows by did */
    }
  }
  if (seq !== accountNameSeq) return;
  const box = $('account-list');
  if (box) box.innerHTML = accountListHtml();
}

async function adoptStoredAccounts() {
  const before = activeDid();
  const seen = new Set(listAccounts().map((item) => item.did));
  let dids = [];
  try { dids = await listStoredOauthDids(); } catch { dids = []; }
  for (const did of dids) {
    if (!did || seen.has(did)) continue;
    saveAccount({ kind: 'oauth', did, handle: '', displayName: '', avatar: '' }, { activate: false });
    seen.add(did);
  }
  for (const session of listPasswordSessions()) {
    if (!session?.did) continue;
    const existing = listAccounts().find((item) => item.did === session.did);
    if (existing?.kind === 'password') {
      saveAccount({
        ...existing,
        handle: session.handle || existing.handle,
        displayName: session.displayName || existing.displayName,
        avatar: session.avatar || existing.avatar,
        session,
      }, { activate: false, front: false });
      continue;
    }
    if (existing) continue;
    saveAccount({
      kind: 'password',
      did: session.did,
      handle: session.handle || '',
      displayName: session.displayName || session.handle || '',
      avatar: session.avatar || '',
      session,
    }, { activate: false });
    seen.add(session.did);
  }
  if (before) setActiveDid(before);
  if (listAccounts().some((entry) => entry.did && !entry.handle)) hydrateAccountNames();
}

function within(work, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    Promise.resolve(work).then((value) => {
      clearTimeout(timer);
      resolve(value);
    }, (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });
}

async function boot() {
  api.setSessionLost((error) => {
    if (recoverPromise) return;
    const did = error?.sub || error?.did || '';
    recoverLostSession(did ? sessionEntry(did) : sessionEntry());
  });
  applyDesign(designOn());
  applyA11y(a11yPrefs());
  setupCall({
    toast,
    onStage() { showPresence($('call')); },
    onClear() { stopArcade(); },
    me() {
      const profile = account();
      return { did: myDid(), name: profile?.displayName || profile?.handle || 'Call' };
    },
  });
  setupShare({
    toast,
    onFile(file, extra) { appendShareFile(file, Boolean(extra?.mine)); },
    onStatus(text, progress) { paintShareLive(text, progress); },
    onPhase() { paintChatLock(); },
  });
  bind();
  loadPassword();
  const started = Date.now();
  const left = () => Math.max(400, 12000 - (Date.now() - started));
  let result = null;
  try {
    const mod = await within(import('./vendor/auth.js'), left());
    client = mod.createClient({
      onSessionDeleted(sub) {
        const current = getOauth()?.sub || '';
        if (!current || sub !== current) return;
        const entry = listAccounts().find((item) => item.did === sub) || { did: sub, kind: 'oauth', handle: '' };
        return recoverLostSession(entry);
      },
    });
    result = await within(client.init(), left());
  } catch (error) {
    if (error?.message !== 'timeout') oauthReady = error?.message || 'Sign in with Bluesky needs the published site, or http://127.0.0.1.';
  }
  try {
    await within(settleSession(result), left());
  } catch {
    /* a saved session can still be opened on the next visit */
  }
  try { await within(adoptStoredAccounts(), left()); } catch { /* the account list still shows what was saved */ }
  try { browsing = sessionStorage.getItem('libresky.browse') === '1'; } catch { browsing = false; }
  try { await within(loadMe(), left()); } catch { /* the feed can still open */ }
  try { await within(refreshCerts(false), 2000); } catch { /* checks still follow the handle */ }
  reportOpen();
  watchGifPlayers();
  clearBoot();
  route();
  syncToTop();
  if (signedIn()) closeGate();
  else if (offerSignIn()) openGate();
  offerTour();
  document.getElementById('boot-error')?.remove();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      refreshBadge();
      refreshCerts(true);
      if (signedIn() && followDeskPrefs().auto) runFollowBack(false);
      beatCensus();
    }
    pulsePresence(false);
    showPresence(document);
  });
  window.addEventListener('pagehide', () => {
    pulsePresence(true, 'away');
    reportClosed();
  });
  setInterval(() => { if (document.visibilityState === 'visible') refreshBadge(); }, 4000);
  setInterval(() => { pulsePresence(false); }, 60_000);
  setInterval(() => { if (document.visibilityState === 'visible') showPresence(document); }, 60000);
  setInterval(() => { if (document.visibilityState === 'visible') refreshCerts(true); }, 5 * 60 * 1000);
  window.addEventListener('resize', placeOpenLayers);
  window.addEventListener('scroll', placeOpenLayers, true);
  window.visualViewport?.addEventListener('resize', placeOpenLayers);
  window.visualViewport?.addEventListener('scroll', placeOpenLayers);
  armFollowBack();
}

function pageScroll(event) {
  if (performance.now() - layerOpenedAt < 450) return false;
  const target = event.target;
  if (!target || target === document || target === document.documentElement || target === document.body) return true;
  if (target.id === 'view' || target.classList?.contains('messages') || target.classList?.contains('center')) return true;
  return false;
}

function placeOpenLayers() {
  const menu = $('menu');
  if (layerOpen(menu)) {
    if (menu._anchor?.isConnected) placeMenu(menu, menu._anchor);
    else closeMenu();
  }
  const appMenu = $('app-menu');
  if (layerOpen(appMenu)) placeAppMenu();
  const card = $('hovercard');
  if (card && !card.hidden && card._anchor?.isConnected) placeHover(card, card._anchor);
}

boot().catch((error) => {
  clearBoot();
  const view = $('view');
  if (view) view.innerHTML = emptyHtml('LibreSky could not start', error.message || String(error));
});
