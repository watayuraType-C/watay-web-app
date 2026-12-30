/**
 * 機能の一覧(レジストリ)。機能を追加するときは、ここに1項目を足して、ページを作る。
 * DBではなくコードに置くのは、ページのない機能が、一覧に載らないようにするため。
 */

/** 「使えない」を表す役割の名前。必要な特殊機能だけが、役割の一覧に入れる。 */
export const NONE_ROLE = "none";

/** どの機能にも共通する項目。 */
type FeatureBase = {
  /** DBで機能を区別するためのキー。変えると、割り当てた役割が引き継がれないので、変えない。 */
  key: string;
  /** 画面に表示する名前。 */
  name: string;
  /** 機能のトップ画面のパス。 */
  path: string;
};

/** ログインした全員が使える機能。 */
export type BasicFeature = FeatureBase & { kind: "basic" };

/** Admin が役割を割り当てた人だけが使える機能。 */
export type SpecialFeature = FeatureBase & {
  kind: "special";
  /** この機能の役割。権限の弱い順に並べる(最後が、Admin に与える最上位の役割)。 */
  roles: readonly string[];
};

/** 機能。 */
export type Feature = BasicFeature | SpecialFeature;

/** ラーメンコンシェルジュ機能。 */
export const RAMEN_CONCIERGE: SpecialFeature = {
  key: "ramen-concierge",
  name: "ラーメンコンシェルジュ",
  path: "/ramen-concierge/top",
  kind: "special",
  roles: [NONE_ROLE, "user"],
};

/**
 * trifecta(オーナーの価値観を当てるゲーム)。
 * 役割は `user` のみ(`none` は使わない)。既定の役割は、デプロイ後に Admin 画面から設定する。
 */
export const TRIFECTA: SpecialFeature = {
  key: "trifecta",
  name: "trifecta",
  path: "/trifecta",
  kind: "special",
  roles: ["user"],
};

/**
 * RANKITO(配られた数字を、たとえで伝えて、小さい順に並べるゲーム)。
 * 役割は `user` のみ。既定の役割は、デプロイ後に Admin 画面から設定する。
 */
export const RANKITO: SpecialFeature = {
  key: "rankito",
  name: "RANKITO",
  path: "/rankito",
  kind: "special",
  roles: ["user"],
};

/**
 * お年玉企画2027(挑戦を順にクリアして、お年玉を手に入れる)。
 * `user1`〜`user3` は参加者の席で、席ごとにヒントや操作が変わる。`admin` は主催者。
 * Admin には役割の一覧の最後が与えられるので、`admin` は最後に並べる。
 */
export const OTOSHIDAMA2027: SpecialFeature = {
  key: "otoshidama2027",
  name: "お年玉企画2027",
  path: "/otoshidama2027",
  kind: "special",
  roles: ["user1", "user2", "user3", "admin"],
};

/** 全機能の一覧。トップページのリンクと、管理画面の列は、ここから作る。 */
export const FEATURES: readonly Feature[] = [
  RAMEN_CONCIERGE,
  TRIFECTA,
  RANKITO,
  OTOSHIDAMA2027,
];

/** 役割の割り当てが必要な機能(特殊機能)だけの一覧。 */
export const SPECIAL_FEATURES = FEATURES.filter(
  (feature): feature is SpecialFeature => feature.kind === "special",
);
