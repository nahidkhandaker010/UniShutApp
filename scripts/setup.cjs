const { spawn } = require('node:child_process');
const path = require('node:path');
const env = { ...process.env };
// npm run exports user config as environment variables. npm 12 rejects
// allow-scripts from the environment for project installs; let npm reread .npmrc.
for (const key of Object.keys(env)) {
  if (key.toLowerCase() === 'npm_config_allow_scripts') delete env[key];
}
const child = spawn(process.execPath, [process.env.npm_execpath, 'ci', ...process.argv.slice(2)], {
  cwd: path.resolve(__dirname, '../Frontend'), env, stdio: 'inherit',
});
child.on('error', error => { console.error(error.message); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 1; });
