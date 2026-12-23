// Checks that English and French have the same text keys. Run: node tests/i18n_check.mjs
import fs from 'fs';
const src = fs.readFileSync(new URL('../js/i18n.js', import.meta.url), 'utf8');
const m = src.match(/const\s+(\w+)\s*=\s*\{/); // the dictionary object name
const body = src.slice(src.indexOf(m[0]));
const dict = new Function('return ' + body.slice(m[0].length - 1).split('\n};')[0] + '\n}')();
const en = Object.keys(dict.en), fr = Object.keys(dict.fr);
const noFr = en.filter(k => !(k in dict.fr)), noEn = fr.filter(k => !(k in dict.en));
console.log(`en ${en.length} fr ${fr.length} missingFr ${noFr.length} missingEn ${noEn.length}`);
if (noFr.length) console.log('missing in French:', noFr.join(', '));
if (noEn.length) console.log('missing in English:', noEn.join(', '));
process.exit(noFr.length || noEn.length ? 1 : 0);
