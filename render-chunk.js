#!/usr/bin/env node
/**
 * Wilhelm Chunk Renderer (Worker)
 * Renders a specific time slice of a Strudel pattern
 * Used by render-parallel.js
 */

import * as WebAudio from 'node-web-audio-api';
import { writeFileSync, readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Parse CLI arguments
function parseArgs() {
  const args = process.argv.slice(2);
  const opts = {
    songFile: 'song.js',
    duration: 30,
    output: 'output.wav',
    sampleRate: 44100,
    start: 0,  // Start time in seconds
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--duration' || arg === '-d') {
      opts.duration = parseFloat(args[++i]) || 30;
    } else if (arg === '--output' || arg === '-o') {
      opts.output = args[++i] || 'output.wav';
    } else if (arg === '--sample-rate' || arg === '-r') {
      opts.sampleRate = parseInt(args[++i]) || 44100;
    } else if (arg === '--start' || arg === '-s') {
      opts.start = parseFloat(args[++i]) || 0;
    } else if (!arg.startsWith('-')) {
      opts.songFile = arg;
    }
  }

  return opts;
}

// WAV encoding
function encodeWAV(audioBuffer) {
  const numChannels = audioBuffer.numberOfChannels;
  const sampleRate = audioBuffer.sampleRate;
  const length = audioBuffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = length * blockAlign;
  const headerSize = 44;
  const totalSize = headerSize + dataSize;

  const buffer = new ArrayBuffer(totalSize);
  const view = new DataView(buffer);

  const writeString = (offset, string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, totalSize - 8, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bytesPerSample * 8, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(audioBuffer.getChannelData(ch));
  }

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i] || 0));
      const intSample = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      view.setInt16(offset, intSample, true);
      offset += 2;
    }
  }

  return Buffer.from(buffer);
}

async function main() {
  const opts = parseArgs();

  // Suppress console output for cleaner parallel execution
  const log = (msg) => process.stderr.write(`[Chunk ${opts.start.toFixed(1)}s] ${msg}\n`);

  // Read song file
  const songPath = resolve(process.cwd(), opts.songFile);
  let songCode;
  try {
    songCode = readFileSync(songPath, 'utf-8');
    songCode = songCode.replace(/^\/\/.*$/gm, '').trim();
  } catch (e) {
    log(`Error reading ${songPath}: ${e.message}`);
    process.exit(1);
  }

  // Create OfflineAudioContext for this chunk
  const numChannels = 2;
  const length = opts.sampleRate * opts.duration;
  const offlineCtx = new WebAudio.OfflineAudioContext({
    numberOfChannels: numChannels,
    length: length,
    sampleRate: opts.sampleRate,
  });

  // Set up globals for Strudel
  globalThis.window = globalThis;
  globalThis.window.addEventListener = () => {};
  globalThis.window.removeEventListener = () => {};
  Object.assign(globalThis, WebAudio);

  globalThis.document = {
    createElement: () => ({ style: {}, appendChild: () => {} }),
    body: { appendChild: () => {} },
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
    querySelectorAll: () => [],
    querySelector: () => null,
  };
  globalThis.CustomEvent = class CustomEvent {
    constructor(type, options) {
      this.type = type;
      this.detail = options?.detail;
    }
  };
  if (!globalThis.navigator) {
    globalThis.navigator = { userAgent: 'node' };
  }
  if (!globalThis.location) {
    globalThis.location = { href: '', origin: '' };
  }
  globalThis.fetch = globalThis.fetch || (async () => { throw new Error('fetch not available'); });

  // Import Strudel
  const strudelPath = resolve(__dirname, '../strudel/packages');

  const { setAudioContext } = await import(`${strudelPath}/superdough/audioContext.mjs`);
  setAudioContext(offlineCtx);

  const { evaluate, evalScope } = await import(`${strudelPath}/core/evaluate.mjs`);
  const controls = await import(`${strudelPath}/core/controls.mjs`);
  const pattern = await import(`${strudelPath}/core/pattern.mjs`);
  const signal = await import(`${strudelPath}/core/signal.mjs`);
  const mini = await import(`${strudelPath}/mini/index.mjs`);

  const { initAudio, superdough, registerSynthSounds, samples } = await import(`${strudelPath}/superdough/index.mjs`);
  const { webaudioOutput } = await import(`${strudelPath}/webaudio/index.mjs`);

  mini.miniAllStrings();

  let songCps = 0.5;
  const setcps = (cps) => { songCps = cps; };
  const setCps = setcps;
  const setcpm = (cpm) => { songCps = cpm / 60; };
  const setCpm = setcpm;

  await evalScope(controls, pattern, signal, mini);

  globalThis.samples = samples;
  globalThis.setcps = setcps;
  globalThis.setCps = setCps;
  globalThis.setcpm = setcpm;
  globalThis.setCpm = setCpm;

  await initAudio({ disableWorklets: true });
  registerSynthSounds();

  // Load samples (cache should help on repeated loads)
  await samples('github:tidalcycles/dirt-samples');

  // Evaluate pattern
  let pat;
  try {
    let transformedCode = songCode;
    const lastStackIndex = transformedCode.lastIndexOf('\nstack(');
    if (lastStackIndex !== -1) {
      transformedCode = transformedCode.slice(0, lastStackIndex) + '\nreturn stack(' + transformedCode.slice(lastStackIndex + '\nstack('.length);
    }
    const wrappedCode = `(async () => {\n${transformedCode}\n})()`;
    pat = await (0, eval)(wrappedCode);
  } catch (e) {
    log(`Error evaluating pattern: ${e.message}`);
    process.exit(1);
  }

  if (!pat) {
    log('No pattern returned');
    process.exit(1);
  }

  // Calculate cycle range for this chunk
  const cps = songCps;
  const startCycle = opts.start * cps;
  const endCycle = (opts.start + opts.duration) * cps;

  // Query haps for this time range
  const haps = pat.queryArc(startCycle, endCycle, { _cps: cps });

  // Schedule each hap, adjusting for chunk offset
  let scheduledCount = 0;
  for (const hap of haps) {
    if (hap.hasOnset()) {
      // Convert cycle position to time, relative to chunk start
      const absoluteTime = hap.whole.begin / cps;
      const targetTime = absoluteTime - opts.start;

      // Only schedule if within this chunk's time range
      if (targetTime >= 0 && targetTime < opts.duration) {
        const duration = hap.duration / cps;
        try {
          await superdough(hap.value, targetTime, duration, cps);
          scheduledCount++;
        } catch (e) {
          // Ignore individual event errors
        }
      }
    }
  }

  // Render
  const errorHandler = (e) => {
    if (e.message?.includes('start') && e.message?.includes('twice')) return;
    throw e;
  };
  process.on('uncaughtException', errorHandler);

  const renderedBuffer = await offlineCtx.startRendering();

  process.off('uncaughtException', errorHandler);

  // Encode and save
  const wavBuffer = encodeWAV(renderedBuffer);
  const outputPath = resolve(process.cwd(), opts.output);
  writeFileSync(outputPath, wavBuffer);
}

main().catch((e) => {
  process.stderr.write(`Chunk error: ${e.message}\n`);
  process.exit(1);
});
