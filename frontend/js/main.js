
/* ShreeCare shared frontend: data, API, utilities and site-wide interactions. */

(() => {
  const API_BASE = window.SHREECARE_API_BASE || "http://127.0.0.1:8000";

  // ==============================
  // API HELPER
  // ==============================

  async function api(path, fallback, options = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(
        `${API_BASE}${path.startsWith("/") ? path : "/" + path}`,
        {
          ...options,
          signal: controller.signal,
          headers: {
            "Accept": "application/json",
            ...(options.headers || {})
          }
        }
      );

      const bodyText = await response.text();

      if (!response.ok) {
        throw new Error(
          `API ${path} returned ${response.status}: ${bodyText.slice(0, 180)}`
        );
      }

      try {
        return bodyText ? JSON.parse(bodyText) : {};
      } catch (_) {
        throw new Error(`API ${path} returned invalid JSON.`);
      }

    } catch (error) {
      if (fallback !== undefined) return fallback;
      throw error;

    } finally {
      clearTimeout(timer);
    }
  }

  function collection(payload, key) {
    if (Array.isArray(payload)) return payload;
    if (payload && Array.isArray(payload[key])) return payload[key];
    return [];
  }

  // ==============================
  // HOSPITALS
  // ==============================

  async function loadHospitals() {
    const payload = await api(
      "/facilities/?facility_type=Hospital&skip=0&limit=100"
    );

    if (!payload || !Array.isArray(payload.facilities)) {
      throw new Error(
        "Unexpected facilities response: expected a facilities array."
      );
    }

    return payload.facilities.map(f => ({
      id: f.facility_id,
      n: f.name || "Unnamed facility",
      l: f.locality || "",
      areas: typeof f.area_names === "string"
        ? f.area_names.split(",").map(x => x.trim()).filter(Boolean)
        : [],
      address: f.address || "",
      city: f.city || "",
      phone: f.phone || "",
      email: f.email || "",
      type: f.facility_type || "Hospital",
      r: f.rating ?? null,
      lat: f.latitude ?? null,
      lng: f.longitude ?? null,
      s: Array.isArray(f.specialties) ? f.specialties : [],
      f: Array.isArray(f.services) ? f.services : []
    }));
  }

  // ==============================
  // SERVICES
  // ==============================

  async function loadServices() {
    const payload = await api("/services/?skip=0&limit=100");
    return collection(payload, "services");
  }

  // ==============================
  // TREATMENTS
  // ==============================

  async function loadTreatments() {
    const payload = await api("/treatments/?skip=0&limit=100");

    if (!payload || !Array.isArray(payload.treatments)) {
      throw new Error(
        "Unexpected treatments response: expected a treatments array."
      );
    }

    return payload.treatments;
  }

  // ==============================
  // FACILITY COSTS
  // ==============================

  async function loadCosts() {
    const payload = await api("/costs/?skip=0&limit=100");
    return collection(payload, "costs");
  }

  // ==============================
  // TREATMENT COSTS
  // ==============================


async function loadTreatmentCosts(treatmentId, options = {}) {
  if (!treatmentId) {
    throw new Error("Please select a treatment first.");
  }

  const params = new URLSearchParams();

  if (options.verified_only) {
    params.set("verified_only", "true");
  }

  const query = params.toString()
    ? `?${params.toString()}`
    : "";

  const payload = await api(
    `/treatments/${encodeURIComponent(treatmentId)}/costs${query}`
  );

  if (!payload || !Array.isArray(payload.costs)) {
    throw new Error("Unexpected treatment costs response.");
  }

  return payload;
}

  // ==============================
// TREATMENT PRICE BENCHMARKS
// ==============================

async function loadTreatmentBenchmark(treatmentId) {
  if (!treatmentId) {
    throw new Error("Please select a treatment first.");
  }

  const payload = await api(
    `/treatments/${encodeURIComponent(treatmentId)}/benchmark`
  );

  if (!payload || !payload.treatment) {
    throw new Error("Unexpected treatment benchmark response.");
  }

  return payload;
}

  // ==============================
  // DOCTORS
  // ==============================

  async function loadDoctors() {
    const payload = await api("/doctors/?skip=0&limit=100");
    return collection(payload, "doctors");
  }

  // ==============================
  // SHARED DATA OBJECT
  // ==============================

window.Data = {
  H: [],
  T: [],
  hospitals: [],
  treatments: [],
  API_BASE,
  api,
  loadHospitals,
  loadServices,
  loadTreatments,
  loadCosts,
  loadTreatmentBenchmark,
  loadTreatmentCosts,
  loadDoctors
}

  // ==============================
  // GLOBAL UTILITIES
  // ==============================

  window.$ = selector => document.querySelector(selector);
  window.$$ = selector => [...document.querySelectorAll(selector)];

  window.esc = value =>
    String(value ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));

  window.inr = value =>
    "₹" + Math.max(0, Math.round((Number(value) || 0) / 100) * 100)
      .toLocaleString("en-IN");

  window.store = {
    get(key, fallback) {
      try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
      } catch (_) {
        return fallback;
      }
    },

    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (_) {}
    }
  };

  window.toast = message => {
    const el = $("#toast");
    if (!el) return;

    el.textContent = message;
    el.classList.add("on");

    setTimeout(() => el.classList.remove("on"), 2200);
  };

  window.hn = id =>
    (window.Data.H || []).find(h => h.id == id);

  window.currentLang = "en";

  window.userKey = key => {
    const user = window.Auth?.current();
    return user ? `${key}_${user.phone}` : key;
  };

  window.userStore = {
    get(key, fallback) {
      return store.get(userKey(key), fallback);
    },

    set(key, value) {
      store.set(userKey(key), value);
    }
  };

  // ==============================
  // AUTH NAVIGATION
  // ==============================

  window.renderAuthNav = () => {
    const area = $("#authArea");
    if (!area) return;

    const user = window.Auth?.current();

    area.innerHTML = user
      ? `<span class="nav-user">Hi, ${esc(user.name.split(" ")[0])}</span>
         <button class="btn s sm" id="logoutBtn" type="button">Log out</button>`
      : `<a class="btn s sm" href="${
          location.pathname.includes("/pages/") ? "" : "pages/"
        }login.html?next=${encodeURIComponent(
          location.pathname + location.search
        )}">Log in</a>
         <a class="btn p sm" href="${
           location.pathname.includes("/pages/") ? "" : "pages/"
         }signup.html">Sign up</a>`;

    const out = $("#logoutBtn");

    if (out) {
      out.addEventListener("click", () => {
        Auth.logout();
        toast("You have been logged out");
        renderAuthNav();
      });
    }
  };

  // ==============================
  // LANGUAGE TRANSLATIONS
  // ==============================

  const translations = {
    hi: {
      tag: "आपका स्वास्थ्य साथी",
      h1a: "भोपाल के लिए स्वास्थ्य सेवा, अब आसान।",
      lead: "ShreeCare सही अस्पताल खोजने, इलाज का अनुमानित खर्च समझने, विकल्प तुलना करने और देखभाल की योजना बनाने में मदद करता है।",
      c1: "स्वास्थ्य सेवाएँ देखें",
      c2: "नज़दीकी अस्पताल खोजें",
      n1: "खोजें",
      n2: "खर्च",
      n3: "तुलना",
      n4: "प्लानर",
      d1: "सही अस्पताल, आपके पास।",
      d3: "जाने से पहले संभावित खर्च जानें।",
      d5: "आमने-सामने तुलना।",
      d6: "अपॉइंटमेंट, योजना और बजट एक जगह।"
    }
  };

  const originalText = new WeakMap();

  $$("[data-i]").forEach(el => {
    originalText.set(el, el.innerHTML);
  });

  function applyLanguage() {
    $$("[data-i]").forEach(el => {
      const key = el.dataset.i;

      el.innerHTML =
        currentLang === "hi" && translations.hi[key]
          ? translations.hi[key]
          : originalText.get(el);
    });

    document.documentElement.lang = currentLang;

    const lang = $("#lang");

    if (lang) {
      lang.textContent = currentLang === "en" ? "हि" : "EN";
    }

    const input = $("#ci");

    if (input) {
      input.placeholder =
        currentLang === "hi"
          ? "हिन्दी या English में पूछें"
          : "Ask in English or हिन्दी";
    }

    if (window.ShreeAssistant) {
      window.ShreeAssistant.refreshChips();
    }
  }

  const langButton = $("#lang");

  if (langButton) {
    langButton.addEventListener("click", () => {
      currentLang = currentLang === "en" ? "hi" : "en";
      applyLanguage();
    });
  }

  // ==============================
  // NAVIGATION
  // ==============================

  const burger = $("#burger");
  const links = $("#links");

  if (burger && links) {
    burger.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      burger.setAttribute("aria-expanded", String(open));
    });
  }

  if (links) {
    links.addEventListener("click", e => {
      if (e.target.closest("a")) {
        links.classList.remove("open");
      }
    });
  }

  // ==============================
  // SCROLL REVEAL
  // ==============================

  const revealObserver =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          entries => entries.forEach(entry => {
            if (entry.isIntersecting) {
              entry.target.classList.add("on");
              revealObserver.unobserve(entry.target);
            }
          }),
          { threshold: 0.12 }
        )
      : null;

  $$(".rv").forEach(el =>
    revealObserver
      ? revealObserver.observe(el)
      : el.classList.add("on")
  );

  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver(
      entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;

        $$(".links a").forEach(a => {
          a.classList.toggle(
            "on",
            a.getAttribute("href") === entry.target.dataset.pageHref
          );
        });
      }),
      { threshold: 0.5 }
    );

    $$("main section[id]").forEach(section =>
      sectionObserver.observe(section)
    );
  }

  // ==============================
  // THREE.JS HERO ANIMATION
  // ==============================

  function hero3d() {
    const canvas = $("#three");

    if (!canvas || !window.THREE) return;

    const reduce = matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let renderer;

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true
      });
    } catch (_) {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);

    camera.position.z = 7;

    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));

    const group = new THREE.Group();
    scene.add(group);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(1.5, 48, 48),
      new THREE.MeshStandardMaterial({
        color: 0x20A99A,
        roughness: 0.25,
        metalness: 0.2,
        transparent: true,
        opacity: 0.85
      })
    );

    const wire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.2, 2),
      new THREE.MeshBasicMaterial({
        color: 0x183B56,
        wireframe: true,
        transparent: true,
        opacity: 0.28
      })
    );

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.9, 0.02, 12, 120),
      new THREE.MeshBasicMaterial({ color: 0x20A99A })
    );

    ring.rotation.x = 1.2;
    group.add(core, wire, ring);

    const positions = new Float32Array(300 * 3);

    for (let i = 0; i < 300; i++) {
      const r = 3 + Math.random() * 3;
      const a = Math.random() * 6.28;
      const b = Math.acos(2 * Math.random() - 1);

      positions.set([
        r * Math.sin(b) * Math.cos(a),
        r * Math.sin(b) * Math.sin(a),
        r * Math.cos(b)
      ], i * 3);
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(positions, 3)
    );

    const particles = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        color: 0x20A99A,
        size: 0.05,
        transparent: true,
        opacity: 0.7
      })
    );

    scene.add(particles);
    scene.add(new THREE.AmbientLight(0xffffff, 0.8));

    const light = new THREE.PointLight(0xffffff, 1.2);
    light.position.set(4, 4, 6);
    scene.add(light);

    let mx = 0;
    let my = 0;
    let scroll = 0;
    let visible = true;

    const resize = () => {
      const w = canvas.clientWidth || innerWidth;
      const h = canvas.clientHeight || innerHeight;

      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      group.position.x = w > 860 ? 2.3 : 0;
      group.scale.setScalar(w > 860 ? 1 : 0.7);
    };

    resize();

    addEventListener("resize", resize);

    addEventListener("pointermove", e => {
      mx = e.clientX / innerWidth - 0.5;
      my = e.clientY / innerHeight - 0.5;
    }, { passive: true });

    addEventListener("scroll", () => {
      scroll = Math.min(1, scrollY / innerHeight);
    }, { passive: true });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(entries => {
        visible = entries[0].isIntersecting;
      }).observe(canvas);
    }

    let time = 0;

    const draw = () => renderer.render(scene, camera);

    function loop() {
      if (!visible) {
        requestAnimationFrame(loop);
        return;
      }

      time += 0.01;

      core.scale.setScalar(1 + Math.sin(time * 4) * 0.03);

      wire.rotation.y = time * 0.4 + scroll * 3;
      wire.rotation.x = time * 0.2;

      ring.rotation.z = time * 0.5;
      particles.rotation.y = time * 0.08;

      group.rotation.y += (mx * 0.8 - group.rotation.y) * 0.04;
      group.rotation.x += (my * 0.5 - group.rotation.x) * 0.04;

      group.position.y = Math.sin(time) * 0.15 - scroll * 1.5;
      camera.position.z = 7 + scroll * 3;

      draw();
      requestAnimationFrame(loop);
    }

    if (reduce) {
      draw();
    } else {
      loop();
    }
  }

  window.hero3d = hero3d;

  // ==============================
  // DOM READY
  // ==============================

  document.addEventListener("DOMContentLoaded", () => {
    if ($("#three")) hero3d();

    applyLanguage();
    window.renderAuthNav?.();

    if (window.Auth?.consumeWelcome()) {
      window.toast(
        `Welcome to ShreeCare, ${
          window.Auth.current()?.name.split(" ")[0] || ""
        }!`
      );
    }
  });

})();

