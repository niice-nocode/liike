gsap.registerPlugin(Draggable)

function initDraggableStickers() {
  const wrapper = document.querySelector('[data-sticker="wrap"]');
  const stickers = document.querySelectorAll('[data-sticker="item"]');
  if (!wrapper || !stickers.length) return;
  
  stickers.forEach(sticker => {
    Draggable.create(sticker, {
      bounds: wrapper, // you could change this to the full window for example
      dragResistance: 0.1, // number between 0-1, the higher this is, the harder the sticker resists
      onPress() {
        // Scale and rotate the sticker slightly as soon as user 'grabs' it
        gsap.to(this.target, {
          scale: 1.2,
          rotation: gsap.utils.random(-30, 30),
          filter: "drop-shadow(0px 10px 8px rgba(0,0,0,0.3))",
          duration: 0.1
        });
      },
      onRelease() {
        // Once user lets go, remove styling changes
        gsap.to(this.target, {
          scale: 1,
          rotation: 0,
          ease: "back.out(3)",
          filter: "drop-shadow(0px 0px 0px rgba(0,0,0,0))",
          duration: 0.2
        });
      }
    });
  });
  
}

// Initialize Draggable Stickers
document.addEventListener("DOMContentLoaded", () => {
  initDraggableStickers();
});
