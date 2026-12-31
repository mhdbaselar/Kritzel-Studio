import React, { memo, useEffect, useLayoutEffect, useRef } from 'react';
import { limits } from '../../shared/protocol.json';
import { useField, useText } from '../hooks.js';
import { sendChat, store } from '../session.js';

export const MessageText = memo(function MessageText({ message }) {
  const t = useText();
  if (!message) return t('chatEmpty');
  if (message.kind === 'guessed') return message.own ? t('guessedSelf') : t('guessedPlayer', { name: message.name });
  return <><strong>{message.own ? t('you') : message.name}</strong>{': ' + message.msg}</>;
});
function Feed() {
  const messages = useField('chat'), panel = useField('panel'), t = useText();
  const log = useRef(null), follow = useRef(true);
  useLayoutEffect(() => {
    if (follow.current && log.current.clientHeight) log.current.scrollTop = log.current.scrollHeight;
  }, [messages, panel]);
  return <div className="chat-feed" id="chat-feed" ref={log} role="log" tabIndex={0} aria-label={t('chat')}
    onScroll={({ currentTarget: el }) => { follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24; }}>
    {messages.length ? messages.map((message, i) => <p className="bubble" data-kind={message.kind} key={i}><MessageText message={message}/></p>) : <p>{t('chatEmpty')}</p>}
  </div>;
}
function Composer() {
  const t = useText(), draft = useField('draft'), sending = useField('sending'), allowed = useField('canChat');
  const connected = useField('connection') === 'connected', phase = useField('phase'), drawing = useField('canDraw');
  const label = t(phase === 'Draw' && !drawing ? 'guessInput' : 'chatInput');
  const composing = useRef(false), input = useRef(null);
  useEffect(() => {
    const el = input.current, controller = new AbortController(), options = { signal: controller.signal };
    el.addEventListener('compositionstart', () => { composing.current = true; }, options);
    el.addEventListener('compositionend', () => { composing.current = false; }, options);
    window.visualViewport?.addEventListener('resize', () => {
      if (document.activeElement === el) el.scrollIntoView({ block: 'nearest' });
    }, options);
    return () => controller.abort();
  }, []);
  return <><form className="chat-form" onSubmit={e => { e.preventDefault(); if (!composing.current) sendChat(); }}>
    <input ref={input} id="chat-input" aria-label={label} placeholder={label} enterKeyHint="send" autoComplete="off" maxLength={limits.chat}
      value={draft} required readOnly={!allowed || !connected} onChange={e => store.update({ draft: e.target.value })}
      onKeyDown={e => { if (e.key === 'Enter' && (composing.current || e.nativeEvent.isComposing || e.keyCode === 229)) e.preventDefault(); }}/>
    <button className="primary" disabled={!allowed || !connected || Boolean(sending)}>{t('send')}</button></form>
    {!allowed && <small>{t('chatLocked')}</small>}</>;
}
export function Chat() {
  const t = useText();
  return <aside className="card chat-panel"><h2>{t('chat')}</h2><Feed/><Composer/></aside>;
}
