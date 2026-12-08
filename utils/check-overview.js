// Fails when claude/docs/project-overview.md no longer matches the repo, so the AI's
// project summary cannot silently drift. Run: `npm run check:overview` (also in CI).
// Checks: the feature inventory counts, the tag counts, and that every Page Object is listed;
// then traceability: spec titles match docs/test-cases/ and `@critical` matches `Priority: High`.
const fs = require('fs');
const path = require('path');

const OVERVIEW = 'claude/docs/project-overview.md';
const overview = fs.readFileSync(OVERVIEW, 'utf8');
const errors = [];

const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');
const count = (text, re) => (text.match(re) || []).length;

function specFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return specFiles(p);
    return e.name.endsWith('.spec.ts') ? [p] : [];
  });
}
const allSpecs = specFiles('tests').map(read).join('\n');

// ---- feature inventory: | `cart.md` | CART | 5 | 5 | 5 | ... |
const rows = [...overview.matchAll(/^\| `([a-z0-9-]+)\.md` \| ([A-Z0-9]+) \| (\d+) \| (\d+) \| (\d+) \|/gm)];
const listed = new Set(rows.map((r) => r[1]));

for (const [, feature, area, scen, cases, auto] of rows) {
  const actual = {
    scenarios: count(read(`docs/test-scenarios/${feature}.md`), new RegExp(`^### ${area}-S\\d+`, 'gm')),
    'test cases': count(read(`docs/test-cases/${feature}.md`), new RegExp(`^### TC_${area}_`, 'gm')),
    'automated tests': count(
      specFiles(`tests/${feature.replace(/\.md$/, '')}`).map(read).join('\n'),
      new RegExp(`\\btest\\(\\s*['"\`]TC_${area}_`, 'g')
    ),
  };
  const documented = { scenarios: +scen, 'test cases': +cases, 'automated tests': +auto };
  for (const key of Object.keys(actual)) {
    if (actual[key] !== documented[key]) {
      errors.push(`${feature}: ${key} is ${actual[key]} in the repo, ${documented[key]} in the overview`);
    }
  }
}

for (const file of fs.readdirSync('docs/test-scenarios')) {
  const feature = file.replace(/\.md$/, '');
  if (file.endsWith('.md') && !listed.has(feature)) {
    errors.push(`${feature}: docs/test-scenarios/${file} exists but has no row in the feature inventory`);
  }
}

// ---- tags: "`@smoke` (8 tests" and "`@critical` (the 22 cases"
for (const tag of ['smoke', 'critical', 'e2e']) {
  const m = overview.match(new RegExp('`@' + tag + '` \\((?:the )?(\\d+)'));
  const actual = count(allSpecs, new RegExp(`tag: \\[[^\\]]*'@${tag}'`, 'g'));
  if (!m) errors.push(`@${tag}: count not found in the overview`);
  else if (+m[1] !== actual) errors.push(`@${tag}: ${actual} tests tagged in the repo, ${m[1]} in the overview`);
}

// ---- every Page Object / component is listed in the code map
for (const dir of ['src/pages', 'src/pages/components']) {
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.ts'))) {
    if (!overview.includes(file)) errors.push(`${dir}/${file} is not listed in the overview's code map`);
  }
}

if (errors.length) {
  console.error(`${OVERVIEW} is out of date:\n- ${errors.join('\n- ')}`);
  console.error('Update the overview (and its "Last updated" line) in the same change.');
  process.exit(1);
}

// ---- traceability (.claude/rules/test-code.md): every TC ID in a test title exists in
// docs/test-cases/ with the same title, and `@critical` is on exactly the cases with `Priority: High`
const cases = new Map();
for (const file of fs.readdirSync('docs/test-cases').filter((f) => f.endsWith('.md'))) {
  for (const block of read(`docs/test-cases/${file}`).split(/^### (?=TC_)/m).slice(1)) {
    const [, id, title] = block.match(/^(TC_[A-Z0-9]+_[A-Z0-9]+) — (.+)/) || [];
    if (id) cases.set(id, { file, title: title.trim(), high: /^- Priority: High\b/m.test(block) });
  }
}
const testTitle = /\btest\(\s*(['"`])(TC_[A-Z0-9]+_[A-Z0-9]+) — ((?:\\.|(?!\1).)*)\1\s*(?:,\s*\{\s*tag:\s*\[([^\]]*)\])?/g;
const trace = [];
for (const spec of specFiles('tests')) {
  for (const [, , id, rawTitle, tags = ''] of read(spec).matchAll(testTitle)) {
    const c = cases.get(id);
    const title = rawTitle.replace(/\\(.)/g, '$1');
    if (!c) trace.push(`${spec}: ${id} is not in docs/test-cases/`);
    else {
      if (title !== c.title) trace.push(`${spec}: ${id} title "${title}" differs from docs/test-cases/${c.file}: "${c.title}"`);
      if (c.high !== tags.includes("'@critical'")) {
        trace.push(`${spec}: ${id} ${c.high ? 'has Priority: High but no @critical tag' : 'is tagged @critical but its Priority is not High'}`);
      }
    }
  }
}
if (trace.length) {
  console.error(`Specs do not match docs/test-cases/:\n- ${trace.join('\n- ')}`);
  process.exit(1);
}
console.log(`${OVERVIEW} matches the repo (${rows.length} features checked); spec titles and @critical tags match ${cases.size} test cases.`);
