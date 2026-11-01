const { spawn } = require('node:child_process');
const { existsSync, readdirSync } = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const windows = process.platform === 'win32';
const backendOnly = process.argv.includes('--backend-only');
if (!backendOnly && !existsSync(path.join(root, 'Frontend/node_modules/vite'))) {
  console.error('Frontend dependencies are missing. Run npm run setup first.');
  process.exit(1);
}
// Prefer Maven on PATH; also support IntelliJ's bundled Maven on Windows.
let maven = process.env.MAVEN_HOME ? path.join(process.env.MAVEN_HOME, 'bin', windows ? 'mvn.cmd' : 'mvn') : (windows ? 'mvn.cmd' : 'mvn');
if (windows && !process.env.MAVEN_HOME) {
  const { status } = require('node:child_process').spawnSync('where.exe', ['mvn.cmd'], { stdio: 'ignore' });
  if (status !== 0) {
    const jetbrains = path.join(process.env.ProgramFiles || 'C:/Program Files', 'JetBrains');
    if (existsSync(jetbrains)) {
      for (const dir of readdirSync(jetbrains)) {
        const candidate = path.join(jetbrains, dir, 'plugins/maven/lib/maven3/bin/mvn.cmd');
        if (existsSync(candidate)) { maven = candidate; break; }
      }
    }
  }
}
const args = ['spring-boot:run'];
if (backendOnly) args.push('-Dspring-boot.run.arguments=--unishut.frontend.enabled=false');
console.log(backendOnly ? 'Starting backend at http://localhost:8080/api' : 'Starting UniShut. After backend startup, open http://localhost:5173');
const command = windows ? (process.env.ComSpec || 'cmd.exe') : maven;
const commandArgs = windows ? ['/d', '/s', '/c', '\"' + '\"' + maven + '\" ' + args.join(' ') + '\"'] : args;
const child = spawn(command, commandArgs, { cwd: path.join(root, 'Backend'), stdio: 'inherit', windowsVerbatimArguments: windows });
child.on('error', error => {
  console.error(`Could not start Maven: ${error.message}. Install Maven and Java 17+, or set MAVEN_HOME.`);
  process.exitCode = 1;
});
child.on('exit', code => { process.exitCode = code ?? 1; });
function stop() {
  if (windows && child.pid) {
    require('node:child_process').spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  } else child.kill('SIGTERM');
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
