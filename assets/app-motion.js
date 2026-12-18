/*
 * Gerakan halus konten utama dengan Lenis.
 * Desktop: Lenis membungkus area konten yang scroll sendiri (.tm-content).
 * Layar sempit: Lenis membungkus jendela seperti umumnya.
 * Nonaktif bila pengguna memilih mengurangi gerak.
 */
(function () {
  // Ciutkan/lebarkan sidebar shell (ERP dan Gudang; Kasir memakai toggle sendiri).
  function shellStorageKey() {
    if (location.pathname.includes("/gudang")) return "gudang_sidebar_collapsed";
    return "erp_sidebar_collapsed";
  }
  window.toggleShellSidebar = function (btn) {
    var shell = document.querySelector(".tm-shell");
    if (!shell) return;
    var collapsed = shell.classList.toggle("tm-sidebar-collapsed");
    if (btn) btn.setAttribute("aria-expanded", String(!collapsed));
    try { localStorage.setItem(shellStorageKey(), collapsed ? "1" : "0"); } catch (e) { /* abaikan */ }
  };
  try {
    if (localStorage.getItem(shellStorageKey()) === "1" && window.matchMedia("(min-width: 1024px)").matches) {
      var shellEl = document.querySelector(".tm-shell");
      if (shellEl && shellEl.id !== "kasir-shell") {
        shellEl.classList.add("tm-sidebar-collapsed");
        var restoredToggle = shellEl.querySelector("[data-collapse-toggle]");
        if (restoredToggle) restoredToggle.setAttribute("aria-expanded", "false");
      }
    }
  } catch (e) { /* abaikan */ }

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || typeof window.Lenis !== "function") return;

  var lenis = null;
  var timer = null;

  function createLenis() {
    var desktop = window.matchMedia("(min-width: 1024px)").matches;
    var content = document.querySelector(".tm-content");
    var options = { duration: 1.15, smoothWheel: true };
    if (desktop && content) {
      options.wrapper = content;
      options.content = content;
    }
    lenis = new window.Lenis(options);

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
    return lenis;
  }

  function recreate() {
    if (lenis) {
      lenis.destroy();
      lenis = null;
    }
    if (document.querySelector(".tm-content") || document.body.classList.contains("tm-shell")) {
      createLenis();
    }
  }

  createLenis();

  window.addEventListener("resize", function () {
    clearTimeout(timer);
    timer = setTimeout(recreate, 250);
  });

  // ERP berpindah tampilan di dalam konten; beri Lenis kesempatan menyesuaikan tinggi.
  var observer = new MutationObserver(function () {
    if (lenis) lenis.resize();
  });
  observer.observe(document.body, { childList: true, subtree: false });
})();
