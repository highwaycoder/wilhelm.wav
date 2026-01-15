// Bass Drop Track with Wilhelm Scream
// @version 3.0 - Professional polish pass
samples({ wilhelm: 'https://archive.org/download/WilhelmScreamSample/WilhelmScream.wav' })
setcps(0.6)

// =============================================================================
// ARRANGEMENT (108 bars = 180 seconds = 3 minutes at 0.6 cps)
// =============================================================================
// Bars 0-15:   INTRO        - Atmospheric, dark, hint at what's coming
// Bars 16-23:  BUILD A      - Tension building (3 phases)
// Bar 24:      SILENCE A    - The void
// Bar 25:      WILHELM A    - THE moment
// Bars 26-45:  DROP A       - Full energy (20 bars)
// Bars 46-57:  BREAKDOWN    - Strip back, melodic breathing room
// Bars 58-65:  BUILD B      - Harder, more intense
// Bar 66:      SILENCE B    - Even more tension
// Bar 67:      WILHELM B    - Second scream
// Bars 68-91:  DROP B       - Everything cranked (24 bars)
// Bars 92-107: OUTRO        - Wind down, resolve
// =============================================================================

// Helper: generate mask string for bar ranges
function barMask(start, end, total = 108) {
  return "<" + Array.from({length: total}, (_, i) =>
    (i >= start && i <= end) ? "1" : "0"
  ).join(" ") + ">"
}

// Section masks
let intro = barMask(0, 15)
let introEarly = barMask(0, 7)
let introLate = barMask(8, 15)

let buildA1 = barMask(16, 17)
let buildA2 = barMask(18, 19)
let buildA3 = barMask(20, 23)
let buildA = barMask(16, 23)

let silenceA = barMask(24, 24)
let screamA = barMask(25, 25)

let dropAHit = barMask(26, 26)
let dropA = barMask(26, 45)
let dropAGroove = barMask(27, 45)
let dropALate = barMask(36, 45)

let breakdown = barMask(46, 57)
let breakdownEarly = barMask(46, 51)
let breakdownLate = barMask(52, 57)

let buildB1 = barMask(58, 59)
let buildB2 = barMask(60, 61)
let buildB3 = barMask(62, 65)
let buildB = barMask(58, 65)

let silenceB = barMask(66, 66)
let screamB = barMask(67, 67)

let dropBHit = barMask(68, 68)
let dropB = barMask(68, 91)
let dropBGroove = barMask(69, 91)
let dropBLate = barMask(80, 91)

let outro = barMask(92, 107)
let outroEarly = barMask(92, 99)
let outroLate = barMask(100, 107)

// Transition/fill bars
let preDropA = barMask(23, 23)
let preDropB = barMask(65, 65)
let fillA1 = barMask(33, 33)
let fillA2 = barMask(41, 41)
let fillB1 = barMask(76, 76)
let fillB2 = barMask(84, 84)

// =============================================================================
// PRODUCTION NOTES:
// - DRY = FRONT (close), WET = BACK (distant)
// - Bass/kick: DRY, punchy, center
// - Hats/perc: slight room, panned
// - Pads/atmos: WET, pushed back
// - Leads: medium verb, delay for width
// =============================================================================

// Timing humanization
let humanTime = sine.range(-0.004, 0.004).slow(4)
let humanTimeWide = rand.range(-0.008, 0.008)

