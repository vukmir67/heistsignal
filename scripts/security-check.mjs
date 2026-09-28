import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

if (existsSync('.env.local')) loadEnvFile('.env.local');
const secretNames = [
  'CRON_SECRET',
  'SUPABASE_SERVICE_ROLE_KEY',
  'SUPABASE_JWT_SECRET',
  'OPENAI_API_KEY',
  'PADDLE_API_KEY',
  'PADDLE_WEBHOOK_SECRET',
  'RESEND_API_KEY',
  'YOUTUBE_API_KEY',
  'POSTGRES_PASSWORD',
];
const secrets = secretNames
  .map((name) => process.env[name])
  .filter((value) => value && value.length >= 12 && !value.includes('\n'));
const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean);
let failures = 0;
for (const file of files) {
  if (/(^|\/)\.env(\.|$)/.test(file) && file !== '.env.example') {
    console.error('Tracked private environment file:', file);
    failures++;
  }
  if (!existsSync(file)) continue;
  const content = readFileSync(file);
  if (secrets.some((value) => content.includes(Buffer.from(value)))) {
    console.error('Configured secret appears in tracked file:', file);
    failures++;
  }
  if (/-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(content.toString())) {
    console.error('Private key appears in tracked file:', file);
    failures++;
  }
}
if (process.argv.includes('--history') && secrets.length) {
  const commits = execFileSync('git', ['rev-list', '--all'], { encoding: 'utf8' })
    .trim()
    .split('\n')
    .filter(Boolean);
  for (const commit of commits) {
    try {
      const matches = execFileSync('git', ['grep', '-l', '-F', '-f', '-', commit, '--', '.'], {
        input: secrets.join('\n') + '\n',
        encoding: 'utf8',
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      if (matches.trim()) {
        console.error('Configured secret found in history commit:', commit);
        failures++;
      }
    } catch (error) {
      if (error.status !== 1) {
        console.error('History check unavailable.');
        failures++;
        break;
      }
    }
  }
  console.log('Checked configured secrets across history commits:', commits.length);
}
console.log('Security source scan:', files.length, 'tracked files;', failures, 'findings.');
if (!secrets.length)
  console.log('No local configured secrets available; history matching not performed.');
process.exitCode = failures ? 1 : 0;
