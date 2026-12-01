/* Analitik E-Commerce ERP — memakai endpoint dan sumber data backend yang sama dengan halaman admin. */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const state = { period: '30d', sequence: 0, controller: null, initialized: false };
  const number = (value) => Number(value) || 0;
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const rupiah = (value) => window.AgriERPData.rupiah(number(value));

  function notice(message, tone) {
    const box = $('ecom-analytics-notice');
    box.className = `rounded-xl border px-3 py-2 text-[12px] font-semibold ${tone === 'error' ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-agri-200 bg-agri-50 text-agri-700'}`;
    box.textContent = message;
  }

  function card(label, value, note, tone) {
    return `<article class="card min-w-0 p-4"><p class="break-words text-[10.5px] font-bold uppercase tracking-wider text-slate-500">${esc(label)}</p><p class="mt-1 break-words text-xl font-extrabold ${tone || 'text-agri-900'}">${esc(value)}</p><p class="mt-0.5 break-words text-[10.5px] leading-relaxed text-slate-500">${esc(note)}</p></article>`;
  }

  function stat(label, value) {
    return `<div class="min-w-0 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2"><p class="break-words text-[10.5px] font-bold uppercase tracking-wider text-slate-500">${esc(label)}</p><p class="mt-0.5 break-words text-[15px] font-extrabold text-agri-900">${esc(value)}</p></div>`;
  }

  function rows(items, label, empty) {
    const list = Array.isArray(items) ? items : [];
    if (!list.length) return `<p class="py-4 text-center text-[12px] text-slate-500">${esc(empty || 'Belum ada data pada periode ini.')}</p>`;
    const max = Math.max(1, ...list.map((item) => number(item.count)));
    return list.map((item) => {
      const count = number(item.count);
      return `<div class="min-w-0"><div class="flex items-center justify-between gap-2 text-[11px]"><span class="min-w-0 break-words font-bold text-agri-950">${esc(label(item))}</span><span class="shrink-0 font-extrabold text-slate-600">${count.toLocaleString('id-ID')}</span></div><div class="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full bg-agri-500" style="width:${Math.max(3, Math.round(count / max * 100))}%"></div></div></div>`;
    }).join('');
  }

  function render(data) {
    const traffic = data.traffic || {}, products = data.products || {};
    const engagement = data.engagement || {}, sales = data.sales || {}, shipping = data.shipping || {};
    const range = data.range || {};
    $('ecom-analytics-range').textContent = range.from && range.to ? `Rentang: ${range.from} s.d. ${range.to} (WIB)` : '';
    $('ecom-analytics-kpi').innerHTML = [
      card('Pengunjung unik', number(traffic.uniqueVisitors).toLocaleString('id-ID'), `${number(traffic.sessions).toLocaleString('id-ID')} sesi · ${number(traffic.pageviews).toLocaleString('id-ID')} page view`),
      card('Pesanan online berhasil', number(sales.successful).toLocaleString('id-ID'), `${number(sales.onlineOrders).toLocaleString('id-ID')} pesanan online pada periode ini`, 'text-agri-700'),
      card('Omzet online valid', rupiah(sales.revenue), `Rata-rata pesanan ${rupiah(sales.averageOrderValue)}`),
      card('Conversion rate', `${number(sales.conversionRate)}%`, '(pesanan berhasil / pengunjung unik) × 100%', 'text-agri-700'),
      card('Page view', number(traffic.pageviews).toLocaleString('id-ID'), 'Seluruh halaman toko'),
      card('Tambah keranjang', number(engagement.addToCart).toLocaleString('id-ID'), `${number(products.views).toLocaleString('id-ID')} produk dilihat`),
      card('Klik WhatsApp', number(engagement.whatsappClicks).toLocaleString('id-ID'), `${number(engagement.searches).toLocaleString('id-ID')} pencarian produk`),
      card('Cek ongkir', number(shipping.checks).toLocaleString('id-ID'), 'Percobaan dari pengunjung toko')
    ].join('');

    const trend = Array.isArray(traffic.trend) ? traffic.trend : [];
    const maxViews = Math.max(1, ...trend.map((row) => number(row.pageviews)));
    $('ecom-analytics-trend').innerHTML = trend.length ? trend.map((row) => `
      <div class="flex h-full min-w-[34px] flex-1 flex-col items-center justify-end gap-1" title="${esc(row.day)}: ${number(row.visitors)} pengunjung, ${number(row.pageviews)} page view, ${number(row.orders)} pesanan">
        <span class="text-[9px] font-bold text-slate-500">${number(row.visitors) || '–'}</span>
        <div class="w-full rounded-t-lg bg-agri-500" style="height:${Math.max(4, Math.round(number(row.pageviews) / maxViews * 100))}%"></div>
        <span class="text-[9px] font-bold text-slate-400">${esc(String(row.day || '').slice(5))}</span>
      </div>`).join('') : '<p class="w-full py-12 text-center text-[12px] text-slate-500">Belum ada data kunjungan.</p>';

    $('ecom-analytics-sources').innerHTML = rows(traffic.sources, (item) => item.key || 'Direct / tidak diketahui', 'Belum ada sumber kunjungan.') +
      `<div class="mt-2 border-t border-slate-100 pt-2"><p class="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">Perangkat</p>${rows(traffic.devices, (item) => item.key || 'Tidak diketahui', 'Belum ada data perangkat.')}</div>`;
    $('ecom-analytics-top-viewed').innerHTML = rows(products.topViewed, (item) => item.name || item.key || 'Produk', 'Belum ada produk yang dilihat.');
    $('ecom-analytics-top-added').innerHTML = rows(products.topAdded, (item) => item.name || item.key || 'Produk', 'Belum ada produk masuk keranjang.');
    $('ecom-analytics-engagement').innerHTML = [
      stat('Add to cart', number(engagement.addToCart).toLocaleString('id-ID')),
      stat('Mulai checkout', number(engagement.beginCheckout).toLocaleString('id-ID')),
      stat('Checkout ditinggalkan', number(engagement.abandonedCarts).toLocaleString('id-ID')),
      stat('Klik WhatsApp', number(engagement.whatsappClicks).toLocaleString('id-ID')),
      stat('Pencarian', number(engagement.searches).toLocaleString('id-ID')),
      stat('Klik kategori', number(engagement.categoryClicks).toLocaleString('id-ID'))
    ].join('');
    $('ecom-analytics-shipping').innerHTML = [
      stat('Percobaan cek', number(shipping.checks).toLocaleString('id-ID')),
      stat('Rata-rata tarif', rupiah(shipping.averageCost)),
      stat('Checkout pakai ongkir', number(shipping.checkoutsWithShipping).toLocaleString('id-ID')),
      stat('Ekspedisi terpopuler', shipping.popularCourier ? String(shipping.popularCourier.key).toUpperCase() : '-')
    ].join('') + `<div class="mt-2 border-t border-slate-100 pt-2">${rows(shipping.courierBreakdown, (item) => String(item.key || '').toUpperCase(), 'Belum ada data ekspedisi.')}</div>`;
    $('ecom-analytics-pages').innerHTML = rows(traffic.topPages, (item) => item.key || '/', 'Belum ada halaman tercatat.');
    $('ecom-analytics-status').innerHTML = [
      stat('Menunggu bayar', number(sales.pendingPayment).toLocaleString('id-ID')),
      stat('Dibatalkan', number(sales.cancelled).toLocaleString('id-ID')),
      ...(Array.isArray(sales.statusSummary) ? sales.statusSummary : []).map((item) => stat(`Status: ${item.key}`, number(item.count).toLocaleString('id-ID')))
    ].join('');
    if (window.lucide) window.lucide.createIcons();
  }

  async function load() {
    const sequence = ++state.sequence;
    if (state.controller) state.controller.abort();
    state.controller = new AbortController();
    const period = $('ecom-analytics-period').value || state.period;
    state.period = period;
    const refresh = $('ecom-analytics-refresh');
    refresh.disabled = true;
    refresh.classList.add('opacity-60', 'cursor-wait');
    notice('Memuat analitik dari backend SahabatAI…');
    try {
      const response = await fetch(`/api/analytics/summary?period=${encodeURIComponent(period)}`, {
        credentials: 'same-origin', cache: 'no-store', signal: state.controller.signal
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || `Gagal memuat analitik (HTTP ${response.status}).`);
      if (sequence !== state.sequence) return;
      render(body.analytics || {});
      $('ecom-analytics-notice').classList.add('hidden');
    } catch (error) {
      if (error.name === 'AbortError' || sequence !== state.sequence) return;
      notice(error.message || 'Analitik tidak dapat dimuat.', 'error');
    } finally {
      if (sequence === state.sequence) {
        refresh.disabled = false;
        refresh.classList.remove('opacity-60', 'cursor-wait');
      }
    }
  }

  function init() {
    if (state.initialized) return;
    state.initialized = true;
    $('ecom-analytics-period').addEventListener('change', load);
    $('ecom-analytics-refresh').addEventListener('click', load);
  }

  window.AgriERPAnalytics = { init, load };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();

