// ------------------------- Stacking Cards Parallax by Osmo -------------------------
// Used for the Liike homepage cases list (CMS: Projecten, max 3).
// Webflow structure:
//   Collection Item.cases_item[data-stacking-cards-item]
//     ... .cases_stories[data-stacking-cards-img]   (moves/rotates while the next card covers it)
//   .cases_tag-wrap[data-stacking-cards-tag]        (label above the list, moves with the first card)
// Requires GSAP + ScrollTrigger. Note: the parent of the list may not be display:flex.

function initStackingCardsParallax(){
  const cards = document.querySelectorAll("[data-stacking-cards-item]");
  
  if (cards.length < 2) return;

  cards.forEach((card, i) => {
    // Skip over the first section
    if (i === 0) return;
    
    // When current section is in view, target the PREVIOUS one
    const previousCard = cards[i - 1]
    if (!previousCard) return;
    
    // Find any element inside the previous card
    const previousCardImage = previousCard.querySelector("[data-stacking-cards-img]")
    
    let tl = gsap.timeline({
      defaults:{
        ease:"none",
        duration: 1
      },
      scrollTrigger: {
        trigger: card,
        start: "top bottom",
        end: "top top",
        scrub: true,
        invalidateOnRefresh: true
      }
    })
    
    tl.fromTo(previousCard,{ yPercent: 0 },{ yPercent: 50})
      .fromTo(previousCardImage,{ rotate: 0, yPercent:0 },{ rotate: -5, yPercent: -25 }, "<")

    // Liike addition: the label above the list ([data-stacking-cards-tag]) travels along with
    // the first card, so it stays attached while that card moves down.
    if (i === 1) {
      const tag = document.querySelector("[data-stacking-cards-tag]")
      if (tag) tl.fromTo(tag,{ y: 0 },{ y: () => previousCard.offsetHeight * 0.5 }, "<")
    }
  });
}

// Initialize Stacking Cards Parallax
function startStackingCards() {
  if (typeof window.gsap === "undefined" || typeof window.ScrollTrigger === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  gsap.registerPlugin(ScrollTrigger);
  initStackingCardsParallax();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startStackingCards);
} else {
  startStackingCards();
}
