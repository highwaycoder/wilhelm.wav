# Wilhelm - Bass Drop Track with Wilhelm Scream

A Strudel-based music project with CLI rendering support.

## Music Producer Agent

This project includes **Kai**, an AI music producer collaborator. Use `/producer` to invoke him when you want:

- **Creative direction**: "This doesn't feel heavy enough" → concrete code changes
- **Vibe translation**: Describe feelings, get Strudel patterns
- **Music theory guidance**: Chord progressions, scales, tension/release
- **Production feedback**: What's working, what could hit harder

**Example prompts for the producer:**
- "Make the build feel more anxious"
- "I want the drop to sound like a dark warehouse at 3am"
- "The bass feels muddy, help me clean it up"
- "What chord progression would add tension here?"

The producer's detailed knowledge base is in `.claude/skills/producer.md`.

## Quick Reference

```bash
# Parallel render (FAST - uses all CPU cores)
node render-parallel.js song.js -d 185 -o output.wav -j 12

# Standard render (single-threaded, slower)
node render.js song.js -d 30 -o output.wav

# Render and play immediately
node render.js song.js -d 30 -p

# Shorter test render
node render.js song.js -d 10 -p
```

**Performance:** The parallel renderer is ~50x faster than single-threaded for long renders. A 3-minute track renders in ~15 seconds with 12 cores.

## Project Structure

- `song.js` - The main Strudel pattern (edit this to change the music)
- `render.js` - Single-threaded CLI renderer
- `render-parallel.js` - Multi-core parallel renderer (recommended for long renders)
- `render-chunk.js` - Worker script for parallel rendering
- `../strudel/` - Strudel library (patched for Node.js CLI support)

## Current Limitations

The CLI renderer doesn't support AudioWorklets, so these effects are unavailable:
- `.shape()` - distortion/waveshaping
- `.crush()` - bitcrusher
- Some other advanced effects

All basic synthesis, sampling, and effects (lpf, hpf, delay, room, etc.) work fine.

---

## Strudel Pattern Reference

### Sound Sources

**Samples (from dirt-samples):**
- Drums: `bd`, `sd`, `hh`, `cp`, `cr`, `808cy`, `808bd`, `808sd`, `808oh`
- Other: `noise`, `bass`, `piano`, `pluck`, `arpy`

**Synths (built-in, no samples needed):**
- Waveforms: `sine`, `triangle`, `square`, `sawtooth`
- Noise: `white`, `pink`, `brown`, `crackle`
- Drums: `sbd` (synth bass drum)
- Other: `supersaw`, `pulse`

**Custom samples:**
```javascript
samples({ name: 'https://url/to/sample.wav' })
s("name")
```

### Mini Notation

```javascript
s("bd sd")           // sequence: bd then sd
s("bd sd hh cp")     // 4 events per cycle
s("bd*4")            // repeat 4 times per cycle
s("bd!4")            // same as above (replicate)
s("[bd sd]*2")       // group and repeat
s("bd, hh")          // stack (play simultaneously)
s("<bd sd hh>")      // alternate each cycle
s("bd ~ sd ~")       // ~ is a rest
s("bd? sd")          // ? = 50% chance to play
s("bd:2")            // sample variation (bd sample #2)
s("bd/2")            // stretch over 2 cycles
```

### Common Controls

```javascript
.gain(0.8)           // volume (0-1+)
.note("c3")          // pitch as note name
.n(0)                // sample number variation
.speed(1.5)          // playback speed (negative = reverse)
.pan(0.3)            // stereo position (-1 to 1, or 0-1)
.cut(1)              // cut group (stops other sounds in same group)
```

### Filters

```javascript
.lpf(800)            // low-pass filter cutoff (Hz)
.hpf(200)            // high-pass filter cutoff (Hz)
.lpq(5)              // low-pass resonance
.hpq(5)              // high-pass resonance
.vowel("a e i o u")  // vowel filter
```

### Envelope

```javascript
.attack(0.01)        // attack time (seconds)
.decay(0.1)          // decay time
.sustain(0.5)        // sustain level (0-1)
.release(0.2)        // release time
```

### Effects

```javascript
.delay(0.5)          // delay wet amount
.delaytime(0.25)     // delay time in seconds
.delayfeedback(0.5)  // delay feedback amount
.room(0.5)           // reverb amount
.roomsize(0.8)       // reverb size
.distort(0.3)        // soft distortion (alternative to shape)
```

### Modulation with Signals

```javascript
// Continuous signals (0-1 range by default)
sine                 // sine wave LFO
saw                  // sawtooth LFO
tri                  // triangle LFO
square               // square LFO
rand                 // random values

// Modify range and speed
sine.range(200, 800) // oscillate between 200-800
saw.range(0.2, 0.8).slow(4)  // slower, custom range
rand.range(0, 12)    // random 0-12

// Example: filter sweep
.lpf(sine.range(400, 2000).slow(2))
```

### Pattern Manipulation

```javascript
.fast(2)             // double speed
.slow(2)             // half speed
.rev()               // reverse pattern
.every(4, fast(2))   // every 4th cycle, double speed
.sometimes(rev)      // 50% chance to reverse
.mask("<1 1 0 1>")   // play only when mask is 1
.struct("x ~ x ~")   // restructure rhythm
.late(0.01)          // delay in seconds (humanize)
.early(0.01)         // advance timing
```

---

## Music Theory Quick Reference

