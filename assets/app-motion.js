/*
 * Gerakan halus konten utama dengan Lenis.
 * Desktop: Lenis membungkus area konten yang scroll sendiri (.tm-content).
 * Layar sempit: Lenis membungkus jendela seperti umumnya.
 * Nonaktif bila pengguna memilih mengurangi gerak.
 */
(function () {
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
