/**
 * RANKITO の背景。カードを広げる「台」のイメージで、はっきりした柄の上に、散らばったカードの形を置く。
 * trifecta のぼかした背景とは逆に、ぼかしを使わない。画像は使わず、CSSで描く。
 */
import type { ThemeId } from "@/features/rankito/themes";
import { THEME_STYLES } from "./theme-styles";

/** 画面全体の背景を描く。クリックなどの操作は通す(`pointer-events-none`)。 */
export function Backdrop({ theme }: { theme: ThemeId }) {
  const { pattern, scattered } = THEME_STYLES[theme];
  return (
    <div
      key={theme}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{ ...pattern, animation: "trifecta-fade 0.5s ease-out both" }}
    >
      {scattered.map(([x, y, rotate], index) => (
        <span
          key={index}
          className="absolute h-[34vmin] w-[24vmin] rounded-[3vmin] border-[0.8vmin] border-tf-bg bg-[var(--tf-c2)]"
          style={{
            left: `${x}%`,
            top: `${y}%`,
            transform: `translate(-50%, -50%) rotate(${rotate}deg)`,
          }}
        />
      ))}
    </div>
  );
}
