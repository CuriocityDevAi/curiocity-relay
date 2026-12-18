// sim/apps/meros-pos-cd/seed/idr-seed.ts — R-S4-1 · IDR 매장형 상품 4종 seed
//
// sim-boot-storeport.sh 가 이 파일을 storeport-sim worktree 의
//   apps/commerce-core/src/scripts/__sim-seed-tmp.ts
// 로 복사한 뒤 `medusa exec ./src/scripts/__sim-seed-tmp.ts` 로 실행한다.
//
// 목적: 유로·Rp 10 기본 상품 대신 IDR 매장형 상품 4종을 넣어
//   POS 목록에 루피아 가격이 보이고 Points earned 가 Rp 0 아닌 값이 나오게 함.

import * as fs from "node:fs";
import * as path from "node:path";
import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { createCustomersWorkflow, createProductsWorkflow } from "@medusajs/medusa/core-flows";
import { ensureBaseSeed } from "../../integration-tests/pos/helpers";

// M0-1212-A/B: 시험 상품 사진(실제 사진 · CC0 · 출처 seed/img/SOURCES.md). sim-boot-storeport.sh 가 SIM_SEED_IMG_DIR 로 img/ 경로를 넘긴다.
//   data URI 로 박아 출처(https 상시 주소 · 로컬 sim-try) 무관하게 열리게 한다.
function seedImage(slug: string): { thumbnail: string; images: { url: string }[] } {
  const dir = process.env.SIM_SEED_IMG_DIR;
  if (!dir) throw new Error("[idr-seed] SIM_SEED_IMG_DIR 미설정");
  const img = fs.readFileSync(path.join(dir, `${slug}.jpg`));
  const url = `data:image/jpeg;base64,${img.toString("base64")}`;
  return { thumbnail: url, images: [{ url }] };
}

// M0-1212-D · 설계심도 실제 매장처럼 적립이 되게 한다 (코드 기본값 enabled=false).
//   enabled 만 켜고 나머지(1% · floor 등)는 유지. 여러 번 돌려도 결과 동일.
export async function enableLoyalty(container: ExecArgs["container"]) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const svc = container.resolve("loyalty_settings") as any;
  const row = await svc.getOrCreateStoreSettings();
  await svc.applySettings({ ...row.settings, enabled: true });
  // 저장된 값을 다시 읽어 확인 — 꺼진 채 부팅되면 포인트가 조용히 0 이 된다.
  const after = await svc.getOrCreateStoreSettings();
  if (after.settings?.enabled !== true) {
    throw new Error("[idr-seed] loyalty_settings.enabled 가 true 가 아님 — 적립이 꺼진 시험 DB");
  }
  const { earn_rate_pct, round_mode } = after.settings;
  logger.info(`[idr-seed] loyalty enabled=true rate=${earn_rate_pct}% round=${round_mode}`);
}

// M3-1213-G · 손님을 찾아 고르는 길을 다시 걸을 수 있게 가짜 손님 한 명을 심는다 (값은 sim.config.json replay.fixtures.test_customer 한 곳 · M2-1218-B U4).
//   metadata.phone_e164 가 있어야 손님 화면이 "전에 온 손님"으로 본다 (storeport customer-flow/orchestrator.ts lookupPhone).
async function seedTestCustomer(container: ExecArgs["container"]) {
  const config = path.join(process.env.SIM_SEED_IMG_DIR!, "../../sim.config.json");
  const { name, email, phone } = JSON.parse(fs.readFileSync(config, "utf8")).replay.fixtures.test_customer;
  await createCustomersWorkflow(container).run({ input: { customersData: [{ first_name: name, email, phone, metadata: { phone_e164: phone } }] } });
  container.resolve(ContainerRegistrationKeys.LOGGER).info(`[idr-seed] 시험 손님 ${name}`);
}

