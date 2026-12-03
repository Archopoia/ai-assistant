/**
 * Shared UX helpers for Maison de Pingon.
 * Tablists (arrow keys), skip-target focus, latest-changes toast on refresh.
 */
(function () {
  "use strict";

  var CHANGES_KEY = "pingon-latest-changes-dismissed";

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

  function changesDataUrl() {
    var scripts = document.getElementsByTagName("script");
    for (var i = 0; i < scripts.length; i++) {
      var src = scripts[i].src || "";
      if (/assets\/site-ux\.js(?:\?|$)/.test(src)) {
        return src.replace(/assets\/site-ux\.js(?:\?.*)?$/, "data/latest-changes.json");
      }
    }
    return "data/latest-changes.json";
  }

  function formatWhen(iso) {
    if (!iso) return "";
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return "";
      return new Intl.DateTimeFormat("fr-FR", {
        timeZone: "Europe/Paris",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
      }).format(d);
    } catch (e) {
      return "";
    }
  }

  function dismissChange(id) {
    try {
      localStorage.setItem(CHANGES_KEY, id);
    } catch (e) { /* private mode */ }
  }

  function isDismissed(id) {
    try {
      return localStorage.getItem(CHANGES_KEY) === id;
    } catch (e) {
      return false;
    }
  }

  function showLatestChangesToast(data) {
    if (!data || !data.id || !data.summary) return;
    if (isDismissed(data.id)) return;
    if (document.getElementById("latest-changes-toast")) return;

    var toast = document.createElement("aside");
    toast.id = "latest-changes-toast";
    toast.className = "latest-changes-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    toast.setAttribute("aria-label", "Dernières mises à jour");

    var when = formatWhen(data.at);
    var href = data.href || "recherche.html#log";
    var hrefLabel = data.hrefLabel || "Voir l’Archive";
    var title = data.title || "Dernières recherches";

    toast.innerHTML =
      '<div class="latest-changes-toast__head">' +
        '<p class="latest-changes-toast__kicker">' + title + (when ? " · " + when : "") + "</p>" +
        '<button type="button" class="latest-changes-toast__close" aria-label="Fermer">×</button>' +
      "</div>" +
      '<p class="latest-changes-toast__summary"></p>' +
      '<a class="latest-changes-toast__link" href=""></a>';

    toast.querySelector(".latest-changes-toast__summary").textContent = data.summary;
    var link = toast.querySelector(".latest-changes-toast__link");
    link.href = href;
    link.textContent = hrefLabel;

    function close() {
      dismissChange(data.id);
      toast.classList.add("is-leaving");
      window.setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 220);
    }

    toast.querySelector(".latest-changes-toast__close").addEventListener("click", close);
    link.addEventListener("click", function () {
      dismissChange(data.id);
    });
    document.body.appendChild(toast);
    requestAnimationFrame(function () {
      toast.classList.add("is-visible");
    });
  }

  function loadLatestChanges() {
    // Only on full page load / refresh — not injected mid-session.
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fetchAndShow);
    } else {
      fetchAndShow();
    }

    function fetchAndShow() {
      fetch(changesDataUrl(), { cache: "no-cache" })
        .then(function (res) {
          if (!res.ok) throw new Error("latest-changes " + res.status);
          return res.json();
        })
        .then(showLatestChangesToast)
        .catch(function () { /* silent: toast is optional */ });
    }
  }

  loadLatestChanges();
  document.documentElement.classList.add("js");
})();
