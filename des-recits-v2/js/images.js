/* Chrome gives content:url() no box. Roll20 sized the sheet against that box. */
(function () {
  const DRD = (window.DRD = window.DRD || {});
  const imageBox = {
    "laIOsZ4.png": [338, 426],
    "72roKsP.png": [994, 239],
    "iFsY6fR.png": [1004, 247],
    "1wVColb.png": [837, 306],
    "xmKIycp.png": [131, 51],
    "7fqpCJo.jpg": [843, 466],
    "XjYB1BV.jpg": [594, 523],
    "ZBH0Pml.jpg": [1481, 593],
    "OMjobYy.jpg": [1483, 434],
    "B6GxWYV.jpg": [1483, 346],
    "GPhZwQx.png": [150, 150],
    "A9wwcxm.png": [150, 150],
    "KnmdinA.png": [150, 150],
    "Be9Hhf7.png": [150, 150],
    "zqtIeNC.png": [150, 150],
    "3GxusAx.png": [150, 150],
    "McgpXkT.png": [150, 150],
    "VfRyHmi.png": [150, 150],
    "MxvvTWw.png": [607, 607],
  };

  DRD.paintImages = function () {
    document.querySelectorAll("*").forEach((el) => {
      const declared = el.getAttribute("style") || "";
      let url = null;
      const inline = declared.match(/content:\s*url\(\s*['"]?([^"')]+)['"]?\s*\)/i);
      if (inline) url = inline[1];
      else {
        const computed = getComputedStyle(el).content || "";
        const m = computed.match(/^url\(["']?([^"')]+)["']?\)$/);
        if (m) url = m[1];
      }
      if (!url) return;
      const file = url.split("/").pop();
      if (!imageBox[file]) return;
      const cs = getComputedStyle(el);
      const unsized = cs.width === "auto" || cs.width === "0px";
      if (unsized) {
        const box = imageBox[file];
        el.style.width = box[0] + "px";
        el.style.height = box[1] + "px";
        if (cs.display === "inline") el.style.display = "inline-block";
      }
      el.style.content = "none";
      el.style.backgroundImage = 'url("img/' + file + '")';
      el.style.backgroundRepeat = "no-repeat";
      el.style.backgroundSize = "100% 100%";
      el.style.backgroundPosition = "center";
    });
  };
})();
