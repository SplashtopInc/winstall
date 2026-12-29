let discreteExitSupported;

function supportsDiscreteExit() {
  if (discreteExitSupported !== undefined) return discreteExitSupported;

  if (
    !CSS.supports("overlay", "auto") ||
    !CSS.supports("transition-behavior", "allow-discrete")
  ) {
    discreteExitSupported = false;
    return discreteExitSupported;
  }

  // Some browsers parse allow-discrete without transitioning `display`
  const probe = document.createElement("div");
  probe.style.cssText =
    "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = "none";
  discreteExitSupported = getComputedStyle(probe).display === "block";
  probe.remove();

  return discreteExitSupported;
}

// Closes a <dialog>, letting its CSS exit transition play. Styles must treat
// `[data-closing]` as the closed state for browsers without discrete exits.
export function closeDialogWithExit(dialog) {
  if (supportsDiscreteExit()) {
    dialog.close();
    return;
  }

  dialog.setAttribute("data-closing", "");
  const finish = () => {
    // Reopened in the meantime
    if (!dialog.hasAttribute("data-closing")) return;
    dialog.removeAttribute("data-closing");
    dialog.close();
  };

  const animations = dialog.getAnimations();
  if (!animations.length) {
    finish();
    return;
  }

  Promise.allSettled(animations.map((animation) => animation.finished)).then(
    finish
  );
}
