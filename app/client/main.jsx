import React, { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { useText, useField, useBusy } from './hooks.js';
import { connection, navigate, preference, request, store } from './session.js';
import { requests, limits } from '../shared/protocol.json';
import { Home, Lobbies, CreateRoom, Waiting, Final } from './rooms.jsx';
import { Game } from './play/Game.jsx';
import './styles/studio.css';
import './styles/game.css';

function Header() {
  const t = useText();
  const status = useField('connection');
  const theme = useField('theme');
  const language = useField('language');
  const lobby = useField('lobby');
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.theme = theme;
  }, [theme, language]);
  return <header><div className="topline">
    <button className="brand" disabled={Boolean(lobby)} onClick={() => navigate('home')} aria-label={t('home')}>
      <span className="brand-mark" aria-hidden="true">✎</span>Kritzel<span className="studio">Studio</span>
    </button>
    <div className="utilities">
      <span className="connection" role="status" data-online={status === 'connected'}>{t(status)}</span>
      {status === 'failed' && <button onClick={() => connection.connect()}>{t('retry')}</button>}
      <select aria-label={t('language')} value={language} onChange={e => preference('language', e.target.value)}>
        <option value="de">DE</option><option value="en">EN</option>
      </select>
      <button className="theme" title={t('theme')} aria-label={t('theme')} onClick={() => preference('theme', theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? '☀' : '☾'}</button>
    </div>
  </div></header>;
}

function Notice() {
  const notice = useField('notice'), room = useField('privateRoom'), t = useText();
  return notice && !room && <div className="notice" role="status" data-tone={notice.tone}>{t(notice.key)}</div>;
}
function RoomDialog() {
  const room = useField('privateRoom'), link = useField('manualLink');
  const t = useText(), busy = useBusy(), notice = useField('notice');
  const ref = useRef(null);
  useEffect(() => {
    if (!room && !link) return;
    const dialog = ref.current;
    dialog.showModal();
    if (link) dialog.querySelector('input').select();
    return () => dialog.close();
  }, [room, link]);
  if (!room && !link) return null;
  const close = () => store.update({ privateRoom: null, manualLink: null, notice: null });
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={close}>
    <h2 id="dialog-title">{t(room ? 'privateTitle' : 'inviteManual')}</h2>
    {room ? <form onSubmit={e => {
      e.preventDefault();
      request('join', requests.joinLobby, { lobbyID: room.lobbyID, code: e.currentTarget.elements.code.value.trim() });
    }}>
      <p>{t('privateHelp', { name: room.lobbyName })}</p>
      <label>{t('code')}<input name="code" type="password" autoFocus required maxLength={limits.code}/></label>
      {notice && <p role="status">{t(notice.key)}</p>}
      <div className="actions"><button type="button" onClick={close}>{t('cancel')}</button><button className="primary" disabled={busy}>{t('join')}</button></div>
    </form> : <><input id="manual-link" aria-label={t('inviteManual')} value={link} readOnly/><button onClick={close}>{t('close')}</button></>}
  </dialog>;
}
const screens = { home: Home, lobbies: Lobbies, create: CreateRoom, waiting: Waiting, game: Game, final: Final };
function App() {
  const view = useField('view');
  const Screen = screens[view];
  const main = useRef(null);
  useEffect(() => {
    if (view !== 'home' && !document.querySelector('#word-picker-heading')) main.current.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [view]);
  return <><Header/><main ref={main} tabIndex={-1} className={view === 'game' ? 'wide' : ''}>
    <Notice/><Screen/>
  </main><RoomDialog/></>;
}
createRoot(document.getElementById('root')).render(<App/>);
connection.connect();
