
/* ShreeCare treatment cost estimator - frontend static data only */

(() => {
  if (!$("#rng")) return;

  const demo = window.TreatmentDemoData;

  if (!demo) {
    console.error("TreatmentDemoData not found. Check the script order in estimator.html.");
    $("#rng").textContent = "Data unavailable";
    $("#items").innerHTML =
      '<p class="empty">Could not load treatment data. Please check treatment-prices.js.</p>';
    return;
  }

  const H = demo.hospitals;
  const T = demo.treatments;

  // Keep the existing planner compatible with these hospitals.
  Data.H = H.map(h => ({
    id: h.id,
    n: h.name,
    l: h.location,
    m: h.factor
  }));

  Data.hospitals = Data.H;

  Data.T = T.map(t => ({
    treatment_id: t.id,
    treatment_name: t.name,
    category: t.category
  }));

  Data.treatments = Data.T;

  function populate() {
    $("#tr").innerHTML = T.map(t =>
      `<option value="${esc(t.id)}">${esc(t.name)}</option>`
    ).join("");

    $("#eh").innerHTML = H.map(h =>
      `<option value="${h.id}">${esc(h.name)} — ${esc(h.location)}</option>`
    ).join("");

    const params = new URLSearchParams(location.search);
    const selectedHospital = params.get("hospital");

    if (selectedHospital && H.some(h => String(h.id) === selectedHospital)) {
      $("#eh").value = selectedHospital;
    }
  }

  function estimate() {
    const treatmentId = $("#tr").value;
    const hospitalId = $("#eh").value;

    const result = demo.getEstimate(treatmentId, hospitalId);

    $("#seg").innerHTML = "";
    $("#items").innerHTML = "";

    if (!result) {
      $("#rng").textContent = "Not available";
      $("#items").innerHTML =
        '<p class="empty">Please select a treatment and hospital.</p>';
      return null;
    }

    $("#rng").textContent =
      `${inr(result.low)} – ${inr(result.high)}`;

    // Build the segmented cost bar.
    const total = result.total || 1;

    const segmentColors = [
      "#20A99A",
      "#4388C7",
      "#E6A23C",
      "#9675C9"
    ];

    $("#seg").innerHTML = result.components.map((item, index) => {
      const percentage = (item.amount / total) * 100;

      if (!item.amount) return "";

      return `
        <i
          title="${esc(item.name)}: ${inr(item.amount)}"
          style="
            width:${percentage}%;
            background:${segmentColors[index]};
          ">
        </i>
      `;
    }).join("");

    // Show the individual cost components.
    const rows = result.components.map((item, index) => `
      <div class="row" style="--c:${segmentColors[index]}">
        <span>${esc(item.name)}</span>
        <b>${inr(item.amount)}</b>
      </div>
    `).join("");

    $("#items").innerHTML = `
      <div class="row">
        <span>Treatment</span>
        <b>${esc(result.treatment.name)}</b>
      </div>

      <div class="row">
        <span>Category</span>
        <b>${esc(result.treatment.category)}</b>
      </div>

      <div class="row">
        <span>Hospital</span>
        <b>${esc(result.hospital.name)}</b>
      </div>

      ${rows}

      <div class="row">
        <span><strong>Estimated total</strong></span>
        <b>${inr(result.total)}</b>
      </div>
    `;

    return result;
  }

  $("#tr").addEventListener("change", estimate);
  $("#eh").addEventListener("change", estimate);

  // Save the selected estimate to the existing planner.
  const saveButton = $("#savePlan");

  if (saveButton) {
    saveButton.disabled = false;

    saveButton.addEventListener("click", () => {
      if (!Auth.current()) {
        location.href =
          `login.html?next=${encodeURIComponent(location.pathname + location.search)}`;
        return;
      }

      const result = estimate();
      if (!result) return;

      const plans = userStore.get("sc_plans", []);

      plans.push({
        k: String(Date.now()),
        t: result.treatment.name,
        h: result.hospital.name,
        hi: result.high,
        hospitalId: result.hospital.id,
        treatmentId: result.treatment.id
      });

      userStore.set("sc_plans", plans);
      toast("Estimate saved to your planner");
    });
  }

  populate();
  estimate();

})();
