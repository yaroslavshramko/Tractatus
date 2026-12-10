// Build the production index from the reviewed audit, without altering the corpus or glossary.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file));
const json = file => JSON.parse(read(file));
const blob = data => crypto.createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex');
const audit = json('glossary-highlight-audit.json');
for (const [file, sha] of Object.entries(audit.repeatAudit.sourceBlobs)) {
  if (blob(read(file)) !== sha) throw Error(`Audited source has changed: ${file}`);
}
const raw = { uk: {}, de: {} };
function walk(item) { raw.uk[item.number] = item.text; for (const child of item.children || []) walk(child); }
for (let i = 1; i <= 7; i++) {
  walk(json(`data/tractatus${i}.json`));
  Object.assign(raw.de, json(`data/tractatus${i}_de.json`));
}
const normalize = html => html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '');
// The corpus currently uses only &nbsp; in proposition text. Fail if a new entity needs mapping.
const decode = text => text.replace(/&(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]+);/gi, entity => {
  if (entity !== '&nbsp;') throw Error(`Unsupported HTML entity: ${entity}`);
  return '\u00a0';
});
const key = (de, uk, number) => JSON.stringify([de, uk, number]);
const expected = new Set(json('data/glossary.json').flatMap(e => e.uk.flatMap(u => u.occurrences.map(n => key(e.de, u.term, n)))));
const propositions = Object.create(null);
let rangeCount = 0;
for (const e of audit.entries) {
  if (!expected.delete(key(e.de, e.uk, e.proposition)) || e.status !== 'context_verified') throw Error(`Unexpected audit entry: ${e.de} ${e.proposition}`);
  const source = { uk: normalize(raw.uk[e.proposition]), de: normalize(raw.de[e.proposition]) };
  const p = propositions[e.proposition] ??= { uk: decode(source.uk), de: decode(source.de), entries: [] };
  const entry = { de: e.de, uk: e.uk, ranges: {} };
  for (const lang of ['uk', 'de']) {
    const ranges = e.selection[lang];
    if (!ranges.length) throw Error(`Empty selection: ${e.de} ${e.proposition} ${lang}`);
    entry.ranges[lang] = ranges.map(({text,start,end}, i) => {
      if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end <= start || end > source[lang].length || source[lang].slice(start,end) !== text || ranges.some((r,k)=>k!==i&&r.start<end&&start<r.end)) throw Error(`Invalid range: ${e.de} ${e.proposition} ${lang}`);
      const a = decode(source[lang].slice(0,start)).length, b = decode(source[lang].slice(0,end)).length;
      if (p[lang].slice(a,b) !== decode(text)) throw Error('Decoded coordinate mismatch');
      rangeCount++;
      return [a,b];
    });
  }
  p.entries.push(entry);
}
if (expected.size) throw Error(`Missing glossary records: ${expected.size}`);
const output = { schemaVersion: 2, auditBlob: blob(read('glossary-highlight-audit.json')), links: audit.entries.length, ranges: rangeCount, propositions };
// Keep the old endpoint available for tabs already running the earlier full-index script.
const serialized = JSON.stringify(output)+'\n';
for (const filename of ['glossary-highlights-v2.json', 'glossary-highlights.json']) {
  fs.writeFileSync(path.join(root, 'data', filename), serialized);
}
console.log(`${output.links} links, ${output.ranges} exact ranges, ${Object.keys(propositions).length} propositions`);