### Notes and Octaves
- Middle C = C4 (MIDI note 60)
- Note names: c, d, e, f, g, a, b (add # for sharp, b for flat)
- `c4` = middle C, `c3` = octave below, `c5` = octave above

### Common Scales

**Minor scales (dark, emotional):**
- Natural minor: 1 2 b3 4 5 b6 b7 (C D Eb F G Ab Bb)
- Harmonic minor: 1 2 b3 4 5 b6 7 (raised 7th)
- Dorian: 1 2 b3 4 5 6 b7 (minor with bright 6th)

**Major scales (bright, happy):**
- Major: 1 2 3 4 5 6 7 (C D E F G A B)
- Mixolydian: 1 2 3 4 5 6 b7 (major with flat 7)

**Other useful scales:**
- Pentatonic minor: 1 b3 4 5 b7 (safe for melodies)
- Blues: 1 b3 4 b5 5 b7 (adds blue note)
- Phrygian: 1 b2 b3 4 5 b6 b7 (dark, Spanish flavor)

### Intervals for Tension/Release

| Interval | Semitones | Feel |
|----------|-----------|------|
| Minor 2nd | 1 | Very dissonant, tense |
| Major 2nd | 2 | Mild tension |
| Minor 3rd | 3 | Sad, dark |
| Major 3rd | 4 | Happy, bright |
| Perfect 4th | 5 | Stable, suspended |
| Tritone | 6 | Maximum tension (devil's interval) |
| Perfect 5th | 7 | Very stable, powerful |
| Minor 7th | 10 | Bluesy, unresolved |
| Octave | 12 | Pure, reinforcing |

### Chord Types

```javascript
// In Strudel, stack notes for chords:
note("[c3, eb3, g3]")     // C minor triad
note("[c3, e3, g3]")      // C major triad
note("[c3, eb3, gb3]")    // C diminished (tense)
note("[c3, eb3, g3, bb3]") // C minor 7th
note("[c3, e3, g3, b3]")  // C major 7th (jazzy)

// Power chord (no 3rd - neither major nor minor)
note("[c2, g2]")          // C5 power chord
note("[c2, g2, c3]")      // with octave doubling
```

### The Wilhelm Song's Harmony

The song uses C minor as home base:
- **Build section**: Tritone (C + Gb) creates tension
- **Drop section**: Resolves to C minor (C, Eb, G)
- **Bass notes**: C1/C2 (root), G0/G1 (fifth), Eb (minor third)

---

## Production Guidelines for Bass Music

### Frequency Ranges

| Range | Hz | Content |
|-------|-----|---------|
| Sub bass | 20-60 | Sub bass, kick fundamental |
| Bass | 60-200 | Bass body, kick punch |
| Low mids | 200-500 | Bass harmonics, muddiness zone |
| Mids | 500-2k | Snare body, vocal presence |
| High mids | 2k-6k | Presence, clarity, harshness |
| Highs | 6k-20k | Air, sparkle, hats |

### EQ Guidelines

- **Kick**: HPF around 30-40Hz, boost 60-80Hz for thump, cut 200-400Hz for clarity
- **Bass**: HPF around 30Hz, main body 60-120Hz, harmonics 200-600Hz
- **Snare**: HPF 100-150Hz, body 200-400Hz, snap 2-4kHz
- **Hats**: HPF 300-500Hz minimum, presence 6-10kHz

### Arrangement Structure (16-bar loop)

```
Bars 1-2:   Intro/Build phase 1 (minimal)
Bars 3-4:   Build phase 2 (adding elements)
Bars 5-6:   Build phase 3 (tension peak)
Bar 7:      Breakdown/silence (anticipation)
Bar 8:      Transition/impact moment
Bars 9-16:  Drop (full energy)
```

### Layering Tips

1. **Kick layering**: Sub (sine 40-60Hz) + punch (sampled attack)
2. **Bass layering**: Sub bass + mid bass (different octaves, same rhythm)
3. **Snare layering**: Body sample + transient/snap sample
4. **Hat variety**: Closed hats + open hats + rides at different densities

### Creating Movement

- Use filter sweeps (lpf with saw/sine modulation)
- Automate gain for swells
- Change pattern density (hh*4 -> hh*8 -> hh*16)
- Use `.mask()` patterns for arrangement sections

### Humanization

```javascript
// Small timing variations (don't overdo it)
let humanTime = sine.range(-0.005, 0.005).slow(4)
s("hh*8").late(humanTime)

// Velocity/gain variations
s("hh*8").gain(rand.range(0.4, 0.6))
```

---

## Improving the Song - Ideas to Explore

### Possible Enhancements

1. **Add more melodic content** in the drop section
2. **Vary the 16-bar loop** - add a B section or bridge
3. **Layer the kick** with a `sbd` synth for more punch
4. **Add ear candy** - risers, impacts, vocal chops
5. **Create variations** - every 4 bars, add/remove elements
6. **Stereo width** - pan elements, use delay for width

### Things to Listen For

- Is the low end muddy? (Conflict between kick and bass)
- Are the highs harsh? (Too much 2-4kHz)
- Does it feel static? (Need more movement/automation)
- Is the drop impactful enough? (Contrast with build)
- Does the Wilhelm scream hit at the right moment?

### Pattern Variation Techniques

```javascript
// Add variation every N cycles
.every(4, fast(2))
.every(8, rev)
.sometimes(x => x.speed(1.5))

// Conditional patterns based on cycle
.when(x => x % 4 == 3, fast(2))  // every 4th bar
```
