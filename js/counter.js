document.addEventListener("DOMContentLoaded", () => {
  gsap.registerPlugin(ScrollTrigger);

  const counters = document.querySelectorAll("[data-count]");

  counters.forEach((el) => {
    // Haal waardes op uit attributes
    const endValue = parseFloat(el.getAttribute("data-count"));
    const duration = parseFloat(el.getAttribute("data-count-duration")) || 2;
    const decimals = parseInt(el.getAttribute("data-count-decimals")) || 0;
    const prefix = el.getAttribute("data-count-prefix") || "";
    const suffix = el.getAttribute("data-count-suffix") || "";
    const startValue = parseFloat(el.getAttribute("data-count-start")) || 0;

    // Object om te animeren
    const counter = { value: startValue };

    // Zet startwaarde
    el.textContent = prefix + startValue.toFixed(decimals) + suffix;

    // GSAP animatie met ScrollTrigger
    gsap.to(counter, {
      value: endValue,
      duration: duration,
      ease: "power2.out",
      scrollTrigger: {
        trigger: el,
        start: "top 85%",
        toggleActions: "play none none none"
      },
      onUpdate: () => {
        el.textContent = prefix + counter.value.toFixed(decimals) + suffix;
      }
    });
  });
});