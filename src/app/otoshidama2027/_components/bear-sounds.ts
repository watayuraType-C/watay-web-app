/**
 * お年玉企画2027 の効果音。音のファイルを使わず、ブラウザの音を作る機能(Web Audio API)で鳴らす。
 */

/** 鳴らせる音の名前。 */
export type Sound =
  | "count"
  | "snore"
  | "peek"
  | "wake"
  | "coin"
  | "fanfare"
  | "bike"
  | "stamp"
  | "tap"
  | "open";

/** 音を出す土台。ブラウザの決まりで、ボタンを押した時にしか作れない。 */
let context: AudioContext | null = null;

/** ボタンを押した時に呼んで、以降の音を出せるようにする。 */
export function enableSound(): void {
  context ??= new AudioContext();
  void context.resume();
}

/** 高さを `from` から `to` へ変えながら、1つの音を鳴らす。 */
function tone(
  type: OscillatorType,
  from: number,
  to: number,
  duration: number,
  delay = 0,
  volume = 0.2,
) {
  if (!context) return;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
  gain.gain.setValueAtTime(volume, start);
  // 最後を小さくして、「プツッ」という雑音を防ぐ
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

/** 名前の音を鳴らす。 */
export function play(sound: Sound): void {
  switch (sound) {
    case "count":
      return tone("square", 660, 660, 0.15);
    case "snore":
      tone("sawtooth", 70, 110, 0.7, 0, 0.12);
      return tone("sine", 420, 180, 0.8, 0.9, 0.06);
    case "peek":
      return tone("triangle", 300, 900, 0.35);
    case "wake":
      tone("sawtooth", 500, 80, 1.1, 0, 0.45);
      tone("square", 230, 60, 1.1, 0, 0.3);
      return tone("sawtooth", 900, 300, 0.4, 0, 0.3);
    case "coin":
      tone("square", 988, 988, 0.08);
      return tone("square", 1319, 1319, 0.3, 0.08);
    case "fanfare":
      [523, 659, 784, 1047, 784, 1047].forEach((note, i) =>
        tone("square", note, note, i === 5 ? 0.9 : 0.18, i * 0.18),
      );
      return;
    case "stamp":
      // 太鼓のような、低くて短い音
      tone("sine", 160, 45, 0.5, 0, 0.7);
      return tone("triangle", 90, 40, 0.35, 0, 0.5);
    case "tap":
      tone("sine", 220, 90, 0.18, 0, 0.5);
      return tone("triangle", 880, 1320, 0.12, 0.04);
    case "open":
      [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568].forEach((note, i) =>
        tone("triangle", note, note, 0.35, i * 0.06, 0.18),
      );
      return;
    case "bike":
      // ふかす音を2回鳴らしてから、走り去る
      tone("sawtooth", 60, 200, 0.4, 0, 0.35);
      tone("sawtooth", 60, 240, 0.4, 0.5, 0.35);
      return tone("sawtooth", 90, 420, 2.5, 1, 0.35);
  }
}
