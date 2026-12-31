import { requests, responses, limits } from '../shared/protocol.json';
import { readPreference, savePreference } from './translations/index.js';
import { createConnection, socketUrl } from './network/socket.js';
import { createStore, initialState, updateFromMessage } from './state/game-state.js';
import { createCanvas } from './drawing/canvas.js';

export const store = createStore(initialState({
  language: readPreference('language', navigator.language.startsWith('de') ? 'de' : 'en'),
  username: readPreference('username'),
  theme: readPreference('theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
  invitation: new URL(location.href).searchParams.get('lobby'),
  privateRoom: null, manualLink: null, draft: '', sending: null
}));
let board, canvas, pendingTimeout, listTimeout, chatTimeout;

export function drawingSurface() {
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'canvas';
    canvas.setAttribute('role', 'img');
    board = createCanvas(canvas, action => connection.send(requests.draw, action));
    configureBoard(store.get());
  }
  return canvas;
}

function configureBoard(state) {
  const { tool, color, sizes } = state.tool;
  board?.configure(state.canDraw && state.connection === 'connected', { tool, color, thickness: sizes[tool] ?? sizes.pen });
}

store.subscribe((state, last) => {
  if (state.tool !== last.tool || state.canDraw !== last.canDraw || state.connection !== last.connection) configureBoard(state);
});
export const command = name => board?.command(name);
export function preference(key, value) {
  savePreference(key, value);
  store.update({ [key]: value });
}
export const notify = (key, tone = 'error') => store.update({ notice: { key, tone } });

export const connection = createConnection({
  url: () => socketUrl(window.KRITZEL_CONFIG?.wsUrl, location.href),
  onStatus(connection) {
    const patch = { connection };
    if (connection !== 'connected') {
      Object.assign(patch, { canDraw: false, canUndo: false, pending: null, sending: null });
      if (store.get().lobbyListStatus === 'loading') patch.lobbyListStatus = 'error';
    }
    store.update(patch);
  },
  onMessage({ type, data, ...fields }) {
    if (type === responses.canvas2D || type === responses.pointList) {
      drawingSurface();
      return type === responses.canvas2D ? board.snapshot(data) : board.points(data);
    }
    if (type === responses.drawAck) return board?.acknowledge(data);
    if (type === responses.initWhiteCanvas) return board?.clear();
    const s = store.get();
    const patch = updateFromMessage(s, { type, data, ...fields });
    if (type === responses.menu) {
      board?.clear();
      Object.assign(patch, { sending: null, draft: '', privateRoom: null, manualLink: null });
    }
    if (type === responses.showLobbyContent) {
      patch.privateRoom = null;
      clearInvitation();
    }
    if (type === responses.clock && s.pending?.kind === 'start') patch.pending = null;
    if (type === responses.error && data === 'cannotStart') patch.pending = null;
    if (type === responses.error && data === 'chatRejected') patch.sending = null;
    if (type === responses.chatMsg && fields.own && s.sending && (fields.kind === 'guessed' || data === s.sending)) {
      patch.sending = null;
      if (s.draft.trim() === s.sending) patch.draft = '';
    }
    store.update(patch);
    if (type === responses.menu) {
      if (s.username) connection.send(requests.setName, { name: s.username });
      if (store.get().view === 'lobbies') loadLobbies();
    }
    if (type === responses.lobbyList) {
      clearTimeout(listTimeout);
      if (s.invitation && s.view === 'lobbies') {
        const room = data.find(item => item.inviteId === s.invitation);
        clearInvitation();
        if (room) join(room);
        else notify('inviteMissing');
      }
    }
  }
});

export function send(type, body) {
  if (connection.send(type, body)) return true;
  notify('offlineAction');
  return false;
}

export function request(kind, type, body) {
  if (store.get().pending || !send(type, body)) return;
  const pending = { kind };
  store.update({ pending, notice: null });
  clearTimeout(pendingTimeout);
  pendingTimeout = setTimeout(() => {
    if (store.get().pending === pending) {
      store.update({ pending: null });
      notify('requestTimeout');
    }
  }, 6500);
}

export function loadLobbies() {
  clearTimeout(listTimeout);
  const queued = connection.send(requests.getLobbyList);
  store.update({ lobbyListStatus: queued ? 'loading' : 'error' });
  if (queued) listTimeout = setTimeout(() => store.update({ lobbyListStatus: 'error' }), 6500);
}

export function navigate(view) {
  if (store.get().lobby || store.get().pending) return;
  store.update({ view, notice: null, privateRoom: null });
  if (view === 'lobbies') loadLobbies();
}
export function enter(name, view) {
  name = name.trim();
  if (!name || name.length > limits.name) return notify('invalidName');
  if (send(requests.setName, { name })) {
    preference('username', name);
    navigate(view);
  }
}

function clearInvitation() {
  if (!store.get().invitation) return;
  const url = new URL(location.href);
  url.searchParams.delete('lobby');
  history.replaceState(null, '', url);
  store.update({ invitation: null });
}
export function join(room) {
  if (room.currentPlayers >= room.maxPlayers) return notify('joinFailed');
  if (room.isPublic) request('join', requests.joinLobby, { lobbyID: room.lobbyID });
  else store.update({ privateRoom: room, notice: null });
}
export async function invite() {
  const lobby = store.get().lobby;
  if (!lobby) return;
  const url = new URL(location.href);
  url.searchParams.set('lobby', lobby.inviteId);
  try {
    await navigator.clipboard.writeText(url.href);
    notify('copied', 'success');
  } catch {
    store.update({ manualLink: url.href });
  }
}
export function leave() {
  const s = store.get();
  if (s.connection === 'connected') return request('leave', requests.leaveLobby);
  connection.forgetSession();
  board?.clear();
  store.update({ ...updateFromMessage({ ...s, pending: { kind: 'leave' } }, { type: responses.menu, data: null }),
    draft: '', sending: null, manualLink: null });
  connection.connect();
}
export function sendChat() {
  const { draft, sending, canChat } = store.get();
  const message = draft.trim();
  if (!message || sending || !canChat || !send(requests.addChatMsg, { message })) return;
  store.update({ sending: message });
  clearTimeout(chatTimeout);
  chatTimeout = setTimeout(() => {
    if (store.get().sending === message) {
      store.update({ sending: null });
      notify('requestTimeout');
    }
  }, 4500);
}
