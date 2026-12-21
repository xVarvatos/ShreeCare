/* Hospital discovery backed by the ShreeCare facilities API. */
(() => {
  if (!$("#cards")) return;
  let H = [];
  let selectedId = null;
  let localityFilter = "";
  const saved = () => userStore.get("sc_saved", []);

  function fillFilters() {
    const specialties = [...new Set(H.flatMap(h => h.s || []))].sort();
    $("#spec").innerHTML = '<option value="">All specialties</option>' + specialties.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join("");
    const localities = [...new Set(H.flatMap(h => [h.l, ...(h.areas || [])]).filter(Boolean))].sort();
    $("#locs").innerHTML = ["All", ...localities].map(l => `<button type="button" class="chip${l === "All" ? " on" : ""}" data-l="${l === "All" ? "" : esc(l)}">${esc(l)}</button>`).join("");
    $("#mapLocality").innerHTML = '<option value="">All available localities</option>' + localities.map(l => `<option value="${esc(l)}">${esc(l)}</option>`).join("");
  }

  function render() {
    const query = $("#q").value.trim().toLowerCase();
    const specialty = $("#spec").value;
    const list = H.filter(h => {
      const areaText = [h.l, ...(h.areas || [])].join(" ");
      const searchable = [h.n, h.l, h.address, h.city, areaText, ...(h.s || [])].join(" ").toLowerCase();
      return (!specialty || (h.s || []).includes(specialty)) &&
        (!localityFilter || h.l === localityFilter || (h.areas || []).includes(localityFilter)) &&
        (!query || searchable.includes(query));
    });
    const savedIds = saved().map(String);
    $("#cards").innerHTML = list.map(h => `
      <article class="hc glass${String(h.id) === String(selectedId) ? " sel" : ""}" data-id="${esc(h.id)}" tabindex="0">
        <h3>${esc(h.n)}</h3>
        <div class="meta">📍 ${esc([h.l, h.city].filter(Boolean).join(", ") || "Location not available")}</div>
        <div class="meta">${h.r == null ? "Rating not available" : `★ ${esc(h.r)}`}</div>
        <div class="tags">${(h.s || []).length ? h.s.map(x => `<span class="tag">${esc(x)}</span>`).join("") : '<span class="tag">Specialties not available</span>'}</div>
        <div class="meta">${esc(h.address || "Address not available")}${h.phone ? ` · ${esc(h.phone)}` : " · Phone not available"}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a class="btn p sm" href="estimator.html?hospital=${encodeURIComponent(h.id)}">Estimate cost</a>
          <button type="button" class="btn s sm" data-act="save" data-id="${esc(h.id)}">${savedIds.includes(String(h.id)) ? "★ Saved" : "☆ Save"}</button>
          <a class="btn s sm" href="planner.html?hospital=${encodeURIComponent(h.id)}">Book visit</a>
        </div>
      </article>`).join("") || '<p class="empty">No hospital records match these filters.</p>';
  }

  function syncLocality(value) {
    localityFilter = value || "";
    if ($("#mapLocality")) $("#mapLocality").value = localityFilter;
    $$("#locs .chip").forEach(c => c.classList.toggle("on", (c.dataset.l || "") === localityFilter));
    render();
  }

  $("#q").addEventListener("input", render);
  $("#spec").addEventListener("change", render);
  $("#mapLocality").addEventListener("change", e => syncLocality(e.target.value));
  $("#locs").addEventListener("click", e => { const chip=e.target.closest(".chip"); if(chip) syncLocality(chip.dataset.l); });
  $("#loc").addEventListener("click", () => toast("Distance sorting is unavailable because verified hospital coordinates are not populated yet."));
  $("#cards").addEventListener("click", e => {
    const save=e.target.closest('[data-act="save"]');
    if(save){e.stopPropagation();if(!Auth.current()){location.href=`login.html?next=${encodeURIComponent(location.pathname+location.search)}`;return;}
      const id=String(save.dataset.id),ids=saved().map(String);userStore.set("sc_saved",ids.includes(id)?ids.filter(x=>x!==id):[...ids,id]);render();return;}
    const card=e.target.closest(".hc");if(card&&!e.target.closest("a,button")){selectedId=card.dataset.id;render();}
  });
  $("#cards").addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.classList.contains("hc")){e.preventDefault();selectedId=e.target.dataset.id;render();}});

  (async()=>{
    $("#cards").innerHTML='<p class="empty">Loading hospital records from ShreeCare...</p>';
    try { H=await Data.loadHospitals();Data.H=H;fillFilters();render();if(window.Map_?.renderHospitals)Map_.renderHospitals(H);if(!H.length)$("#cards").innerHTML='<p class="empty">The backend is connected, but no hospital records were returned.</p>'; }
    catch(err){console.error(err);$("#cards").innerHTML=`<p class="empty">Could not load hospitals from the backend. ${esc(err.message)}</p>`;}
  })();
})();
