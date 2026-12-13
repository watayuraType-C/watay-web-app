/**
 * 管理画面(`/admin`)。特殊機能の役割を、ユーザー × 機能の表で設定する。Admin だけが開ける。
 */
import Link from "next/link";
import { NONE_ROLE, SPECIAL_FEATURES } from "@/features/registry";
import { prisma } from "@/lib/prisma";
import { setDefaultRole, setUserRole } from "./actions";
import { requireAdmin } from "./require-admin";
import { RoleSelect } from "./role-select";

/** 表の欄の、共通の見た目。 */
const CELL_CLASS = "border border-gray-400 px-3 py-2 text-left";

/**
 * 全ユーザーと全特殊機能の役割を、一覧で表示する。
 */
export default async function AdminPage() {
  await requireAdmin();

  const [users, settings, userRoles] = await Promise.all([
    prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.featureSetting.findMany(),
    prisma.userFeatureRole.findMany(),
  ]);

  // 機能ごとの、既定の役割の選択肢と、いま保存されている値を、先にまとめる
  const columns = SPECIAL_FEATURES.map((feature) => {
    const saved = settings.find(
      (row) => row.featureKey === feature.key,
    )?.defaultRole;
    const current =
      saved !== undefined && feature.roles.includes(saved) ? saved : undefined;
    const hasNone = feature.roles.includes(NONE_ROLE);
    const roleOptions = feature.roles.map((role) => ({
      value: role,
      label: role,
    }));

    return {
      feature,
      // none を持つ機能は、「未設定」と none が同じ意味になるので、none にまとめる
      defaultValue: current ?? (hasNone ? NONE_ROLE : ""),
      defaultOptions: hasNone
        ? roleOptions
        : [{ value: "", label: "未設定" }, ...roleOptions],
      userOptions: [
        { value: "", label: `既定に従う(${current ?? "使えない"})` },
        ...roleOptions,
      ],
    };
  });

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col gap-6 px-4 py-10">
      <h1 className="text-2xl font-bold">権限の管理</h1>
      <p>役割は、選んだ瞬間に保存されます。</p>

      {/* 機能が増えて横に長くなっても、画面全体ではなく、表だけを横にスクロールさせる */}
      <div className="overflow-x-auto">
        <table className="border-collapse">
          <thead>
            <tr>
              <th scope="col" className={CELL_CLASS}>
                ユーザー
              </th>
              {columns.map(({ feature }) => (
                <th key={feature.key} scope="col" className={CELL_CLASS}>
                  {feature.name}
                  <span className="block text-sm font-normal">
                    {feature.key}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row" className={CELL_CLASS}>
                既定の役割
              </th>
              {columns.map(({ feature, defaultValue, defaultOptions }) => (
                <td key={feature.key} className={CELL_CLASS}>
                  <RoleSelect
                    label={`${feature.name}の既定の役割`}
                    value={defaultValue}
                    options={defaultOptions}
                    save={setDefaultRole.bind(null, feature.key)}
                  />
                </td>
              ))}
            </tr>
            {users.map((user) => (
              <tr key={user.id}>
                <th scope="row" className={CELL_CLASS}>
                  {user.name ?? "(名前なし)"}
                  <span className="block text-sm font-normal">
                    {user.email}
                  </span>
                </th>
                {columns.map(({ feature, userOptions }) => {
                  const saved = userRoles.find(
                    (row) =>
                      row.userId === user.id && row.featureKey === feature.key,
                  )?.role;

                  return (
                    <td key={feature.key} className={CELL_CLASS}>
                      {user.role === "ADMIN" ? (
                        "全権"
                      ) : (
                        <RoleSelect
                          label={`${user.name ?? user.email}の${feature.name}の役割`}
                          value={
                            saved !== undefined && feature.roles.includes(saved)
                              ? saved
                              : ""
                          }
                          options={userOptions}
                          save={setUserRole.bind(null, user.id, feature.key)}
                        />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Link href="/" className="underline">
        トップページへ戻る
      </Link>
    </main>
  );
}
