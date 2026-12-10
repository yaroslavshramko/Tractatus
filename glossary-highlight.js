(() => {
  const root = document.getElementById('tractatus-tree');
  const name = 'glossary-term-match';
  let generation = 0;
  let indexPromise;
  const loadIndex = () => indexPromise ??= fetch('data/glossary-highlights-v2.json', {cache:'no-store'})
    .then(response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then(index => {
      if (index.schemaVersion !== 2 || !index.propositions) throw new Error('Invalid highlight index');
      return index.propositions;
    })
    .catch(error => { indexPromise = undefined; console.warn('Glossary highlighting unavailable:', error); return null; });

  function clear() {
    generation++;
    // Restore the original text nodes without disturbing inline markup or controls.
    const parents = new Set();
    root?.querySelectorAll('span.glossary-term-match').forEach(span => {
      parents.add(span.parentNode);
      span.replaceWith(...span.childNodes);
    });
    parents.forEach(parent => parent.normalize());
  }

  // Reconstruct the audited plain text, retaining a mapping to the rendered text nodes.
  // A paragraph-gap replaces two <br>s; aligned columns contain the same paragraphs
  // in separate containers. Buttons and the added footnote asterisk are not source text.
  function mapText(containers, source, addedAsterisk = false) {
    const nodes = [];
    let text = '';
    function walk(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        const start = text.length;
        text += node.nodeValue;
        nodes.push({node, start, end:text.length});
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.matches('button, script, style')) return;
        if (node.matches('br')) { text += '\n'; return; }
        if (node.matches('.paragraph-gap')) { text += '\n\n'; return; }
        // MathJax may replace an inline source formula. No approved glossary range
        // lies inside those formulas; retain their coordinate length, not the generated glyphs.
        if (node.matches('mjx-container')) {
          const formula = source.slice(text.length).match(/^\\\([\s\S]*?\\\)/);
          if (formula) text += formula[0];
          else text += '\u0000'; // mismatch: fail closed below
          return;
        }
        for (const child of node.childNodes) walk(child);
      }
    }
    containers.forEach((container, i) => {
      if (i) text += '\n\n';
      walk(container);
    });
    // Rendering appends spacing for commentary controls; proposition 1 has an extra
    // German footnote marker in the single-language view. Never guess at shifted text.
    if (!text.startsWith(source) || !(addedAsterisk ? /^\*? *$/ : /^ *$/).test(text.slice(source.length))) return null;
    return nodes;
  }

  function rangesFor(containers, source, spans, addedAsterisk = false) {
    if (!containers.length) return [];
    const nodes = mapText(containers, source, addedAsterisk);
    if (!nodes) return null;
    const ranges = [];
    for (const [start,end] of spans) {
      const pieces = nodes.filter(n => n.start < end && n.end > start)
        .map(n => ({node:n.node,start:Math.max(start,n.start)-n.start,end:Math.min(end,n.end)-n.start}));
      if (pieces.map(p => p.node.nodeValue.slice(p.start,p.end)).join('') !== source.slice(start,end)) return null;
      ranges.push(...pieces);
    }
    return ranges;
  }

  async function apply(proposition, context) {
    clear();
    const current = generation;
    if (!context?.de || !context?.uk || !proposition) return;
    // Retry once if the initial preload failed; do not abandon the first click.
    const index = await loadIndex() || await loadIndex();
    if (current !== generation || !index || !document.getElementById('tractatus')?.classList.contains('active-section')) return;
    const number = proposition.dataset.number;
    const data = index[number];
    const entry = data?.entries.find(e => e.de === context.de && e.uk === context.uk);
    const row = proposition.querySelector(':scope > .proposition-row');
    if (!entry || !row) return;
    const ranges = [];
    for (const [lang, single, aligned] of [
      ['uk', '.text', '.aligned-uk'], ['de', '.german-text', '.aligned-de']
    ]) {
      const views = [
        [...row.querySelectorAll(':scope > ' + single)],
        [...row.querySelectorAll(':scope > .aligned-paragraphs > ' + aligned)]
      ];
      views.forEach((containers, i) => {
        const mapped = rangesFor(containers, data[lang], entry.ranges[lang], number === '1' && lang === 'de' && i === 0);
        if (mapped) ranges.push(...mapped);
        else console.warn(`Glossary highlight: text changed or could not be mapped (${number}, ${lang}, ${i ? 'parallel' : 'single'}).`);
      });
    }
    // Use ordinary DOM spans in every browser, including Safari. Do not rely on
    // CSS Custom Highlight support or rendering of ranges in hidden reading modes.
    // Process right to left within each text node, preserving audited offsets.
    for (const {node,start,end} of ranges.reverse()) {
      node.splitText(end);
      const selected = node.splitText(start);
      const span = document.createElement('span');
      span.className = name;
      span.style.color = '#B22222';
      selected.replaceWith(span);
      span.append(selected);
    }
  }
  document.querySelectorAll('.nav-link, .site-title').forEach(link => link.addEventListener('click', clear));
  window.addEventListener('popstate', clear);
  const section = document.getElementById('tractatus');
  if (section) new MutationObserver(() => {
    if (!section.classList.contains('active-section')) clear();
  }).observe(section, {attributes:true, attributeFilter:['class']});
  window.glossaryHighlight = {apply, clear};
  // Begin loading as soon as the page opens, as in the original working test.
  loadIndex();
})();
