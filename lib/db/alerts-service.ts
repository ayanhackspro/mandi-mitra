import { randomUUID } from "node:crypto";
import type { AlertCreate, AlertItem, CropId } from "../schemas";
import { getNeonSql } from "./neon";

const memoryAlerts: AlertItem[] = [];

export async function listAlerts(): Promise<AlertItem[]> {
  const sql = getNeonSql();
  if (sql) {
    try {
      const rows = await sql`
        select id::text as id, crop_id, mandi_id, target_price_rs, direction, active
        from alerts
        where active = true
        order by id desc
        limit 50
      `;
      return rows.map((r) => ({
        id: String(r.id),
        crop: String(r.crop_id) as CropId,
        mandi: String(r.mandi_id),
        target: Number(r.target_price_rs),
        direction: String(r.direction) as AlertItem["direction"],
        active: Boolean(r.active),
      }));
    } catch {
      // Fall back to in-memory alerts if DB fails
    }
  }
  return memoryAlerts.filter((a) => a.active);
}

export async function createAlert(input: AlertCreate): Promise<AlertItem> {
  const sql = getNeonSql();
  if (sql) {
    try {
      let userId: string | null = null;
      if (input.phone) {
        const userRows = await sql`
          insert into users (phone)
          values (${input.phone})
          on conflict (phone) do update set phone = excluded.phone
          returning id::text as id
        `;
        if (userRows.length > 0) {
          userId = String(userRows[0].id);
        }
      }

      const rows = await sql`
        insert into alerts (user_id, crop_id, mandi_id, target_price_rs, direction, active)
        values (${userId}, ${input.crop}, ${input.mandi}, ${input.target}, ${input.direction}, true)
        returning id::text as id, crop_id, mandi_id, target_price_rs, direction, active
      `;
      if (rows.length > 0) {
        const r = rows[0];
        return {
          id: String(r.id),
          crop: String(r.crop_id) as CropId,
          mandi: String(r.mandi_id),
          target: Number(r.target_price_rs),
          direction: String(r.direction) as AlertItem["direction"],
          active: Boolean(r.active),
        };
      }
    } catch {
      // Fall back to in-memory store if DB fails
    }
  }

  const item: AlertItem = {
    id: randomUUID(),
    crop: input.crop,
    mandi: input.mandi,
    target: input.target,
    direction: input.direction,
    active: true,
  };
  memoryAlerts.unshift(item);
  return item;
}

export async function deleteAlert(id: string): Promise<boolean> {
  const sql = getNeonSql();
  if (sql) {
    try {
      const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidPattern.test(id)) return false;

      const rows = await sql`
        delete from alerts where id = ${id}::uuid returning id::text as id
      `;
      return rows.length > 0;
    } catch {
      // Fall through to memory store
    }
  }

  const idx = memoryAlerts.findIndex((a) => a.id === id);
  if (idx === -1) return false;
  memoryAlerts.splice(idx, 1);
  return true;
}

export function resetMemoryAlertsForTest(): void {
  memoryAlerts.length = 0;
}
