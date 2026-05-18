// Notification sounds using Web Audio API — no external files needed
let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioCtx;
}

function playTone(frequency, duration, type = 'sine', volume = 0.3) {
  try {
    const ctx = getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);

    // Smooth fade in/out to avoid clicks
    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.02);
    gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + duration);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + duration);
  } catch (e) {
    // Silently fail if audio is not supported
  }
}

// ✅ Success — pleasant ascending chime
export function playSuccessSound() {
  const ctx = getAudioContext();
  playTone(523.25, 0.15, 'sine', 0.25); // C5
  setTimeout(() => playTone(659.25, 0.15, 'sine', 0.25), 100); // E5
  setTimeout(() => playTone(783.99, 0.25, 'sine', 0.2), 200); // G5
}

// ❌ Error — short descending buzz
export function playErrorSound() {
  playTone(440, 0.12, 'square', 0.15); // A4
  setTimeout(() => playTone(349.23, 0.12, 'square', 0.15), 120); // F4
  setTimeout(() => playTone(261.63, 0.2, 'square', 0.12), 240); // C4
}

// ⚠️ Warning — two-note alert
export function playWarningSound() {
  playTone(587.33, 0.15, 'triangle', 0.25); // D5
  setTimeout(() => playTone(493.88, 0.2, 'triangle', 0.2), 150); // B4
}

// ℹ️ Info — soft single ping
export function playInfoSound() {
  playTone(698.46, 0.2, 'sine', 0.2); // F5
}

// 🔔 New notification — attention-grabbing double ding
export function playNotificationSound() {
  playTone(880, 0.12, 'sine', 0.3); // A5
  setTimeout(() => playTone(1108.73, 0.18, 'sine', 0.25), 150); // C#6
  setTimeout(() => playTone(1318.51, 0.25, 'sine', 0.2), 300); // E6
}

// Map alert type to sound
const soundMap = {
  success: playSuccessSound,
  error: playErrorSound,
  warning: playWarningSound,
  info: playInfoSound,
};

export function playAlertSound(type) {
  const play = soundMap[type] || playInfoSound;
  play();
}
