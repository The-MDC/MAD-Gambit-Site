// Renders the data room from manifest.json. Each doc: { "title", "file", "type", "note" }.
// "file" is a path under /dataroom/docs/, so it sits behind the same login.
(async function () {
  const nav = document.getElementById('nav');
  const host = document.getElementById('sections');
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  let data;
  try {
    const res = await fetch('/dataroom/manifest.json', { credentials: 'same-origin', cache: 'no-store' });
    if (!res.ok) throw new Error(String(res.status));
    data = await res.json();
  } catch (e) {
    host.appendChild(el('p', 'empty', 'The document list could not load. Refresh the page or sign in again.'));
    return;
  }

  for (const s of data.sections) {
    const a = el('a', null, s.title);
    a.href = '#' + s.id;
    nav.appendChild(a);

    const sec = el('section', 'sec');
    sec.id = s.id;
    sec.appendChild(el('h2', null, s.title));
    if (s.summary) sec.appendChild(el('p', 'sum', s.summary));

    if (!s.docs || !s.docs.length) {
      sec.appendChild(el('p', 'empty', 'Documents for this section are being added.'));
    } else {
      const ul = el('ul', 'docs');
      for (const d of s.docs) {
        if (typeof d.file !== 'string' || !d.file.startsWith('/dataroom/docs/')) continue;
        const li = el('li');
        const link = el('a', null, d.title || d.file.split('/').pop());
        link.href = d.file;
        link.target = '_blank';
        link.rel = 'noopener';
        li.appendChild(link);
        if (d.type) li.appendChild(el('span', 'type', d.type));
        if (d.note) li.appendChild(el('p', 'note', d.note));
        ul.appendChild(li);
      }
      sec.appendChild(ul);
    }
    host.appendChild(sec);
  }
  const c = el('a', null, 'Contact');
  c.href = '#contact';
  nav.appendChild(c);
})();
