// ------------------------- CTA Video -------------------------
// Liike: the small video under the CTA grows with scroll to (almost) full width (Figma 266x156 → 1418x787).
// Webflow structure (Section / CTA Video):
//   section[data-cta-video]
//     .cta-video_track[data-cta-video-track]        (tall scroll track, 200svh)
//       .cta-video_sticky                            (sticky 100svh, centers the video)
//         .cta-video_media[data-cta-video-media][data-media-init]  (size animated here)
//           video[data-media-video-src]              (Osmo Media Setup: loads + autoplays in view)
// While the sticky part is pinned, the scroll distance drives width/height (scrubbed).
// Radius stays constant because we animate the box, not a scale.

function initCtaVideo() {
  const sections = document.querySelectorAll('[data-cta-video]');
  if (!sections.length) return;
  if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ratio = 787 / 1418;

  sections.forEach((section) => {
    const track = section.querySelector('[data-cta-video-track]');
    const media = section.querySelector('[data-cta-video-media]');
    if (!track || !media) return;

    const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const isMobile = () => window.innerWidth < 768;
    // Desktop/tablet: landscape like Figma (1418x787). Mobile: grow to a portrait, near full-screen
    // frame instead (the screen is narrow, so landscape would barely grow and leave empty space).
    const endW = () => isMobile()
      ? window.innerWidth - rem() * 2.5
      : window.innerWidth - rem() * 5; // 2.5rem side margin, like the footer and Figma (1418 of 1500)
    const endH = () => isMobile()
      ? Math.min(endW() * (1440 / 1080), window.innerHeight - rem() * 6)
      : Math.min(endW() * ratio, window.innerHeight - rem() * 4);

    if (reduceMotion) {
      gsap.set(media, { width: endW(), height: endH() });
      return;
    }

    gsap.fromTo(media,
      { width: () => rem() * 16.625, height: () => rem() * 9.75 }, // Figma start size (matches .cta-video_media)
      {
        width: endW,
        height: endH,
        ease: 'none',
        scrollTrigger: {
          trigger: track,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          invalidateOnRefresh: true
        }
      }
    );
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCtaVideo);
} else {
  initCtaVideo();
}
