// M0-1201-F · R-STRP-1 · 설계심용 테스트 DB seed (medusa exec entry).
//
// sim-boot-storeport.sh 가 이 파일을 storeport-sim worktree 의
//   apps/commerce-core/src/scripts/__sim-seed-tmp.ts
// 로 복사한 뒤 `medusa exec ./src/scripts/__sim-seed-tmp.ts` 로 실행한다.
// 복사된 시점의 상대 경로가 아래 import 경로의 기준.
//
// seed 로직은 통합-test 가 쓰던 `prod-shape-seed.ts` 헬퍼를 그대로 재사용한다
// (plans/sim-real-storeport-20261201.md §1-A · "seed 로직 새로 쓰지 말 것").
// 상품 3개(prod-shape 가 1개 · 2개 더 추가) + register 1개 는 이 파일에서 조립.

import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";

import { seedProdShape } from "../../integration-tests/pos/_helpers/prod-shape-seed";
import { ensureBaseSeed } from "../../integration-tests/pos/helpers";

export default async function simSeed({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  logger.info("[sim-seed] start · 지역/채널/지점/상품 3/레지스터 1");

  // base: region + sales_channel + stock_location + fulfillment_set
  const base = await ensureBaseSeed(container);
  logger.info(
    `[sim-seed] base: region=${base.region_id} channel=${base.sales_channel_id} stock_location=${base.stock_location_id}`,
  );

  // 상품 1: prod-shape (Hot/Iced 두 variant · 첫 variant 재고 100 · active_reservation 1)
  const ps = await seedProdShape(container);
  logger.info(
    `[sim-seed] product#1 prod-shape · order=${ps.order_id} variant=${ps.variant_id}`,
  );

  // 상품 2·3: 가벼운 2 종 — stray 주문·reservation 없이 단일 variant.
  const productModule = container.resolve(Modules.PRODUCT) as any;
  const inventoryModule = container.resolve(Modules.INVENTORY) as any;
  const link = container.resolve(ContainerRegistrationKeys.LINK) as any;

  for (let i = 2; i <= 3; i++) {
    const title = `Sim Product ${i}`;
    const productCreated = await productModule.createProducts({
      title: `${title} · PS-${Date.now()}-${i}`,
      status: "published",
      options: [{ title: "Size", values: ["Small"] }],
      variants: [
        {
          title: "Small",
          manage_inventory: true,
          options: { Size: "Small" },
        },
      ],
    });
    const product = Array.isArray(productCreated) ? productCreated[0] : productCreated;
    const variant = product.variants[0];

    const invCreated = await inventoryModule.createInventoryItems({
      sku: `SKU-SIM-${i}-${Date.now()}`,
      title,
      requires_shipping: false,
    });
    const invItem = Array.isArray(invCreated) ? invCreated[0] : invCreated;

    await inventoryModule.createInventoryLevels({
      inventory_item_id: invItem.id,
      location_id: base.stock_location_id,
      stocked_quantity: 100,
      reserved_quantity: 0,
      incoming_quantity: 0,
    });

    await link.create([
      {
        product: { variant_id: variant.id },
        inventory: { inventory_item_id: invItem.id },
        data: { required_quantity: 1 },
      },
    ]);
    logger.info(`[sim-seed] product#${i} ${title} variant=${variant.id}`);
  }

  // register_session 1 개 — 열린 세션으로 생성 (POS 흐름 재현 최소).
  const registerSessionModule = container.resolve("register_session") as any;
  const now = new Date();
  const sessionCreated = await registerSessionModule.createRegisterSessions({
    stock_location_id: base.stock_location_id,
    sales_channel_id: base.sales_channel_id,
    status: "open",
    opened_at: now,
    opened_by_user_id: "sim-user",
    opener_nickname: "sim",
    opening_float: 0,
  });
  const session = Array.isArray(sessionCreated) ? sessionCreated[0] : sessionCreated;
  logger.info(`[sim-seed] register_session=${session.id}`);

  logger.info("[sim-seed] done");
}
