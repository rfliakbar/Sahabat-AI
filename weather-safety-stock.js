/**
 * Rule engine safety stock berbasis cuaca.
 * Modul murni tanpa dependensi Worker/DOM agar bisa diuji dengan Node.
 */

export const CROP_TYPES = ["padi", "hortikultura", "perkebunan", "pestisida_nabati", "umum"];
export const WEATHER_SENSITIVITIES = ["low", "medium", "high"];

export const DEFAULT_MAX_WEATHER_MULTIPLIER = 1.6;
export const DEFAULT_COOLDOWN_HOURS = 24;
export const WEATHER_CACHE_TTL_HOURS_DEFAULT = 4;

const SENSITIVITY_FACTOR = { low: 0.35, medium: 0.7, high: 1.0 };
const CROP_WEIGHT = {
  padi: 1.0,
  hortikultura: 1.1,
  perkebunan: 0.9,
  pestisida_nabati: 0.6,
  umum: 0.5,
};

export function normalizeCropType(value) {
  const v = String(value || "").trim().toLowerCase();
  return CROP_TYPES.includes(v) ? v : "umum";
}

export function normalizeSensitivity(value) {
  const v = String(value || "").trim().toLowerCase();
  return WEATHER_SENSITIVITIES.includes(v) ? v : "medium";
}

export function normalizeWeather(value) {
  if (!value || typeof value !== "object") return null;
  const num = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  const rain = num(value.rain_mm ?? value.rainMm ?? value.rain ?? value.tp ?? value.precipitation);
  const humidity = num(value.humidity_pct ?? value.humidityPct ?? value.humidity ?? value.hu ?? value.relative_humidity_2m);
  const temp = num(value.temp_c ?? value.tempC ?? value.temperature_c ?? value.temperature ?? value.t ?? value.temperature_2m);
  if (rain === null && humidity === null && temp === null) return null;
  return {
    rain_mm: rain === null ? 0 : Math.max(0, rain),
    humidity_pct: humidity === null ? 70 : Math.min(100, Math.max(0, humidity)),
    temp_c: temp === null ? 28 : temp,
  };
}

function ramp(value, from, to) {
  if (value <= from) return 0;
  if (value >= to) return 1;
  return (value - from) / (to - from);
}

export function isExtremeWeather(weather) {
  const w = normalizeWeather(weather);
  if (!w) return false;
  return w.rain_mm >= 80 || (w.humidity_pct >= 95 && w.temp_c >= 34) || w.temp_c >= 38;
}

/**
 * Hitung batas rak efektif dari cuaca.
 * Mengembalikan multiplier >= 1 kecuali override manual lebih kecil.
 */
