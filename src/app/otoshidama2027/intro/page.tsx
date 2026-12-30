/**
 * 導入動画の画面(`/otoshidama2027/intro`)。
 */
import Link from "next/link";
import { requireOtoshidamaRole } from "@/features/otoshidama2027/require-user";
import { INTRO_VIDEO_ID } from "@/features/otoshidama2027/videos";
import { PRIMARY_BUTTON, Screen } from "../_components/screen";
import { Video } from "../_components/video";

/** 導入動画と、map へ進むボタンを表示する。 */
export default async function IntroPage() {
  await requireOtoshidamaRole();

  return (
    <Screen>
      <Video id={INTRO_VIDEO_ID} title="導入動画" />
      <Link href="/otoshidama2027/map" className={PRIMARY_BUTTON}>
        map へ進む
      </Link>
    </Screen>
  );
}
