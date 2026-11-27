// Interações do portfólio:
// 1) [data-glow]: brilho que acompanha a posição do mouse.
// 2) [data-tilt]: cards que inclinam suavemente em direção ao mouse.
// 3) [data-reveal]: conteúdo que aparece ao entrar na área visível.
// 4) Carrossel de projetos: setas, indicadores e swipe.

(() => {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  document.documentElement.classList.add("js-enabled");

  // ---------- Reveal ----------
  const revealElements = document.querySelectorAll("[data-reveal]");

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealElements.forEach((el) => el.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
          } else {
            entry.target.classList.remove("is-visible");
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    revealElements.forEach((el) => revealObserver.observe(el));
  }

  // Efeitos de mouse somente em dispositivos com hover real.
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    return;
  }

  // ---------- Coordenadas do mouse ----------
  const offsets = (el, event) => {
    const rect = el.getBoundingClientRect();

    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);

    return {
      rect,
      dx,
      dy,
      nx: dx / (rect.width / 2),
      ny: dy / (rect.height / 2),
    };
  };

  const clamp = (value) => Math.max(-1, Math.min(1, value));

  // ---------- Glow ----------
  const updateGlow = (el, event) => {
    const { rect, dx, dy } = offsets(el, event);

    const angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;

    el.style.setProperty("--angle", `${angle}deg`);
    el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    el.style.setProperty("--my", `${event.clientY - rect.top}px`);
  };

  document.querySelectorAll("[data-glow]").forEach((el) => {
    el.addEventListener("pointerenter", (event) => updateGlow(el, event));
    el.addEventListener("pointermove", (event) => updateGlow(el, event));
  });

  // ---------- Tilt ----------
  if (reduceMotion) return;

  const GROW_DELAY = 250;

  document.querySelectorAll("[data-tilt]").forEach((el) => {
    // Limita a inclinação mesmo que o HTML tenha um valor maior.
    const requestedTilt = parseFloat(el.dataset.tilt) || 6;
    const max = Math.min(requestedTilt, 4);

    let ready = false;
    let timer;

    const reset = () => {
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    };

    el.addEventListener("pointerenter", () => {
      reset();

      timer = setTimeout(() => {
        ready = true;
        el.classList.add("is-tilting");
      }, GROW_DELAY);
    });

    el.addEventListener("pointermove", (event) => {
      if (!ready) return;

      const { nx, ny } = offsets(el, event);

      el.style.setProperty("--ry", `${clamp(nx) * max}deg`);
      el.style.setProperty("--rx", `${-clamp(ny) * max}deg`);
    });

    el.addEventListener("pointerleave", () => {
      clearTimeout(timer);

      ready = false;
      el.classList.remove("is-tilting");

      reset();
    });
  });
})();

// ---------- Carrossel de projetos ----------

(() => {
  const carousel = document.querySelector("[data-project-carousel]");

  if (!carousel) return;

  const track = carousel.querySelector(".projects-track");
  const cards = Array.from(track.querySelectorAll(".project-card"));

  const prevButton = carousel.querySelector(".carousel-prev");
  const nextButton = carousel.querySelector(".carousel-next");

  const pagination = carousel.parentElement.querySelector(
    ".carousel-pagination"
  );

  if (!track || !cards.length || !prevButton || !nextButton || !pagination) {
    return;
  }

  let currentIndex = 0;
  let scrollTimeout;

  // ---------- Criação dos indicadores ----------
  const dots = cards.map((_, index) => {
    const dot = document.createElement("button");

    dot.type = "button";
    dot.className = "carousel-dot";
    dot.setAttribute("aria-label", `Mostrar projeto ${index + 1}`);
    dot.setAttribute("aria-controls", "projects-track");

    dot.addEventListener("click", () => {
      goToProject(index);
    });

    pagination.appendChild(dot);

    return dot;
  });

  // ---------- Atualização da interface ----------
  function updateCarousel() {
    dots.forEach((dot, index) => {
      const isActive = index === currentIndex;

      dot.classList.toggle("active", isActive);
      dot.setAttribute("aria-current", isActive ? "true" : "false");
    });

    prevButton.disabled = currentIndex === 0;
    nextButton.disabled = currentIndex === cards.length - 1;
  }

  // ---------- Centralização ----------
  function getCardScrollPosition(card) {
    const cardCenter = card.offsetLeft + card.offsetWidth / 2;

    return cardCenter - track.clientWidth / 2;
  }

  // ---------- Navegação ----------
  function goToProject(index) {
    currentIndex = Math.max(0, Math.min(index, cards.length - 1));

    const card = cards[currentIndex];

    track.scrollTo({
      left: getCardScrollPosition(card),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });

    updateCarousel();
  }

  prevButton.addEventListener("click", () => {
    goToProject(currentIndex - 1);
  });

  nextButton.addEventListener("click", () => {
    goToProject(currentIndex + 1);
  });

  // ---------- Detecção de scroll / swipe ----------
  function detectCurrentProject() {
    const trackCenter = track.scrollLeft + track.clientWidth / 2;

    let closestIndex = 0;
    let closestDistance = Infinity;

    cards.forEach((card, index) => {
      const cardCenter = card.offsetLeft + card.offsetWidth / 2;
      const distance = Math.abs(cardCenter - trackCenter);

      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = index;
      }
    });

    currentIndex = closestIndex;
    updateCarousel();
  }

  track.addEventListener(
    "scroll",
    () => {
      clearTimeout(scrollTimeout);

      scrollTimeout = setTimeout(detectCurrentProject, 80);
    },
    { passive: true }
  );

  // ---------- Teclado ----------
  track.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goToProject(currentIndex + 1);
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToProject(currentIndex - 1);
    }
  });

  // ---------- Redimensionamento ----------
  window.addEventListener("resize", () => {
    goToProject(currentIndex);
  });

  // ---------- Inicialização ----------
  updateCarousel();
})();