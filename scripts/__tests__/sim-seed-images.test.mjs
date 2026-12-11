// M0-1212-A: 설계심 fallback seed 상품 사진 — 정적 계약 검사 (기동 없이).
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
  it('상품 4종 모두 seedImage(slug) 를 쓴다', () => {
    for (const s of SLUGS) assert.match(seed, new RegExp(`\\.\\.\\.seedImage\\("${s}"\\)`), s);
    assert.equal((seed.match(/\.\.\.seedImage\(/g) || []).length, 4);
  });
  it('slug 별 svg 가 리포에 있고 작다(< 4KB) · 유효한 svg', () => {
    for (const s of SLUGS) {
      const f = path.join(SEED_DIR, 'img', `${s}.svg`);
      assert.ok(fs.existsSync(f), `${s}.svg 없음`);
      const body = fs.readFileSync(f, 'utf8');
      assert.ok(body.length < 4096);
      assert.match(body, /^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    }
  });
  it('이미지는 data URI — localhost/절대 URL/https 혼합 의존 없음', () => {
    assert.match(seed, /data:image\/svg\+xml;base64,/);
    assert.doesNotMatch(seed, /https?:\/\/(?!www\.w3\.org)/);
    assert.doesNotMatch(seed, /localhost/);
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
