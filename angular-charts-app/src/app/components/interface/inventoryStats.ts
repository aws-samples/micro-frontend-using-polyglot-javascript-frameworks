export interface InventoryStats {
  mobilePhones: number;
  cameras: number;
  laptops: number;
  chairs: number;
  tables: number;
  wardrobes: number;
  jeans: number;
  shirts: number;
  shoes: number;
}

const INVENTORY_FIELDS: (keyof InventoryStats)[] = ['mobilePhones', 'cameras', 'laptops', 'chairs', 'tables', 'wardrobes', 'jeans', 'shirts', 'shoes'];

// Any script on the page can dispatch the update event, so its payload is checked before use
export function isInventoryStats(value: unknown): value is InventoryStats {
  if (value === null || typeof value !== 'object') {
    return false;
  }
  const record = value as Record<string, unknown>;
  return INVENTORY_FIELDS.every((field) => {
    const fieldValue = record[field];
    return Number.isSafeInteger(fieldValue) && (fieldValue as number) >= 0;
  });
}
