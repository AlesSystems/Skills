const pixelsPerPercent = 100;

let canvas = document.querySelector("#scene");
const still = document.querySelector("#still");
const portrait = still.parentElement.querySelector("source");
const stillDescription = document.querySelector("#still-description");
stillDescription.textContent = still.alt;
const title = document.querySelector("#title");
const progressOutput = document.querySelector("#progress");
const rail = document.querySelector("#rail");
const start = Number(rail.min);
const end = Number(rail.max);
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
let sceneFailed = false;
let stillFailed = still.complete && !still.naturalWidth;
let stillRetry = 0;

function readProgress() {
  return Math.min(end, Math.max(start, start + window.scrollY / pixelsPerPercent));
}

function goTo(progress) {
  window.scrollTo({ top: (progress - start) * pixelsPerPercent, behavior: "instant" });
  update();
}

function syncFallback() {
  const needsStill = !scene;
  canvas.hidden = needsStill;
  still.hidden = !needsStill || stillFailed;
  stillDescription.hidden = !needsStill || !stillFailed;
  const canRetry = needsStill && (sceneFailed || stillFailed);
  if (!canRetry && document.activeElement === retry) cue.focus({ preventScroll: true });
  retry.hidden = !canRetry;
  retry.textContent = sceneFailed ? "Retry 3D" : "Retry still";
}

function retryStill() {
  // Update both picture candidates so a retry uses the current layout.
  stillRetry++;
  for (const [element, attribute] of [[portrait, "srcset"], [still, "src"]]) {
    const url = new URL(element.getAttribute(attribute), document.baseURI);
    url.searchParams.set("retry", stillRetry);
    element.setAttribute(attribute, url.href);
  }
}

function stopScene() {
  attempt++;
  scene?.dispose();
  scene = undefined;
  syncFallback();
}

function showFailure() {
  sceneFailed = true;
  stopScene();
  status.textContent = stillFailed
    ? "The 3D entrance and still image are unavailable."
    : "The 3D entrance is unavailable. The still and navigation are available.";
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
  sceneFailed = false;
  stopScene();
  if (reducedMotion.matches) {
    status.textContent = stillFailed
      ? "The still image is unavailable."
      : "Still view enabled by your reduced motion preference.";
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
    syncFallback();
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
still.addEventListener("load", () => {
  stillFailed = false;
  syncFallback();
  if (!scene && (sceneFailed || reducedMotion.matches)) status.textContent = "The still image is available.";
});
still.addEventListener("error", () => {
  stillFailed = true;
  syncFallback();
  if (!scene) status.textContent = "The still image is unavailable.";
});
retry.addEventListener("click", () => {
  if (sceneFailed && moduleFailed) {
    // A failed module import is cached for the lifetime of the document.
    location.reload();
    return;
  }
  if (stillFailed) retryStill();
  if (sceneFailed) startScene();
});

for (const link of document.querySelectorAll('a[href="#project"], a[href="#visit"]')) {
  link.addEventListener("click", () => {
    document.querySelector(link.hash)?.focus({ preventScroll: true });
  });
}

update();
startScene();
