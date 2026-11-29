// A list to pick from that filters as you type: "+ Add object…" and the "+ add" of a list of names.
// Typing narrows it to the items whose label (or id) contains the text anywhere ("watc" finds the
// wristwatch and the pocket watch); arrow keys move, Enter picks, Escape closes. Groups keep their
// headings while they have a match.
import React from 'react';

export type PickItem = {value: string; label: string};
export type PickGroup = {label?: string; items: PickItem[]};

export const Picker: React.FC<{placeholder: string; groups: PickGroup[]; onPick: (value: string) => void; small?: boolean}> = ({placeholder, groups, onPick, small}) => {
  const [q, setQ] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [at, setAt] = React.useState(0);
  const box = React.useRef<HTMLDivElement>(null);
  const list = React.useRef<HTMLDivElement>(null);
  const t = q.trim().toLowerCase();
  const shown = groups.map((g) => ({...g, items: g.items.filter((it) => !t || it.label.toLowerCase().includes(t) || it.value.toLowerCase().includes(t))})).filter((g) => g.items.length);
  const flat = shown.flatMap((g) => g.items);
  React.useEffect(() => { setAt(0); }, [t]);
  // close when the focus or a click goes elsewhere
  React.useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) { setOpen(false); setQ(''); } };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);
  // keep the highlighted item in view
  React.useEffect(() => { list.current?.querySelector('.pk-item.on')?.scrollIntoView({block: 'nearest'}); }, [at, open]);
  const pick = (v: string) => { onPick(v); setQ(''); setOpen(false); };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setAt((a) => Math.min(flat.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAt((a) => Math.max(0, a - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (open && flat[at]) pick(flat[at].value); else setOpen(true); }
    else if (e.key === 'Escape') { setOpen(false); setQ(''); }
  };
  let n = -1;
  return <div className={`picker${small ? ' sm' : ''}`} ref={box}>
    <input type="text" value={q} placeholder={placeholder} aria-label={placeholder} role="combobox" aria-expanded={open}
      onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onKeyDown={key} />
    {open && <div className="pk-list" ref={list} role="listbox">
      {flat.length === 0 && <div className="pk-none">Nothing called "{q}"</div>}
      {shown.map((g, gi) => <React.Fragment key={g.label ?? gi}>
        {g.label && <div className="pk-group">{g.label}</div>}
        {g.items.map((it) => { n++; const i = n;
          return <div key={it.value} role="option" aria-selected={i === at} className={`pk-item${i === at ? ' on' : ''}`}
            onMouseEnter={() => setAt(i)} onMouseDown={(e) => { e.preventDefault(); pick(it.value); }}>{it.label}</div>; })}
      </React.Fragment>)}
    </div>}
  </div>;
};
