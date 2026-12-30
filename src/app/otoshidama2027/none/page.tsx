/**
 * お年玉企画2027 の役割がない人向けの画面(`/otoshidama2027/none`)。
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getFeatureRole } from "@/features/access";
import { OTOSHIDAMA2027 } from "@/features/registry";
import { Screen } from "../_components/screen";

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
    <Screen>
      <p className="leading-relaxed">
        お年玉企画2027 の役割がまだありません。
        <br />
        主催者に伝えてください。
      </p>
      <Link href="/" className="underline">
        トップページへ戻る
      </Link>
    </Screen>
  );
}
