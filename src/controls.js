/* Keyboard and touch use the same one-shot actions and movement vector. */
(() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const joystick = byId("stick");
  const cap = byId("stick-cap");
  const crouchButton = document.querySelector('[data-action="crouch"]');
  const dialog = byId("dialog");
  const held = new Set();
  const queued = new Set();
  const activeButtons = new Map();
  const moves = new Set([
    "ArrowUp",
    "KeyW",
    "ArrowDown",
    "KeyS",
    "ArrowLeft",
    "KeyA",
    "ArrowRight",
    "KeyD",
    "ShiftLeft",
    "ShiftRight",
  ]);
  const bindings = {
    KeyE: "interact",
    Space: "dodge",
    KeyQ: "lure",
    KeyC: "crouch",
    Escape: "pause",
    KeyM: "sound",
  };
  let crouched = false;
  let stickPointer = null;
  let stickX = 0,
    stickY = 0,
    stickRun = false;

  function trigger(action) {
    if (action === "crouch") {
      crouched = !crouched;
      crouchButton.setAttribute("aria-pressed", String(crouched));
    } else {
      queued.add(action);
    }
  }

  function releaseStick() {
    const pointer = stickPointer;
    stickPointer = null;
    stickX = 0;
    stickY = 0;
    stickRun = false;
    cap.style.transform = "";
    joystick.classList.remove("moving", "sprinting");
    if (pointer !== null && joystick.hasPointerCapture(pointer))
      joystick.releasePointerCapture(pointer);
  }

  function sampleStick(event) {
    const bounds = joystick.getBoundingClientRect();
    const dx = event.clientX - bounds.left - bounds.width / 2;
    const dy = event.clientY - bounds.top - bounds.height / 2;
    const length = Math.hypot(dx, dy);
    const radius = Math.max(1, bounds.width * 0.44);
    const strength = Math.min(1, length / radius);
    const speed = Math.max(0, (strength - 0.13) / 0.87);
    const ux = length ? dx / length : 0;
    const uy = length ? dy / length : 0;
    stickX = ux * speed;
    stickY = uy * speed;
    stickRun = strength >= 0.83;
    const capTravel = strength * bounds.width * 0.25;
    cap.style.transform =
      "translate(calc(-50% + " +
      (ux * capTravel).toFixed(2) +
      "px),calc(-50% + " +
      (uy * capTravel).toFixed(2) +
      "px))";
    joystick.classList.add("moving");
    joystick.classList.toggle("sprinting", stickRun && !crouched);
  }

  joystick.addEventListener("pointerdown", (event) => {
    if (stickPointer !== null || event.button !== 0 || dialog.open) return;
    event.preventDefault();
    stickPointer = event.pointerId;
    joystick.setPointerCapture(stickPointer);
    sampleStick(event);
  });
  joystick.addEventListener("pointermove", (event) => {
    if (event.pointerId === stickPointer) sampleStick(event);
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    joystick.addEventListener(name, (event) => {
      if (event.pointerId === stickPointer) releaseStick();
    });
  }

  document.querySelectorAll("[data-action]").forEach((button) => {
    const action = button.dataset.action;
    button.addEventListener("pointerdown", (event) => {
      if (
        event.button !== 0 ||
        dialog.open ||
        activeButtons.has(event.pointerId)
      )
        return;
      event.preventDefault();
      activeButtons.set(event.pointerId, button);
      button.setPointerCapture(event.pointerId);
      button.classList.add("pressed");
      trigger(action);
    });
    function release(event) {
      if (activeButtons.get(event.pointerId) !== button) return;
      activeButtons.delete(event.pointerId);
      if (![...activeButtons.values()].includes(button))
        button.classList.remove("pressed");
    }
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
      button.addEventListener(name, release);
    }
    // Keyboard and assistive technologies issue a click without a pointer press.
    button.addEventListener("click", (event) => {
      if (!event.detail && !dialog.open) trigger(action);
    });
  });

  function read() {
    let x = stickX,
      y = stickY;
    if (held.has("KeyA") || held.has("ArrowLeft")) x--;
    if (held.has("KeyD") || held.has("ArrowRight")) x++;
    if (held.has("KeyW") || held.has("ArrowUp")) y--;
    if (held.has("KeyS") || held.has("ArrowDown")) y++;
    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    return {
      x,
      y,
      crouch: crouched,
      run:
        !crouched &&
        (stickRun || held.has("ShiftLeft") || held.has("ShiftRight")),
    };
  }

  function reset() {
    held.clear();
    queued.clear();
    releaseStick();
    for (const [pointer, button] of activeButtons) {
      button.classList.remove("pressed");
      if (button.hasPointerCapture(pointer))
        button.releasePointerCapture(pointer);
    }
    activeButtons.clear();
    crouched = false;
    crouchButton.setAttribute("aria-pressed", "false");
  }

  const fullButton = byId("fullscreen");
  const dialogFullButton = byId("dialog-fullscreen");
  const root = document.documentElement;
  let immersive = false;
  let changingScreen = false;
  function nativeFull() {
    return document.fullscreenElement || document.webkitFullscreenElement;
  }
  function updateScreen() {
    if (nativeFull()) immersive = false;
    const full = Boolean(nativeFull() || immersive);
    root.classList.toggle("immersive", immersive);
    root.classList.toggle("native-fullscreen", Boolean(nativeFull()));
    const text = full ? "退出全屏" : "全屏";
    fullButton.querySelector("span").textContent = text;
    dialogFullButton.textContent = text;
    const hint = immersive
      ? "沉浸模式，浏览器保留地址栏。点按退出。"
      : text + " F";
    for (const button of [fullButton, dialogFullButton]) {
      button.title = hint;
      button.setAttribute("aria-label", text);
      button.setAttribute("aria-pressed", String(full));
    }
    byId("display-mode").hidden = !immersive;
    byId("display-mode").title = hint;
  }

  async function toggleScreen() {
    if (changingScreen) return;
    changingScreen = true;
    try {
      if (nativeFull()) {
        const exit =
          document.exitFullscreen ||
          document.webkitExitFullscreen ||
          document.webkitCancelFullScreen;
        if (exit) await exit.call(document);
      } else if (immersive) {
        immersive = false;
      } else {
        const request =
          root.requestFullscreen ||
          root.webkitRequestFullscreen ||
          root.webkitRequestFullScreen;
        if (request) {
          try {
            const result = request.call(root);
            if (result && typeof result.then === "function") await result;
            else if (!nativeFull())
              await new Promise((resolve) => setTimeout(resolve, 230));
          } catch {
            /* The viewport layout also works under embedding and iOS restrictions. */
          }
        }
        immersive = !nativeFull();
      }
    } finally {
      changingScreen = false;
      updateScreen();
    }
  }
  for (const event of ["fullscreenchange", "webkitfullscreenchange"])
    document.addEventListener(event, updateScreen);
  for (const button of [fullButton, dialogFullButton]) {
    button.addEventListener("click", (event) => {
      if (event.detail && !dialog.open) button.blur();
      toggleScreen();
    });
  }
  updateScreen();

  window.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing)
      return;
    const code = event.code;
    if (code === "KeyF") {
      event.preventDefault();
      if (!event.repeat) toggleScreen();
      return;
    }
    if (
      event.target.matches?.("input, textarea, [contenteditable=true]") &&
      code !== "Escape"
    )
      return;
    if (dialog.open && !["Escape", "KeyM"].includes(code)) return;
    // Space on a focused UI button retains the native activation gesture.
    if (code === "Space" && event.target.closest?.("button")) return;
    if (moves.has(code)) {
      event.preventDefault();
      held.add(code);
      return;
    }
    const action = bindings[code];
    if (action) {
      event.preventDefault();
      if (!event.repeat) trigger(action);
    }
  });
  window.addEventListener("keyup", (event) => held.delete(event.code));
  window.addEventListener("blur", reset);
  window.addEventListener("pagehide", reset);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) reset();
  });
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    trigger("pause");
  });
  for (const id of ["sound", "pause"]) {
    byId(id).addEventListener("click", (event) => {
      if (event.detail) event.currentTarget.blur();
      trigger(id);
    });
  }
  window.Controls = { read, take: (action) => queued.delete(action), reset };
})();