export function calculateWeatherSafetyStock(input = {}) {
  const cropType = normalizeCropType(input.cropType ?? input.crop_type);
  const sensitivity = normalizeSensitivity(input.sensitivity ?? input.weatherSensitivity ?? input.weather_sensitivity);
  const baseMinStock = Math.max(0, Math.floor(Number(input.baseMinStock ?? input.base_min_stock) || 0));
  const rackCapacityRaw = Number(input.rackCapacity ?? input.rack_capacity ?? input.shelfMax ?? input.shelf_max);
  const rackCapacity = Number.isFinite(rackCapacityRaw) && rackCapacityRaw > 0 ? Math.floor(rackCapacityRaw) : null;
  const maxMultiplierRaw = Number(input.maxWeatherMultiplier ?? input.max_weather_multiplier);
  const maxMultiplier = Number.isFinite(maxMultiplierRaw) && maxMultiplierRaw > 0
    ? Math.min(3, Math.max(1, maxMultiplierRaw))
    : DEFAULT_MAX_WEATHER_MULTIPLIER;
  const weather = normalizeWeather(input.weather) || { rain_mm: 0, humidity_pct: 70, temp_c: 28 };
  const now = input.now ? new Date(input.now).getTime() : Date.now();

  const expiresRaw = input.weatherOverrideExpiresAt ?? input.weather_override_expires_at;
  const expiresAt = expiresRaw ? new Date(expiresRaw).getTime() : null;
  const manualRaw = input.manualOverrideMinStock ?? input.manual_override_min_stock;
  const hasManual = manualRaw !== null && manualRaw !== undefined && manualRaw !== "";
  const manualExpired = hasManual && Number.isFinite(expiresAt) && expiresAt > 0 && expiresAt <= now;

  const clampToRack = (value) => {
    let v = Math.max(0, Math.floor(value));
    if (rackCapacity !== null) v = Math.min(v, rackCapacity);
    return v;
  };

  if (hasManual && !manualExpired) {
    const manual = clampToRack(Number(manualRaw) || 0);
    return {
      effectiveMinStock: manual,
      multiplier: baseMinStock > 0 ? Math.round((manual / baseMinStock) * 100) / 100 : 1,
      reason: "manual_override",
      reasonLabel: `Override manual: ${manual} unit`,
      extreme: false,
      skippedDueCooldown: false,
      manualOverrideApplied: true,
      cropType,
      sensitivity,
      weather,
    };
  }

  const rainScore = ramp(weather.rain_mm, 5, 50);
  const humidityScore = ramp(weather.humidity_pct, 70, 95);
  const heatScore = Math.max(ramp(weather.temp_c, 33, 38), weather.temp_c <= 18 ? 0.2 : 0);
  const risk = rainScore * 0.55 + humidityScore * 0.3 + heatScore * 0.15;
  const sensFactor = SENSITIVITY_FACTOR[sensitivity];
  const cropWeight = CROP_WEIGHT[cropType];
  // risk sudah 0..1; skala langsung ke rentang multiplier agar batas mudah diprediksi.
  let multiplier = 1 + risk * (maxMultiplier - 1) * sensFactor * cropWeight;
  multiplier = Math.min(maxMultiplier, Math.max(1, multiplier));
  multiplier = Math.round(multiplier * 100) / 100;

  const extreme = isExtremeWeather(weather);
  const lastAdjustedRaw = input.lastAdjustedAt ?? input.last_adjusted_at;
  const lastAdjustedAt = lastAdjustedRaw ? new Date(lastAdjustedRaw).getTime() : null;
  const cooldownHours = Number.isFinite(Number(input.cooldownHours)) && Number(input.cooldownHours) >= 0
    ? Number(input.cooldownHours)
    : DEFAULT_COOLDOWN_HOURS;
  const currentRaw = input.currentMinStock ?? input.current_min_stock ?? input.effectiveMinStock ?? input.effective_min_stock;
  const current = currentRaw === null || currentRaw === undefined ? null : Math.max(0, Math.floor(Number(currentRaw) || 0));

  if (
    !extreme && current !== null && Number.isFinite(lastAdjustedAt) && lastAdjustedAt > 0 &&
    current !== baseMinStock && now - lastAdjustedAt < cooldownHours * 60 * 60 * 1000
  ) {
    return {
      effectiveMinStock: clampToRack(current),
      multiplier: baseMinStock > 0 ? Math.round((current / baseMinStock) * 100) / 100 : 1,
      reason: "cooldown",
      reasonLabel: `Cooldown ${cooldownHours} jam, batas aktif dipertahankan`,
      extreme,
      skippedDueCooldown: true,
      manualOverrideApplied: false,
      cropType,
      sensitivity,
      weather,
    };
  }

  let effective = baseMinStock > 0 ? Math.ceil(baseMinStock * multiplier) : 0;
  effective = clampToRack(effective);
  if (baseMinStock > 0 && effective < baseMinStock && rackCapacity !== null && rackCapacity >= baseMinStock) {
    effective = baseMinStock;
  }
  const appliedMultiplier = baseMinStock > 0 ? Math.round((effective / baseMinStock) * 100) / 100 : multiplier;

  const parts = [];
  if (weather.rain_mm >= 5) parts.push(`hujan ${weather.rain_mm} mm`);
  if (weather.humidity_pct > 70) parts.push(`kelembapan ${weather.humidity_pct}%`);
  if (weather.temp_c >= 33) parts.push(`suhu ${weather.temp_c}°C`);
  const reason = parts.length ? `cuaca: ${parts.join(", ")}` : "cuaca normal";

  return {
    effectiveMinStock: effective,
    multiplier: appliedMultiplier,
    reason,
    reasonLabel: parts.length ? `Naik karena ${parts.join(", ")}` : "Cuaca normal, batas dasar dipakai",
    extreme,
    skippedDueCooldown: false,
    manualOverrideApplied: false,
    manualOverrideExpired: Boolean(hasManual && manualExpired),
    cropType,
    sensitivity,
    weather,
  };
}

