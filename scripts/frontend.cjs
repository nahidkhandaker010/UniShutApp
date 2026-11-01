const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
let frontend = path.resolve(__dirname, '../Frontend');
let drive;
if (process.platform === 'win32' && frontend.includes('#')) {
  for (const letter of 'ZYXWVUTSRQPONMLKJIHGF') {
    if (fs.existsSync(`${letter}:/`)) continue;
    const result = spawnSync('subst.exe', [`${letter}:`, path.resolve(__dirname, '..')], { encoding: 'utf8' });
    if (result.status === 0) { drive = `${letter}:`; frontend = `${drive}/Frontend`; break; }
  }
  if (!drive) {
    console.error('Vite cannot use this path containing #. Move the repository to a path without # (for example E:/Projects/UniShut), then retry.');
    process.exit(1);
  }
}
function cleanup() { if (drive) spawnSync('subst.exe', [drive, '/D']); }
process.on('exit', cleanup);
const args = process.argv.slice(2);
const child = spawn(process.execPath, [path.join(frontend, 'node_modules/vite/bin/vite.js'), ...args], { cwd: frontend, stdio: 'inherit' });
child.on('error', error => { console.error(error.message); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 1; });
process.on('SIGINT', () => child.kill('SIGINT'));
process.on('SIGTERM', () => child.kill('SIGTERM'));
