/**
 * トップページ(`/`)。ログインしているユーザー向けの画面。
 */
import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";

/**
 * ログイン済みユーザーに、あいさつとログアウトボタンを表示する。
 * 未ログインの場合は、ログイン画面へ送る。
 */
export default async function HomePage() {
  // proxy.ts はCookieの有無しか見ないので、本当にログインしているかは、ここで確認する
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  // Googleアカウントの情報には空の項目がありうるので、名前、メールアドレス、固定の呼び名の順に使う
  const name = session.user.name ?? session.user.email ?? "ユーザー";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6">
      <h1 className="text-2xl font-bold">{name}さんこんにちは</h1>
      <form
        action={async () => {
          // Server Action(フォームの送信を受けて、サーバー側で実行される関数)
          "use server";
          await signOut({ redirectTo: "/login" });
        }}
      >
        <button
          type="submit"
          className="rounded-md border border-gray-400 px-4 py-2 hover:bg-gray-100"
        >
          ログアウト
        </button>
      </form>
    </main>
  );
}
