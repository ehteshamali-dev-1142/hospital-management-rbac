import { Hono, type Context } from "hono";
import {
  DispenseOrderSchema,
  FulfillOrderSchema,
  ORDER_TRANSITIONS,
  type OrderStatus,
} from "@hms/shared-types";
import { orders } from "../db/repository.js";
import { concurrentChange, notFound } from "../lib/errors.js";
import { parseBody } from "../lib/request.js";
import { assertTransition } from "../lib/transition.js";
import { requirePermission } from "../middleware/rbac.js";
import type { AppEnv } from "../middleware/types.js";

const orderContext = async (c: Context<AppEnv>) => ({
  orderType: (await orders.find(c.req.param("id") ?? ""))?.type,
});

/** Moves an order to a new state, recording who did it and their note. */
async function completeStep(c: Context<AppEnv>, to: OrderStatus, note: string) {
  const order = await orders.find(c.req.param("id") ?? "");
  if (!order) throw notFound("Order");

  // Finished orders have no next state, so nothing is ever dispensed twice.
  assertTransition(ORDER_TRANSITIONS, order.status, to);

  const updated = await orders.fulfill(order.id, order.status, to, note, c.get("user").id);
  if (!updated) throw concurrentChange();
  return c.json({ order: updated });
}

export const orderRoutes = new Hono<AppEnv>()
  .get("/", requirePermission("order:read"), async (c) => c.json({ orders: await orders.list() }))
  .patch("/:id/fulfill", requirePermission("order:lab:fulfill", orderContext), async (c) => {
    const { status, resultOrDispenseNote } = await parseBody(c, FulfillOrderSchema);
    return completeStep(c, status, resultOrDispenseNote);
  })
  .patch("/:id/dispense", requirePermission("order:rx:dispense", orderContext), async (c) => {
    const { resultOrDispenseNote } = await parseBody(c, DispenseOrderSchema);
    return completeStep(c, "COMPLETED", resultOrDispenseNote);
  });
