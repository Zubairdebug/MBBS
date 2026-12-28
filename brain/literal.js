// Shared reader for chapter data in trusted local HTML files.
'use strict';
const vm = require('vm');

/** Index just past the bracket that closes the one at `i`. Knows about strings, templates and comments. */
function closing(s, i) {
  let depth = 0;
  for (; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'") {
      for (i++; i < s.length && s[i] !== c; i++) if (s[i] === '\\') i++;
    } else if (c === '`') {
      for (i++; i < s.length && s[i] !== '`'; i++) {
        if (s[i] === '\\') i++;
        else if (s[i] === '$' && s[i + 1] === '{') i = closing(s, i + 1) - 1;
      }
    } else if (c === '/' && s[i + 1] === '/') i = s.indexOf('\n', i);
    else if (c === '/' && s[i + 1] === '*') i = s.indexOf('*/', i) + 1;
    else if ('[{('.includes(c)) depth++;
    else if (']})'.includes(c) && !--depth) return i + 1;
  }
  return i;
}
function literal(source, name) {
  const m = new RegExp(`(?:const|let|var)\\s+${name}\\s*=\\s*`).exec(source);
  if (!m) return null;
  const start = m.index + m[0].length;
  if (source[start] === '`') return source.slice(start + 1, source.indexOf('`', start + 1));
  if (!'[{'.includes(source[start])) return null;
  const end = closing(source, start);
  const map = /^\s*\.map\(/.exec(source.slice(end, end + 20)); // an array may be reshaped on the spot: [...].map(...)
  for (const stop of map ? [closing(source, end + map[0].length - 1), end] : [end]) {
    try { return vm.runInNewContext(`(${source.slice(start, stop)})`); } catch (e) { /* try the plain value */ }
  }
  return null;
}

module.exports = { literal, closing };
