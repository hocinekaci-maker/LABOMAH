(() => {
  const switches = document.querySelectorAll("[data-space-switch]");

  switches.forEach((select) => {
    const currentSpace = select.getAttribute("data-current-space");
    if (currentSpace) {
      const option = Array.from(select.options).find((item) => item.value === currentSpace);
      if (option) {
        select.value = currentSpace;
      }
    }

    select.addEventListener("change", (event) => {
      const target = String(event.target.value || "").trim();
      if (!target) return;
      if (target === window.location.pathname) return;
      window.location.href = target;
    });
  });
})();