function firstObjectWithWeather(value, depth = 0) {
  if (!value || typeof value !== "object" || depth > 6) return null;
  if (normalizeWeather(value)) {
    const keys = Object.keys(value);
    const hasWeatherKey = keys.some((k) => ["t", "hu", "tp", "rr", "temp", "temperature", "humidity", "rain", "precipitation"].includes(k));
    if (hasWeatherKey) return value;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const hit = firstObjectWithWeather(item, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  for (const key of ["cuaca", "data", "weather", "current", "hourly"]) {
    if (value[key]) {
      const hit = firstObjectWithWeather(value[key], depth + 1);
      if (hit) return hit;
    }
  }
  return null;
}

/**
 * Estimasi curah hujan (mm) dari kode cuaca BMKG.
 * Endpoint publik BMKG tidak menyediakan field tp, hanya kode cuaca dan
 * deskripsinya. Nilai ini estimasi kasar untuk faktor risiko hujan:
 * 61 hujan ringan, 63 hujan sedang, 65 hujan lebat, 95/97 hujan petir.
 */
export function estimateRainMmFromBmkgCode(weatherCode, weatherDesc = "") {
  const desc = String(weatherDesc || "").toLowerCase();
  if (desc.includes("hujan lebat")) return 50;
  if (desc.includes("hujan petir")) return 60;
  if (desc.includes("hujan sedang")) return 25;
  if (desc.includes("hujan lokal")) return 5;
  if (desc.includes("hujan ringan")) return 8;
  if (desc.includes("hujan")) return 10;
  const code = Number(weatherCode);
  if (code === 65 || code === 95 || code === 97) return 50;
  if (code === 63) return 25;
  if (code === 61 || code === 80) return 8;
  if (code === 60) return 5;
  return 0;
}

/**
 * Normalisasi respons publik BMKG (berbagai schema) ke bentuk kanonis.
 * Mengembalikan null bila struktur tidak dikenali agar caller memakai fallback.
 */
export function normalizeBmkgWeather(payload) {
  if (!payload || typeof payload !== "object") return null;
  const direct = normalizeWeather(payload);
  // BMKG cuaca harian: data[0].cuaca[hari][slot] berisi { t, hu, weather, weather_desc, ... }
  const candidate = firstObjectWithWeather(payload) || direct;
  if (!candidate) return null;
  const explicitRain = candidate.tp ?? candidate.rr ?? candidate.rain_mm ?? candidate.rain ?? candidate.precipitation;
  const weather = normalizeWeather({
    rain_mm: explicitRain ?? estimateRainMmFromBmkgCode(candidate.weather, candidate.weather_desc),
    humidity_pct: candidate.hu ?? candidate.humidity_pct ?? candidate.humidity,
    temp_c: candidate.t ?? candidate.temp_c ?? candidate.temperature,
  });
  return weather;
}

export function normalizeOpenMeteoWeather(payload) {
  if (!payload || typeof payload !== "object") return null;
  const current = payload.current || payload;
  return normalizeWeather({
    rain_mm: current.precipitation ?? current.rain ?? current.rain_mm,
    humidity_pct: current.relative_humidity_2m ?? current.humidity_pct ?? current.humidity,
    temp_c: current.temperature_2m ?? current.temp_c ?? current.temperature,
  });
}

async function fetchJsonWithTimeout(url, fetchFn, timeoutMs = 8000, headers = {}) {
  const doFetch = fetchFn || globalThis.fetch;
  if (typeof doFetch !== "function") throw new Error("fetch tidak tersedia");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await doFetch(url, { signal: controller.signal, headers: { Accept: "application/json", ...headers } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Ambil cuaca dari provider terpilih.
 * BMKG: https://www.bmkg.go.id/publik/cuaca/<kode adm4>
 * Contoh Wonosobo Barat, Jawa Tengah: 33.07.09.1020
 * Open-Meteo hanya dipakai bila caller memilih fallback secara eksplisit.
 */
export async function fetchWeatherSnapshot({
  provider = "bmkg",
  adm4Code = "",
  latitude,
  longitude,
  fetchFn,
  timeoutMs = 8000,
  apiKey = "",
} = {}) {
  const normalizedProvider = String(provider || "bmkg").trim().toLowerCase();
  if (normalizedProvider === "openmeteo" || normalizedProvider === "open-meteo") {
    if (latitude === undefined || longitude === undefined || latitude === "" || longitude === "") {
      throw new Error("Koordinat Open-Meteo belum diatur");
    }
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}&current=temperature_2m,relative_humidity_2m,precipitation&timezone=Asia%2FJakarta`;
    const payload = await fetchJsonWithTimeout(url, fetchFn, timeoutMs);
    const weather = normalizeOpenMeteoWeather(payload);
    if (!weather) throw new Error("Respons Open-Meteo tidak dikenali");
    return { ...weather, source: "openmeteo", location_key: `${latitude},${longitude}` };
  }

  const code = String(adm4Code || "").trim();
  if (!code) throw new Error("BMKG_ADM4_CODE belum diatur");
  const url = `https://www.bmkg.go.id/publik/cuaca/${encodeURIComponent(code)}`;
  const headers = apiKey ? { Authorization: `Bearer ${apiKey}` } : {};
  const payload = await fetchJsonWithTimeout(url, fetchFn, timeoutMs, headers);
  const weather = normalizeBmkgWeather(payload);
  if (!weather) throw new Error("Respons BMKG tidak dikenali (schema mismatch)");
  return { ...weather, source: "bmkg", location_key: code };
}

export function weatherCacheTtlMs(env = {}) {
  const raw = Number(env.WEATHER_CACHE_TTL_HOURS);
  const hours = Number.isFinite(raw) ? Math.min(6, Math.max(3, raw)) : WEATHER_CACHE_TTL_HOURS_DEFAULT;
  return hours * 60 * 60 * 1000;
}

export function weatherMode(env = {}) {
  const mode = String(env.WEATHER_SAFETY_STOCK_MODE || "dry_run").trim().toLowerCase();
  return ["off", "dry_run", "live"].includes(mode) ? mode : "dry_run";
}
