const start = 32;
const end = 46;
const pixelsPerPercent = 100;

let canvas = document.querySelector("#scene");
const still = document.querySelector("#still");
const title = document.querySelector("#title");
const progressOutput = document.querySelector("#progress");
const rail = document.querySelector("#rail");
const cue = document.querySelector("#scroll-cue");
const cueLabel = cue.querySelector("span");
const retry = document.querySelector("#retry");
const status = document.querySelector("#status");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let scene;
let frame;
let attempt = 0;
let moduleFailed = false;
let contextLost = false;

function readProgress() {
  return Math.min(end, Math.max(start, start + window.scrollY / pixelsPerPercent));
}

function goTo(progress) {
  window.scrollTo({ top: (progress - start) * pixelsPerPercent, behavior: "instant" });
  update();
}

function showStill() {
  canvas.hidden = true;
  still.hidden = false;
}

function stopScene() {
  attempt++;
  scene?.dispose();
  scene = undefined;
  showStill();
}

function showFailure() {
  stopScene();
  retry.hidden = false;
  status.textContent = "The 3D entrance is unavailable. The still and navigation are available.";
}

function update() {
  const progress = readProgress();
  document.documentElement.style.setProperty("--progress", progress);
  document.documentElement.classList.toggle("at-end", progress === end);
  title.hidden = progress >= 36;
  progressOutput.value = `${Math.floor(progress)}%`;
  rail.value = progress;
  cueLabel.textContent = progress === end ? "Return to start" : "Scroll to enter";

  try {
    scene?.render(progress);
  } catch {
    showFailure();
  }
}

function scheduleUpdate() {
  if (frame !== undefined) return;
  frame = requestAnimationFrame(() => {
    frame = undefined;
    update();
  });
}

async function startScene() {
  stopScene();
  if (document.activeElement === retry) cue.focus({ preventScroll: true });
  retry.hidden = true;
  if (reducedMotion.matches) {
    status.textContent = "Still view enabled by your reduced motion preference.";
    return;
  }

  if (contextLost) {
    // A replacement canvas can recover even when the browser never restores the old context.
    const replacement = canvas.cloneNode();
    canvas.removeEventListener("webglcontextlost", onContextLost);
    canvas.replaceWith(replacement);
    canvas = replacement;
    canvas.addEventListener("webglcontextlost", onContextLost);
    contextLost = false;
  }

  status.textContent = "Loading the 3D entrance.";
  const currentAttempt = attempt;
  try {
    let createScene;
    try {
      ({ createScene } = await import("./scene.js"));
    } catch (error) {
      moduleFailed = true;
      throw error;
    }
    if (currentAttempt !== attempt) return;
    canvas.hidden = false;
    scene = createScene(canvas);
    scene.render(readProgress());
    still.hidden = true;
    status.textContent = "The 3D entrance is available.";
  } catch {
    if (currentAttempt === attempt) showFailure();
  }
}

addEventListener("scroll", scheduleUpdate, { passive: true });
addEventListener("resize", scheduleUpdate);
rail.addEventListener("input", () => goTo(rail.valueAsNumber));
cue.addEventListener("click", () => {
  const progress = readProgress();
  goTo([36, 40, 44, end].find((stop) => stop > progress) ?? start);
});

function onContextLost(event) {
  event.preventDefault();
  contextLost = true;
  if (!reducedMotion.matches) showFailure();
}

canvas.addEventListener("webglcontextlost", onContextLost);
reducedMotion.addEventListener("change", startScene);
retry.addEventListener("click", () => {
  if (moduleFailed) {
    // A failed module import is cached for the lifetime of the document.
    location.reload();
    return;
  }
  startScene();
});

for (const link of document.querySelectorAll('a[href="#project"], a[href="#visit"]')) {
  link.addEventListener("click", () => {
    document.querySelector(link.hash)?.focus({ preventScroll: true });
  });
}

update();
startScene();
