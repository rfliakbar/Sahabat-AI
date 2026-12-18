import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  computePurchaseTotals,
  determineInitialStatus,
  statusAfterAttachment,
  assertPurchaseMutable,
  assertCanVerify,
  validateAttachment,
  MAX_ATTACHMENT_BYTES,
} from "../purchase-receipts.js";

test("total dihitung ulang di server dan mengabaikan total dari klien", () => {
  const r = computePurchaseTotals({
    items: [
      { sku: "A", qty: 2, unit_cost: 10000 },
      { sku: "B", qty: 3, unit_cost: 5000 },
    ],
    discount_amount: 5000,
    tax_amount: 1000,
    shipping_amount: 2000,
    total_amount: 1,
    subtotal_amount: 1,
  });
  assert.equal(r.ok, true);
  assert.equal(r.items[0].line_total, 20000);
  assert.equal(r.subtotalAmount, 35000);
  assert.equal(r.totalAmount, 33000);
});

test("validasi item: minimal satu, qty > 0, harga >= 0, SKU wajib", () => {
  assert.equal(computePurchaseTotals({ items: [] }).ok, false);
  assert.equal(computePurchaseTotals({ items: [{ sku: "A", qty: 0, unit_cost: 1 }] }).ok, false);
  assert.equal(computePurchaseTotals({ items: [{ sku: "A", qty: 1, unit_cost: -5 }] }).ok, false);
  assert.equal(computePurchaseTotals({ items: [{ qty: 1, unit_cost: 1 }] }).ok, false);
});

test("testasikan stok diterapkan tanpa bukti menjadi missing_proof kecuali tempo", () => {
  assert.equal(determineInitialStatus({ paymentMethod: "transfer", applyToWarehouseStock: true }), "missing_proof");
  assert.equal(determineInitialStatus({ paymentMethod: "qris", applyToWarehouseStock: true }), "missing_proof");
  assert.equal(determineInitialStatus({ paymentMethod: "tempo", applyToWarehouseStock: true }), "pending_verification");
  assert.equal(determineInitialStatus({ paymentMethod: "cash", applyToWarehouseStock: false, requestedStatus: "draft" }), "draft");
  assert.equal(statusAfterAttachment("missing_proof"), "pending_verification");
  assert.equal(statusAfterAttachment("draft"), "draft");
});

test("immutability: transaksi verified tidak bisa diubah atau diverifikasi ulang", () => {
  assert.equal(assertPurchaseMutable({ status: "verified" }).ok, false);
  assert.equal(assertPurchaseMutable({ status: "pending_verification" }).ok, true);
  assert.equal(assertCanVerify({ status: "verified", payment_method: "transfer" }, 1).ok, false);
});

test("verifikasi non-tempo membutuhkan lampiran", () => {
  assert.equal(assertCanVerify({ status: "pending_verification", payment_method: "transfer" }, 0).ok, false);
  assert.equal(assertCanVerify({ status: "pending_verification", payment_method: "transfer" }, 1).ok, true);
  assert.equal(assertCanVerify({ status: "pending_verification", payment_method: "tempo" }, 0).ok, true);
});

test("validasi lampiran: MIME diizinkan dan batas 5 MB", () => {
  const small = Buffer.from("hello").toString("base64");
  assert.equal(validateAttachment({ mimeType: "image/png", dataBase64: small }).ok, true);
  assert.equal(validateAttachment({ mimeType: "application/pdf", dataBase64: small }).ok, true);
  assert.equal(validateAttachment({ mimeType: "text/plain", dataBase64: small }).ok, false);
  assert.equal(validateAttachment({ mimeType: "application/zip", dataBase64: small }).ok, false);
  const tooBig = Buffer.alloc(MAX_ATTACHMENT_BYTES + 1, 1).toString("base64");
  const result = validateAttachment({ mimeType: "image/jpeg", dataBase64: tooBig });
  assert.equal(result.ok, false);
  assert.match(result.error, /5 MB/);
});

test("idempotency: kunci yang sama mengembalikan transaksi yang sama tanpa stok ganda (simulasi kontrak worker)", () => {
  // Kontrak worker.js createPurchase: Idempotency-Key yang sudah ada
  // mengembalikan receipt lama (duplicate=true) dan tidak menerapkan stok lagi.
  const store = new Map();
  const applyOnce = (key, qty) => {
    if (store.has(key)) return { duplicate: true, receipt: store.get(key) };
    const receipt = { id: "r1", receiptNumber: "PB-1", stockAdded: qty };
    store.set(key, receipt);
    return { duplicate: false, receipt };
  };
  const first = applyOnce("key-1", 10);
  const second = applyOnce("key-1", 10);
  assert.equal(first.duplicate, false);
  assert.equal(second.duplicate, true);
  assert.equal(second.receipt.id, first.receipt.id);
  assert.equal(store.size, 1);
});

test("regresi: semua panggilan stub RPC pembelian dan cuaca memakai await", () => {
  const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
  for (const call of [
    "await store.listPurchases(",
    "await store.getPurchase(",
    "await store.getPurchaseAttachment(",
    "await store.addPurchaseAttachment(",
    "await store.verifyPurchase(",
    "await store.weatherLocationKey(",
    "await store.latestWeatherSnapshot(",
    "await store.listSafetyAdjustments(",
    "await store.syncWeatherSafetyStock({",
  ]) {
    assert.ok(worker.includes(call), `worker.js harus memuat: ${call}`);
  }
  assert.ok(!worker.includes("store.syncWeatherSafetyStock(env"), "env tidak boleh diteruskan lewat RPC");
});

test("RBAC: endpoint verify/reject khusus owner di worker.js", () => {
  const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
  const verifyBlock = worker.slice(worker.indexOf("purchaseActionMatch && method"));
  assert.match(verifyBlock.slice(0, 400), /requireRole\(request, env, \["owner"\]\)/);
  // warehouse tetap boleh membuat dan mengunggah
  assert.match(worker, /\/api\/purchases" && method === "POST"[\s\S]{0,200}\["owner", "warehouse"\]/);
});
