'use client';
import { useRef, useState } from 'react';
// Filters the rows of the table that follows it (the next .wrap element). Runs in the browser, no reload.
export default function Search({ placeholder = 'Search' }) {
  const box = useRef(null);
  const [none, setNone] = useState(false);
  function filter(e) {
    const q = e.target.value.trim().toLowerCase();
    const wrap = box.current?.nextElementSibling;
    if (!wrap) return;
    let shown = 0;
    wrap.querySelectorAll('tbody tr').forEach(tr => {
      const hit = !q || tr.textContent.toLowerCase().includes(q);
      tr.style.display = hit ? '' : 'none';
      if (hit) shown++;
    });
    setNone(!!q && shown === 0);
  }
  return <div ref={box}>
    <input type="search" className="search" placeholder={placeholder} onChange={filter} aria-label={placeholder} />
    {none && <p className="mute">Nothing matches. Check the spelling or clear the search.</p>}
  </div>;
}
