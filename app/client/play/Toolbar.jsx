import React, { useEffect } from 'react';
import { board } from '../../shared/protocol.json';
import { useField, useText } from '../hooks.js';
import { command, store } from '../session.js';

const names = ['white', 'black', 'red', 'green', 'blue', 'yellow', 'magenta', 'cyan'];
export function Toolbar() {
  const t = useText(), selected = useField('tool'), drawing = useField('canDraw');
  const connected = useField('connection') === 'connected', undo = useField('canUndo');
  const { tool, sizes, color } = selected;
  function select(patch) { store.update({ tool: { ...selected, ...patch } }); }
  useEffect(() => {
    if (!drawing || !connected || !undo) return;
    function keydown(e) {
      if (e.defaultPrevented || e.repeat || e.isComposing || e.altKey || e.shiftKey || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return;
      if (e.target.closest?.('input, textarea, select, [contenteditable=true]') || document.querySelector('dialog[open]')) return;
      if (command('undo')) e.preventDefault();
    }
    document.addEventListener('keydown', keydown);
    return () => document.removeEventListener('keydown', keydown);
  }, [drawing, connected, undo]);
  if (!drawing || !connected) return null;
  return <div className="toolbar card"><div role="group" aria-label={t('colors')} className="palette">
    {[1,2,3,4,5,6,7,0].map(c => <button className="swatch" aria-label={t(names[c])} title={t(names[c])}
      aria-pressed={c === color} style={{'--swatch': board.colors[c]}} key={c} onClick={() => select({ color: c })}/>)}
  </div><div className="tool-row" role="group" aria-label={t('tools')}>{['pen','eraser','fill'].map(key =>
    <button key={key} aria-pressed={key === tool} onClick={() => select({ tool: key })}>{t(key)}</button>)}
    {board.sizes[tool] && <select aria-label={t(tool+'Size')} value={sizes[tool]} onChange={e => select({ sizes: { ...sizes, [tool]: Number(e.target.value) } })}>
      {board.sizes[tool].map(s => <option key={s} value={s}>{s} px</option>)}</select>}
    <button aria-label={t('undo')} title={t('undo')} disabled={!undo} onClick={() => command('undo')}>↶</button>
    <button aria-label={t('clear')} title={t('clear')} onClick={() => command('clear')}>{t('clear')}</button>
  </div></div>;
}
