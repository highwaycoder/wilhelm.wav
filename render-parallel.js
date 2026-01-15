#!/usr/bin/env node
/**
 * Wilhelm Parallel CLI Renderer
 * Renders Strudel patterns to WAV files using multiple CPU cores
 *
 * Usage:
 *   node render-parallel.js [song.js] [options]
 *
 * Options:
 *   --duration, -d   Duration in seconds (default: 30)
 *   --output, -o     Output filename (default: output.wav)
 *   --jobs, -j       Number of parallel jobs (default: CPU count)
 *   --play, -p       Play through speakers after rendering
 */

import { spawn, execSync, fork } from 'child_process';
import { writeFileSync, readFileSync, unlinkSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { cpus } from 'os';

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
    jobs: cpus().length,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--duration' || arg === '-d') {
      opts.duration = parseFloat(args[++i]) || 30;
    } else if (arg === '--output' || arg === '-o') {
      opts.output = args[++i] || 'output.wav';
    } else if (arg === '--play' || arg === '-p') {
      opts.play = true;
    } else if (arg === '--jobs' || arg === '-j') {
      opts.jobs = parseInt(args[++i]) || cpus().length;
    } else if (arg === '--sample-rate' || arg === '-r') {
      opts.sampleRate = parseInt(args[++i]) || 44100;
    } else if (arg === '--help' || arg === '-h') {
      console.log(`
Wilhelm Parallel CLI Renderer - Render Strudel patterns using multiple cores

Usage: node render-parallel.js [song.js] [options]

Arguments:
  song.js              Path to song file (default: song.js)

Options:
  -d, --duration SEC   Duration in seconds (default: 30)
  -o, --output FILE    Output WAV filename (default: output.wav)
  -j, --jobs N         Number of parallel jobs (default: ${cpus().length} cores)
  -p, --play           Play through speakers after rendering
  -r, --sample-rate    Sample rate in Hz (default: 44100)
  -h, --help           Show this help message
`);
      process.exit(0);
    } else if (!arg.startsWith('-')) {
      opts.songFile = arg;
    }
  }

  return opts;
}

// Read WAV file and return raw PCM data (skip header)
function readWAVData(filename) {
  const buffer = readFileSync(filename);
  // WAV header is 44 bytes
  return buffer.slice(44);
}

// Write WAV header
function writeWAVHeader(view, numChannels, sampleRate, dataSize) {
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const totalSize = 44 + dataSize;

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
}

// Concatenate WAV files
function concatenateWAVs(inputFiles, outputFile, sampleRate) {
  // Read all PCM data
  const pcmChunks = inputFiles.map(f => readWAVData(f));
  const totalSize = pcmChunks.reduce((sum, chunk) => sum + chunk.length, 0);

  // Create output buffer
  const buffer = Buffer.alloc(44 + totalSize);
  const view = new DataView(buffer.buffer);

  // Write header
  writeWAVHeader(view, 2, sampleRate, totalSize);

  // Concatenate PCM data
  let offset = 44;
  for (const chunk of pcmChunks) {
    chunk.copy(buffer, offset);
    offset += chunk.length;
  }

  writeFileSync(outputFile, buffer);
  return buffer.length;
}

// Render a single chunk using the standard renderer
function renderChunk(songFile, startTime, endTime, outputFile, sampleRate) {
  return new Promise((resolve, reject) => {
    const duration = endTime - startTime;
    const args = [
      'render-chunk.js',
      songFile,
      '-d', duration.toString(),
      '-o', outputFile,
      '-r', sampleRate.toString(),
      '--start', startTime.toString(),
    ];

    const proc = spawn('node', args, {
      cwd: __dirname,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data) => { stdout += data; });
    proc.stderr.on('data', (data) => { stderr += data; });

    proc.on('close', (code) => {
      if (code === 0) {
        resolve({ stdout, stderr });
      } else {
        reject(new Error(`Chunk render failed (code ${code}): ${stderr}`));
      }
    });

    proc.on('error', reject);
  });
}

// Play WAV file
function playWAV(filename) {
  console.log(`\nPlaying ${filename}...`);

  const players = [
    ['paplay', [filename]],
    ['aplay', [filename]],
    ['ffplay', ['-nodisp', '-autoexit', '-loglevel', 'quiet', filename]],
  ];

  for (const [cmd, args] of players) {
    try {
      execSync(`which ${cmd} 2>/dev/null`, { stdio: 'ignore' });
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
  const startTime = Date.now();

  console.log('Wilhelm Parallel CLI Renderer');
  console.log('=============================');
  console.log(`Song: ${opts.songFile}`);
  console.log(`Duration: ${opts.duration}s`);
  console.log(`Output: ${opts.output}`);
  console.log(`Parallel jobs: ${opts.jobs}`);
  console.log(`Sample rate: ${opts.sampleRate}Hz`);
  console.log('');

  // Calculate chunk sizes
  // Use more chunks for better parallelism, but not too small
  const minChunkDuration = 5; // seconds
  const maxChunks = Math.floor(opts.duration / minChunkDuration);
  const numChunks = Math.min(opts.jobs, maxChunks, 24); // Cap at 24 chunks

  const chunkDuration = opts.duration / numChunks;

  console.log(`Splitting into ${numChunks} chunks of ~${chunkDuration.toFixed(1)}s each`);
  console.log('');

  // Create chunk definitions
  const chunks = [];
  for (let i = 0; i < numChunks; i++) {
    const chunkStart = i * chunkDuration;
    const chunkEnd = (i + 1) * chunkDuration;
    const tempFile = `/tmp/wilhelm_chunk_${i}_${Date.now()}.wav`;
    chunks.push({ index: i, start: chunkStart, end: chunkEnd, file: tempFile });
  }

  // Render chunks in parallel batches
  console.log(`Rendering ${numChunks} chunks using ${opts.jobs} parallel workers...`);

  const renderPromises = chunks.map((chunk, i) =>
    renderChunk(opts.songFile, chunk.start, chunk.end, chunk.file, opts.sampleRate)
      .then(() => {
        console.log(`  [${i + 1}/${numChunks}] Chunk ${chunk.start.toFixed(1)}s-${chunk.end.toFixed(1)}s done`);
        return chunk;
      })
  );

  // Process in batches to limit concurrent processes
  const batchSize = opts.jobs;
  const results = [];

  for (let i = 0; i < renderPromises.length; i += batchSize) {
    const batch = renderPromises.slice(i, i + batchSize);
    const batchResults = await Promise.all(batch);
    results.push(...batchResults);
  }

  console.log('');
  console.log('Concatenating chunks...');

  // Concatenate in order
  const orderedFiles = chunks.map(c => c.file);
  const outputPath = resolve(process.cwd(), opts.output);
  const totalBytes = concatenateWAVs(orderedFiles, outputPath, opts.sampleRate);

  // Clean up temp files
  for (const chunk of chunks) {
    try {
      unlinkSync(chunk.file);
    } catch (e) {
      // Ignore cleanup errors
    }
  }

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  const sizeMB = (totalBytes / 1024 / 1024).toFixed(2);

  console.log('');
  console.log(`Saved: ${outputPath} (${sizeMB} MB, ${opts.duration}s)`);
  console.log(`Total time: ${elapsed}s (${(opts.duration / parseFloat(elapsed)).toFixed(1)}x realtime)`);

  if (opts.play) {
    await playWAV(outputPath);
  }
}

main().catch((e) => {
  console.error('Error:', e.message);
  console.error(e.stack);
  process.exit(1);
});
