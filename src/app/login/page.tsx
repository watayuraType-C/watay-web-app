/**
 * ログイン画面(`/login`)。Googleアカウントでのログインを始めるボタンを表示する。
 */
import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";

/** ログイン画面が受け取る値。 */
type Props = {
  // URLの `?` より後ろの値。callbackUrl は、ログイン後に戻りたいページ(proxy.ts が付ける)
  searchParams: Promise<{ callbackUrl?: string }>;
};

/**
 * ログイン後の移動先を確認する。「/」で始まり、「//」で始まらない値はそのまま使い、
 * それ以外(値が無い場合を含む)は、トップページにする。
 */
function safeRedirectPath(url?: string) {
  // オープンリダイレクト(URLを細工して、利用者を外部の悪意あるサイトへ移動させる攻撃)の対策。
  // 「https://...」のような完全なURLと、別のサイトのURLと解釈される「//」始まりの値を除く
  return url && url.startsWith("/") && !url.startsWith("//") ? url : "/";
}

/**
 * ログインボタンを表示する。ログイン済みの場合は、移動先のページへ送る。
 */
export default async function LoginPage({ searchParams }: Props) {
  const { callbackUrl } = await searchParams;
  const redirectTo = safeRedirectPath(callbackUrl);

  // ログイン済みなら、もう一度ログインする必要はないので、画面を表示しない
  const session = await auth();
  if (session) {
    redirect(redirectTo);
  }

  return (
    <main className="flex min-h-screen items-center justify-center">
      <form
        action={async () => {
          // Server Action(フォームの送信を受けて、サーバー側で実行される関数)
          "use server";
          // select_account: 毎回アカウントの選択画面を出して、使うGoogleアカウントを選べるようにする
          await signIn("google", { redirectTo }, { prompt: "select_account" });
        }}
      >
        <button
          type="submit"
          className="rounded-md bg-blue-600 px-6 py-3 text-white hover:bg-blue-700"
        >
          Googleでログイン
        </button>
      </form>
    </main>
  );
}