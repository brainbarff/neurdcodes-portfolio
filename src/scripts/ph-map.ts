function initPhilippinesStory(): void {
  const story = document.querySelector<HTMLElement>('[data-ph-story]');
  if (!story) return;

  const words = Array.from(story.querySelectorAll<HTMLElement>('.ph-word'));
  const symbols = Array.from(story.querySelectorAll<SVGGElement>('.ph-symbol'));
  const card = story.querySelector<HTMLElement>('[data-symbol-card]');
  const cardBadge = card?.querySelector<HTMLElement>('[data-card-badge]');
  const cardName = card?.querySelector<HTMLElement>('[data-card-name]');
  const cardOriginLabel = card?.querySelector<HTMLElement>('[data-card-origin-label]');
  const cardOrigin = card?.querySelector<HTMLElement>('[data-card-origin]');
  const cardRepresents = card?.querySelector<HTMLElement>('[data-card-represents]');
  const cardTrivia = card?.querySelector<HTMLElement>('[data-card-trivia]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Interactive hover, focus, and click-to-pin info cards for national symbols & regions
  if (card && symbols.length > 0) {
    let pinnedSymbol: SVGGElement | null = null;

    function showCard(el: SVGGElement): void {
      if (cardBadge) cardBadge.textContent = el.dataset.symbolBadge ?? '';
      if (cardName) cardName.textContent = el.dataset.symbolName ?? '';
      if (cardOriginLabel) cardOriginLabel.textContent = el.dataset.symbolOriginLabel ?? 'Origin:';
      if (cardOrigin) cardOrigin.textContent = el.dataset.symbolOrigin ?? '';
      if (cardRepresents) cardRepresents.textContent = el.dataset.symbolRepresents ?? '';
      if (cardTrivia) cardTrivia.textContent = el.dataset.symbolTrivia ?? '';
      card!.hidden = false;
    }

    function setPinned(el: SVGGElement | null): void {
      if (pinnedSymbol) pinnedSymbol.classList.remove('is-pinned');
      pinnedSymbol = el;
      if (pinnedSymbol) {
        pinnedSymbol.classList.add('is-pinned');
        showCard(pinnedSymbol);
      } else {
        card!.hidden = true;
      }
    }

    symbols.forEach((sym) => {
      sym.addEventListener('pointerenter', () => showCard(sym));
      sym.addEventListener('pointerleave', () => {
        if (pinnedSymbol) {
          showCard(pinnedSymbol);
        } else {
          card!.hidden = true;
        }
      });
      sym.addEventListener('focus', () => showCard(sym));
      sym.addEventListener('blur', () => {
        if (pinnedSymbol) {
          showCard(pinnedSymbol);
        } else {
          card!.hidden = true;
        }
      });
      sym.addEventListener('click', (e) => {
        e.stopPropagation();
        setPinned(pinnedSymbol === sym ? null : sym);
      });
      sym.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setPinned(pinnedSymbol === sym ? null : sym);
        }
      });
    });

    document.addEventListener('click', (e) => {
      if (!pinnedSymbol) return;
      const target = e.target as Node | null;
      if (target && !card.contains(target)) {
        setPinned(null);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && pinnedSymbol) {
        setPinned(null);
      }
    });
  }

  if (reducedMotion) {
    story.style.setProperty('--ph-zoom', '1.08');
    story.style.setProperty('--ph-pan-x', '0px');
    story.style.setProperty('--ph-copy-opacity', '1');
    words.forEach((w) => (w.style.opacity = '1'));
    return;
  }

  let targetP = 0;
  let currentP = 0;
  let rafId: number | null = null;

  function computeTarget(): number {
    const rect = story!.getBoundingClientRect();
    const scrollable = Math.max(1, story!.offsetHeight - window.innerHeight);
    return Math.max(0, Math.min(1, -rect.top / scrollable));
  }

  function render(p: number): void {
    const zoom = 0.96 + p * 0.36;
    const panX = p * -28;
    const copyOpacity = Math.min(1, 0.3 + p * 2.5);

    story!.style.setProperty('--ph-zoom', zoom.toFixed(4));
    story!.style.setProperty('--ph-pan-x', `${panX.toFixed(2)}px`);
    story!.style.setProperty('--ph-copy-opacity', copyOpacity.toFixed(3));

    const total = words.length;
    if (total > 0) {
      const revealProgress = Math.max(0, Math.min(1, (p - 0.05) / 0.8));
      const litFloat = revealProgress * total;
      for (let i = 0; i < total; i++) {
        const diff = litFloat - i;
        const alpha = diff >= 1 ? 1 : diff <= 0 ? 0.16 : 0.16 + diff * 0.84;
        words[i]!.style.opacity = alpha.toFixed(3);
      }
    }
  }

  function animate(): void {
    const delta = targetP - currentP;
    currentP += delta * 0.11;

    if (Math.abs(delta) < 0.0004) {
      currentP = targetP;
      render(currentP);
      rafId = null;
      return;
    }

    render(currentP);
    rafId = requestAnimationFrame(animate);
  }

  function onScroll(): void {
    targetP = computeTarget();
    if (rafId === null) {
      rafId = requestAnimationFrame(animate);
    }
  }

  targetP = computeTarget();
  currentP = targetP;
  render(currentP);

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
}

initPhilippinesStory();
