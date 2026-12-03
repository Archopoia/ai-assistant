/**
 * Shared UX helpers for Maison de Pingon.
 * Tablists (arrow keys), skip-target focus, light interaction polish.
 */
(function () {
  "use strict";

  function enhanceTablist(root) {
    if (!root) return;
    var tabs = Array.prototype.slice.call(
      root.querySelectorAll('[role="tab"][data-tab]')
    );
    if (!tabs.length) return;

    tabs.forEach(function (tab, index) {
      tab.addEventListener("keydown", function (event) {
        var key = event.key;
        if (key !== "ArrowRight" && key !== "ArrowLeft" && key !== "Home" && key !== "End") {
          return;
        }
        event.preventDefault();
        var next = index;
        if (key === "ArrowRight") next = (index + 1) % tabs.length;
        if (key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
        if (key === "Home") next = 0;
        if (key === "End") next = tabs.length - 1;
        tabs[next].focus();
        tabs[next].click();
      });
    });
  }

  document.querySelectorAll('[role="tablist"]').forEach(enhanceTablist);

  var main = document.getElementById("contenu");
  var skip = document.querySelector(".skip-link");
  if (skip && main) {
    skip.addEventListener("click", function () {
      main.setAttribute("tabindex", "-1");
      main.focus({ preventScroll: false });
    });
    main.addEventListener("blur", function () {
      if (main.getAttribute("tabindex") === "-1") main.removeAttribute("tabindex");
    });
  }

  document.documentElement.classList.add("js");
})();
