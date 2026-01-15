#!/usr/bin/env node
/**
 * Wilhelm CLI Renderer
 * Renders Strudel patterns to WAV files using node-web-audio-api
 *
 * Usage:
 *   node render.js [song.js] [options]
 *
 * Options:
 *   --duration, -d   Duration in seconds (default: 30)
 *   --output, -o     Output filename (default: output.wav)
 *   --play, -p       Play through speakers after rendering
 */

import * as WebAudio from 'node-web-audio-api';
import { spawn, execSync } from 'child_process';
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
    play: false,
    sampleRate: 44100,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--duration' || arg === '-d') {
      opts.duration = parseFloat(args[++i]) || 30;
    } else if (arg === '--output' || arg === '-o') {
      opts.output = args[++i] || 'output.wav';
    } else if (arg === '--play' || arg === '-p') {
      opts.play = true;
    } else if (arg === '--sample-rate' || arg === '-r') {
      opts.sampleRate = parseInt(args[++i]) || 44100;
    } else if (arg === '--help' || arg === '-h') {
      console.log(`
Wilhelm CLI Renderer - Render Strudel patterns to WAV

Usage: node render.js [song.js] [options]

Arguments:
  song.js              Path to song file (default: song.js)

Options:
  -d, --duration SEC   Duration in seconds (default: 30)
  -o, --output FILE    Output WAV filename (default: output.wav)
  -p, --play           Play through speakers after rendering
  -r, --sample-rate    Sample rate in Hz (default: 44100)
  -h, --help           Show this help message

Note: Complex AudioWorklet effects (crush, shape, etc.) are disabled in CLI mode.
      Basic synthesis and samples should work.
`);
      process.exit(0);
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

// Play WAV file
function playWAV(filename) {
  console.log(`\nPlaying ${filename}...`);

  const players = [
    ['paplay', [filename]],
    ['aplay', [filename]],
    ['ffplay', ['-nodisp', '-autoexit', '-loglevel', 'quiet', filename]],
    ['powershell.exe', ['-c', `(New-Object Media.SoundPlayer "${resolve(filename)}").PlaySync()`]],
  ];

  for (const [cmd, args] of players) {
    try {
      execSync(`which ${cmd} 2>/dev/null || where ${cmd} 2>nul`, { stdio: 'ignore' });
      const proc = spawn(cmd, args, { stdio: 'inherit' });
      return new Promise((res) => proc.on('close', res));
    } catch (e) {
      continue;
    }
  }

  console.log('No audio player found. Play the WAV file manually.');
}

async function main() {
  const opts = parseArgs();

  console.log('Wilhelm CLI Renderer');
  console.log('====================');
  console.log(`Song: ${opts.songFile}`);
  console.log(`Duration: ${opts.duration}s`);
  console.log(`Output: ${opts.output}`);
  console.log(`Sample rate: ${opts.sampleRate}Hz`);
  console.log('');

  // Read song file
  const songPath = resolve(process.cwd(), opts.songFile);
  let songCode;
  try {
    songCode = readFileSync(songPath, 'utf-8');
    // Strip comments for cleaner eval
    songCode = songCode.replace(/^\/\/.*$/gm, '').trim();
  } catch (e) {
    console.error(`Error reading ${songPath}: ${e.message}`);
    process.exit(1);
  }

  console.log('Setting up audio context...');

  // Create OfflineAudioContext
  const numChannels = 2;
  const length = opts.sampleRate * opts.duration;
  const offlineCtx = new WebAudio.OfflineAudioContext({
    numberOfChannels: numChannels,
    length: length,
    sampleRate: opts.sampleRate,
  });

  // Set up globals for Strudel (browser shims for Node.js)
  globalThis.window = globalThis;
  globalThis.window.addEventListener = () => {};
  globalThis.window.removeEventListener = () => {};
  // Export all WebAudio classes to global scope
  Object.assign(globalThis, WebAudio);

  // Shim browser APIs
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

  // Import Strudel with our audio context
  const strudelPath = resolve(__dirname, '../strudel/packages');

  console.log('Loading Strudel...');

  const { setAudioContext } = await import(`${strudelPath}/superdough/audioContext.mjs`);
  setAudioContext(offlineCtx);

  // Import specific modules to avoid kabelsalat dependency
  const { evaluate, evalScope } = await import(`${strudelPath}/core/evaluate.mjs`);
  const controls = await import(`${strudelPath}/core/controls.mjs`);
  const pattern = await import(`${strudelPath}/core/pattern.mjs`);
  const signal = await import(`${strudelPath}/core/signal.mjs`);
  const mini = await import(`${strudelPath}/mini/index.mjs`);

  const { initAudio, superdough, registerSynthSounds, samples } = await import(`${strudelPath}/superdough/index.mjs`);
  const { webaudioOutput } = await import(`${strudelPath}/webaudio/index.mjs`);

  // Enable mini notation parsing for strings
  mini.miniAllStrings();

  // Track CPS set by the song
  let songCps = 0.5;
  const setcps = (cps) => { songCps = cps; };
  const setCps = setcps;
  const setcpm = (cpm) => { songCps = cpm / 60; };
  const setCpm = setcpm;

  // Set up global scope with Strudel functions and samples
  await evalScope(controls, pattern, signal, mini);

  // Add samples and tempo controls to global scope
  globalThis.samples = samples;
  globalThis.setcps = setcps;
  globalThis.setCps = setCps;
  globalThis.setcpm = setcpm;
  globalThis.setCpm = setCpm;

  console.log('Initializing audio engine (worklets disabled for CLI)...');

  await initAudio({ disableWorklets: true });
  registerSynthSounds();

  console.log('Loading default samples...');

  // Load default dirt-samples from GitHub
  await samples('github:tidalcycles/dirt-samples');

  console.log('Evaluating pattern...');

  let pat;
  try {
    // Evaluate song code as an async function
    // Transform the code to return the pattern (the final expression)
    // Look for the last stack(...) or s(...) call and add return before it
    let transformedCode = songCode;

    // Find the last top-level pattern expression and add return
    // This regex finds 'stack(' or 's(' or 'note(' at the start of a line (the pattern)
    transformedCode = transformedCode.replace(
      /^(stack\(|s\(|note\()/m,
      (match, offset) => {
        // Only replace the LAST occurrence
        const lastIndex = songCode.lastIndexOf(match);
        if (songCode.indexOf(match) === lastIndex) {
          return `return ${match}`;
        }
        return match;
      }
    );

    // Actually, let's use a more reliable approach: find last stack( and add return
    const lastStackIndex = transformedCode.lastIndexOf('\nstack(');
    if (lastStackIndex !== -1) {
      transformedCode = transformedCode.slice(0, lastStackIndex) + '\nreturn stack(' + transformedCode.slice(lastStackIndex + '\nstack('.length);
    }

    // Wrap in async IIFE and eval in global scope
    const wrappedCode = `(async () => {\n${transformedCode}\n})()`;
    pat = await (0, eval)(wrappedCode);
  } catch (e) {
    console.error(`Error evaluating pattern: ${e.message}`);
    console.error(e.stack);
    process.exit(1);
  }
  if (!pat) {
    console.error('No pattern returned from evaluation');
    process.exit(1);
  }

  console.log('Scheduling audio events...');

  // For offline rendering, query the pattern directly and schedule events
  // Use the CPS set by the song (via setcps), or default to 0.5
  const cps = songCps;
  console.log(`Using tempo: ${cps} cps (${cps * 60} bpm)`);
  const numCycles = opts.duration * cps;

  // Query all haps for the entire duration
  const haps = pat.queryArc(0, numCycles, { _cps: cps });

  console.log(`Found ${haps.length} events to schedule`);

  // Schedule each hap
  let scheduledCount = 0;
  for (const hap of haps) {
    if (hap.hasOnset()) {
      const targetTime = hap.whole.begin / cps;
      const duration = hap.duration / cps;

      // Trigger the audio event - superdough expects hap.value, not hap
      try {
        await superdough(hap.value, targetTime, duration, cps);
        scheduledCount++;
      } catch (e) {
        console.warn(`  Warning: ${e.message}`);
      }
    }
  }
  console.log(`Scheduled ${scheduledCount}/${haps.length} events`);

  console.log('Rendering audio...');

  // Suppress uncaught errors during offline rendering (node cleanup issues don't affect output)
  const errorHandler = (e) => {
    if (e.message?.includes('start') && e.message?.includes('twice')) return;
    throw e;
  };
  process.on('uncaughtException', errorHandler);

  const renderedBuffer = await offlineCtx.startRendering();

  process.off('uncaughtException', errorHandler);

  console.log('Encoding WAV...');

  const wavBuffer = encodeWAV(renderedBuffer);

  const outputPath = resolve(process.cwd(), opts.output);
  writeFileSync(outputPath, wavBuffer);

  const sizeMB = (wavBuffer.length / 1024 / 1024).toFixed(2);
  console.log(`\nSaved: ${outputPath} (${sizeMB} MB, ${opts.duration}s)`);

  if (opts.play) {
    await playWAV(outputPath);
  }
}

main().catch((e) => {
  console.error('Error:', e.message);
  console.error(e.stack);
  process.exit(1);
});
