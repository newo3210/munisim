// Slice inputs - anchor, offset before and length after.
const fs = require('fs');
const [anchor, before = 0, after = 4000] = process.argv.slice(2);
const src = fs.readFileSync(require('path').resolve(__dirname, '../v0109/jugar-C4kqwak3.js'), 'utf8');
const i = src.indexOf(anchor);
console.log(i < 0 ? 'not found' : src.slice(i - before, i + +after));