// ==============================
// SLIDING NAVIGATION INDICATOR
// ==============================

function initSlidingNavPill() {
  const navLinks = document.getElementById("links");

  if (!navLinks) return;

  const items = [...navLinks.querySelectorAll("a")];

  if (!items.length) return;

  const pill = document.createElement("span");

  pill.className = "nav-indicator";
  pill.setAttribute("aria-hidden", "true");

  navLinks.prepend(pill);
  navLinks.classList.add("has-indicator");

  function movePillTo(el) {
    if (!el || window.innerWidth <= 860) {
      pill.classList.remove("visible");
      return;
    }

    pill.style.width = `${el.offsetWidth}px`;
    pill.style.height = `${el.offsetHeight}px`;

    pill.style.transform =
      `translate(${el.offsetLeft}px, ${el.offsetTop}px)`;

    pill.classList.add("visible");
  }

  function resetToActive() {
    const active = navLinks.querySelector("a.on");

    if (active) {
      movePillTo(active);
    } else {
      pill.classList.remove("visible");
    }
  }

  items.forEach(link => {
    link.addEventListener("mouseenter", () => movePillTo(link));
    link.addEventListener("focus", () => movePillTo(link));
  });

  navLinks.addEventListener("mouseleave", resetToActive);
  window.addEventListener("resize", resetToActive);

  requestAnimationFrame(resetToActive);
  setTimeout(resetToActive, 200);
}

document.addEventListener("DOMContentLoaded", initSlidingNavPill);
