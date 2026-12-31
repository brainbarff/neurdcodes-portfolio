let supportsDisplayTransition: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit(): boolean {
  return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
}

function isPointerOutsideDialog(e: PointerEvent, dialog: HTMLDialogElement): boolean {
  const r = dialog.getBoundingClientRect();
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
}

async function closeDialogAnimated(dialog: HTMLDialogElement): Promise<void> {
  if (!dialog.open) return;

  if (!supportsTopLayerExit()) {
    if (dialog.hasAttribute('data-closing')) return;
    dialog.setAttribute('data-closing', '');
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((resolve) => window.setTimeout(resolve, 400)),
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }

  dialog.close();
}

function initProjectModals(): void {
  const triggers = document.querySelectorAll<HTMLButtonElement>('[data-open-modal]');
  const dialogs = document.querySelectorAll<HTMLDialogElement>('dialog[data-project-modal]');

  triggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.openModal;
      if (!id) return;
      const dialog = document.getElementById(id) as HTMLDialogElement | null;
      if (!dialog) return;
      dialog.removeAttribute('data-closing');
      dialog.showModal();
    });
  });

  const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;

  dialogs.forEach((dialog) => {
    const closeBtn = dialog.querySelector<HTMLButtonElement>('[data-close-modal]');
    closeBtn?.addEventListener('click', () => {
      void closeDialogAnimated(dialog);
    });

    // Route Esc cancel through animated exit helper on browsers without overlay/discrete display transition
    dialog.addEventListener('cancel', (event) => {
      if (!supportsTopLayerExit()) {
        event.preventDefault();
        void closeDialogAnimated(dialog);
      }
    });

    // Safe light-dismiss fallback when closedby="any" is unsupported (requires press + release outside box)
    if (!supportsClosedBy) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isPointerOutsideDialog(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isPointerOutsideDialog(e, dialog)) {
          void closeDialogAnimated(dialog);
        }
        pressedOutside = false;
      });
    }
  });
}

initProjectModals();
