const { execSync, spawn } = require('node:child_process');

try {
  execSync('node --test __tests__/frontend.test.mjs', { stdio: 'inherit' });
} catch {
  console.error('Tests frontend échoués : démarrage annulé.');
  process.exit(1);
}

const extraArgs = process.argv.slice(2);
const expoProcess = spawn('npx', ['expo', 'start', ...extraArgs], {
  stdio: 'inherit',
  shell: true,
});

expoProcess.on('exit', (code) => {
  process.exit(code ?? 0);
});