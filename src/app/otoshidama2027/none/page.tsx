/**
 * お年玉企画2027 の役割がない人向けの画面(`/otoshidama2027/none`)。
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getFeatureRole } from "@/features/access";
import { OTOSHIDAMA2027 } from "@/features/registry";
import { Guide } from "../_components/guide";
import { Screen, SUB_BUTTON } from "../_components/screen";

/** 役割がないことと、主催者への問い合わせを案内する。 */
export default async function OtoshidamaNoPermissionPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  // 役割をもらった後に、この画面を開き直した場合は、トップへ送る
  if ((await getFeatureRole(session.user, OTOSHIDAMA2027)) !== null) {
    redirect("/otoshidama2027");
  }

  return (
    <Screen sky="festival">
      <h1 className="text-4xl sm:text-5xl">
        <span className="oto-gold">お年玉企画2027</span>
      </h1>
      <Guide text="追跡チームの名簿に、まだお名前がないようです。主催者に伝えてくださいね。" />
      <Link href="/" className={SUB_BUTTON}>
        トップページへ戻る
      </Link>
    </Screen>
  );
}
