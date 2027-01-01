/**
 * 全画面の背景。物語は一晩の追跡なので、進むほど夜が明け、最後に初日の出になる。
 */

/** 背景の場面。0〜5は夜から明け方(クリアした数)、`festival` はトップ、`sunrise` は結末。 */
export type Sky = 0 | 1 | 2 | 3 | 4 | 5 | "festival" | "sunrise";

/** 場面ごとの、空の色(上から下へ)。 */
const SKIES: Record<Sky, string> = {
  0: "linear-gradient(#050a22, #0f1b4a 55%, #2a2b60)",
  1: "linear-gradient(#071033, #1a2460 55%, #43306e)",
  2: "linear-gradient(#0a1640, #2a2a6b 55%, #653b78)",
  3: "linear-gradient(#0f1c50, #3d3176 50%, #96497a)",
  4: "linear-gradient(#112258, #4b387b 48%, #b3567a 90%, #cf6a70)",
  5: "linear-gradient(#14265f, #5b3b80 45%, #d4686a 85%, #f0a06a)",
  festival: "linear-gradient(#5b0a18, #a3121f 50%, #d9482b)",
  sunrise: "linear-gradient(#6b1030, #c8362f 45%, #f59e0b 80%, #fde68a)",
};

/** 背景を、画面いっぱいに固定して表示する。 */
export function Backdrop({ sky }: { sky: Sky }) {
  const isNight = typeof sky === "number";
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{ background: SKIES[sky] }}
    >
      {isNight ? (
        <>
          {/* 夜が明けるにつれて、星が薄くなる */}
          <div style={{ opacity: 1 - sky * 0.16 }}>
            <div className="oto-stars absolute inset-0" />
            <div className="oto-stars absolute inset-0 rotate-180 [animation-delay:-1.6s]" />
          </div>
          <div
            className="absolute right-3 size-12 sm:right-[8%] rounded-full bg-amber-50 shadow-[0_0_60px_20px_rgb(254_243_199/0.45)] sm:size-28"
            // 月は、進むほど沈んでいく
            style={{ top: `${10 + sky * 9}%`, opacity: 0.95 - sky * 0.15 }}
          />
        </>
      ) : (
        <>
          <div className="oto-seigaiha absolute inset-0 opacity-20" />
          <div
            className={`absolute left-1/2 w-[max(150vw,150vh)] -translate-x-1/2 ${
              sky === "sunrise" ? "bottom-[-45vh]" : "top-[-20vh]"
            }`}
          >
            <div className="oto-rays aspect-square w-full [--ray:rgb(253_224_71/0.3)]" />
          </div>
        </>
      )}
      {sky === "sunrise" && (
        <div className="absolute bottom-[16vh] left-1/2 size-[min(60vw,46vh)] -translate-x-1/2">
          <div className="absolute left-1/2 size-full animate-[oto-sunrise_3s_ease-out_both] rounded-full bg-gradient-to-b from-red-500 to-orange-400 shadow-[0_0_120px_40px_rgb(254_215_170/0.7)]" />
        </div>
      )}
      {/* 富士山。画面の形が変わっても、頂上が切れないようにする */}
      <svg
        viewBox="0 0 840 360"
        preserveAspectRatio="xMidYMax meet"
        className="absolute inset-x-0 bottom-[3vh] mx-auto h-[29vh] w-full min-w-[640px] max-sm:left-1/2 max-sm:-translate-x-1/2"
      >
        <path
          d="M0 360 L340 30 Q420 0 500 30 L840 360Z"
          fill={isNight ? "#1b2250" : "#7f1d3a"}
        />
        <path
          d="M275 93 L340 30 Q420 0 500 30 L565 93 L520 78 L480 110 L435 76 L390 112 L340 76Z"
          fill={isNight ? "#c7d2fe" : "#fff7ed"}
          opacity={isNight ? 0.6 : 0.95}
        />
      </svg>
      {/* 手前の山。横いっぱいに伸ばす */}
      <svg
        viewBox="0 0 1200 190"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-[20vh] w-full"
      >
        <path
          d="M0 190 V80 Q160 0 330 90 T640 100 T930 80 T1200 70 V190Z"
          fill={isNight ? "#0a0f2b" : "#4a0d1c"}
        />
      </svg>
      {/* 立ちのぼる金の粉。位置と速さは、番号からばらけさせる */}
      {Array.from({ length: 14 }, (_, i) => (
        <span
          key={i}
          className="absolute bottom-[-2vh] rounded-full bg-amber-200 shadow-[0_0_8px_2px_rgb(252_211_77/0.8)]"
          style={{
            left: `${(i * 29 + 7) % 100}%`,
            width: 3 + (i % 3) * 2,
            height: 3 + (i % 3) * 2,
            ["--dx" as string]: `${((i * 53) % 120) - 60}px`,
            animation: `oto-dust ${9 + (i % 6) * 2}s ${i * -1.7}s linear infinite`,
          }}
        />
      ))}
    </div>
  );
}
