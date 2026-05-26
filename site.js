(function () {
  const topButton = document.querySelector(".scroll-top");

  function syncScrollButton() {
    if (!topButton) return;
    topButton.classList.toggle("show", window.scrollY > 420);
  }

  if (topButton) {
    topButton.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  document.querySelectorAll(".topnav a").forEach((link) => {
    const href = link.getAttribute("href");
    if (!href) return;
    const current = window.location.pathname.split("/").pop() || "index.html";
    if (href === current || (href === "page1.html" && /^page[1-8]\.html$/.test(current)) || (href === "page9.html" && /^(page9|practice[1-5])\.html$/.test(current))) {
      link.classList.add("active");
    }
  });

  window.addEventListener("scroll", syncScrollButton, { passive: true });
  syncScrollButton();
})();
