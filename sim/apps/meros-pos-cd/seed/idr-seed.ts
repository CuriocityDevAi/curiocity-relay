// sim/apps/meros-pos-cd/seed/idr-seed.ts — R-S4-1 · IDR 매장형 상품 4종 seed
//
// sim-boot-storeport.sh 가 이 파일을 storeport-sim worktree 의
//   apps/commerce-core/src/scripts/__sim-seed-tmp.ts
// 로 복사한 뒤 `medusa exec ./src/scripts/__sim-seed-tmp.ts` 로 실행한다.
//
// 목적: 유로·Rp 10 기본 상품 대신 IDR 매장형 상품 4종을 넣어
//   POS 목록에 루피아 가격이 보이고 Points earned 가 Rp 0 아닌 값이 나오게 함.

import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { createProductsWorkflow } from "@medusajs/medusa/core-flows";
import { ensureBaseSeed } from "../../integration-tests/pos/helpers";

export default async function idrSeed({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  logger.info("[idr-seed] start · IDR 매장형 상품 4종 seed");

  // Medusa initial-data-seed 가 migration 단계에 넣는 기본 상품(EUR/USD)을
  // draft 로 전환 — POS 목록에서 보이지 않게(published 만 노출).
  const productModule = container.resolve("product") as any;
  const existingProds = await productModule.listProducts({ status: ["published"] });
  if (existingProds.length > 0) {
    // updateProducts(selector, data) 형식 — 배열 불가, 셀렉터 객체 필요.
    await productModule.updateProducts({ status: ["published"] }, { status: "draft" });
    logger.info(`[idr-seed] 기존 상품 ${existingProds.length}종 draft 전환`);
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

  logger.info("[idr-seed] done");
}
