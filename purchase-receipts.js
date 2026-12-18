/**
 * Logika murni Bukti Pembelian: validasi, hitung ulang total di server,
 * penentuan status awal, dan validasi lampiran. Dipakai worker.js dan
 * dapat diuji langsung dengan Node tanpa Durable Object.
 */

export const PAYMENT_METHODS = ["transfer", "qris", "cash", "tempo"];
export const PURCHASE_STATUSES = ["draft", "pending_verification", "verified", "rejected", "missing_proof"];
export const ALLOWED_ATTACHMENT_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;

const money = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : 0;
};

export function normalizePaymentMethod(value) {
  const v = String(value || "").trim().toLowerCase();
  return PAYMENT_METHODS.includes(v) ? v : null;
}

export function normalizePurchaseStatus(value) {
  const v = String(value || "").trim().toLowerCase();
  return PURCHASE_STATUSES.includes(v) ? v : null;
}

/**
 * Validasi item dan hitung ulang line_total/subtotal/total di server.
 * Mengembalikan { ok, error } atau { ok, items, subtotalAmount, totalAmount, discountAmount, taxAmount, shippingAmount }.
 */
export function computePurchaseTotals(input = {}) {
  const rawItems = Array.isArray(input.items) ? input.items : [];
  if (!rawItems.length) return { ok: false, error: "Minimal satu item pembelian wajib ada." };

  const items = [];
  for (const [index, item] of rawItems.entries()) {
    const sku = String(item?.product_sku ?? item?.productSku ?? item?.sku ?? "").trim();
    const name = String(item?.product_name ?? item?.productName ?? item?.name ?? "").trim();
    const qty = Number(item?.qty_units ?? item?.qtyUnits ?? item?.qty);
    const unitCost = Number(item?.unit_cost ?? item?.unitCost ?? item?.price);
    if (!sku) return { ok: false, error: `SKU item ke-${index + 1} wajib diisi.` };
    if (!Number.isFinite(qty) || qty <= 0) return { ok: false, error: `Jumlah item ${sku} harus lebih dari 0.` };
    if (!Number.isFinite(unitCost) || unitCost < 0) return { ok: false, error: `Harga satuan ${sku} tidak valid.` };
    const qtyUnits = Math.floor(qty);
    if (qtyUnits <= 0) return { ok: false, error: `Jumlah item ${sku} harus lebih dari 0.` };
    items.push({
      product_sku: sku,
      productSku: sku,
      product_name: name || sku,
      productName: name || sku,
      qty_units: qtyUnits,
      qtyUnits,
      unit_cost: money(unitCost),
      unitCost: money(unitCost),
      line_total: qtyUnits * money(unitCost),
      lineTotal: qtyUnits * money(unitCost),
    });
  }

  const subtotalAmount = items.reduce((sum, item) => sum + item.line_total, 0);
  const discountAmount = Math.max(0, money(input.discount_amount ?? input.discountAmount ?? 0));
  const taxAmount = Math.max(0, money(input.tax_amount ?? input.taxAmount ?? 0));
  const shippingAmount = Math.max(0, money(input.shipping_amount ?? input.shippingAmount ?? 0));
  const totalAmount = subtotalAmount - discountAmount + taxAmount + shippingAmount;
  if (totalAmount < 0) return { ok: false, error: "Total pembelian tidak boleh negatif. Periksa diskon." };

  return {
    ok: true,
    items,
    subtotalAmount,
    discountAmount,
    taxAmount,
    shippingAmount,
    totalAmount,
    subtotal_amount: subtotalAmount,
    discount_amount: discountAmount,
    tax_amount: taxAmount,
    shipping_amount: shippingAmount,
    total_amount: totalAmount,
  };
}

/**
 * Status awal transaksi. Bila stok langsung diterapkan, metode bukan tempo,
 * dan belum ada lampiran, status menjadi missing_proof (peringatan, bukan blokir).
 */
export function determineInitialStatus({ paymentMethod, applyToWarehouseStock, attachmentCount = 0, requestedStatus } = {}) {
  if (applyToWarehouseStock && paymentMethod !== "tempo" && Number(attachmentCount) === 0) {
    return "missing_proof";
  }
  const requested = normalizePurchaseStatus(requestedStatus);
  if (requested && requested !== "verified" && requested !== "rejected") return requested;
  return "pending_verification";
}

/** Status setelah lampiran pertama masuk: missing_proof naik ke pending_verification. */
export function statusAfterAttachment(status) {
  return status === "missing_proof" ? "pending_verification" : status;
}

/** Transaksi verified tidak boleh diubah langsung (immutability). */
export function assertPurchaseMutable(receipt) {
  if (!receipt) return { ok: false, error: "Bukti pembelian tidak ditemukan." };
  if (receipt.status === "verified") {
    return { ok: false, error: "Bukti pembelian sudah terverifikasi dan tidak dapat diubah. Buat catatan revisi terpisah." };
  }
  return { ok: true };
}

/** Transaksi non-tempo tidak bisa diverifikasi tanpa minimal satu lampiran. */
export function assertCanVerify(receipt, attachmentCount = 0) {
  const mutable = assertPurchaseMutable(receipt);
  if (!mutable.ok) return mutable;
  if (receipt.payment_method !== "tempo" && Number(attachmentCount) === 0) {
    return { ok: false, error: "Bukti bayar belum dilampirkan. Unggah lampiran dulu atau verifikasi tidak dapat dilakukan." };
  }
  return { ok: true };
}

export function decodedBase64Size(dataBase64) {
  if (!dataBase64 || typeof dataBase64 !== "string") return 0;
  const clean = dataBase64.replace(/^data:[^,]+,/, "").replace(/\s/g, "");
  if (!clean) return 0;
  const padding = clean.endsWith("==") ? 2 : clean.endsWith("=") ? 1 : 0;
  return Math.floor((clean.length * 3) / 4) - padding;
}

export function validateAttachment({ mimeType, fileSizeBytes, dataBase64 } = {}) {
  const mime = String(mimeType || "").trim().toLowerCase();
  if (!ALLOWED_ATTACHMENT_MIME_TYPES.includes(mime)) {
    return { ok: false, error: `Tipe file ${mime || "(kosong)"} tidak diizinkan. Gunakan JPG, PNG, WebP, atau PDF.` };
  }
  const declared = Number(fileSizeBytes);
  const actual = dataBase64 ? decodedBase64Size(dataBase64) : 0;
  const size = Number.isFinite(declared) && declared > 0 ? declared : actual;
  if (size <= 0) return { ok: false, error: "File lampiran kosong." };
  if (size > MAX_ATTACHMENT_BYTES || actual > MAX_ATTACHMENT_BYTES) {
    return { ok: false, error: "Ukuran file melebihi batas 5 MB." };
  }
  return { ok: true, mimeType: mime, sizeBytes: size };
}
