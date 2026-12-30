/**
 * YouTube の動画を埋め込んで表示する部品。
 */

/**
 * 横16:縦9の枠で動画を表示する。再生は、見る人が再生ボタンを押して始める
 * (音が出る動画の自動再生は、ブラウザに止められるため)。IDが未設定なら「準備中」を表示する。
 */
export function Video({ id, title }: { id: string; title: string }) {
  if (!id) {
    return (
      <p className="flex aspect-video w-full max-w-3xl items-center justify-center rounded-2xl border-2 border-dashed border-amber-200/60">
        {title}は準備中です
      </p>
    );
  }
  return (
    <iframe
      className="aspect-video w-full max-w-3xl rounded-2xl bg-black"
      // nocookie のドメインは、再生するまで Cookie を保存しない埋め込み用
      src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`}
      title={title}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
    />
  );
}
