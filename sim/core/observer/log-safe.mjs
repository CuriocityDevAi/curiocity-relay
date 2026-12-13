// sim/core/observer/log-safe.mjs — M1-1214-C: 설계심 서버가 로그에 적어도 되는 꼴로 줄이기.
// 로그는 리포트로 옮겨질 수 있고 리포트 저장소는 공개다 → 폴더 경로 · 사용자 이름 · 번호 · 주소의 값 · 요청 본문을 남기지 않는다.
// 서버 로그에 오류 글(e.message) · git 글(stderr) · 주소 · 절대 경로를 그대로 찍지 말고 아래 네 함수(errorBrief · gitBrief · entryOf · shortPath)를 쓴다. 응답에 싣는 오류 글은 maskPaths.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const HOME = process.env.HOME ?? process.env.USERPROFILE ?? '';
const mask = (v) => String(v).replace(/\d/g, '#').slice(0, 80);
// base 안에 있으면 그 아래 경로, 아니면 null
function under(base, file) {
  const rel = path.relative(base, file);
  return rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel) ? null : rel;
}

// 오류가 난 자리 — 저장소 안이면 저장소 기준 경로:줄:칸, 밖이면 파일 이름:줄:칸.
function whereOf(e) {
  const frames = String(e?.stack ?? '').replace(String(e?.message ?? ''), '').split('\n').flatMap((l) => {
    const m = /^\s+at (?:.* \()?(?:async )?(.+?):(\d+:\d+)\)?$/.exec(l);
    if (!m) return [];
    if (m[1].startsWith('node:')) return [{ at: `${m[1]}:${m[2]}` }];
    let file = m[1];
    try { if (file.startsWith('file:')) file = fileURLToPath(file); } catch { /* 이름만 쓴다 */ }
    const ours = under(REPO_ROOT, file);
    return [{ ours, at: `${ours ?? path.basename(file)}:${m[2]}` }];
  });
  const at = (frames.find((f) => f.ours) ?? frames[0])?.at;
  return at ? `@ ${at}` : '';
}

/** 오류 → 이름 · 코드 · 파일 이름 · 난 자리. 오류 글(message)은 안 적는다 — 폴더 경로 · 요청 본문 조각이 섞여 나온다(예: JSON.parse). */
export function errorBrief(e) {
  return [
    mask(e?.name ?? typeof e), e?.code && mask(e.code), e?.syscall && mask(e.syscall),
    typeof e?.path === 'string' && `파일 ${mask(path.basename(e.path))}`, whereOf(e),
  ].filter(Boolean).join(' ');
}

// git 이 낸 글은 통째로 안 적는다(폴더 경로 · 저장소 주소가 섞인다). 흔한 까닭만 정해진 말로 바꾼다.
const GIT_WHY = [
  [/\.lock': File exists|another git process/i, '잠금 파일이 남음'],
  [/ENOENT/, 'git 이나 폴더 없음'],
  [/not an empty directory/i, '폴더가 이미 있고 비어 있지 않음'],
  [/publickey|could not read Username|authentication failed|error: 403/i, '로그인 안 됨'],
  [/permission denied|insufficient permission|EACCES/i, '권한 없음'],
  [/could not resolve host|unable to access|connection|timed out/i, '연결 안 됨'],
  [/does not exist|not found/i, '저장소 없음'],
  [/no space left/i, '디스크 꽉 참'],
  [/tell me who you are|empty ident/i, '작성자 설정 없음'],
];
/** 실패한 git 결과({ code, stderr }) → 종료 코드 · 까닭 · 부른 자리. */
export function gitBrief({ code, stderr }) {
  const here = {};
  Error.captureStackTrace(here, gitBrief);
  const why = GIT_WHY.find(([re]) => re.test(stderr ?? ''))?.[1] ?? '까닭 모름';
  return `git 종료 ${code} · ${why} ${whereOf(here)}`;
}

/** 입구: 주소에서 소문자 낱말 칸만 남기고 나머지(번호 · id · 파일 이름)는 # 로. 쿼리는 칸 이름만 — 값은 늘 #. */
export function entryOf(urlPath, query = {}) {
  const word = (s) => (/^[a-z_-]{0,30}$/.test(s) ? s : '#');
  const keys = Object.keys(query).map((k) => `${word(k)}=#`).join('&');
  return (urlPath.split('/').map(word).join('/') + (keys && '?' + keys)).slice(0, 120);
}

/** 폴더 경로 → 저장소 기준 · `~/…` · 그 밖은 마지막 이름만. 긴 숫자는 # 로. */
export function shortPath(p) {
  const repo = under(REPO_ROOT, p), home = HOME ? under(HOME, p) : null;
  return (repo ?? (home === null ? `…/${path.basename(p)}` : `~/${home}`)).replace(/\d{8,}/g, '#');
}

/** 응답에 싣는 오류 글 → 글은 그대로 두고 폴더 경로만 마지막 이름으로(`…/이름`). 로그에는 쓰지 않는다(본문 조각 · 번호가 남는다). 자르기 전에 부른다. */
export function maskPaths(text) {
  const last = (p) => `…/${path.basename(p)}`;
  let s = String(text).replace(/(['"`])(?:file:\/\/)?(\/[^'"`\n]*\/[^'"`\n]*)\1/g, (_, q, p) => q + last(p) + q); // 따옴표 안은 빈칸이 있어도 한 경로다
  for (const dir of [REPO_ROOT.replace(/\/$/, ''), HOME]) if (dir.length > 1) s = s.replaceAll(dir, '/…');
  return s.replace(/(?<![\w:/.~…-])(?:file:\/\/)?\/(?:[^\s'"`/:]+\/)+[^\s'"`/:]*/g, last);
}
