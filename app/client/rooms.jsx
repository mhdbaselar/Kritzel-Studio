import React, { useState } from 'react';
import { limits, requests } from '../shared/protocol.json';
import { enter, invite, join, leave, loadLobbies, navigate, notify, request, store } from './session.js';
import { useField, useText, useBusy } from './hooks.js';
import { Players, Scores } from './roster.jsx';

export function Home() {
  const t = useText(), busy = useBusy(), invited = useField('invitation');
  const username = useField('username');
  return <><section className="hero">
    <div className="intro">
      <h1>{t('heroLine1')} <em>{t('heroLine2')}</em></h1>
      <p className="lead">{invited ? t('inviteTitle') : t('intro')}</p>
      <form className="entry" onSubmit={e => {
        e.preventDefault();
        enter(e.currentTarget.elements.nickname.value, e.nativeEvent.submitter?.value === 'create' ? 'create' : 'lobbies');
      }}>
        <label>{t('username')}<input name="nickname" autoComplete="nickname" placeholder={t('namePlaceholder')} maxLength={limits.name} defaultValue={username} required/></label>
        <div className="actions"><button className="primary" value="join" disabled={busy}>{t('joinLobbies')} <i aria-hidden="true">↗</i></button>
          <button value="create" disabled={busy}>{t('createLobby')}</button></div>
      </form>
    </div>
    <div className="sketchboard" aria-hidden="true">
      <div className="sketch-sheet"><span className="tape"/><img src="./kritzel-sketch.webp" width="600" height="450" alt="" fetchPriority="high"/></div>
      <span className="scribble">✳</span><span className="pencil"/>
    </div>
  </section>
  <section className="how"><h2>{t('howTo')}</h2><div className="steps">
    {[['✎','howDraw'], ['?','howGuess'], ['★','howScore']].map(([icon, key]) => <article key={key}>
      <span className="step-icon" aria-hidden="true">{icon}</span><div><h3>{t(key)}</h3><p>{t(key+'Text')}</p></div>
    </article>)}
  </div></section></>;
}

export function Lobbies() {
  const rooms = useField('lobbies'), status = useField('lobbyListStatus'), busy = useBusy(), t = useText();
  return <section className="page"><div className="page-top"><div><h1>{t('lobbies')}</h1><p>{t('lobbyIntro')}</p></div>
    <button className="primary" onClick={() => navigate('create')}>{t('createLobby')}</button></div>
    <div className="actions"><button onClick={loadLobbies} disabled={busy || status === 'loading'}>{t('refresh')}</button>
      <button disabled={busy} onClick={() => request('join', requests.joinRandomLobby)}>{t('random')}</button></div>
    {status === 'loading' || status === 'error' || !rooms.length ? <p role="status" className="empty">{t(status === 'error' ? 'listError' : status === 'loading' ? 'loadingLobbies' : 'emptyLobbies')}</p> : null}
    <div className="room-grid">{rooms.map(room => {
      const full = room.currentPlayers >= room.maxPlayers;
      return <article className="card lobby-card" key={room.lobbyID}><div className="tags"><span>{t(room.isPublic ? 'public' : 'private')}</span><span>{t(room.status)}</span></div>
        <h2>{room.lobbyName}</h2><p>{t('occupancy', { current: room.currentPlayers, max: room.maxPlayers })}</p>
        <button disabled={full || busy} onClick={() => join(room)}>{t(full ? 'full' : 'join')}</button></article>;
    })}</div></section>;
}
export function CreateRoom() {
  const t = useText(), busy = useBusy(), [visibility, setVisibility] = useState('public');
  function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    if (!f.lobbyName.trim() || (visibility === 'private' && !f.code?.trim())) return notify('invalidLobby');
    request('create', requests.createLobby, { lobbyName: f.lobbyName.trim(), isPublic: visibility === 'public', code: f.code?.trim() || '',
      roundCount: Number(f.roundCount), roundTimer: Number(f.roundTimer), playerCount: Number(f.playerCount) });
  }
  return <section className="page narrow"><h1>{t('createLobby')}</h1><p>{t('createIntro')}</p>
    <form className="card fields" id="create-form" onSubmit={submit}>
      <label>{t('lobbyName')}<input autoFocus required name="lobbyName" placeholder={t('lobbyPlaceholder')} maxLength={limits.lobbyName}/></label>
      <div className="field-grid">{[['roundCount','roundCount',5],['roundTimer','roundTimer',60],['playerCount','maxPlayers',8]].map(([key,label,value]) =>
        <label key={key}>{t(label)}<input type="number" name={key} min={limits[key][0]} max={limits[key][1]} defaultValue={value} required/></label>)}
        <label>{t('visibility')}<select value={visibility} onChange={e => setVisibility(e.target.value)}>
          <option value="public">{t('public')}</option><option value="private">{t('private')}</option></select></label>
      </div>
      <small>{t('roundCountHint')}</small>
      {visibility === 'private' && <label>{t('code')}<input type="password" name="code" autoComplete="new-password" maxLength={limits.code} required/></label>}
      <div className="actions"><button type="submit" disabled={busy} className="primary">{t('createLobby')}</button><button type="button" onClick={() => navigate('lobbies')}>{t('back')}</button></div>
    </form></section>;
}

export function Waiting() {
  const lobby = useField('lobby'), players = useField('players'), busy = useBusy(), t = useText();
  if (!lobby) return null;
  const ready = players.length >= 2;
  return <section className="page"><div className="page-top"><div><span className="label">{t('waiting')}</span><h1>{lobby.lobbyName}</h1>
    <p role="status">{t(lobby.isHost ? ready ? 'readyToStart' : 'waitingForPlayers' : 'waitingForHost')}</p></div><button onClick={invite}>{t('invite')}</button></div>
    <div className="room-grid"><section className="card"><h2>{t('players')}</h2><Players id="room-players"/></section>
      <section className="card"><dl>{[['visibility',t(lobby.isPublic ? 'public' : 'private')],['roundCount',lobby.roundCount],['roundTimer',lobby.roundTimer],
        ['maxPlayers',lobby.maxPlayers],['dictionary',t('germanDictionary')]].map(([key,value]) => <div key={key}><dt>{t(key)}</dt><dd>{value}</dd></div>)}</dl>
        <div className="actions">{lobby.isHost && <button disabled={!ready || busy} className="primary" onClick={() => request('start', requests.startGame)}>{t('startGame')}</button>}
          <button onClick={leave}>{t('leaveLobby')}</button></div></section>
    </div></section>;
}

export function Final() {
  const t = useText(), scores = useField('gameResults'), last = useField('roundResults'), word = useField('word');
  return <section className="page narrow"><h1>{t('finalResults')}</h1>
    {scores?.length > 0 && <p className="lead">{t('winner', { name: scores[0].name })}</p>}
    <div className="card"><Scores id="final-scores" scores={scores}/>
      {last?.length > 0 && <><h2>{t('lastTurn')}</h2><p>{t('revealedWord', { word })}</p><Scores scores={last} turn/></>}
      <div className="actions"><button className="primary" onClick={() => store.update({ view: 'waiting' })}>{t('backToRoom')}</button><button onClick={leave}>{t('leaveLobby')}</button></div>
    </div></section>;
}
