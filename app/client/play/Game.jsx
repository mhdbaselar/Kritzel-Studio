import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { requests } from '../../shared/protocol.json';
import { useText, useField } from '../hooks.js';
import { drawingSurface, invite, leave, send, store } from '../session.js';
import { Players, Scores } from '../roster.jsx';
import { Chat, MessageText } from './Chat.jsx';
import { Toolbar } from './Toolbar.jsx';

function Timer() {
  const clock = useField('clock'), t = useText();
  const sec = clock?.time;
  const time = Number.isInteger(sec) ? [Math.floor(sec / 60), sec % 60].map(n => String(n).padStart(2, '0')).join(':') : '—';
  return <strong className="timer" role="timer" aria-label={t('timeLeft')} data-urgent={clock?.timetype === 'Draw' && sec <= 10}>{time}</strong>;
}
function GameBar() {
  const t = useText(), lobby = useField('lobby'), cycle = useField('cycle'), phase = useField('phase');
  const drawing = useField('canDraw'), word = useField('word'), choosing = useField('choosing');
  const players = useField('players'), choices = useField('choices');
  const drawer = players.find(p => p.isDrawer)?.name || '';
  let prompt = t('betweenRounds');
  if (phase === 'Word') prompt = choices.length ? t('chooseWord') : t('choosingWord', { name: choosing || drawer });
  if (phase === 'Draw') prompt = drawing ? t('drawWord', { word }) : t('guessWord', { name: drawer });
  return <div className="game-bar"><div>{cycle && <small>{t('round', cycle)}</small>}<h1>{lobby?.lobbyName}</h1></div>
    <div className="prompt" aria-live="polite"><span id="game-prompt">{prompt}</span>
      {phase === 'Draw' && !drawing && <strong id="game-hint">{word}</strong>}</div><Timer/></div>;
}
function Board() {
  const t = useText(), host = useRef(null), heading = useRef(null);
  const choices = useField('choices'), connected = useField('connection') === 'connected';
  const results = useField('roundResults'), word = useField('word');
  useLayoutEffect(() => {
    const canvas = drawingSurface();
    host.current.append(canvas);
    canvas.setAttribute('aria-label', t('canvas'));
    return () => canvas.remove();
  }, [t]);
  useEffect(() => {
    if (choices.length && connected) heading.current?.focus();
  }, [choices, connected]);
  return <div className="board-panel"><div className="canvas-wrap">
    <div className="canvas-host" ref={host}/>
    {choices.length > 0 && <section className="overlay"><h2 ref={heading} id="word-picker-heading" tabIndex={-1}>{t('chooseWord')}</h2>
      <div id="word-choices" className="actions">{choices.map(word => <button key={word} disabled={!connected} onClick={() => send(requests.setWord, word)}>{word}</button>)}</div></section>}
    {results && !choices.length && <section className="overlay"><h2>{t('roundResults')}</h2>
      <p>{t('revealedWord', { word })}</p><Scores scores={results} id="round-scores" turn/></section>}
  </div><Toolbar/></div>;
}
function ChatPreview() {
  const t = useText(), chat = useField('chat');
  return <button className="chat-preview" onClick={() => store.update({ panel: 'chat' })}><small>{t('chatPreview')}</small>
    <span><MessageText message={chat.at(-1)}/></span></button>;
}
export function Game() {
  const t = useText(), panel = useField('panel'), drawing = useField('canDraw'), status = useField('connection');
  return <section className="game-view"><GameBar/>
    <div className="game-layout" data-panel={panel} data-drawing={drawing && status === 'connected'}>
      <aside className="card player-panel"><h2>{t('players')}</h2><Players id="game-players"/>
        <div className="player-actions"><button onClick={invite}>{t('invite')}</button><button onClick={leave}>{t('leaveLobby')}</button></div></aside>
      <Board/><Chat/><ChatPreview/>
    </div><nav className="game-nav" aria-label={t('game')}>{['game','chat','players'].map(key =>
      <button key={key} data-nav={key} aria-current={key === panel ? 'true' : undefined} onClick={() => store.update({ panel: key })}>{t(key)}</button>)}</nav></section>;
}
