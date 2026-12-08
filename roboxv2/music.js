"use strict";

// An eight-bar chiptune built from pulse, triangle and sine voices.
function renderSoundtrack(audio) {
  const sampleRate = 24000;
  const step = 60 / 112 / 4;
  const bars = [
    { bass: 45, chord: [57, 60, 64, 67], lead: [[0, 76, 2], [3, 72, 2], [6, 74, 2], [8, 76, 4], [14, 79, 2]] },
    { bass: 41, chord: [53, 57, 60, 64], lead: [[0, 77, 3], [4, 76, 2], [7, 72, 2], [10, 69, 4]] },
    { bass: 48, chord: [55, 60, 64, 67], lead: [[0, 72, 2], [3, 76, 2], [6, 79, 2], [8, 81, 4], [14, 79, 2]] },
    { bass: 43, chord: [55, 59, 62, 67], lead: [[0, 74, 3], [4, 71, 3], [8, 74, 3], [12, 76, 3]] },
    { bass: 45, chord: [57, 60, 64, 67], lead: [[0, 76, 2], [3, 72, 2], [6, 76, 2], [8, 81, 4], [14, 84, 2]] },
    { bass: 41, chord: [53, 57, 60, 65], lead: [[0, 84, 3], [4, 81, 3], [8, 77, 2], [11, 76, 3]] },
    { bass: 50, chord: [57, 62, 65, 69], lead: [[0, 77, 2], [3, 74, 2], [6, 72, 2], [8, 74, 4], [14, 77, 2]] },
    { bass: 43, chord: [55, 59, 62, 67], lead: [[0, 79, 3], [4, 74, 3], [8, 71, 2], [11, 72, 2], [14, 71, 1]] }
  ];
  const buffer = audio.createBuffer(1, Math.round(bars.length * 16 * step * sampleRate), sampleRate);
  const samples = buffer.getChannelData(0);
  const tau = 2 * Math.PI;
  function voice(start, length, midi, volume, shape) {
    const offset = Math.round(start * step * sampleRate);
    const frames = Math.floor(length * step * sampleRate);
    const cycles = 440 * Math.pow(2, (midi - 69) / 12) / sampleRate;
    for (let i = 0; i < frames && offset + i < samples.length; i++) {
      const phase = i * cycles % 1;
      const envelope = Math.min(1, i / 150, (frames - i - 1) / 450) * (1 - 0.48 * i / frames);
      samples[offset + i] += shape(phase) * envelope * volume;
    }
  }
  const pulse = phase => 0.68 * Math.sin(tau * phase) + (phase < 0.25 ? 0.36 : -0.12);
  const triangle = phase => 1 - 4 * Math.abs(phase - 0.5);
  const sine = phase => Math.sin(tau * phase);
  const arp = [0, 1, 2, 1, 3, 2, 1, 2];
  bars.forEach(({bass, chord, lead}, bar) => {
    const start = bar * 16;
    for (let i = 0; i < 16; i += 2)
      voice(start + i, 1.32, chord[arp[i / 2]], 0.11, triangle);
    for (const beat of [0, 4, 8, 12]) {
      voice(start + beat, 2.7, bass + (beat === 12 ? 7 : 0), 0.25, triangle);
      voice(start + beat, 0.7, 31, 0.14, sine);
    }
    for (const [at, pitch, duration] of lead)
      voice(start + at, duration * 0.88, pitch, 0.28, pulse);
  });
  return buffer;
}
