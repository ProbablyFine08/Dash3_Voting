import { useEffect, useId, useMemo, useState, type KeyboardEvent } from 'react';
import './CandidateSelect.css';

type Option = { id: string; name: string };
type Props = {
  label: string;
  options: Option[];
  value: string;                 // selected candidate id ('' = none)
  onChange: (id: string) => void;
};

// lowercase and strip accents so "Dasmarinas" matches "Dasmariñas"
const norm = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function CandidateSelect({ label, options, value, onChange }: Props) {
  const uid = useId();
  const inputId = `${uid}-input`;
  const listId = `${uid}-list`;

  const selected = options.find(o => o.id === value);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const filtered = useMemo(() => {
    const q = norm(query.trim());
    return q ? options.filter(o => norm(o.name).includes(q)) : options;
  }, [options, query]);

  useEffect(() => { setActive(0); }, [query, open]);

  useEffect(() => {
    if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open, listId]);

  const choose = (o: Option) => {
    onChange(o.id);
    setQuery('');
    setOpen(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) setOpen(true);
      else setActive(i => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && open && filtered[active]) {
      e.preventDefault();
      choose(filtered[active]);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      setOpen(false);
      setQuery('');
    }
  };

  return (
    <div className="cs">
      <label htmlFor={inputId} className="cs-label">{label}</label>
      <input
        id={inputId}
        className="cs-input"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && filtered[active] ? `${listId}-${active}` : undefined}
        autoComplete="off"
        placeholder={selected?.name ?? 'Type to search…'}
        value={open ? query : selected?.name ?? ''}
        onFocus={() => setOpen(true)}
        onBlur={() => { setOpen(false); setQuery(''); }}
        onChange={e => { setQuery(e.target.value); setOpen(true); }}
        onKeyDown={onKeyDown}
      />

      {open && (
        <ul id={listId} role="listbox" className="cs-list">
          {filtered.length === 0 && <li className="cs-empty">No matching name</li>}
          {filtered.map((o, i) => (
            <li
              key={o.id}
              id={`${listId}-${i}`}
              className="cs-option"
              role="option"
              aria-selected={i === active}
              onMouseDown={e => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(o)}
            >
              {o.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}