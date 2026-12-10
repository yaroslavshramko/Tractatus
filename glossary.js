(() => {
  const body = document.getElementById('glossary-body');
  const filter = document.getElementById('glossary-filter');
  if (!body || !filter) return;

  let entries = [];

  const escapeHtml = (value) => String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');

  const ukrainianTerms = (item) => Array.isArray(item.uk)
    ? item.uk
    : [{ term: item.uk, occurrences: item.occurrences || [] }];

  const renderUkrainian = (item) => {
    const terms = ukrainianTerms(item);
    return terms.map((entry, index) => {
      const occurrences = Array.isArray(entry.occurrences) ? entry.occurrences : [];
      return `<button type="button" class="glossary-uk-term" data-de="${escapeHtml(item.de)}" data-uk="${escapeHtml(entry.term)}" data-occurrences="${escapeHtml(JSON.stringify(occurrences))}">${escapeHtml(entry.term)}${index < terms.length - 1 ? ',' : ''}</button>${index < terms.length - 1 ? ' ' : ''}`;
    }).join('');
  };

  const render = (items) => {
    body.innerHTML = '';
    for (const item of items) {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td><i>${item.de === "sinnlich wahrnehmbar" ? "sinnlich<br>wahrnehmbar" : escapeHtml(item.de)}</i></td>
        <td>${renderUkrainian(item)}<div class="glossary-occurrences" hidden></div></td>
        <td>${escapeHtml(item.ogden || '—')}</td>
        <td>${escapeHtml(item.pears || '—')}</td>`;
      body.appendChild(row);
    }
  };

  // Navigate to a proposition from any glossary entry.
  const openProposition = async (number, fromHistory = false, sourceRow = null, context = null) => {
    await window.tractatusReady;
    const tree = document.getElementById('tractatus-tree');
    const proposition = [...(tree?.querySelectorAll('.proposition') || [])]
      .find(element => element.dataset.number === number);
    if (!proposition) return;
    const destination = { section: 'tractatus', number, context };
    if (!fromHistory) {
      const source = {
        section: 'glossary',
        filter: filter.value,
        scrollY: window.scrollY,
        rowIndex: Array.from(body.rows).indexOf(sourceRow),
        term: sourceRow?.querySelector('.glossary-occurrences')?.dataset.activeTerm
      };
      history.replaceState({ glossaryNavigation: source }, '', '#glossary');
      history.pushState({ glossaryNavigation: destination }, '', '#tractatus');
    } else if (history.state?.glossaryNavigation?.number !== number) {
      return;
    }
    showSection('tractatus');
    window.glossaryHighlight?.apply(proposition, context);
    history.replaceState({ glossaryNavigation: destination }, '', '#tractatus');
    let parent = proposition.parentElement?.closest('.proposition');
    while (parent) {
      parent.classList.add('open');
      parent.querySelector(':scope > .proposition-row')?.setAttribute('aria-expanded', 'true');
      parent = parent.parentElement?.closest('.proposition');
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      proposition.querySelector(':scope > .proposition-row')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }));
  };

  // Restore only history entries created by glossary navigation.
  window.addEventListener('popstate', (event) => {
    const state = event.state?.glossaryNavigation;
    if (!state || location.hash !== '#' + state.section) return;
    if (state.section === 'tractatus') {
      openProposition(state.number, true, null, state.context);
      return;
    }
    if (state.section !== 'glossary') return;
    showSection('glossary');
    history.replaceState(event.state, '', '#glossary');
    if (filter.value !== state.filter) {
      filter.value = state.filter;
      filter.dispatchEvent(new Event('input'));
    }
    const row = body.rows[state.rowIndex];
    const panel = row?.querySelector('.glossary-occurrences');
    if (panel && (panel.hidden || panel.dataset.activeTerm !== state.term)) {
      [...row.querySelectorAll('.glossary-uk-term')]
        .find(term => term.textContent === state.term)?.click();
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (location.hash === '#glossary') {
        window.scrollTo({ top: state.scrollY, behavior: 'instant' });
      }
    }));
  });

  body.addEventListener('click', (event) => {
    const link = event.target.closest('[data-glossary-proposition]');
    if (link) {
      openProposition(link.dataset.glossaryProposition, false, link.closest('tr'), {de:link.dataset.de, uk:link.dataset.uk});
      return;
    }
    const term = event.target.closest('.glossary-uk-term');
    if (!term) return;

    const panel = term.closest('td').querySelector('.glossary-occurrences');
    const occurrences = JSON.parse(term.dataset.occurrences || '[]');

    if (!panel.hidden && panel.dataset.activeTerm === term.textContent) {
      panel.hidden = true;
      panel.dataset.activeTerm = '';
      return;
    }

    panel.dataset.activeTerm = term.textContent;
    panel.innerHTML = occurrences.length
      ? occurrences.map(number => `<button type="button" class="glossary-uk-term glossary-occurrence" data-glossary-proposition="${escapeHtml(number)}" data-de="${escapeHtml(term.dataset.de)}" data-uk="${escapeHtml(term.dataset.uk)}">${escapeHtml(number)}</button>`).join(' · ')
      : '<span class="glossary-no-occurrences">Положення ще не вказані.</span>';
    panel.hidden = false;
  });

  filter.addEventListener('input', () => {
    const q = filter.value.trim().toLocaleLowerCase('uk');
    if (!q) return render(entries);
    render(entries.filter(item => [
      item.de,
      ukrainianTerms(item).map(entry => entry.term).join(', '),
      item.ogden,
      item.pears
    ].some(value => String(value || '').toLocaleLowerCase('uk').includes(q))));
  });

  fetch('data/glossary.json?v=20261210-reviewed', {cache:'no-store'})
    .then(response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then(data => {
      entries = data;
      render(entries);
    })
    .catch(error => {
      console.error('Не вдалося завантажити глосарій:', error);
      body.innerHTML = '<tr><td colspan="4">Не вдалося завантажити глосарій.</td></tr>';
    });
})();