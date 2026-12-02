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
import {
  createProductsWorkflow,
  deleteProductsWorkflow,
} from "@medusajs/medusa/core-flows";
import { ensureBaseSeed } from "../../integration-tests/pos/helpers";

export default async function idrSeed({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  logger.info("[idr-seed] start · IDR 매장형 상품 4종 seed");

  // initial-data-seed 가 migration 에 넣은 기본 상품 하드 삭제.
  const productModule = container.resolve("product") as any;
  const existingProds = await productModule.listProducts({});
  if (existingProds.length > 0) {
    const ids = existingProds.map((p: any) => p.id);
    await deleteProductsWorkflow(container).run({ input: { ids } });
    logger.info(`[idr-seed] 기존 상품 ${existingProds.length}종 삭제 완료`);
  }

  // initial-data-seed 가 만든 EUR 리전을 삭제 — ensureBaseSeed 가 IDR 리전을 새로 만들게 함.
  // GET /admin/regions?limit=1 → sim-boot-storeport.sh → POS bootstrap 에서 IDR 리전이 오도록.
  const regionModule = container.resolve("region") as any;
  const existingRegions = await regionModule.listRegions({});
  if (existingRegions.length > 0) {
    await regionModule.deleteRegions(existingRegions.map((r: any) => r.id));
    logger.info(`[idr-seed] 기존 리전 ${existingRegions.length}종 삭제 완료`);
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