stack(
  // =============================================================================
  // INTRO (Bars 0-15) - Cohesive, purposeful, building
  // =============================================================================
  // Start minimal, gradually add elements. Everything tied to the pulse.

  // --- FOUNDATION: Sub pulse (the heartbeat throughout) ---
  note("c1").sound("sine")
    .lpf(50).gain(saw.range(0.15, 0.35).slow(16))
    .struct("x ~ ~ ~")  // pulsing, not droning
    .mask(intro),

  // --- TEXTURE: Filtered noise, slowly opening ---
  s("noise:4").gain(saw.range(0.02, 0.05).slow(16))
    .hpf(saw.range(4000, 2000).slow(16)).lpf(8000)
    .room(0.6)
    .mask(intro),

  // --- HARMONY: Pad enters second half, PULSING not droning ---
  note("[c3, eb3]").sound("sawtooth")
    .struct("x ~ x ~")  // rhythmic, not held
    .lpf(saw.range(200, 400).slow(8)).hpf(150)
    .gain(saw.range(0.04, 0.1).slow(8))
    .room(0.7).decay(0.3)
    .mask(introLate),

  // --- RHYTHM: Emerges gradually in second half ---
  // Kick - starts distant, comes closer
  s("bd:3").gain(saw.range(0.12, 0.25).slow(8))
    .lpf(saw.range(60, 120).slow(8)).hpf(30)
    .room(saw.range(0.6, 0.3).slow(8))
    .struct("x ~ ~ ~")
    .mask(introLate),

  // Hat - sparse, panned
  s("hh:2").gain(saw.range(0.06, 0.12).slow(8))
    .hpf(5000).pan(0.35)
    .struct("~ ~ ~ x")
    .mask(introLate),

  // =============================================================================
  // BUILD A (Bars 16-23) - ONE CONTINUOUS 8-BAR ESCALATION
  // =============================================================================
  // Everything uses saw.slow(8) to ramp continuously over the full 8 bars.
  // Starts at intro levels, ends at maximum tension.

  // --- KICK: Density increases, filter opens, gain rises ---
  // Per-bar density: x~~~ -> x~x~ -> xxx~ -> xxxx over 8 bars
  s("bd:3*<1 1 2 2 3 3 4 4>").gain(saw.range(0.25, 0.6).slow(8))
    .lpf(saw.range(120, 400).slow(8)).hpf(30)
    .late(humanTime)
    .mask(buildA),

  // --- HATS: Density ramps 4 -> 16, gain rises ---
  s("hh:2*<4 8 8 16>").gain(saw.range(0.1, 0.45).slow(8))
    .hpf(saw.range(4000, 2000).slow(8)).lpf(12000)
    .late(humanTime).pan(sine.range(-0.2, 0.3).fast(2))
    .mask(buildA),

  // --- BASS DRONE: Tritone builds, PULSING rhythm, filter/gain ramp ---
  note("[c2, gb2]").sound("sawtooth")
    .struct("x ~ x [~ x]")  // rhythmic, not held
    .lpf(saw.range(100, 600).slow(8)).hpf(40)
    .gain(saw.range(0.15, 0.45).slow(8))
    .lpq(saw.range(1, 4).slow(8))
    .decay(0.4)
    .mask(buildA),

  // --- RISING TONE: Pitch rises C3 -> F3, filter opens ---
  note(saw.range(48, 53).slow(8)).sound("sawtooth")
    .struct("~ x ~ x")  // offbeat pulse
    .lpf(saw.range(300, 3000).slow(8))
    .gain(saw.range(0.08, 0.35).slow(8))
    .hpf(200).room(0.25).decay(0.3)
    .mask(buildA),

  // --- SUB: Continuous pressure build ---
  note("c1").sound("sine")
    .lpf(saw.range(45, 65).slow(8))
    .gain(saw.range(0.2, 0.8).slow(8))
    .mask(buildA),

  // --- NOISE RISER: Last 4 bars only, builds to peak ---
  s("noise:4").gain(saw.range(0.05, 0.5).slow(4))
    .hpf(saw.range(800, 5000).slow(4)).lpf(10000)
    .mask(buildA3),

  // --- SNARE ROLL: Last 4 bars, accelerating ---
  s("sd:1*<8 12 14 16>").gain(saw.range(0.15, 0.8).slow(4))
    .hpf(200).speed(saw.range(0.95, 1.3).slow(4))
    .late(humanTime).pan(sine.range(-0.15, 0.15).fast(3))
    .mask(buildA3),

  // --- TENSION STABS: Last 4 bars, rhythmic hits ---
  note("[c4, db4, gb4]").sound("square")
    .struct("[~ x]*2")
    .lpf(saw.range(1000, 2000).slow(4))
    .gain(saw.range(0.1, 0.25).slow(4))
    .decay(0.05).room(0.2).pan(-0.2)
    .mask(buildA3),

  // --- REVERSE CRASH: Whole build, one long swell ---
  s("cr:1").speed(-0.5).gain(saw.range(0.1, 0.5).slow(8))
    .end(0.8).hpf(200)
    .mask(buildA),

  // =============================================================================
  // SILENCE A (Bar 24) + WILHELM A (Bar 25)
  // =============================================================================

  // Sub tail dying
  note("c1").sound("sine")
    .lpf(40).gain(0.12).release(1.5)
    .mask(silenceA),

  // Room tone - eerie
  s("noise:4").gain(0.02).hpf(6000).room(0.9)
    .mask(silenceA),

  // THE SCREAM - dry and present
  // Scream content is 0.09s-0.74s, bar is 1.67s. Delay so scream ends at drop.
  s("wilhelm").late(0.9).end(0.72).gain(1.7).room(0.35).roomsize(0.5)
    .hpf(200)
    .mask(screamA),

  // =============================================================================
  // DROP A (Bars 26-45)
  // =============================================================================

  // --- IMPACT (Bar 26) ---

  // Kick impact - layered for punch
  s("bd:3").gain(1.3).lpf(150).hpf(30)
    .mask(dropAHit),
  s("bd:0").gain(0.8).lpf(80) // sub layer
    .mask(dropAHit),

  // Sub boom
  note("c1").sound("sine")
    .gain(1.2).lpf(50).decay(0.4).release(0.2)
    .mask(dropAHit),

  // Impact transient
  s("cr:1").gain(0.9).hpf(200)
    .mask(dropAHit),

  // --- BASS (DRY, punchy, center) ---

  // Sub bass - pure sine, follows kick
  note("<c1 ~ c1 [~ c1]>").sound("sine")
    .lpf(70).gain("<0.9 0 0.85 [0 0.8]>")
    .mask(dropAGroove),

  // Mid bass - saw with resonance for growl
  note("<c2 ~ c2 [~ g1]>").sound("sawtooth")
    .hpf(70).lpf(sine.range(250, 500).fast(4))
    .lpq(4).gain(0.5)
    .mask(dropAGroove),

  // Bass texture - square for grit, slightly detuned
  note("<c2 ~ c2 [~ g1]>").sound("square")
    .hpf(100).lpf(400).gain(0.2)
    .detune(7)
    .mask(dropAGroove),

  // Reese - modulating, detuned, RHYTHMIC
  note("<c2 c2 eb2 g1>/2").sound("sawtooth")
    .struct("x ~ [x x] ~")  // rhythmic pulse, not sustained
    .hpf(120).lpf(sine.range(200, 500).fast(2.5))
    .detune(saw.range(5, 35)).gain(0.38)
    .decay(0.35)
    .mask(dropA),

  // --- DRUMS (mostly dry, punchy) ---

  // Kick - syncopated, punchy
  s("bd:3 ~ bd:3 [~ bd:0]").gain("<0.95 0.8 0.9 0.85>").hpf(30)
    .late(humanTime)
    .mask(dropAGroove),

  // Snare - layered, tight
  s("~ sd:1 ~ sd:1").gain(0.85).hpf(150)
    .mask(dropAGroove),
  s("~ cp:0 ~ cp:0").gain(0.35).room(0.08) // clap layer, tiny room
    .mask(dropAGroove),

  // Ghost snares - panned
  s("[~ ~ sd:3 ~]*2").gain(0.18).hpf(350).speed(0.85)
    .late(0.012).pan(0.25)
    .mask(dropAGroove),

  // Hats - velocity variation, panned
  s("hh:2*8").gain("<0.5 0.3 0.4 0.3 0.45 0.3 0.4 0.35>")
    .hpf(4000).late(humanTime)
    .pan(sine.range(-0.25, 0.35).fast(2))
    .mask(dropAGroove),

  // Open hat - panned opposite
  s("~ 808oh:0 ~ 808oh:0").gain(0.2).hpf(3500)
    .pan(-0.3)
    .mask(dropAGroove),

  // Ride - very light
  s("808cy:0*4").gain(0.12).hpf(6000).pan(0.4)
    .mask(dropALate),

  // --- MELODICS (wet, pushed back) ---

  // Lead arp - delay for width
  note("<c4 eb4 g4 bb4 g4 eb4>/2")
    .sound("sawtooth")
    .lpf(sine.range(1000, 2500).slow(2))
    .gain(0.22).delay(0.25).delaytime(0.166).delayfeedback(0.3)
    .room(0.35).hpf(300)
    .mask(dropA),

  // Counter melody - wet, lower
  note("<g3 ~ eb3 ~ f3 ~ d3 ~>")
    .sound("triangle")
    .lpf(1200).gain(0.2).room(0.5)
    .pan(-0.25)
    .mask(dropA),

  // Stab hits - short, delay for stereo
  note("<[c4,eb4] [eb4,g4] [g4,bb4]>/2").sound("sawtooth")
    .struct("[~ 1 ~ 1]*2")
    .lpf(1500).gain(0.18).decay(0.05)
    .delay(0.2).delaytime(0.125).pan(0.2)
    .mask(dropA),

  // =============================================================================
  // BREAKDOWN (Bars 46-57)
  // =============================================================================

  // --- ATMOSPHERE (wet, distant, but RHYTHMIC not droning) ---

  // Sub - pulsing presence, not constant
  note("c1").sound("sine")
    .struct("x ~ x ~")  // pulsing heartbeat
    .lpf(50).gain(0.28)
    .mask(breakdown),

  // Pad - C minor resolution, RHYTHMIC gating
  note("[c3, eb3, g3]").sound("sawtooth")
    .struct("x ~ [x ~] ~")  // rhythmic, not sustained
    .lpf(sine.range(300, 700).slow(12))
    .gain(0.14).room(0.7).roomsize(0.75)
    .hpf(150).decay(0.5)
    .mask(breakdown),

  // Pad texture layer - offbeat pulse
  note("[c3, g3]").sound("triangle")
    .struct("~ x ~ x")  // offbeat complement to main pad
    .lpf(500).gain(0.1).room(0.75)
    .pan(-0.3).decay(0.4)
    .mask(breakdown),

  // Noise texture - rhythmic pumping
  s("noise:4").gain(sine.range(0.01, 0.03).fast(2))
    .hpf(3000).lpf(8000)
    .room(0.65).pan(sine.range(-0.3, 0.3).slow(8))
    .mask(breakdown),

  // --- MELODY (exposed, spacious) ---

  note("<c4 eb4 g4 bb4 c5 bb4 g4 eb4>/2")
    .sound("triangle")
    .lpf(1500).gain(0.22)
    .delay(0.35).delaytime(0.25).delayfeedback(0.4)
    .room(0.5)
    .mask(breakdown),

  // --- RHYTHM RETURNS (second half) ---

  s("bd:3 ~ ~ ~").gain(0.25).lpf(150).hpf(35)
    .room(0.3)
    .mask(breakdownLate),

  s("~ ~ hh:2 ~").gain(0.12).hpf(4000).pan(0.3)
    .room(0.25)
    .mask(breakdownLate),

  // Tension builder
  note("c1").sound("sine")
    .lpf(45).gain(saw.range(0.1, 0.45).slow(6))
    .mask(breakdownLate),

  // Riser - builds into Build B
  s("noise:4").gain(saw.range(0.02, 0.25).slow(6))
    .hpf(saw.range(1000, 6000).slow(6)).lpf(10000)
    .mask(breakdownLate),

  // =============================================================================
  // BUILD B (Bars 58-65) - ONE CONTINUOUS 8-BAR ESCALATION (HARDER THAN BUILD A)
  // =============================================================================
  // Uses saw.slow(8) for continuous ramp. Starts where breakdown left off,
  // ends at MAXIMUM intensity. More aggressive than Build A.

  // --- KICK: Density increases smoothly, filter opens, gain rises ---
  // Per-bar density: x~~~ -> x~x~ -> xxx~ -> xxxx over 8 bars
  s("bd:3*<1 1 2 2 3 3 4 4>").gain(saw.range(0.35, 0.75).slow(8))
    .lpf(saw.range(180, 500).slow(8)).hpf(30)
    .late(humanTime)
    .mask(buildB),

  // --- HATS: Density ramps 4 -> 16, gains rises higher than Build A ---
  s("hh:2*<4 8 12 16>").gain(saw.range(0.15, 0.55).slow(8))
    .hpf(saw.range(3500, 1800).slow(8)).lpf(12000)
    .late(humanTime).pan(sine.range(-0.3, 0.35).fast(3))
    .mask(buildB),

  // --- BASS DRONE: Tritone with added dissonance, PULSING, filter screams ---
  note("[c2, gb2, bb2]").sound("sawtooth")
    .struct("x ~ x [~ x]")  // rhythmic, not held
    .lpf(saw.range(120, 800).slow(8)).hpf(35)
    .gain(saw.range(0.2, 0.55).slow(8))
    .lpq(saw.range(2, 6).slow(8))  // resonance builds to scream
    .decay(0.4)
    .mask(buildB),

  // --- RISING TONE: Pitch rises C3 -> C4, filter opens aggressively ---
  note(saw.range(48, 60).slow(8)).sound("sawtooth")
    .struct("~ x ~ x")  // offbeat pulse
    .lpf(saw.range(400, 4000).slow(8))
    .gain(saw.range(0.1, 0.45).slow(8))
    .hpf(200).room(0.2).decay(0.3)
    .mask(buildB),

  // --- SUB: Continuous pressure build, higher endpoint than Build A ---
  note("c1").sound("sine")
    .lpf(saw.range(50, 75).slow(8))
    .gain(saw.range(0.3, 1.0).slow(8))
    .mask(buildB),

  // --- NOISE RISER: Full 8 bars, builds to intense peak ---
  s("noise:4").gain(saw.range(0.03, 0.6).slow(8))
    .hpf(saw.range(600, 7000).slow(8)).lpf(12000)
    .mask(buildB),

  // --- SNARE ROLL: Last 4 bars, accelerating, more intense ---
  s("sd:1*<8 12 14 16>").gain(saw.range(0.2, 1.0).slow(4))
    .hpf(170).speed(saw.range(0.9, 1.4).slow(4))
    .late(humanTime).pan(sine.range(-0.25, 0.25).fast(4))
    .mask(buildB3),

  // --- TENSION STABS: Last 4 bars, more dissonant than Build A ---
  note("[c4, db4, f4, gb4]").sound("square")
    .struct("[~ x]*2")
    .lpf(saw.range(1200, 2500).slow(4))
    .gain(saw.range(0.12, 0.3).slow(4))
    .decay(0.05).room(0.15).pan(-0.25)
    .mask(buildB3),

  // --- HIGH SCREAMING SYNTH: Last 4 bars, filter resonance peaks ---
  note("g3").sound("sawtooth")
    .struct("x ~ x ~")  // pulsing, not droning
    .lpf(saw.range(800, 5000).slow(4))
    .gain(saw.range(0.15, 0.5).slow(4))
    .hpf(200).room(0.12).lpq(saw.range(3, 7).slow(4))
    .decay(0.35)
    .mask(buildB3),

  // --- REVERSE CRASH: Full build, one long swell ---
  s("cr:1").speed(-0.5).gain(saw.range(0.15, 0.65).slow(8))
    .end(0.75).hpf(180)
    .mask(buildB),

  // =============================================================================
  // SILENCE B + WILHELM B
  // =============================================================================

  note("c1").sound("sine")
    .lpf(35).gain(0.08).release(1.6)
    .mask(silenceB),

  // Second scream - slightly different
  // Same timing adjustment: delay so scream ends at drop
  s("wilhelm").late(0.9).end(0.72).gain(1.9).room(0.3).roomsize(0.45)
    .hpf(220).speed(1.02)
    .mask(screamB),

  // =============================================================================
  // DROP B (Bars 68-91) - EVERYTHING CRANKED
  // =============================================================================

  // --- IMPACT (Bar 68) - MASSIVE ---

  s("bd:3").gain(1.4).lpf(180).hpf(30)
    .mask(dropBHit),
  s("bd:0").gain(0.9).lpf(90)
    .mask(dropBHit),

  note("c1").sound("sine")
    .gain(1.4).lpf(55).decay(0.5).release(0.25)
    .mask(dropBHit),

  s("cr:1").gain(1.0).hpf(180)
    .mask(dropBHit),

  // --- BASS (heavier than Drop A) ---

  note("<c1 ~ c1 [~ c1]>").sound("sine")
    .lpf(75).gain("<1.0 0 0.9 [0 0.85]>")
    .mask(dropBGroove),

  note("<c2 ~ c2 [~ g1]>").sound("sawtooth")
    .hpf(65).lpf(sine.range(280, 550).fast(4))
    .lpq(5).gain(0.55)
    .mask(dropBGroove),

  note("<c2 ~ c2 [~ g1]>").sound("square")
    .hpf(90).lpf(450).gain(0.25)
    .detune(10)
    .mask(dropBGroove),

  // Reese - modulating, detuned, RHYTHMIC
  note("<c2 c2 eb2 g1>/2").sound("sawtooth")
    .struct("x ~ [x x] ~")  // rhythmic pulse
    .hpf(110).lpf(sine.range(220, 550).fast(2.5))
    .detune(saw.range(8, 40)).gain(0.42)
    .decay(0.35)
    .mask(dropB),

  // Extra bass movement in second half - RHYTHMIC
  note("<c2 eb2 c2 g1>/2").sound("sawtooth")
    .struct("[x ~] x ~ x")  // syncopated pulse
    .hpf(100).lpf(sine.range(180, 450).fast(3))
    .gain(0.32).lpq(4).decay(0.3)
    .mask(dropBLate),

  // --- DRUMS (heavier) ---

  s("bd:3 ~ bd:3 [~ bd:0]").gain("<1.0 0.85 0.95 0.9>").hpf(30)
    .late(humanTime)
    .mask(dropBGroove),

  s("~ sd:1 ~ sd:1").gain(0.9).hpf(140)
    .mask(dropBGroove),
  s("~ cp:0 ~ cp:0").gain(0.4).room(0.06)
    .mask(dropBGroove),

  s("[~ ~ sd:3 ~]*2").gain(0.22).hpf(320).speed(0.8)
    .late(0.015).pan(0.3)
    .mask(dropBGroove),

  s("hh:2*8").gain("<0.55 0.35 0.45 0.35 0.5 0.35 0.45 0.4>")
    .hpf(3500).late(humanTime)
    .pan(sine.range(-0.3, 0.4).fast(2.5))
    .mask(dropBGroove),

  s("~ 808oh:0 ~ 808oh:0").gain(0.25).hpf(3000)
    .pan(-0.35)
    .mask(dropBGroove),

  // Extra percussion in second half
  s("808cy:0*4").gain(0.15).hpf(5500).pan(0.45)
    .mask(dropBLate),

  s("[~ ~ ~ 808oh:0]*2").gain(0.15).hpf(4500).pan(-0.4)
    .mask(dropBLate),

  // --- MELODICS ---

  note("<c4 eb4 g4 bb4 g4 eb4>/2")
    .sound("sawtooth")
    .lpf(sine.range(1200, 2800).slow(2))
    .gain(0.25).delay(0.22).delaytime(0.125).delayfeedback(0.35)
    .room(0.3).hpf(350)
    .mask(dropB),

  note("<g3 bb3 eb3 g3 f3 ab3 d3 f3>/2")
    .sound("triangle")
    .lpf(1500).gain(0.22).room(0.45)
    .pan(-0.3)
    .mask(dropB),

  note("<[c4,eb4] [eb4,g4] [g4,bb4]>/2").sound("sawtooth")
    .struct("[~ 1 ~ 1]*2")
    .lpf(1700).gain(0.2).decay(0.045)
    .delay(0.18).delaytime(0.1).pan(0.25)
    .mask(dropB),

  // =============================================================================
  // OUTRO (Bars 92-107)
  // =============================================================================

  // Kick fades
  s("bd:3 ~ ~ ~").gain(saw.range(0.5, 0.15).slow(16)).lpf(saw.range(250, 80).slow(16))
    .mask(outro),

  // Sub fades - slow pulse, winding down
  note("c1").sound("sine")
    .struct("x ~ ~ ~")  // sparse pulse
    .lpf(50).gain(saw.range(0.5, 0.1).slow(16))
    .mask(outro),

  // Resolving pad - wet, fading, PULSING
  note("[c3, eb3, g3]").sound("sawtooth")
    .struct("x ~ x ~")  // gentle pulse
    .lpf(saw.range(600, 250).slow(16)).hpf(150)
    .gain(saw.range(0.15, 0.05).slow(16))
    .room(0.7).roomsize(0.8).decay(0.5)
    .mask(outro),

  // Final melody
  note("<c4 ~ eb4 ~ g4 ~ ~ ~>/2")
    .sound("triangle")
    .lpf(900).gain(saw.range(0.18, 0.06).slow(16))
    .delay(0.35).room(0.6)
    .mask(outro),

  // Sparse hat
  s("~ ~ hh:2 ~").gain(saw.range(0.15, 0.03).slow(16)).hpf(5000)
    .pan(0.3)
    .mask(outroEarly),

  // Room tone returns
  s("noise:4").gain(saw.range(0.02, 0.04).slow(8)).hpf(4000).room(0.8)
    .mask(outroLate),

  // Final drone - tritone resolves to octave, PULSING
  note("<[c2, gb2] [c2, gb2] [c2, g2] c2>/4").sound("sawtooth")
    .struct("x ~ x ~")  // gentle pulse, not droning
    .lpf(saw.range(250, 60).slow(16)).hpf(40)
    .gain(saw.range(0.18, 0.03).slow(16))
    .room(0.6).decay(0.45)
    .mask(outro),

  // =============================================================================
  // FILLS & TRANSITIONS
  // =============================================================================

  // Pre-drop snare fills
  s("sd:1*8").gain(saw.range(0.4, 0.9)).hpf(150)
    .speed(saw.range(1.0, 1.25)).pan(sine.range(-0.3, 0.3).fast(4))
    .mask(preDropA),
  s("sd:1*8").gain(saw.range(0.5, 1.0)).hpf(140)
    .speed(saw.range(1.0, 1.3)).pan(sine.range(-0.35, 0.35).fast(5))
    .mask(preDropB),

  // Mid-drop fills
  s("sd:1*16").gain(saw.range(0.25, 0.7)).hpf(180)
    .speed(1.1).room(0.15)
    .mask(fillA1),
  s("sd:1*16").gain(saw.range(0.3, 0.75)).hpf(170)
    .speed(1.15).room(0.12)
    .mask(fillA2),
  s("sd:1*16").gain(saw.range(0.35, 0.8)).hpf(160)
    .speed(1.2).room(0.1)
    .mask(fillB1),
  s("sd:1*16").gain(saw.range(0.4, 0.85)).hpf(150)
    .speed(1.25).room(0.08)
    .mask(fillB2),

  // Fill crashes
  s("cr:1").gain(0.45).hpf(200).mask(fillA1),
  s("cr:1").gain(0.5).hpf(180).mask(fillA2),
  s("cr:1").gain(0.55).hpf(180).mask(fillB1),
  s("cr:1").gain(0.6).hpf(160).mask(fillB2),

  // Transition reverse crashes
  s("cr:1").speed(-0.85).gain(0.35).end(0.55).room(0.4)
    .mask(barMask(45, 45)),

  // Sub impacts
  note("c0").sound("sine").lpf(35).gain(0.5).decay(0.35)
    .mask(barMask(46, 46)),
  note("c0").sound("sine").lpf(30).gain(0.45).decay(0.3)
    .mask(dropAHit),
  note("c0").sound("sine").lpf(35).gain(0.55).decay(0.4)
    .mask(dropBHit)
)
