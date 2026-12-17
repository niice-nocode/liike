// ------------------------- Falling chat (404) -------------------------
// Based on Osmo Supply "Falling 2D Objects (MatterJS)". The Osmo engine, walls, gravity, bounciness,
// drop delay and mouse/touch fixes are kept as delivered. One change, on request: Osmo renders
// sprite images on a <canvas>; here every falling object is a real Webflow component (Card / Chat)
// so text and avatar stay editable. Matter.js only does the physics and each frame the DOM element
// gets the body's position and rotation.
//
// Webflow structure:
//   section [data-falling-chat]                 (mouse/drag area)
//     div [data-falling-chat-world]             (absolute, fills the section: the physics box)
//       Card / Chat [data-falling-chat-item]    (as many as you like)
//
// Matter.js is only loaded on pages that have [data-falling-chat].

const MATTER_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/matter-js/0.19.0/matter.min.js';

function loadMatter() {
  if (window.Matter) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = MATTER_SRC;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

function initFallingChat(section) {
  const world = section.querySelector('[data-falling-chat-world]');
  if (!world) return;
  const items = [...world.querySelectorAll('[data-falling-chat-item]')];
  if (!items.length) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const itemRestitution = 0.75; // Bounciness (Osmo)
  const worldGravity = 2; // Gravity (Osmo)
  const dropDelay = 100; // Delay in milliseconds between objects (Osmo)

  // Modules
  const { Engine, Runner, Bodies, Body, Composite, Events, Mouse, MouseConstraint } = Matter;

  // Create an engine
  const engine = Engine.create();
  engine.world.gravity.y = worldGravity;

  // Generate a random number between min (inclusive) and max (exclusive)
  function getRandomNumber(min, max) {
    return Math.random() * (max - min) + min;
  }

  // Box around the world (Osmo walls, sized from the world element)
  let walls = [];
  let canvasWidth = 0;
  let canvasHeight = 0;
  function buildWalls() {
    if (walls.length) Composite.remove(engine.world, walls);
    canvasWidth = world.clientWidth + 2;
    canvasHeight = world.clientHeight + 2;
    const canvasWallDepth = canvasWidth / 4;

    const boxTop = Bodies.rectangle(canvasWidth / 2 + (canvasWallDepth * 2), canvasHeight +
      canvasWallDepth, canvasWidth + (canvasWallDepth * 4), (canvasWallDepth * 2), { isStatic: true });
    const boxLeft = Bodies.rectangle((canvasWallDepth * -1), canvasHeight / 2, (canvasWallDepth * 2),
      canvasHeight, { isStatic: true });
    const boxRight = Bodies.rectangle(canvasWidth + canvasWallDepth, canvasHeight / 2, (
      canvasWallDepth * 2), canvasHeight, { isStatic: true });
    const boxBottom = Bodies.rectangle(canvasWidth / 2 + (canvasWallDepth * 2), (canvasWallDepth * -1),
      canvasWidth + (canvasWallDepth * 4), (canvasWallDepth * 2), { isStatic: true });

    walls = [boxTop, boxLeft, boxRight, boxBottom];
    Composite.add(engine.world, walls);
  }
  buildWalls();

  // Create one body per chat message, measured from the element itself
  const bodies = [];
  const itemCreate = (el) => {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    const min = w / 2; // min value
    const max = Math.max(min + 1, canvasWidth - (w / 2)); // max value
    const body = Bodies.rectangle(getRandomNumber(min, max), h, w, h, {
      chamfer: { radius: Math.min(radius, h / 2) },
      restitution: itemRestitution,
      angle: getRandomNumber(-0.35, 0.35)
    });
    body.liikeEl = el;
    body.liikeW = w;
    body.liikeH = h;
    bodies.push(body);
    Composite.add(engine.world, body);
    sync(body);
    el.setAttribute('data-falling-chat-dropped', '');
  };

  // Copy the physics to the DOM
  function sync(body) {
    const { x, y } = body.position;
    body.liikeEl.style.transform =
      `translate3d(${x - body.liikeW / 2}px, ${y - body.liikeH / 2}px, 0) rotate(${body.angle}rad)`;
  }
  const syncAll = () => bodies.forEach(sync);

  if (reducedMotion) {
    // No falling: drop everything at once, settle the pile off-screen, show the result.
    items.forEach(itemCreate);
    for (let i = 0; i < 600; i++) Engine.update(engine, 1000 / 60);
    syncAll();
    return;
  }

  Events.on(engine, 'afterUpdate', syncAll);

  // Create runner
  const runner = Runner.create();

  // Run the engine
  Runner.run(runner, engine);

  // Custom Function:
  // To run the function X amount of times
  function repeatedFunction(count, maxCount) {
    if (count < maxCount) {
      itemCreate(items[count]);
      setTimeout(() => {
        repeatedFunction(count + 1, maxCount);
      }, dropDelay); // Delay in milliseconds
    }
  }
  repeatedFunction(0, items.length);

  // Create mouse (on the section, so a message can be dragged across the whole screen)
  const mouse = Mouse.create(section);
  const mouseConstraint = MouseConstraint.create(engine, {
    mouse: mouse,
    constraint: {
      stiffness: 0.2,
      render: {
        visible: false
      }
    }
  });

  Composite.add(engine.world, mouseConstraint);

  // Fix: Allow native page scroll
  mouseConstraint.mouse.element.removeEventListener("mousewheel", mouseConstraint.mouse.mousewheel);
  mouseConstraint.mouse.element.removeEventListener("DOMMouseScroll", mouseConstraint.mouse.mousewheel);

  // Fix: Scroll on touch devices
  mouseConstraint.mouse.element.removeEventListener('touchstart', mouseConstraint.mouse.mousedown);
  mouseConstraint.mouse.element.removeEventListener('touchmove', mouseConstraint.mouse.mousemove);
  mouseConstraint.mouse.element.removeEventListener('touchend', mouseConstraint.mouse.mouseup);

  mouseConstraint.mouse.element.addEventListener('touchstart', mouseConstraint.mouse.mousedown, { passive: true });
  mouseConstraint.mouse.element.addEventListener('touchmove', (e) => {
    if (mouseConstraint.body) {
      mouseConstraint.mouse.mousemove(e);
    }
  });
  mouseConstraint.mouse.element.addEventListener('touchend', (e) => {
    if (mouseConstraint.body) {
      mouseConstraint.mouse.mouseup(e);
    }
  });

  // Resize: rebuild the box and keep every message inside it
  let resizeTimer;
  let lastWidth = world.clientWidth;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (world.clientWidth === lastWidth && world.clientHeight + 2 === canvasHeight) return;
      lastWidth = world.clientWidth;
      buildWalls();
      bodies.forEach((body) => {
        const x = Math.min(Math.max(body.position.x, body.liikeW / 2), canvasWidth - body.liikeW / 2);
        const y = Math.min(body.position.y, canvasHeight - body.liikeH / 2);
        Body.setPosition(body, { x, y });
        Body.setVelocity(body, { x: 0, y: 0 });
      });
    }, 200);
  });
}

function initAllFallingChats() {
  const sections = [...document.querySelectorAll('[data-falling-chat]')]
    .filter((s) => !s.hasAttribute('data-falling-chat-initialized'));
  if (!sections.length) return;
  sections.forEach((s) => s.setAttribute('data-falling-chat-initialized', ''));
  // Wait for the fonts so every message is measured at its real width
  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.all([loadMatter(), fontsReady])
    .then(() => sections.forEach(initFallingChat))
    .catch(() => sections.forEach((s) => s.setAttribute('data-falling-chat-failed', '')));
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAllFallingChats);
} else {
  initAllFallingChats();
}
