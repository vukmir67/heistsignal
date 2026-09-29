// Encode actual frames captured by the supported browser screenshot API.
// This script performs no desktop/browser automation and uploads nothing.
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const root = process.cwd();
const directory = path.resolve(process.argv[2] || '.ops/review-video');
const ops = path.resolve(root, '.ops') + path.sep;
if (!directory.startsWith(ops))
  throw new Error('Recording must be inside this workspace .ops directory.');
const name = process.argv[3] || 'browser-recording';
if (!/^[a-z0-9-]+$/.test(name)) throw new Error('Use a simple recording name.');
const metadata = JSON.parse(await fs.readFile(path.join(directory, 'frames.json'), 'utf8'));
if (metadata.error || !Array.isArray(metadata.frames) || metadata.frames.length < 2)
  throw new Error('Recording is incomplete or capture failed.');
let previous = -1;
for (const frame of metadata.frames) {
  if (
    !/^frame\d{6}\.jpg$/.test(frame.file) ||
    !Number.isFinite(frame.elapsed) ||
    frame.elapsed <= previous
  )
    throw new Error('Invalid frame manifest.');
  if (!(await fs.stat(path.join(directory, frame.file))).isFile())
    throw new Error('Frame is missing.');
  previous = frame.elapsed;
}
const concat =
  metadata.frames
    .map((frame, i) => {
      const duration =
        i + 1 < metadata.frames.length ? metadata.frames[i + 1].elapsed - frame.elapsed : 1;
      return `file '${frame.file}'\nduration ${duration.toFixed(6)}`;
    })
    .join('\n') + `\nfile '${metadata.frames.at(-1).file}'\n`;
await fs.writeFile(path.join(directory, 'capture.ffconcat'), 'ffconcat version 1.0\n' + concat);
const require = createRequire(import.meta.url);
const encoder = require(path.join(root, '.ops/recorder/node_modules/ffmpeg-static'));
const output = path.join(directory, name + '.mp4');
await new Promise((resolve, reject) => {
  const child = spawn(
    encoder,
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-n',
      '-safe',
      '1',
      '-f',
      'concat',
      '-i',
      'capture.ffconcat',
      '-vf',
      'pad=ceil(iw/2)*2:ceil(ih/2)*2',
      '-r',
      '20',
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '22',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      output,
    ],
    { cwd: directory, stdio: 'inherit', windowsHide: true },
  );
  child.on('error', reject);
  child.on('exit', (code) =>
    code === 0 ? resolve() : reject(new Error('Video encoding failed.')),
  );
});
console.log(
  JSON.stringify({
    output,
    sourceFrames: metadata.frames.length,
    mode: metadata.mode,
    durationSeconds: previous - metadata.frames[0].elapsed + 1,
  }),
);
