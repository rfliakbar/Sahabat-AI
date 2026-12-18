import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateWeatherSafetyStock,
  estimateRainMmFromBmkgCode,
  normalizeBmkgWeather,
  normalizeOpenMeteoWeather,
  fetchWeatherSnapshot,
  weatherMode,
} from "../weather-safety-stock.js";

const normal = { rain_mm: 2, humidity_pct: 70, temp_c: 28 };

test("cuaca normal memakai batas dasar", () => {
  const r = calculateWeatherSafetyStock({
    cropType: "padi", sensitivity: "medium", baseMinStock: 5, rackCapacity: 20, weather: normal,
  });
  assert.equal(r.effectiveMinStock, 5);
  assert.equal(r.multiplier, 1);
});

test("hujan tinggi menaikkan batas sesuai sensitivitas", () => {
  const r = calculateWeatherSafetyStock({
    cropType: "padi", sensitivity: "high", baseMinStock: 10, rackCapacity: 50,
    weather: { rain_mm: 60, humidity_pct: 80, temp_c: 29 },
  });
  assert.ok(r.effectiveMinStock > 10, `effective ${r.effectiveMinStock} harus > 10`);
  assert.ok(r.multiplier > 1 && r.multiplier <= 1.6);
});

test("kelembapan tinggi menaikkan batas", () => {
  const r = calculateWeatherSafetyStock({
    cropType: "hortikultura", sensitivity: "medium", baseMinStock: 10, rackCapacity: 50,
    weather: { rain_mm: 0, humidity_pct: 97, temp_c: 27 },
  });
  assert.ok(r.effectiveMinStock > 10);
});

test("suhu tinggi menaikkan batas", () => {
  const r = calculateWeatherSafetyStock({
    cropType: "perkebunan", sensitivity: "medium", baseMinStock: 10, rackCapacity: 50,
    weather: { rain_mm: 0, humidity_pct: 65, temp_c: 36 },
  });
  assert.ok(r.effectiveMinStock > 10);
});

test("cap kapasitas rak tidak dilampaui", () => {
  const r = calculateWeatherSafetyStock({
    cropType: "hortikultura", sensitivity: "high", baseMinStock: 18, rackCapacity: 20,
    weather: { rain_mm: 90, humidity_pct: 98, temp_c: 35 },
  });
  assert.ok(r.effectiveMinStock <= 20);
});

test("cap max_weather_multiplier dihormati", () => {
  const r = calculateWeatherSafetyStock({
    cropType: "hortikultura", sensitivity: "high", baseMinStock: 10, rackCapacity: 100,
    maxWeatherMultiplier: 1.3,
    weather: { rain_mm: 90, humidity_pct: 98, temp_c: 35 },
  });
  assert.ok(r.effectiveMinStock <= 13);
});

test("sensitivitas low lebih kecil dari high pada cuaca sama", () => {
  const weather = { rain_mm: 50, humidity_pct: 90, temp_c: 32 };
  const low = calculateWeatherSafetyStock({ cropType: "padi", sensitivity: "low", baseMinStock: 20, rackCapacity: 100, weather });
  const high = calculateWeatherSafetyStock({ cropType: "padi", sensitivity: "high", baseMinStock: 20, rackCapacity: 100, weather });
  assert.ok(low.effectiveMinStock < high.effectiveMinStock);
});

test("manual override dipakai dan di-clamp ke rak", () => {
  const r = calculateWeatherSafetyStock({
    cropType: "padi", sensitivity: "high", baseMinStock: 5, rackCapacity: 20,
    manualOverrideMinStock: 25, weather: { rain_mm: 90, humidity_pct: 98, temp_c: 35 },
  });
  assert.equal(r.effectiveMinStock, 20);
  assert.equal(r.manualOverrideApplied, true);
});

test("manual override kedaluwarsa diabaikan", () => {
  const r = calculateWeatherSafetyStock({
    cropType: "padi", sensitivity: "low", baseMinStock: 5, rackCapacity: 20,
    manualOverrideMinStock: 15,
    weatherOverrideExpiresAt: new Date(Date.now() - 1000).toISOString(),
    weather: normal,
  });
  assert.equal(r.manualOverrideApplied, false);
  assert.equal(r.effectiveMinStock, 5);
});

test("cooldown menahan perubahan kecuali cuaca ekstrem", () => {
  const now = Date.now();
  const r = calculateWeatherSafetyStock({
    cropType: "padi", sensitivity: "high", baseMinStock: 10, rackCapacity: 50,
    currentMinStock: 14, lastAdjustedAt: new Date(now - 60 * 60 * 1000).toISOString(),
    weather: { rain_mm: 40, humidity_pct: 85, temp_c: 30 }, now,
  });
  assert.equal(r.skippedDueCooldown, true);
  assert.equal(r.effectiveMinStock, 14);

  const extreme = calculateWeatherSafetyStock({
    cropType: "padi", sensitivity: "high", baseMinStock: 10, rackCapacity: 50,
    currentMinStock: 14, lastAdjustedAt: new Date(now - 60 * 60 * 1000).toISOString(),
    weather: { rain_mm: 120, humidity_pct: 98, temp_c: 35 }, now,
  });
  assert.equal(extreme.skippedDueCooldown, false);
  assert.ok(extreme.effectiveMinStock >= 14);
});