export default async function idrSeed({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  logger.info("[idr-seed] start · IDR 매장형 상품 4종 seed");

  // M0-1212-B: 실사진 data URI(~수십 KB)는 image.url btree 인덱스 한도(~2.7KB)를 넘는다.
  //   이 seed 는 fallback_seed(깨끗한 시험 DB)에서만 실행되므로 url 인덱스만 제거한다 (개발 DB 무관).
  const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION) as {
    raw: (sql: string) => Promise<{ rows: { indexname: string }[] }>;
  };
  const idx = await pg.raw(
    `select indexname from pg_indexes where schemaname = 'public' and tablename = 'image' and indexdef ilike '%(url%'`,
  );
  for (const r of idx.rows) {
    await pg.raw(`drop index if exists "public"."${r.indexname}"`);
    logger.info(`[idr-seed] drop index ${r.indexname} (data URI 이미지용 · 시험 DB 한정)`);
  }

  const base = await ensureBaseSeed(container);
  logger.info(
    `[idr-seed] base: region=${base.region_id} channel=${base.sales_channel_id} loc=${base.stock_location_id}`,
  );

  await createProductsWorkflow(container).run({
    input: {
      products: [
        {
          title: "Americano",
          status: "published",
          ...seedImage("americano"),
          sales_channels: [{ id: base.sales_channel_id }],
          options: [{ title: "Size", values: ["Regular"] }],
          variants: [
            {
              title: "Regular",
              sku: "SIM-CAFE-AME",
              options: { Size: "Regular" },
              manage_inventory: false,
              prices: [{ currency_code: "idr", amount: 25000 }],
            },
          ],
        },
        {
          title: "Croissant",
          status: "published",
          ...seedImage("croissant"),
          sales_channels: [{ id: base.sales_channel_id }],
          options: [{ title: "Size", values: ["Regular"] }],
          variants: [
            {
              title: "Regular",
              sku: "SIM-BAKE-CRO",
              options: { Size: "Regular" },
              manage_inventory: false,
              prices: [{ currency_code: "idr", amount: 32000 }],
            },
          ],
        },
        {
          title: "Club Sandwich",
          status: "published",
          ...seedImage("club-sandwich"),
          sales_channels: [{ id: base.sales_channel_id }],
          options: [{ title: "Size", values: ["Regular"] }],
          variants: [
            {
              title: "Regular",
              sku: "SIM-FOOD-SAN",
              options: { Size: "Regular" },
              manage_inventory: false,
              prices: [{ currency_code: "idr", amount: 45000 }],
            },
          ],
        },
        {
          title: "Air Mineral",
          status: "published",
          ...seedImage("air-mineral"),
          sales_channels: [{ id: base.sales_channel_id }],
          options: [{ title: "Size", values: ["500ml"] }],
          variants: [
            {
              title: "500ml",
              sku: "SIM-DRINK-WTR",
              options: { Size: "500ml" },
              manage_inventory: false,
              prices: [{ currency_code: "idr", amount: 15000 }],
            },
          ],
        },
      ],
    },
  });
  logger.info("[idr-seed] 상품 4종 생성 완료 (Rp 25,000 / 32,000 / 45,000 / 15,000)");

  const registerSessionModule = container.resolve("register_session") as any;
  const sessionCreated = await registerSessionModule.createRegisterSessions({
    stock_location_id: base.stock_location_id,
    sales_channel_id: base.sales_channel_id,
    status: "open",
    opened_at: new Date(),
    opened_by_user_id: "sim-user",
    opener_nickname: "sim",
    opening_float: 0,
  });
  const session = Array.isArray(sessionCreated) ? sessionCreated[0] : sessionCreated;
  logger.info(`[idr-seed] register_session=${session.id}`);

  // M2-1203-A · Kyu 2026-12-03 08:41 — 영수증 아래 "Order {긴 번호}" 가 보이려면
  //   매장(stock_location) 에 닉네임이 있어야 한다. 설계심 seed 는 app-level fixture:
  //   "SIM" 닉네임을 설정해 `order_custom_display_id` = "SIM-26C1000..." 이 발급되도록
  //   보장. 없으면 영수증 아래 줄이 숨겨져 CD/POS 비교(walkthrough M-order-match)가 깨진다.
  //   (코어 스크립트는 건드리지 않고, 매니페스트 range 에 있는 이 파일에만 둔다.)
  try {
    const orderNumberModule = container.resolve("order_number") as any;
    await orderNumberModule.setNickname(base.stock_location_id, "SIM");
    logger.info(`[idr-seed] order_number nickname=SIM set on ${base.stock_location_id}`);
  } catch (e: any) {
    const msg = String(e?.message ?? e);
    if (/already used|locked/i.test(msg)) {
      logger.info(`[idr-seed] order_number nickname 이미 설정됨: ${msg}`);
    } else {
      // Fail-loud: 영수증 하단이 조용히 숨겨지는 것을 방지.
      throw new Error(
        `[idr-seed] order_number setNickname 실패 — 영수증 긴 번호가 뜨지 않는다: ${msg}`,
      );
    }
  }

  await enableLoyalty(container);
  await seedTestCustomer(container);

  logger.info("[idr-seed] done");
}
