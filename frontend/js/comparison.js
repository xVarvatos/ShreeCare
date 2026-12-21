
/* ShreeCare Treatment and Hospital Comparison
   Uses frontend static sample data only. */

(() => {
  if (!$("#cmp")) return;

  const demo = window.TreatmentDemoData;

  if (!demo) {
    console.error("TreatmentDemoData not found. Check script order.");

    $("#cmp").innerHTML = `
      <p class="empty">
        Comparison data could not be loaded.
        Please check treatment-prices.js.
      </p>
    `;
    return;
  }

  const H = demo.hospitals;
  const T = demo.treatments;

  function populate() {
    $("#ct").innerHTML = T.map(t => `
      <option value="${esc(t.id)}">
        ${esc(t.name)}
      </option>
    `).join("");

    ["#c1", "#c2", "#c3"].forEach((selector, index) => {
      $(selector).innerHTML = H.map(h => `
        <option value="${h.id}">
          ${esc(h.name)}
        </option>
      `).join("");

      if (H[index]) {
        $(selector).value = H[index].id;
      }
    });
  }

  function formatMoney(value) {
    return inr(value);
  }

  function renderHospitalCard(hospital, result) {
    if (!result) {
      return `
        <article class="cc glass">
          <h3>${esc(hospital.name)}</h3>
          <p class="empty">Cost estimate unavailable.</p>
        </article>
      `;
    }

    const componentColors = [
      "#20A99A",
      "#4388C7",
      "#E6A23C",
      "#9675C9"
    ];

    const componentsHTML = result.components.map((item, index) => `
      <div class="row">
        <span>
          <i style="
            display:inline-block;
            width:9px;
            height:9px;
            border-radius:50%;
            background:${componentColors[index]};
            margin-right:7px;
          "></i>
          ${esc(item.name)}
        </span>

        <b>${formatMoney(item.amount)}</b>
      </div>
    `).join("");

    return `
      <article class="cc glass">
        <h3>${esc(hospital.name)}</h3>

        <div class="meta">
          ${esc(hospital.location)}
        </div>

        <div class="divider"></div>

        <h4>Hospital-specific Treatment Cost</h4>

        <div class="row">
          <span>Estimated total</span>
          <b>${formatMoney(result.total)}</b>
        </div>

        ${componentsHTML}

        <div class="divider"></div>

        <div class="row">
          <span>Estimated lower range</span>
          <b>${formatMoney(result.low)}</b>
        </div>

        <div class="row">
          <span>Estimated upper range</span>
          <b>${formatMoney(result.high)}</b>
        </div>

        <p class="empty">
          Indicative sample estimate only.
          These are not confirmed hospital quotations.
        </p>
      </article>
    `;
  }

  function compare() {
    const treatmentId = $("#ct").value;

    const treatment = T.find(
      t => String(t.id) === String(treatmentId)
    );

    const selectedIds = ["#c1", "#c2", "#c3"]
      .map(selector => $(selector).value);

    const uniqueIds = [...new Set(selectedIds)];

    const chosenHospitals = uniqueIds
      .map(id => H.find(h => String(h.id) === String(id)))
      .filter(Boolean);

    if (!treatment) {
      $("#cmp").innerHTML = `
        <p class="empty">Please select a treatment.</p>
      `;
      return;
    }

    if (!chosenHospitals.length) {
      $("#cmp").innerHTML = `
        <p class="empty">Please select at least one hospital.</p>
      `;
      return;
    }

    const hospitalCards = chosenHospitals.map(hospital => {
      const result = demo.getEstimate(treatment.id, hospital.id);

      return renderHospitalCard(hospital, result);
    }).join("");

    $("#cmp").innerHTML = `
      <article class="cc glass">
        <h3>${esc(treatment.name)}</h3>

        <div class="meta">
          Category: ${esc(treatment.category)}
        </div>

        <p>
          Compare the indicative cost components
          for your selected hospitals.
        </p>
      </article>

      ${hospitalCards}
    `;
  }

  ["#ct", "#c1", "#c2", "#c3"].forEach(selector => {
    const element = $(selector);

    if (element) {
      element.addEventListener("change", compare);
    }
  });

  populate();
  compare();

})();
