// Search inputs - regex, context width and optional file.
const fs = require('fs');
const [pat, w = 300, file = '../v0109/jugar-C4kqwak3.js', max = 20] = process.argv.slice(2);
const src = fs.readFileSync(require('path').resolve(__dirname, file), 'utf8');

// Search loop - prints each match with surrounding context.
let n = 0;
for (const m of src.matchAll(new RegExp(pat, 'g'))) {
  if (n++ >= +max) break;
  console.log(`@${m.index}: ` + src.slice(Math.max(0, m.index - w), m.index + +w) + '\n');
}
console.log('total', n);
