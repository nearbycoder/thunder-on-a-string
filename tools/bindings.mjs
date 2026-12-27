import { readFileSync, writeFileSync } from 'node:fs';
const source = readFileSync('sim/layout.blood', 'utf8');
const keys = [...source.matchAll(/pub const (\w+): u64 = (\d+)/g)];
writeFileSync('docs/play/layout.js', '// Generated from sim/layout.blood by tools/bindings.mjs\nexport const { ' +
  keys.map(m => m[1]).join(', ') + ' } = Object.freeze({\n' +
  keys.map(([, key, n]) => '  '+key+': '+n).join(',\n') + '\n});\n');
