// --- NHÁNH ÂM THANH: GIÓ THỔI, NƯỚC HỒ, CÁ NHẢY & CHUÔNG THIỀN ---

let audioCtx = null;
let isSoundEnabled = false;
let windGainNode = null;
let windFilterNode = null;

export function toggleAmbientSound() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();
    setupAmbientLayers();
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  isSoundEnabled = !isSoundEnabled;

  if (windGainNode) {
    windGainNode.gain.setTargetAtTime(isSoundEnabled ? 0.14 : 0.0, audioCtx.currentTime, 0.5);
  }

  return isSoundEnabled;
}

function setupAmbientLayers() {
  // Tạo tiếng gió & nước rì rào bằng Pink Noise lọc dải tần thấp
  const bufferSize = audioCtx.sampleRate * 3;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const output = buffer.getChannelData(0);

  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
    b6 = white * 0.115926;
  }

  const noiseSource = audioCtx.createBufferSource();
  noiseSource.buffer = buffer;
  noiseSource.loop = true;

  windFilterNode = audioCtx.createBiquadFilter();
  windFilterNode.type = 'bandpass';
  windFilterNode.frequency.value = 340;
  windFilterNode.Q.value = 1.2;

  windGainNode = audioCtx.createGain();
  windGainNode.gain.value = 0;

  noiseSource.connect(windFilterNode);
  windFilterNode.connect(windGainNode);
  windGainNode.connect(audioCtx.destination);
  noiseSource.start();
}

// Điều biến tiếng gió theo từng cơn gió trong không gian 3D
export function updateWindAudio(gustFactor) {
  if (!isSoundEnabled || !audioCtx || !windFilterNode || !windGainNode) return;
  const now = audioCtx.currentTime;
  windFilterNode.frequency.setTargetAtTime(260 + gustFactor * 280, now, 0.3);
  windGainNode.gain.setTargetAtTime(0.08 + gustFactor * 0.14, now, 0.3);
}

// Tiếng nước bắn "tõm" khi cá Koi nhảy lên/lặn xuống
export function playWaterSplash(intensity = 0.5) {
  if (!isSoundEnabled || !audioCtx) return;
  const now = audioCtx.currentTime;

  // Tiếng bọt nước trắng ngắn
  const dur = 0.25;
  const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * dur, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audioCtx.sampleRate * 0.06));
  }

  const src = audioCtx.createBufferSource();
  src.buffer = buf;

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(900, now);
  filter.frequency.exponentialRampToValueAtTime(320, now + dur);

  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(intensity * 0.28, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  src.start(now);
}

// Tiếng chuông thiền ngân vang khi hoàn thành công việc
export function playChimeBell() {
  if (!isSoundEnabled || !audioCtx) return;
  const now = audioCtx.currentTime;
  const freqs = [528, 792, 1056]; // Tần số hài âm thanh tịnh

  freqs.forEach((f, idx) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.12 / (idx + 1), now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 2.3);
  });
}
