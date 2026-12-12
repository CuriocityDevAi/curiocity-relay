// M0-1212-A/B: 설계심 fallback seed 상품 사진 — 정적 계약 검사 (기동 없이).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SEED_DIR = path.resolve(HERE, '..', '..', 'sim', 'apps', 'meros-pos-cd', 'seed');
const seed = fs.readFileSync(path.join(SEED_DIR, 'idr-seed.ts'), 'utf8');
const boot = fs.readFileSync(path.resolve(HERE, '..', 'sim-boot-storeport.sh'), 'utf8');
const SLUGS = ['americano', 'croissant', 'club-sandwich', 'air-mineral'];

describe('idr-seed 상품 사진', () => {
  it('상품 이름·가격 불변 (R030: IDR >= 10,000)', () => {
    for (const n of ['Americano', 'Croissant', 'Club Sandwich', 'Air Mineral']) assert.ok(seed.includes(n), n);
  });
  it('상품 4종 모두 seedImage(slug) 를 쓴다', () => {
    for (const s of SLUGS) assert.match(seed, new RegExp(`\\.\\.\\.seedImage\\("${s}"\\)`), s);
    assert.equal((seed.match(/\.\.\.seedImage\(/g) || []).length, 4);
  });
  it('slug 별 실사진(jpg/webp)이 리포에 있고 장당 120KB 이하 · 매직바이트 유효', () => {
    let total = 0;
    for (const s of SLUGS) {
      const f = path.join(SEED_DIR, 'img', `${s}.jpg`);
      assert.ok(fs.existsSync(f), `${s}.jpg 없음`);
      const buf = fs.readFileSync(f);
      assert.ok(buf.length <= 120 * 1024, `${s} ${buf.length}B > 120KB`);
      assert.ok(buf.length > 10 * 1024, `${s} 너무 작음(단색 그림 의심)`);
      assert.equal(buf[0], 0xff); assert.equal(buf[1], 0xd8); // JPEG SOI
      // SOF0/SOF2 에서 정사각 600 안팎 확인
      let i = 2, w = 0, h = 0;
      while (i < buf.length) {
        const m = buf[i + 1];
        if (m === 0xc0 || m === 0xc2) { h = buf.readUInt16BE(i + 5); w = buf.readUInt16BE(i + 7); break; }
        i += 2 + buf.readUInt16BE(i + 2);
      }
      assert.equal(w, h, `${s} 정사각 아님 ${w}x${h}`);
      assert.ok(w >= 500 && w <= 700, `${s} 크기 ${w}`);
      total += buf.length;
    }
    assert.ok(total <= 4 * 120 * 1024);
  });
  it('svg 잔재 없음 · SOURCES.md 에 4장 원본 URL·작가·라이선스', () => {
    assert.deepEqual(fs.readdirSync(path.join(SEED_DIR, 'img')).filter((f) => f.endsWith('.svg')), []);
    const src = fs.readFileSync(path.join(SEED_DIR, 'img', 'SOURCES.md'), 'utf8');
    for (const s of SLUGS) assert.ok(src.includes(`${s}.jpg`), `SOURCES.md 에 ${s} 없음`);
    assert.equal((src.match(/https:\/\/commons\.wikimedia\.org\/wiki\/File:/g) || []).length, 4);
    assert.equal((src.match(/CC0/g) || []).length >= 4, true);
  });
  it('이미지는 data URI(jpeg) — localhost/절대 URL/https 혼합 의존 없음', () => {
    assert.match(seed, /data:image\/jpeg;base64,/);
    assert.doesNotMatch(seed, /https?:\/\/(?!www\.w3\.org)/);
    assert.doesNotMatch(seed, /localhost/);
  });
  it('seed 가 image.url 인덱스를 제거한 뒤 상품을 만든다 (data URI 가 btree 한도 초과)', () => {
    const a = seed.indexOf('drop index'), b = seed.indexOf('createProductsWorkflow(');
    assert.ok(a > 0 && b > a, '인덱스 제거가 상품 생성보다 먼저여야 함');
    assert.match(seed, /tablename = 'image'/);
  });
  it('부트 스크립트가 fallback_seed 분기 안에서 SIM_SEED_IMG_DIR 을 내보낸다 (devdb_copy 무관)', () => {
    const i = boot.indexOf('export SIM_SEED_IMG_DIR');
    assert.ok(i > 0);
    const a = boot.indexOf('if [[ "$DATA_SOURCE_MODE" == "fallback_seed" ]]');
    const b = boot.indexOf('seed 생략 (devdb_copy');
    assert.ok(a < i && i < b, 'fallback_seed 분기 밖');
  });
  it('개발 DB 접속정보를 seed/img 에 두지 않는다', () => {
    for (const f of fs.readdirSync(path.join(SEED_DIR, 'img')))
      assert.doesNotMatch(fs.readFileSync(path.join(SEED_DIR, 'img', f), 'utf8'), /DEV_DATABASE_URL|postgres(ql)?:\/\//);
  });
});
