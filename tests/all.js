// Runs every test file in this folder and fails if any check fails. Usage: npm test
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const files = fs.readdirSync(__dirname).filter(f => /^run\d*\.js$/.test(f)).sort((a, b) => (parseInt(a.replace(/\D/g, '') || 0) - parseInt(b.replace(/\D/g, '') || 0)));
let bad = 0, checks = 0;
for (const f of files) {
    const r = spawnSync('node', [path.join(__dirname, f)], { encoding: 'utf8', timeout: 120000 });
    const out = (r.stdout || '') + (r.stderr || '');
    const pass = (out.match(/^PASS /gm) || []).length, fail = (out.match(/^FAIL /gm) || []).length;
    checks += pass + fail;
    const crashed = r.status !== 0 && fail === 0 && !/ALL PASS/.test(out);
    console.log(`${fail || crashed ? 'FAIL' : 'ok  '}  ${f}  (${pass} passed${fail ? ', ' + fail + ' failed' : ''})`);
    if (fail || crashed) { bad++; console.log(out.split('\n').filter(l => /^FAIL|Error/.test(l)).slice(0, 8).join('\n')); }
}
console.log(`\n${files.length} files, ${checks} checks, ${bad} with problems`);
process.exit(bad ? 1 : 0);
