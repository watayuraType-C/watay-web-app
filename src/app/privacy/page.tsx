/**
 * プライバシーポリシーのページ(`/privacy`)。
 * ログインしていない人も読めるように、公開ページにしている(proxy.ts の PUBLIC_PATHS)。
 */

/** ブラウザのタブ名などに使う、このページの基本情報。 */
export const metadata = {
  title: "プライバシーポリシー | watay-web-app",
};

/**
 * 取得する情報と、その扱い方を表示する。
 * ログインで取得する情報を変えたときは、この内容も見直す。
 */
export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="mb-6 text-2xl font-bold">プライバシーポリシー</h1>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold">取得する情報</h2>
        <p>
          本サービスは、Googleアカウントでのログインの際に、Googleから
          次の情報を取得します。
        </p>
        <ul className="mt-2 list-disc pl-6">
          <li>氏名(表示名)</li>
          <li>メールアドレス</li>
          <li>プロフィール画像</li>
        </ul>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold">利用目的</h2>
        <p>
          取得した情報は、ログインの認証と、画面上でのユーザーの表示のためにのみ
          利用します。
        </p>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold">情報の保管と第三者への提供</h2>
        <p>
          取得した情報は、本サービスのデータベースに保管します。次の「外部サービス
          の利用」に書く場合と、法令に基づく場合を除き、第三者に提供しません。
        </p>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold">ラーメンの記録</h2>
        <p>
          ラーメンコンシェルジュに登録した内容(お店を識別するID、料理名、星、
          感想)は、本サービスのデータベースに保管し、登録した本人の画面にだけ
          表示します。
        </p>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold">trifecta のゲームの記録</h2>
        <p>
          trifecta で入力した内容(テーブル名、質問と選択肢、選んだ順位、
          採点結果と点数)と、表示名(Googleアカウントの名前)は、本サービスの
          データベースに保管し、同じテーブルに参加している人の画面に表示します。
          他の人の選んだ順位は、回答の締め切り後に表示します。メールアドレスは、
          他の参加者には表示しません。
        </p>
        <p className="mt-2">
          回答と点数は、テーブルごとに保管し続けます。画面からテーブルや
          点数を削除する機能は、現時点ではありません。
        </p>
        <p className="mt-2">
          出題の「AIで考える」を使うと、管理者が入力した希望の文章を、Google の
          AI サービス(Gemini API)に送り、質問と選択肢の下書きを作ります。
          氏名、メールアドレス、他の参加者の情報は送りません。入力と回答は、
          Google には保存されない設定で利用します。
        </p>
        <p className="mt-2">
          希望を音声で入力する場合、音声は、お使いのブラウザの音声認識
          サービス(Chrome では Google)に送られて、文字になります。本サービスの
          サーバーには、音声は届きません。
        </p>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold">RANKITO のゲームの記録</h2>
        <p>
          RANKITO で入力した内容(テーブル名、お題、たとえ)と、配られた数字、
          点数、表示名(Googleアカウントの名前)は、本サービスのデータベースに
          保管し、同じテーブルに参加している人の画面に表示します。他の人の
          数字は、ゲームの中で開いたあとに表示します。メールアドレスは、
          他の参加者には表示しません。
        </p>
        <p className="mt-2">
          記録は、テーブルごとに保管し続けます。画面から削除する機能は、
          現時点ではありません。「AIで考える」と音声入力の扱いは、trifecta と
          同じです。
        </p>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold">お年玉企画2027 の記録</h2>
        <p>
          お年玉企画2027 では、どの挑戦をいつクリアしたかを、本サービスの
          データベースに保管します。個人を識別する情報は、この記録に含みません。
          動画は YouTube の埋め込みで表示するため、再生すると Google に情報が
          送られることがあります。
        </p>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold">外部サービスの利用</h2>
        <p>
          お店の検索には Google Maps Platform を利用し、入力された店名や地名を
          Google に送ります。この機能の利用には、
          <a
            href="https://maps.google.com/help/terms_maps/"
            className="underline"
          >
            Google マップ / Google Earth 追加利用規約
          </a>
          と
          <a href="https://policies.google.com/privacy" className="underline">
            Google プライバシーポリシー
          </a>
          が適用されます。
        </p>
        <p className="mt-2">
          文章の読み取りと感想の整理には、Google の AI サービス(Gemini
          API)を利用し、登録の画面で入力した文章、料理名、感想を Google
          に送ります。
        </p>
        <p className="mt-2">
          お店を探すときは、入力された場所(現在地を使う場合は、ブラウザから取得した
          おおよその位置情報)と、車での所要時間、気分、ご自身のラーメンの記録
          (料理名、星、感想、味の特徴)を、Google の Places API、Routes API、
          Gemini API に送ります。Gemini API には、地図で見つけた近くのお店の名前も
          送り、Google 検索を利用して提案します。この検索の入力と回答は、Google に
          30日間保存されます。位置情報は、本サービスのデータベースには保存しません。
          氏名やメールアドレスは送りません。
        </p>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold">情報の削除</h2>
        <p>
          ご自身の情報の削除を希望する場合は、下記の連絡先までご連絡ください。
        </p>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold">連絡先</h2>
        <p>watanabe.yura.sy@gmail.com</p>
      </section>

      <p className="text-sm text-gray-500">制定日: 2026年11月22日 / 改定日: 2026年12月31日</p>
    </main>
  );
}
