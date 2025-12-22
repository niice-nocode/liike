// Payment switch
document.addEventListener("DOMContentLoaded", () => {
  const selector = document.querySelector(".pricing-selector");
  const indicator = document.querySelector(".pricing-selector_indicator");
  const tags = document.querySelectorAll(".pricing-tag");
  const prices = document.querySelectorAll("[data-price-monthly]");
  const periods = document.querySelectorAll("[data-period-monthly]");

  let currentPeriod = "monthly";

  function updatePricing(period) {
    currentPeriod = period;

    // Update active states on tags
    tags.forEach((tag) => {
      const isActive = tag.dataset.period === period;
      tag.classList.toggle("is--active", isActive);
    });

    // Animate indicator to active tag
    const activeTag = document.querySelector(`[data-period="${period}"]`);
    if (activeTag && indicator) {
      gsap.to(indicator, {
        x: activeTag.offsetLeft,
        width: activeTag.offsetWidth,
        duration: 0.3,
        ease: "power2.out",
      });
    }

    // Update prices with fade animation
    prices.forEach((price) => {
      gsap.to(price, {
        opacity: 0,
        y: -5,
        duration: 0.15,
        ease: "power2.in",
        onComplete: () => {
          price.textContent = price.dataset[`price${capitalize(period)}`];
          gsap.to(price, {
            opacity: 1,
            y: 0,
            duration: 0.15,
            ease: "power2.out",
          });
        },
      });
    });

    // Update period labels with fade animation
    periods.forEach((periodEl) => {
      gsap.to(periodEl, {
        opacity: 0,
        y: -5,
        duration: 0.15,
        ease: "power2.in",
        onComplete: () => {
          periodEl.textContent = periodEl.dataset[`period${capitalize(period)}`];
          gsap.to(periodEl, {
            opacity: 1,
            y: 0,
            duration: 0.15,
            ease: "power2.out",
          });
        },
      });
    });
  }

  // Set initial indicator position
  function initIndicator() {
    const activeTag = document.querySelector(`[data-period="${currentPeriod}"]`);
    if (activeTag && indicator) {
      gsap.set(indicator, {
        x: activeTag.offsetLeft,
        width: activeTag.offsetWidth,
      });
    }
  }

  // Click handlers
  tags.forEach((tag) => {
    tag.addEventListener("click", (e) => {
      e.preventDefault();
      const period = tag.dataset.period;
      if (period !== currentPeriod) {
        updatePricing(period);
      }
    });
  });

  // Initialize
  initIndicator();

  // Recalculate on resize
  window.addEventListener("resize", initIndicator);
});