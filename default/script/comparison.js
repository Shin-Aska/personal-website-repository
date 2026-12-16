function initComparisons() {
  document.querySelectorAll(".img-comp-container").forEach(container => {
    if (container.querySelector(".img-comp-slider")) return;

    const slider = document.createElement("div");
    slider.className = "img-comp-slider";
    slider.tabIndex = 0;
    slider.setAttribute("role", "slider");
    slider.setAttribute("aria-label", "Percentage of the left image shown");
    container.appendChild(slider);

    let position;
    function setPosition(percent) {
      position = Math.max(0, Math.min(100, percent));
      container.style.setProperty("--split", position + "%");
      slider.setAttribute("aria-valuenow", Math.round(position));
    }
    setPosition(50);

    slider.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      event.preventDefault(); // Keep the browser from dragging the image beneath the handle.
      slider.focus({ preventScroll: true });
      slider.setPointerCapture(event.pointerId);
    });

    slider.addEventListener("pointermove", event => {
      if (!event.isPrimary || !slider.hasPointerCapture(event.pointerId)) return;
      const bounds = container.getBoundingClientRect();
      setPosition((event.clientX - bounds.left) / bounds.width * 100);
    });

    slider.addEventListener("keydown", event => {
      switch (event.key) {
        case "ArrowLeft":
        case "ArrowDown": setPosition(position - 1); break;
        case "ArrowRight":
        case "ArrowUp": setPosition(position + 1); break;
        case "Home": setPosition(0); break;
        case "End": setPosition(100); break;
        default: return;
      }
      event.preventDefault();
    });
  });
}
