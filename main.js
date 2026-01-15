// Wilhelm - Strudel Pattern Recorder
// Imports from local Strudel with WAV export support

import { repl } from '@strudel/core';
import {
  initAudio,
  getSuperdoughAudioController,
  startRecording,
  stopRecording,
  downloadWAV,
  samples,
} from '@strudel/superdough';
import { webaudioOutput, registerSynthSounds } from '@strudel/webaudio';

// Expose downloadWAV globally for CLI renderer to intercept
window.downloadWAV = downloadWAV;

// DOM elements
const statusEl = document.getElementById('status');
const codeEl = document.getElementById('code');
const playBtn = document.getElementById('playBtn');
const stopBtn = document.getElementById('stopBtn');
const recordBtn = document.getElementById('recordBtn');
const durationInput = document.getElementById('duration');

// State
let scheduler = null;
let isRecording = false;
let audioInitialized = false;

function log(msg) {
  const time = new Date().toLocaleTimeString();
  statusEl.textContent = `[${time}] ${msg}`;
  console.log(msg);
}

async function initStrudel() {
  log('Initializing audio...');

  await initAudio();
  registerSynthSounds();

  // Load samples
  try {
    await samples('https://strudel.cc/tidal-drum-machines.json');
    await samples('https://strudel.cc/piano.json');
    log('Samples loaded.');
  } catch (e) {
    log('Warning: Could not load remote samples. Using synths only.');
    console.warn(e);
  }

  // Initialize recorder
  const controller = getSuperdoughAudioController();
  await controller.initRecorder();

  audioInitialized = true;
  recordBtn.disabled = false;
  log('Ready! Audio initialized. You can now record.');
}

async function play() {
  if (!audioInitialized) {
    await initStrudel();
  }

  if (scheduler) {
    scheduler.stop();
  }

  const code = codeEl.value;
  log('Evaluating pattern...');

  try {
    scheduler = repl({
      defaultOutput: webaudioOutput,
      getTime: () => performance.now() / 1000,
    });

    await scheduler.evaluate(code);
    scheduler.start();
    log('Playing. Click Stop to end, or Record to capture.');
  } catch (err) {
    log('Error: ' + err.message);
    console.error(err);
  }
}

function stop() {
  if (scheduler) {
    scheduler.stop();
    scheduler = null;
  }
  log('Stopped.');
}

async function recordAndExport() {
  if (!audioInitialized) {
    log('Please click Play first to initialize audio.');
    return;
  }
  if (isRecording) return;

  const duration = parseInt(durationInput.value) || 30;
  isRecording = true;
  recordBtn.classList.add('recording');
  recordBtn.textContent = `Recording... (${duration}s)`;

  // Start playback
  await play();

  // Start recording
  startRecording();
  log(`Recording started. Capturing ${duration} seconds...`);

  // Update countdown
  let remaining = duration;
  const interval = setInterval(() => {
    remaining--;
    if (remaining > 0) {
      recordBtn.textContent = `Recording... (${remaining}s)`;
    }
  }, 1000);

  // Wait for duration
  await new Promise((resolve) => setTimeout(resolve, duration * 1000));
  clearInterval(interval);

  // Stop recording and export
  recordBtn.textContent = 'Processing...';
  log('Recording complete. Processing WAV...');

  const result = await stopRecording('wilhelm.wav');

  if (result && result.wavBuffer) {
    downloadWAV(result.wavBuffer, result.filename);
    const sizeMB = (result.wavBuffer.byteLength / 1024 / 1024).toFixed(2);
    log(`Exported: ${result.filename} (${result.duration.toFixed(1)}s, ${sizeMB} MB)`);
  } else {
    log('Recording failed - no audio captured.');
  }

  // Clean up
  stop();
  isRecording = false;
  recordBtn.classList.remove('recording');
  recordBtn.textContent = 'Record & Export WAV';
}

// Event listeners
playBtn.addEventListener('click', play);
stopBtn.addEventListener('click', stop);
recordBtn.addEventListener('click', recordAndExport);

log('Click "Play" to initialize audio and preview your pattern.');
