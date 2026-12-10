(function () {
  const DRD = window.DRD;
  DRD.indexAttrs();
  DRD.indexFormulas();
  DRD.paintImages();
  DRD.restore();
  DRD.recompute();
  DRD.bindActions();
  DRD.bindPersist();
  window.addEventListener("pagehide", function () {
    document.dispatchEvent(new Event("change"));
  });
})();
