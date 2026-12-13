/**
 * ラーメンの記録の読み書き。`ramen_logs` テーブルは、このファイルからだけ操作する。
 * 他人の記録が混ざらないように、すべての関数で、持ち主(`userId`)を条件にする。
 * `userId` には、必ず `auth()` で確認したログイン中のユーザーのIDを渡す。
 */
import { prisma } from "@/lib/prisma";
import {
  logCreateSchema,
  logUpdateSchema,
  type LogCreate,
  type LogUpdate,
} from "./schema";

/** 記録の一覧で、1ページに表示する件数。 */
export const PAGE_SIZE = 20;

/**
 * IDが空でないことを確かめる。
 * Prisma は、値が undefined の条件を「条件なし」として扱うので、
 * そのまま渡すと、他人の記録や、全部の記録が対象になってしまう。
 */
function requireId(value: string, name: string): string {
  if (typeof value !== "string" || value === "") {
    throw new Error(`${name} is required`);
  }
  return value;
}

/** 記録を新しい順に並べる指定。同じ日時でも順番が変わらないように、IDも使う。 */
const NEWEST_FIRST = [
  { createdAt: "desc" as const },
  { id: "desc" as const },
];

/**
 * 一覧表示のために、記録を1ページ分返す。`page` は1から始まる。
 */
export async function listLogs(userId: string, page = 1) {
  return prisma.ramenLog.findMany({
    where: { userId: requireId(userId, "userId") },
    orderBy: NEWEST_FIRST,
    skip: (Math.max(1, page) - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });
}

/**
 * ページ数を出すために、そのユーザーの記録の件数を返す。
 */
export async function countLogs(userId: string) {
  return prisma.ramenLog.count({
    where: { userId: requireId(userId, "userId") },
  });
}

/**
 * 好みに合う店を探すために、そのユーザーの全記録を返す。
 */
export async function listAllLogs(userId: string) {
  return prisma.ramenLog.findMany({
    where: { userId: requireId(userId, "userId") },
    orderBy: NEWEST_FIRST,
  });
}

/**
 * 自分の記録を1件返す。無い場合と、他人の記録の場合は null。
 */
export async function getLog(userId: string, id: string) {
  return prisma.ramenLog.findFirst({
    where: { id: requireId(id, "id"), userId: requireId(userId, "userId") },
  });
}

/**
 * 記録を登録する。
 */
export async function createLog(userId: string, input: LogCreate) {
  // parse は定義にない項目を取り除くので、入力に userId が混ざっていても使われない
  const data = logCreateSchema.parse(input);
  return prisma.ramenLog.create({
    data: { ...data, userId: requireId(userId, "userId") },
  });
}

/**
 * 自分の記録を修正する。対象が無い場合(他人の記録を含む)は false。
 */
export async function updateLog(userId: string, id: string, input: LogUpdate) {
  const { count } = await prisma.ramenLog.updateMany({
    where: { id: requireId(id, "id"), userId: requireId(userId, "userId") },
    data: logUpdateSchema.parse(input),
  });
  return count === 1;
}

/**
 * 自分の記録を削除する。対象が無い場合(他人の記録を含む)は false。
 */
export async function deleteLog(userId: string, id: string) {
  const { count } = await prisma.ramenLog.deleteMany({
    where: { id: requireId(id, "id"), userId: requireId(userId, "userId") },
  });
  return count === 1;
}