test("normalize respons BMKG bentuk umum", () => {
  const payload = {
    data: [{ cuaca: [[{ t: 29, hu: 88, tp: 12.5, weather: "Hujan ringan" }]] }],
  };
  const w = normalizeBmkgWeather(payload);
  assert.deepEqual(w, { rain_mm: 12.5, humidity_pct: 88, temp_c: 29 });
});

test("normalize Open-Meteo", () => {
  const w = normalizeOpenMeteoWeather({
    current: { temperature_2m: 30, relative_humidity_2m: 75, precipitation: 3 },
  });
  assert.deepEqual(w, { rain_mm: 3, humidity_pct: 75, temp_c: 30 });
});

test("schema mismatch BMKG menghasilkan null, bukan error", () => {
  assert.equal(normalizeBmkgWeather({}), null);
  assert.equal(normalizeBmkgWeather({ data: [{ lain: true }] }), null);
  assert.equal(normalizeBmkgWeather({ data: [{ cuaca: [[{ kode: 1 }]] }] }), null);
});

test("fetch BMKG dengan mock fetch menangani timeout dan mismatch", async () => {
  const okWeather = {
    data: [{ cuaca: [[{ t: 28, hu: 90, tp: 20 }]] }],
  };
  const snap = await fetchWeatherSnapshot({
    provider: "bmkg", adm4Code: "34.71.01.1001",
    fetchFn: async () => ({ ok: true, status: 200, json: async () => okWeather }),
  });
  assert.equal(snap.rain_mm, 20);
  assert.equal(snap.source, "bmkg");

  await assert.rejects(
    fetchWeatherSnapshot({
      provider: "bmkg", adm4Code: "34.71.01.1001",
      fetchFn: async () => ({ ok: true, status: 200, json: async () => ({ tidak: "dikenal" }) }),
    }),
    /tidak dikenali/,
  );

  await assert.rejects(
    fetchWeatherSnapshot({
      provider: "bmkg", adm4Code: "34.71.01.1001",
      fetchFn: async () => ({ ok: false, status: 503, json: async () => ({}) }),
    }),
    /HTTP 503/,
  );
});

test("fallback: fetch gagal mempertahankan snapshot/cache terakhir (simulasi caller)", async () => {
  const cached = { rain_mm: 10, humidity_pct: 85, temp_c: 29, source: "bmkg" };
  let weather = cached;
  let stale = false;
  try {
    weather = await fetchWeatherSnapshot({
      provider: "bmkg", adm4Code: "34.71.01.1001",
      fetchFn: async () => { throw new Error("network down"); },
    });
  } catch {
    stale = true; // caller di worker.js memakai snapshot terakhir tanpa memblokir
    weather = cached;
  }
  assert.equal(stale, true);
  assert.equal(weather, cached);
  const r = calculateWeatherSafetyStock({
    cropType: "umum", sensitivity: "medium", baseMinStock: 5, rackCapacity: 20, weather,
  });
  assert.ok(Number.isFinite(r.effectiveMinStock));
});

test("mode env default dry_run dan nilai tidak valid menjadi dry_run", () => {
  assert.equal(weatherMode({}), "dry_run");
  assert.equal(weatherMode({ WEATHER_SAFETY_STOCK_MODE: "live" }), "live");
  assert.equal(weatherMode({ WEATHER_SAFETY_STOCK_MODE: "ngasal" }), "dry_run");
});

test("estimasi hujan dari kode cuaca BMKG untuk wilayah Wonosobo", () => {
  assert.equal(estimateRainMmFromBmkgCode(63, "Hujan Sedang"), 25);
  assert.equal(estimateRainMmFromBmkgCode(61, "Hujan Ringan"), 8);
  assert.equal(estimateRainMmFromBmkgCode(65, "Hujan Lebat"), 50);
  assert.equal(estimateRainMmFromBmkgCode(3, "Berawan"), 0);
  // Payload nyata endpoint publik BMKG tidak punya tp, hanya t/hu/weather.
  const w = normalizeBmkgWeather({
    lokasi: { adm4: "33.07.09.1020", provinsi: "Jawa Tengah", kotkab: "Wonosobo", kecamatan: "Wonosobo", desa: "Wonosobo Barat" },
    data: [{ cuaca: [[{ t: 21, hu: 99, weather: 63, weather_desc: "Hujan Sedang" }]] }],
  });
  assert.deepEqual(w, { rain_mm: 25, humidity_pct: 99, temp_c: 21 });
});

test("fetch BMKG memakai URL publik per kode wilayah", async () => {
  let seenUrl = "";
  const snap = await fetchWeatherSnapshot({
    provider: "bmkg", adm4Code: "33.07.09.1020",
    fetchFn: async (url) => {
      seenUrl = url;
      return { ok: true, status: 200, json: async () => ({ data: [{ cuaca: [[{ t: 20, hu: 97, weather: 61, weather_desc: "Hujan Ringan" }]] }] }) };
    },
  });
  assert.equal(seenUrl, "https://www.bmkg.go.id/publik/cuaca/33.07.09.1020");
  assert.equal(snap.location_key, "33.07.09.1020");
  assert.equal(snap.rain_mm, 8);
});

test("tanpa kode BMKG, fetch BMKG menolak dengan pesan jelas", async () => {
  await assert.rejects(fetchWeatherSnapshot({ provider: "bmkg", adm4Code: "" }), /BMKG_ADM4_CODE/);
});
