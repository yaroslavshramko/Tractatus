(() => {
  const root = document.getElementById('tractatus-tree');
  const configReady = fetch('data/glossary-highlights.json?v=20261210-test', {cache:'no-store'})
    .then(response => { if (!response.ok) throw new Error(response.status); return response.json(); })
    .catch(error => { console.warn('Glossary highlighting unavailable:', error); return {}; });
  let generation = 0;
  const name = 'glossary-term-match';
  function clear() {
    generation++;
    if (window.CSS?.highlights) CSS.highlights.delete(name);
    root?.querySelectorAll('span.glossary-term-match').forEach(span => span.replaceWith(...span.childNodes));
  }
  // Match complete Unicode words; optional capture groups mark only the separated components.
  function matches(text, pattern, groups) {
    if (!pattern) return [];
    const regex = new RegExp('(?<![\\p{L}\\p{M}])(?:' + pattern + ')(?![\\p{L}\\p{M}])', 'gidu');
    return [...text.matchAll(regex)].flatMap(match =>
      (groups || [0]).map(group => match.indices[group]).filter(Boolean));
  }
  function rangesFor(container, pattern, groups) {
    const nodes = [];
    let text = '';
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode(node) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          if (node.matches('button, svg, math, mjx-container, script, style, table, .truth-scheme, .comment, [aria-hidden="true"]')) return NodeFilter.FILTER_REJECT;
          if (node.matches('br, .paragraph-gap')) return NodeFilter.FILTER_ACCEPT;
          return NodeFilter.FILTER_SKIP;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeType === Node.ELEMENT_NODE) { text += '\n'; continue; }
      const start = text.length;
      text += node.nodeValue;
      nodes.push({node, start, end:text.length});
    }
    return matches(text, pattern, groups).flatMap(([start,end]) => nodes
      .filter(n => n.start < end && n.end > start)
      .map(n => ({node:n.node,start:Math.max(start,n.start)-n.start,end:Math.min(end,n.end)-n.start})));
  }
  async function apply(proposition, context) {
    clear();
    const current = generation;
    if (!context?.de || !context?.uk) return;
    const config = await configReady;
    if (current !== generation || !document.getElementById('tractatus')?.classList.contains('active-section')) return;
    const entry = Object.hasOwn(config, context.de) ? config[context.de] : null;
    if (!entry || !Object.hasOwn(entry.uk,context.uk)) return;
    const exception = entry.exceptions?.[proposition.dataset.number] || {};
    const row = proposition.querySelector(':scope > .proposition-row');
    if (!row) return;
    const ranges = [];
    for (const [selector, pattern, groups] of [
      [':scope > .text, :scope > .aligned-paragraphs > .aligned-uk', exception.uk ?? entry.uk[context.uk], exception.groupsUk],
      [':scope > .german-text, :scope > .aligned-paragraphs > .aligned-de', exception.de ?? entry.de, exception.groupsDe]
    ]) {
      for (const container of row.querySelectorAll(selector)) ranges.push(...rangesFor(container,pattern,groups));
    }
    if (window.CSS?.highlights && typeof Highlight === 'function') {
      CSS.highlights.set(name, new Highlight(...ranges.map(({node,start,end}) => {
        const range = document.createRange(); range.setStart(node,start); range.setEnd(node,end); return range;
      })));
    } else {
      // Insert only text spans, never replace HTML or elements with event listeners.
      for (const {node,start,end} of ranges.reverse()) {
        const tail = node.splitText(end);
        const selected = node.splitText(start);
        const span = document.createElement('span');
        span.className = name;
        selected.replaceWith(span);
        span.append(selected);
      }
    }
  }
  document.querySelectorAll('.nav-link, .site-title').forEach(link => link.addEventListener('click', clear));
  window.addEventListener('popstate', clear);
  const section = document.getElementById('tractatus');
  if (section) new MutationObserver(() => {
    if (!section.classList.contains('active-section')) clear();
  }).observe(section, {attributes:true, attributeFilter:['class']});
  window.glossaryHighlight = {apply, clear, matches};
})();