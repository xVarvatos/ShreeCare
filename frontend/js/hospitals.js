/* Hospital discovery, search, specialty/locality filters and saved hospitals. */
(() => {
  if (!$("#cards")) return;

  let H = Data.H;
  let selectedId = null;
  let localityFilter = "";
  let near = new URLSearchParams(location.search).get("near") === "1";

  const saved = () => userStore.get("sc_saved", []);

  function syncLocalityUI(nextLocality) {
    localityFilter = nextLocality || "";
    const mapSelect = $("#mapLocality");
    if (mapSelect) mapSelect.value = localityFilter;
    $$("#locs .chip").forEach(chip => {
      chip.classList.toggle("on", (chip.dataset.l || "") === localityFilter);
    });
  }

  function fillFilters() {
    const specialties = [...new Set(H.flatMap(h => h.s))].sort();
    $("#spec").innerHTML =
      '<option value="">All specialties</option>' +
      specialties.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join("");

    // Reuse locality list from map.js when available
    const localities = window.Map_?.localities || [
      "Shyamla Hills",
      "Kolar Road",
      "New Market",
      "Arera Colony",
      "BHEL",
      "Hoshangabad Road"
    ];

    $("#locs").innerHTML = ["All", ...localities]
      .map(
        l =>
          `<button type="button" class="chip${l === "All" ? " on" : ""}" data-l="${
            l === "All" ? "" : esc(l)
          }">${esc(l)}</button>`
      )
      .join("");

    syncLocalityUI(localityFilter);
  }

  function render() {
    const query = $("#q").value.toLowerCase();
    const specialty = $("#spec").value;

    let list = H.filter(
      h =>
        (!specialty || h.s.includes(specialty)) &&
        (!localityFilter || h.l === localityFilter) &&
        (!query || (h.n + h.l + h.s.join(" ")).toLowerCase().includes(query))
    );

    if (near) {
      list = [...list].sort(
        (a, b) => Math.hypot(a.x - 50, a.y - 45) - Math.hypot(b.x - 50, b.y - 45)
      );
    }

    const savedIds = saved();
    $("#cards").innerHTML =
      list
        .map(
          h => `
      <article class="hc glass${h.id === selectedId ? " sel" : ""}" data-id="${h.id}" tabindex="0">
        <h3>${esc(h.n)} <span class="demo-label">Demo data</span></h3>
        <div class="meta">📍 ${esc(h.l)}, Bhopal · ★ ${h.r} · ${h.beds} beds</div>
        <div class="tags">
          ${h.s.map(s => `<span class="tag">${esc(s)}</span>`).join("")}
          ${h.er ? '<span class="tag er">24x7 Emergency</span>' : ""}
        </div>
        <div class="meta">${esc(h.ins)}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a class="btn p sm" href="estimator.html?hospital=${h.id}">Estimate cost</a>
          <button type="button" class="btn s sm" data-act="save" data-id="${h.id}">
            ${savedIds.includes(h.id) ? "★ Saved" : "☆ Save"}
          </button>
          <a class="btn s sm" href="planner.html?hospital=${h.id}">Book visit</a>
        </div>
      </article>`
        )
        .join("") || '<p class="empty">No hospitals match. Try clearing filters.</p>';
  }

  function select(id) {
    selectedId = Number(id);
    const hospital = H.find(h => h.id === selectedId);
    render();

    // Pan and highlight that hospital's locality on the map
    if (hospital && window.Map_?.focusLocality) {
      window.Map_.focusLocality(hospital.l, false);
    }

    const card = $(`.hc[data-id="${id}"]`);
    if (card) {
      card.scrollIntoView({
        block: "nearest",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
      });
    }
  }

  $("#q").addEventListener("input", render);
  $("#spec").addEventListener("change", render);

  // Clicking a locality chip now updates the cards AND flies the map there
  $("#locs").addEventListener("click", e => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    const nextLocality = chip.dataset.l || "";
    syncLocalityUI(nextLocality);
    render();
    window.Map_?.focusLocality(nextLocality, Boolean(nextLocality));
  });

  $("#loc").addEventListener("click", () => {
    near = true;
    render();
    toast("Sorted by approximate city-centre proximity (demo)");
  });

  // Sync back when map dropdown, popup button, or Reset View fires
  document.addEventListener("shreecare:locality", e => {
    syncLocalityUI(e.detail?.locality || "");
    render();
  });

  $("#cards").addEventListener("click", e => {
    const save = e.target.closest('[data-act="save"]');
    if (save) {
      e.stopPropagation();
      if (!Auth.current()) {
        location.href = `login.html?next=${encodeURIComponent(location.pathname + location.search)}`;
        return;
      }
      const id = Number(save.dataset.id);
      const ids = userStore.get("sc_saved", []);
      userStore.set("sc_saved", ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]);
      render();
      toast("Saved hospitals updated");
      return;
    }

    const card = e.target.closest(".hc");
    if (card && !e.target.closest("a,button")) {
      select(card.dataset.id);
    }
  });

  $("#cards").addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("hc")) {
      e.preventDefault();
      select(e.target.dataset.id);
    }
  });

  (async () => {
    const result = await Data.api("/hospitals", Data.H);
    H = Array.isArray(result) ? result : Data.H;
    Data.H = H;
    fillFilters();
    render();
    if (window.Map_ && Array.isArray(result)) {
      Map_.renderHospitals(result);
    }
  })();
})();
