import React from 'react';
import { useField, useText } from './hooks.js';

export function Players({ id }) {
  const players = useField('players'), t = useText();
  return <ol id={id} className="players-list">{players.map((p, index) => <li className="player" key={index}>
    <span className="avatar" aria-hidden="true" data-color={index % 4}>{Array.from(p.name)[0]?.toUpperCase()}</span>
    <span className="player-profile"><strong>{p.name}</strong><small>{[p.isHost && t('host'), p.isDrawer && t('drawer')].filter(Boolean).join(' · ')}</small></span>
    <b aria-label={p.points + ' ' + t('score')}>{p.points}</b>
  </li>)}</ol>;
}
export function Scores({ id, scores = [], turn = false }) {
  const t = useText();
  return <ol className="result-list" id={id}>{scores?.map((row, i) => <li key={i}>
    <span className="rank">{i+1}</span><span>{row.name}</span><strong>{turn ? '+' + row.pointsAdded : row.points} {t('score')}</strong>
  </li>)}</ol>;
}
