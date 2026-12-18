/**
 * MARGINALIA BOOK CLUB — INTERACTIVE APPLICATION
 * Renders content from `window.BOOK_CLUB_DATA`, syncs book ratings from the
 * backend API, enforces Admin-only rating controls (paired with server-side
 * RBAC in `server.mjs`), and wires up scroll reveals, subtle parallax, the
 * interactive Previous Reads carousel, reading progress, reading notes modal,
 * and backend-ready Contact Us form.
 */

(function () {
  "use strict";

  const data = window.BOOK_CLUB_DATA;
  if (!data) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STORAGE_KEY = `marginalia-progress-${data.currentRead.id}`;

  // Live session & ratings state synchronized with backend RBAC API
  const appState = {
    user: null, // { username, role: "admin" | "member" } | null
    ratings: {},
    activeModalBookId: null,
  };

  function isAdmin() {
    return appState.user?.role === "admin";
  }

  function getBookRating(bookId, fallback) {
    const val = appState.ratings[bookId];
    if (typeof val === "number" && Number.isFinite(val)) {
      return val.toFixed(1);
    }
    return fallback ? String(fallback) : null;
  }

  /* ------------------------------------------------------------------------
     1. Populate Content from `js/books-data.js`
     ------------------------------------------------------------------------ */
  function hydratePage() {
    const { club, contact, currentRead, previousReads, ethos } = data;

    // Seed initial ratings from static data (overridden by backend GET /api/ratings)
    if (currentRead.rating) {
      appState.ratings[currentRead.id] = Number(currentRead.rating);
    }
    previousReads.forEach((book) => {
      if (book.rating) appState.ratings[book.id] = Number(book.rating);
    });

    // Hero content
    setText("heroDescription", club.heroDescription);
    setText("heroNextDate", currentRead.discussion.shortDate);
    setText("heroEditionsCount", `${club.editionsRead} Volumes`);
    setText("heroFormat", club.city);

    const heroCover = document.getElementById("heroBookCover");
    if (heroCover) {
      heroCover.src = currentRead.cover;
      heroCover.alt = currentRead.coverAlt;
    }
    setText("heroNoteTitle", currentRead.title);
    setText("heroNoteAuthor", currentRead.author);
    setText("heroNoteDate", `Next Gathering · ${currentRead.discussion.shortDate}`);

    // Current Read
    setText("currentReadEyebrow", "Current Selection");
    setText("currentReadMonth", currentRead.month);

    const currentCover = document.getElementById("currentBookCover");
    if (currentCover) {
      currentCover.src = currentRead.cover;
      currentCover.alt = currentRead.coverAlt;
    }

    setText("currentBookTitle", currentRead.title);
    setText("currentBookAuthor", currentRead.author);
    setText("currentBookEpigraph", currentRead.epigraph);
    setText("currentBookSummary", currentRead.summary);
    setText("currentBookCuratorNote", currentRead.curatorNote);

    renderCurrentBookSpecs();

    // Discussion card
    setText("gatheringDate", currentRead.discussion.date);
    setText("gatheringTime", currentRead.discussion.time);
    setText("gatheringLocation", currentRead.discussion.location);
    setText("gatheringHost", currentRead.discussion.host);
    setText("gatheringNote", currentRead.discussion.note);

    // Reading Schedule
    renderSchedule(currentRead.schedule);

    // Previous Reads Carousel
    renderPreviousReads(previousReads);

    // Ethos cards
    const ethosGrid = document.getElementById("ethosGrid");
    if (ethosGrid) {
      ethosGrid.innerHTML = ethos
        .map(
          (item, index) => `
          <article class="ethos-card reveal reveal--delay-${Math.min(index + 1, 3)}">
            <span class="ethos-card__num">${escapeHtml(item.number)}</span>
            <h3 class="ethos-card__title">${escapeHtml(item.title)}</h3>
            <p class="ethos-card__desc">${escapeHtml(item.description)}</p>
          </article>`
        )
        .join("");
    }

    // Contact Us details
    if (contact) {
      setText("contactEyebrow", contact.eyebrow);
      setText("contactHeading", contact.heading);
      setText("contactIntro", contact.intro);
      setText("contactLocation", contact.location);
      setText("contactCadence", contact.cadence);

      const contactForm = document.getElementById("contactForm");
      if (contactForm && contact.endpoint) {
        contactForm.dataset.endpoint = contact.endpoint;
      }
    }

    const contactEmailEl = document.getElementById("contactEmailLink");
    if (contactEmailEl) {
      contactEmailEl.textContent = club.email;
      contactEmailEl.href = `mailto:${club.email}`;
    }

    // Footer links & year
    const socialList = document.getElementById("footerSocialLinks");
    if (socialList) {
      socialList.innerHTML = club.socials
        .map(
          (social) => `
          <li>
            <a href="${escapeHtml(social.href)}">${escapeHtml(social.label)} — ${escapeHtml(social.handle)}</a>
          </li>`
        )
        .join("");
    }

    const emailEl = document.getElementById("footerEmail");
    if (emailEl) {
      emailEl.textContent = club.email;
      emailEl.href = `mailto:${club.email}`;
    }

    setText("footerYear", String(new Date().getFullYear()));
  }

  function renderCurrentBookSpecs() {
    const specsEl = document.getElementById("currentBookSpecs");
    if (!specsEl) return;
    const { currentRead } = data;
    const ratingVal = getBookRating(currentRead.id, currentRead.rating);
    const specs = [
      { label: "Genre", value: currentRead.genre },
      { label: "Length", value: `${currentRead.pages} pages` },
      { label: "Publisher", value: currentRead.publisher },
      { label: "Club Rating", value: ratingVal ? `★ ${ratingVal} / 5` : "Not yet rated" },
    ];
    specsEl.innerHTML = specs
      .map(
        (spec) => `
        <div class="book-spec">
          <dt>${escapeHtml(spec.label)}</dt>
          <dd>${escapeHtml(spec.value)}</dd>
        </div>`
      )
      .join("");
  }

  /* ------------------------------------------------------------------------
     2. Backend Ratings Sync & Admin-Only Role-Based Rating Controls
     ------------------------------------------------------------------------ */
  async function syncBackendState() {
    // Gracefully stay read-only if opened statically over file://
    if (window.location.protocol === "file:") {
      renderAdminSurfaces();
      return;
    }

    try {
      const [ratingsRes, authRes] = await Promise.all([
        fetch("/api/ratings", { credentials: "same-origin" }),
        fetch("/api/auth/me", { credentials: "same-origin" }),
      ]);

      if (ratingsRes.ok) {
        const ratingsJson = await ratingsRes.json();
        if (ratingsJson && typeof ratingsJson.ratings === "object") {
          appState.ratings = { ...appState.ratings, ...ratingsJson.ratings };
          refreshAllRatingDisplays();
        }
      }

      if (authRes.ok) {
        const authJson = await authRes.json();
        appState.user = authJson?.authenticated ? authJson.user : null;
      }
    } catch {
      // Backend unreachable (e.g., static hosting) — preserve read-only ratings
      appState.user = null;
    }

    renderAdminSurfaces();
  }

  function refreshAllRatingDisplays() {
    renderCurrentBookSpecs();

    // Update Previous Reads carousel card ratings
    data.previousReads.forEach((book) => {
      const cardRating = document.querySelector(`[data-rating-for="${book.id}"]`);
      if (cardRating) {
        const val = getBookRating(book.id, book.rating);
        cardRating.textContent = val ? `★ ${val}` : "Unrated";
        cardRating.setAttribute(
          "aria-label",
          val ? `Club rating ${val} out of 5` : "Not yet rated"
        );
      }
    });

    // Update open Book Notes modal badge if visible
    if (appState.activeModalBookId) {
      const book = data.previousReads.find((b) => b.id === appState.activeModalBookId);
      if (book) {
        const val = getBookRating(book.id, book.rating);
        setText("bookModalRating", val ? `★ ${val} / 5` : "Unrated");
      }
    }
  }

  function renderAdminSurfaces() {
    const authBtn = document.getElementById("adminAuthBtn");
    if (authBtn) {
      if (isAdmin()) {
        authBtn.textContent = `Admin (${appState.user.username}) · Sign Out`;
        authBtn.classList.add("is-admin");
      } else if (appState.user) {
        authBtn.textContent = `${appState.user.username} (Read-Only) · Sign Out`;
        authBtn.classList.remove("is-admin");
      } else {
        authBtn.textContent = "Admin Sign In";
        authBtn.classList.remove("is-admin");
      }
    }

    // Current Read admin rating control — strictly hidden and empty for non-admins
    const currentPanel = document.getElementById("currentReadAdminRating");
    if (currentPanel) {
      if (isAdmin()) {
        currentPanel.hidden = false;
        mountAdminRatingEditor(currentPanel, data.currentRead.id, data.currentRead.title);
      } else {
        currentPanel.hidden = true;
        currentPanel.innerHTML = "";
      }
    }

    // Active Book Notes modal admin rating control — strictly hidden for non-admins
    const modalPanel = document.getElementById("modalAdminRating");
    if (modalPanel) {
      if (isAdmin() && appState.activeModalBookId) {
        const book = data.previousReads.find((b) => b.id === appState.activeModalBookId);
        if (book) {
          modalPanel.hidden = false;
          mountAdminRatingEditor(modalPanel, book.id, book.title);
          return;
        }
      }
      modalPanel.hidden = true;
      modalPanel.innerHTML = "";
    }
  }

  function mountAdminRatingEditor(container, bookId, bookTitle) {
    const currentVal = Number(getBookRating(bookId, "4.5") || 4.5);
    const roundedStars = Math.round(currentVal);

    container.innerHTML = `
      <form class="admin-rating-editor" data-rating-book="${escapeHtml(bookId)}" novalidate>
        <div class="admin-rating-editor__head">
          <h4>Update Club Rating</h4>
          <span class="admin-rating-editor__badge">Admin Only</span>
        </div>
        <div class="admin-rating-editor__controls">
          <div class="star-picker" role="group" aria-label="Select star rating for ${escapeHtml(bookTitle)}">
            ${[1, 2, 3, 4, 5]
              .map(
                (star) => `
              <button
                type="button"
                class="star-picker__btn ${star <= roundedStars ? "is-active" : ""}"
                data-star-value="${star}"
                aria-label="${star} out of 5 stars"
              >★</button>`
              )
              .join("")}
          </div>
          <label class="sr-only" for="ratingInput-${escapeHtml(bookId)}">Rating value (1.0 to 5.0)</label>
          <input
            type="number"
            id="ratingInput-${escapeHtml(bookId)}"
            class="admin-rating-editor__input"
            name="rating"
            min="1"
            max="5"
            step="0.1"
            value="${currentVal.toFixed(1)}"
            required
          />
          <button type="submit" class="btn btn--outline btn--sm">Save Rating</button>
        </div>
        <p class="admin-rating-editor__feedback" role="status" aria-live="polite"></p>
      </form>
    `;

    const form = container.querySelector("form");
    const input = form.querySelector('input[name="rating"]');
    const starBtns = Array.from(form.querySelectorAll(".star-picker__btn"));
    const feedback = form.querySelector(".admin-rating-editor__feedback");
    const saveBtn = form.querySelector('button[type="submit"]');

    const syncStars = (val) => {
      const rounded = Math.round(Number(val) || 0);
      starBtns.forEach((btn) => {
        btn.classList.toggle("is-active", Number(btn.dataset.starValue) <= rounded);
      });
    };

    starBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const starVal = Number(btn.dataset.starValue);
        input.value = starVal.toFixed(1);
        syncStars(starVal);
        feedback.textContent = "";
      });
    });

    input.addEventListener("input", () => {
      syncStars(input.value);
      feedback.textContent = "";
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const num = Number(input.value);
      if (!Number.isFinite(num) || num < 1 || num > 5) {
        feedback.classList.add("is-error");
        feedback.textContent = "Enter a rating between 1.0 and 5.0.";
        return;
      }

      try {
        saveBtn.disabled = true;
        saveBtn.textContent = "Saving…";
        feedback.classList.remove("is-error");

        const res = await fetch(`/api/ratings/${encodeURIComponent(bookId)}`, {
          method: "PUT",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ rating: num }),
        });

        const result = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(result.error || "Unable to update rating.");
        }

        if (result.ratings) {
          appState.ratings = { ...appState.ratings, ...result.ratings };
        } else {
          appState.ratings[bookId] = Math.round(num * 10) / 10;
        }

        input.value = Number(appState.ratings[bookId]).toFixed(1);
        syncStars(input.value);
        refreshAllRatingDisplays();
        feedback.textContent = `Saved rating ★ ${input.value} / 5.`;
      } catch (err) {
        feedback.classList.add("is-error");
        feedback.textContent = err.message || "Permission denied or server unavailable.";
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = "Save Rating";
      }
    });
  }

  function initAdminAuth() {
    const authBtn = document.getElementById("adminAuthBtn");
    const authModal = document.getElementById("adminAuthModal");
    const authForm = document.getElementById("adminAuthForm");
    const authFeedback = document.getElementById("adminAuthFeedback");
    const submitBtn = document.getElementById("adminLoginSubmit");
    let lastFocused = null;

    const openAuthModal = () => {
      if (!authModal) return;
      lastFocused = document.activeElement;
      if (authFeedback) {
        authFeedback.textContent = "";
        authFeedback.classList.remove("is-error", "is-success", "is-notice");
      }
      authModal.hidden = false;
      document.body.classList.add("modal-open");
      document.getElementById("adminUsername")?.focus();
    };

    const closeAuthModal = () => {
      if (!authModal || authModal.hidden) return;
      authModal.hidden = true;
      document.body.classList.remove("modal-open");
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    };

    authBtn?.addEventListener("click", async () => {
      if (appState.user) {
        try {
          await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
        } catch {
          // Ignore network error on logout
        }
        appState.user = null;
        renderAdminSurfaces();
        return;
      }
      openAuthModal();
    });

    authModal?.addEventListener("click", (event) => {
      if (event.target.closest("[data-close-modal]")) closeAuthModal();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && authModal && !authModal.hidden) {
        closeAuthModal();
      }
    });

    authForm?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const username = authForm.username.value.trim();
      const password = authForm.password.value;

      if (!username || !password) {
        authFeedback.classList.add("is-error");
        authFeedback.textContent = "Enter both username and password.";
        return;
      }

      if (window.location.protocol === "file:") {
        authFeedback.classList.add("is-notice");
        authFeedback.textContent =
          "Run the backend server (node server.mjs) to sign in with role-based permissions.";
        return;
      }

      try {
        submitBtn.disabled = true;
        submitBtn.textContent = "Signing in…";
        authFeedback.classList.remove("is-error", "is-notice", "is-success");

        const res = await fetch("/api/auth/login", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ username, password }),
        });

        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(payload.error || "Sign in failed.");
        }

        appState.user = payload.user;
        authForm.reset();
        renderAdminSurfaces();

        if (isAdmin()) {
          closeAuthModal();
        } else {
          authFeedback.classList.add("is-notice");
          authFeedback.textContent =
            "Signed in with read-only access. Only administrators can submit or modify book ratings.";
        }
      } catch (err) {
        authFeedback.classList.add("is-error");
        authFeedback.textContent = err.message || "Unable to sign in.";
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Sign In";
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. Interactive Reading Schedule & Local Progress Tracker
     ------------------------------------------------------------------------ */
  function loadCompletedCheckpoints() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  }

  function saveCompletedCheckpoints(set) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }

  function renderSchedule(schedule) {
    const grid = document.getElementById("scheduleGrid");
    if (!grid) return;

    const completed = loadCompletedCheckpoints();

    const updateProgressUI = () => {
      const count = completed.size;
      const total = schedule.length;
      const pct = total ? Math.round((count / total) * 100) : 0;
      setText("readingProgressText", `${count} of ${total} checkpoints completed`);
      const fill = document.getElementById("readingProgressFill");
      if (fill) fill.style.width = `${pct}%`;
    };

    grid.innerHTML = schedule
      .map((item) => {
        const isDone = completed.has(item.id);
        return `
          <li class="schedule-item ${isDone ? "is-completed" : ""}" data-checkpoint="${escapeHtml(item.id)}">
            <div class="schedule-item__top">
              <span class="schedule-item__week">${escapeHtml(item.week)}</span>
              <span class="schedule-item__dates">${escapeHtml(item.dates)}</span>
            </div>
            <div>
              <h4 class="schedule-item__chapters">${escapeHtml(item.chapters)}</h4>
              <span class="schedule-item__pages">${escapeHtml(item.pages)}</span>
            </div>
            <p class="schedule-item__prompt">${escapeHtml(item.prompt)}</p>
            <button type="button" class="checkpoint-btn" aria-pressed="${isDone}">
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <span>${isDone ? "Read" : "Mark read"}</span>
            </button>
          </li>`;
      })
      .join("");

    grid.addEventListener("click", (event) => {
      const btn = event.target.closest(".checkpoint-btn");
      if (!btn) return;
      const card = btn.closest(".schedule-item");
      const id = card?.dataset.checkpoint;
      if (!id) return;

      if (completed.has(id)) {
        completed.delete(id);
        card.classList.remove("is-completed");
        btn.setAttribute("aria-pressed", "false");
        btn.querySelector("span").textContent = "Mark read";
      } else {
        completed.add(id);
        card.classList.add("is-completed");
        btn.setAttribute("aria-pressed", "true");
        btn.querySelector("span").textContent = "Read";
      }

      saveCompletedCheckpoints(completed);
      updateProgressUI();
    });

    updateProgressUI();
  }

  /* ------------------------------------------------------------------------
     4. Previous Reads Interactive Carousel
     ------------------------------------------------------------------------ */
  function renderPreviousReads(books) {
    const track = document.getElementById("carouselTrack");
    const dotsContainer = document.getElementById("carouselDots");
    if (!track || !dotsContainer) return;

    track.innerHTML = books
      .map((book, index) => {
        const ratingVal = getBookRating(book.id, book.rating);
        return `
        <article class="book-card" data-book-index="${index}">
          <button
            type="button"
            class="book-card__cover-btn"
            data-open-book="${escapeHtml(book.id)}"
            aria-label="Open reading notes for ${escapeHtml(book.title)} by ${escapeHtml(book.author)}"
          >
            <figure class="book-object">
              <div class="book-object__cover">
                <img src="${escapeHtml(book.cover)}" alt="${escapeHtml(book.coverAlt)}" loading="lazy" />
                <span class="book-object__spine" aria-hidden="true"></span>
                <span class="book-object__sheen" aria-hidden="true"></span>
              </div>
              <span class="book-object__pages" aria-hidden="true"></span>
            </figure>
          </button>

          <div class="book-card__meta">
            <span>${escapeHtml(book.issue)} · ${escapeHtml(book.monthRead)}</span>
            <span
              class="book-card__rating"
              data-rating-for="${escapeHtml(book.id)}"
              aria-label="${ratingVal ? `Club rating ${escapeHtml(ratingVal)} out of 5` : "Not yet rated"}"
            >${ratingVal ? `★ ${escapeHtml(ratingVal)}` : "Unrated"}</span>
          </div>

          <div class="book-card__body">
            <h3 class="book-card__title">${escapeHtml(book.title)}</h3>
            <p class="book-card__author">${escapeHtml(book.author)}</p>
            <p class="book-card__desc">${escapeHtml(book.shortDescription)}</p>
          </div>

          <div class="book-card__footer">
            <span class="book-card__genre">${escapeHtml(book.genre)}</span>
            <button type="button" class="book-card__action" data-open-book="${escapeHtml(book.id)}">
              Reading notes <span aria-hidden="true">→</span>
            </button>
          </div>
        </article>`;
      })
      .join("");

    dotsContainer.innerHTML = books
      .map(
        (book, index) => `
        <button
          type="button"
          class="carousel-dot"
          role="tab"
          aria-selected="${index === 0 ? "true" : "false"}"
          aria-label="Jump to ${escapeHtml(book.title)}"
          data-slide-index="${index}"
        ></button>`
      )
      .join("");

    initCarouselControls(books.length);
  }

  function initCarouselControls(totalBooks) {
    const viewport = document.getElementById("carouselViewport");
    const track = document.getElementById("carouselTrack");
    const prevBtn = document.getElementById("carouselPrev");
    const nextBtn = document.getElementById("carouselNext");
    const counter = document.getElementById("carouselCounter");
    const dots = Array.from(document.querySelectorAll(".carousel-dot"));

    if (!viewport || !track) return;

    let activeIndex = 0;

    const getCards = () => Array.from(track.querySelectorAll(".book-card"));

    const getStepWidth = () => {
      const cards = getCards();
      if (cards.length < 2) return viewport.clientWidth * 0.85;
      return cards[1].offsetLeft - cards[0].offsetLeft;
    };

    const updateUI = () => {
      const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
      const step = getStepWidth();
      const index = step > 0 ? Math.round(viewport.scrollLeft / step) : 0;
      activeIndex = Math.max(0, Math.min(totalBooks - 1, index));

      const displayCurrent = String(activeIndex + 1).padStart(2, "0");
      const displayTotal = String(totalBooks).padStart(2, "0");
      if (counter) counter.textContent = `${displayCurrent} / ${displayTotal}`;

      if (prevBtn) prevBtn.disabled = viewport.scrollLeft <= 6;
      if (nextBtn) nextBtn.disabled = viewport.scrollLeft >= maxScroll - 6;

      dots.forEach((dot, idx) => {
        dot.setAttribute("aria-selected", idx === activeIndex ? "true" : "false");
      });
    };

    const scrollToIndex = (index) => {
      const cards = getCards();
      const clamped = Math.max(0, Math.min(cards.length - 1, index));
      const targetCard = cards[clamped];
      if (!targetCard) return;
      viewport.scrollTo({
        left: targetCard.offsetLeft - track.offsetLeft,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    };

    prevBtn?.addEventListener("click", () => {
      scrollToIndex(activeIndex - 1);
    });

    nextBtn?.addEventListener("click", () => {
      scrollToIndex(activeIndex + 1);
    });

    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        const idx = Number(dot.dataset.slideIndex);
        scrollToIndex(idx);
      });
    });

    viewport.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        scrollToIndex(activeIndex - 1);
      }
    });

    let isPointerDown = false;
    let startX = 0;
    let startScrollLeft = 0;
    let hasDragged = false;

    viewport.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "touch") return;
      isPointerDown = true;
      hasDragged = false;
      startX = event.clientX;
      startScrollLeft = viewport.scrollLeft;
    });

    window.addEventListener("pointermove", (event) => {
      if (!isPointerDown) return;
      const dx = event.clientX - startX;
      if (Math.abs(dx) > 6) {
        hasDragged = true;
        viewport.classList.add("is-dragging");
        viewport.scrollLeft = startScrollLeft - dx;
      }
    });

    window.addEventListener("pointerup", () => {
      if (!isPointerDown) return;
      isPointerDown = false;
      viewport.classList.remove("is-dragging");
      if (hasDragged) {
        const suppressClick = (e) => {
          e.preventDefault();
          e.stopPropagation();
        };
        viewport.addEventListener("click", suppressClick, { capture: true, once: true });
        setTimeout(() => {
          viewport.removeEventListener("click", suppressClick, { capture: true });
        }, 60);
      }
    });

    let scrollRaf = null;
    viewport.addEventListener(
      "scroll",
      () => {
        if (scrollRaf) return;
        scrollRaf = requestAnimationFrame(() => {
          updateUI();
          scrollRaf = null;
        });
      },
      { passive: true }
    );

    window.addEventListener("resize", updateUI, { passive: true });
    updateUI();
  }

  /* ------------------------------------------------------------------------
     5. Book Reading Notes Modal
     ------------------------------------------------------------------------ */
  function initBookModal() {
    const bookModal = document.getElementById("bookModal");
    let lastFocused = null;

    const openModal = () => {
      if (!bookModal) return;
      lastFocused = document.activeElement;
      bookModal.hidden = false;
      document.body.classList.add("modal-open");
      bookModal.querySelector(".modal__close")?.focus();
    };

    const closeModal = () => {
      if (!bookModal || bookModal.hidden) return;
      bookModal.hidden = true;
      appState.activeModalBookId = null;
      document.body.classList.remove("modal-open");
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    };

    const populateBookModal = (bookId) => {
      const book = data.previousReads.find((b) => b.id === bookId);
      if (!book) return;

      appState.activeModalBookId = book.id;

      const coverEl = document.getElementById("bookModalCover");
      if (coverEl) {
        coverEl.src = book.cover;
        coverEl.alt = book.coverAlt;
      }
      const ratingVal = getBookRating(book.id, book.rating);
      setText("bookModalIssue", `Issue ${book.issue}`);
      setText("bookModalGenre", book.genre);
      setText("bookModalRating", ratingVal ? `★ ${ratingVal} / 5` : "Unrated");
      setText("bookModalMonth", `Read in ${book.monthRead} · ${book.pages} pages`);
      setText("bookModalTitle", book.title);
      setText("bookModalAuthor", `by ${book.author}`);
      setText("bookModalQuote", book.favoriteQuote);
      setText("bookModalDesc", book.fullDescription);
      setText("bookModalTakeaway", book.clubTakeaway);

      const promptsEl = document.getElementById("bookModalPrompts");
      if (promptsEl) {
        promptsEl.innerHTML = book.discussionPrompts
          .map((q) => `<li>${escapeHtml(q)}</li>`)
          .join("");
      }

      // Render rating editor strictly for authenticated Admin users
      renderAdminSurfaces();
      openModal();
    };

    document.addEventListener("click", (event) => {
      const bookTrigger = event.target.closest("[data-open-book]");
      if (bookTrigger) {
        populateBookModal(bookTrigger.dataset.openBook);
        return;
      }

      if (bookModal && !bookModal.hidden && event.target.closest("#bookModal [data-close-modal]")) {
        closeModal();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && bookModal && !bookModal.hidden) {
        closeModal();
      }
    });
  }

  /* ------------------------------------------------------------------------
     6. Contact Us Form (Structured for Future Backend / Email Integration)
     ------------------------------------------------------------------------ */
  function initContactForm() {
    const form = document.getElementById("contactForm");
    const feedback = document.getElementById("contactFeedback");
    const submitBtn = document.getElementById("contactSubmitBtn");
    if (!form || !feedback) return;

    const fields = {
      name: document.getElementById("contactName"),
      email: document.getElementById("contactEmail"),
      subject: document.getElementById("contactSubject"),
      message: document.getElementById("contactMessage"),
    };

    const clearFieldError = (input) => {
      input?.removeAttribute("aria-invalid");
    };

    Object.values(fields).forEach((el) => {
      el?.addEventListener("input", () => clearFieldError(el));
    });

    const setFeedback = (message, variant) => {
      feedback.classList.remove("is-error", "is-notice", "is-success");
      if (variant) feedback.classList.add(variant);
      feedback.textContent = message;
    };

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const payload = {
        name: fields.name?.value.trim() || "",
        email: fields.email?.value.trim() || "",
        subject: fields.subject?.value.trim() || "",
        message: fields.message?.value.trim() || "",
      };

      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!payload.name) {
        fields.name?.setAttribute("aria-invalid", "true");
        fields.name?.focus();
        setFeedback("Please enter your name before sending.", "is-error");
        return;
      }

      if (!emailPattern.test(payload.email)) {
        fields.email?.setAttribute("aria-invalid", "true");
        fields.email?.focus();
        setFeedback("Please enter a valid email address.", "is-error");
        return;
      }

      if (!payload.message) {
        fields.message?.setAttribute("aria-invalid", "true");
        fields.message?.focus();
        setFeedback("Please enter a message before sending.", "is-error");
        return;
      }

      const endpoint = (
        form.getAttribute("action") ||
        form.dataset.endpoint ||
        data.contact?.endpoint ||
        ""
      ).trim();

      if (!endpoint) {
        setFeedback(
          `Message not sent: no backend endpoint is connected yet. To enable delivery, set contact.endpoint in js/books-data.js (or the form action attribute), or email ${data.club.email} directly.`,
          "is-notice"
        );
        return;
      }

      try {
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = "Sending…";
        }
        setFeedback("Sending your message…", "");

        const response = await fetch(endpoint, {
          method: form.getAttribute("method") || "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        form.reset();
        setFeedback("Thank you—your message has been delivered.", "is-success");
      } catch {
        setFeedback(
          `We couldn’t deliver your message right now. Please try again later or email ${data.club.email} directly.`,
          "is-error"
        );
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Send Message";
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     7. Navigation, Scroll Reveal, Progress Bar & Subtle Parallax
     ------------------------------------------------------------------------ */
  function initNavigation() {
    const header = document.getElementById("siteHeader");
    const toggle = document.getElementById("menuToggle");
    const mobileNav = document.getElementById("mobileNav");
    const navLinks = Array.from(document.querySelectorAll(".nav-link"));

    const closeMobileMenu = () => {
      if (!toggle || !mobileNav) return;
      toggle.setAttribute("aria-expanded", "false");
      mobileNav.hidden = true;
    };

    toggle?.addEventListener("click", () => {
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!expanded));
      mobileNav.hidden = expanded;
    });

    mobileNav?.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeMobileMenu();
    });

    const progressBar = document.getElementById("scrollProgressBar");
    const parallaxEls = Array.from(document.querySelectorAll("[data-parallax]"));

    let rafId = null;
    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        const scrollY = window.scrollY;
        header?.classList.toggle("is-scrolled", scrollY > 18);

        if (progressBar) {
          const docHeight =
            document.documentElement.scrollHeight - window.innerHeight;
          const pct = docHeight > 0 ? Math.min(100, (scrollY / docHeight) * 100) : 0;
          progressBar.style.width = `${pct}%`;
        }

        if (!prefersReducedMotion && scrollY < 1100) {
          parallaxEls.forEach((el) => {
            const speed = parseFloat(el.dataset.parallax || "0");
            const offset = scrollY * speed;
            if (el.classList.contains("stage-companion--left")) {
              el.style.transform = `translate3d(0, ${offset}px, 0) rotate(-8deg)`;
            } else if (el.classList.contains("stage-companion--right")) {
              el.style.transform = `translate3d(0, ${offset}px, 0) rotate(7deg)`;
            } else {
              el.style.transform = `translate3d(0, ${offset}px, 0)`;
            }
          });
        }

        rafId = null;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const sections = ["current-read", "reading-schedule", "previous-reads", "about", "contact"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if ("IntersectionObserver" in window && sections.length) {
      const sectionObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const id = entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`);
            });
          });
        },
        { rootMargin: "-35% 0px -55% 0px" }
      );
      sections.forEach((section) => sectionObserver.observe(section));
    }
  }

  function initScrollReveals() {
    const revealEls = Array.from(document.querySelectorAll(".reveal"));
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    revealEls.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  hydratePage();
  initNavigation();
  initBookModal();
  initAdminAuth();
  initContactForm();
  initScrollReveals();
  syncBackendState();
})();
