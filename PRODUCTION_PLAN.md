# Wilhelm Track - Production Plan

## Current State
- 16-bar loop (~27 seconds at 0.6 cps)
- Basic structure: Build (6) → Silence (1) → Scream (1) → Drop (8)
- Good harmonic concept but execution needs work

## Target State
- Full track structure (~3-4 minutes)
- Professional low-end management
- Impactful drops with proper groove
- Dynamic arrangement with variation

---

## Phase 1: Fix the Core (Make the 16 bars slap)

### 1.1 Low End Surgery
**Problem:** Kick, sub, mid bass, and reese all fighting in 60-200Hz

**Solution:**
- Use sine wave for true sub (felt, not heard) - keep it below 80Hz
- Sawtooth mid bass sits 100-400Hz with HPF to stay out of sub's way
- Reese lives 200-600Hz for movement/character
- Kick gets space on the transient, bass ducks slightly

```javascript
// Sub bass - pure sine, very low
note("<c1!3 [c1 g0]>").sound("sine")
  .lpf(80).gain(1.0)

// Mid bass - saw with HPF to clear sub space
note("<c2!3 [c2 g1]>").sound("sawtooth")
  .hpf(100).lpf(400).gain(0.6)

// Fake sidechain with gain envelope
.gain(sine.range(0.3, 1.0).fast(4)) // pumping effect
```

### 1.2 Drop Impact
**Problem:** Bar 8 beat 1 has no impact moment

**Solution:**
- Add impact/boom sample on beat 1
- All elements duck for first beat then come in
- Crash + sub hit together = chest punch

```javascript
// Impact on drop entry
let dropHit = "<0 0 0 0 0 0 0 0 1 0 0 0 0 0 0 0>"

s("bd:3").gain(1.5).lpf(100)  // boomy kick layer
  .mask(dropHit)

// Silence everything for first half of bar 8, let impact breathe
let dropAfterHit = "<0 0 0 0 0 0 0 0 [0 1] 1 1 1 1 1 1 1>"
```

### 1.3 Groove & Bounce
**Problem:** `bd*4` and `~ sd ~ sd` is flat

**Solution:**
- Syncopated kick pattern
- Ghost snares/hats for pocket
- Velocity variation

```javascript
// Kick with syncopation
s("bd [~ bd] ~ [bd ~]").gain("<1 0.8 0.9 0.85>")

// Ghost snares
s("~ sd ~ sd, [~ ~ sd:2 ~]*2").gain("<0.9 0.9 0.9 0.9, 0.3 0.35 0.3 0.35>")

// Hat groove with accents
s("hh*8").gain("<0.6 0.4 0.5 0.4 0.6 0.4 0.55 0.4>")
```

### 1.4 Build Escalation
**Problem:** Three build phases feel too similar

**Solution:**
- Phase 1: Sparse, uneasy (just drone + minimal rhythm)
- Phase 2: Energy building (add rhythmic elements, filter opening)
- Phase 3: About to explode (everything maxed, snare roll, noise at peak)
- More dramatic filter sweep ranges
- Increasing tempo feel (hat density already there, but push it)

### 1.5 Silence Bar Contrast
**Problem:** Not silent enough, drop doesn't feel like release

**Solution:**
- Bar 6: Strip to JUST a subtle pulse (or full silence)
- Bar 7: Wilhelm only, maybe with verb tail
- This makes bar 8 feel massive by contrast

---

## Phase 2: Extend Structure

### Target Arrangement (64 bars minimum)

```
Bars 0-7:    INTRO
             - Atmospheric, sparse
             - Tritone hint (single notes, not full drone)
             - Kick every 2 beats, filtered
             - Building anticipation

Bars 8-15:   BUILD A
             - Current build logic, refined
             - 3 phases of escalation

Bars 16-17:  TENSION PEAK + SCREAM
             - Bar 16: Near silence, just pulse
             - Bar 17: Wilhelm solo

Bars 18-33:  DROP A (16 bars)
             - Full energy
             - Bar 18 = massive impact
             - Bars 18-25: Main groove
             - Bars 26-33: Variation (different hat pattern, add fills)

Bars 34-41:  BREAKDOWN
             - Strip to melodic elements only
             - Arp + pad, no drums
             - Reverb/delay tails
             - Emotional breathing room

Bars 42-49:  BUILD B
             - Harder than Build A
             - Add new element (vocal chop? different riser?)
             - Higher intensity ceiling

Bars 50-51:  TENSION PEAK 2 + SCREAM
             - Even more dramatic silence
             - Wilhelm with extra processing? Or doubled?

Bars 52-67:  DROP B (16 bars)
             - Everything from Drop A
             - PLUS extra layers
             - More aggressive bass movement
             - Variation in bars 60-67

Bars 68-75:  OUTRO
             - Gradual wind down
             - Return to intro atmosphere
             - Final tritone → resolution moment
```

**Total: 76 bars = ~127 seconds at 0.6 cps (~2:07)**

To hit 3+ minutes, we could:
- Extend drops to 24 bars each
- Add a third drop/breakdown cycle
- Longer intro/outro

---

## Phase 3: Polish & Character

### 3.1 Ear Candy
- Riser variations (not just noise - try pitch riser, filtered sweep)
- Impact layers (sub boom + transient snap)
- Fills and transitions between sections
- Random glitches/stutters for interest

### 3.2 Stereo Width
- Keep sub/kick mono (center)
- Pan hats slightly
- Delay-based widening on synths
- Reverb for depth

### 3.3 Dynamics & Movement
- Filter automation throughout
- Gain swells into drops
- Micro-variations on everything (the humanTime idea is good, expand it)

### 3.4 The Wilhelm Treatment
- Consider processing: pitch shift? Stutter? Reverb throw?
- Maybe a second scream, processed differently?
- It's the signature - make it count

---

## Implementation Order

1. **Phase 1.1** - Low end surgery (this unblocks everything else)
2. **Phase 1.2** - Drop impact
3. **Phase 1.3** - Groove & bounce
4. **Phase 1.4** - Build escalation
5. **Phase 1.5** - Silence contrast
6. **TEST** - Render and listen, iterate on core loop
7. **Phase 2** - Extend structure
8. **Phase 3** - Polish

---

## Technical Notes

### Limitations (no AudioWorklets)
- No `.shape()` - use `.distort()` for soft saturation instead
- No `.crush()` - skip bitcrushing for now

### Useful Patterns
```javascript
// Section masks for 64+ bar arrangement
let intro = "<1 1 1 1 1 1 1 1 0 0 0 0 0 0 0 0 ...>"  // gets long, consider function

// Better: use modular cycle math
// .when() or custom functions to handle sections

// Fake sidechain
.gain(sine.range(0.3, 1).fast(4))

// Impact hit (one-shot on specific bar)
.mask("<0!17 1 0!...>")
```

---

## Questions Before Starting

1. **Tempo:** 0.6 cps feels right for heavy bass music. Keep it?
2. **Vibe check:** Is "dark warehouse" the target, or something else?
3. **The Wilhelm:** How central is it? Signature moment or more of a texture?
4. **Length target:** ~3 minutes? Longer?

---

Let's make this thing hit.
