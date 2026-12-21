
/* ShreeCare: static treatment and hospital sample data.
   These figures are illustrative estimates, not hospital quotations. */

(() => {
  const hospitals = [
    { id: 1, name: "JK Hospital", location: "Sarvadharam, Kolar Road", factor: 1.08 },
    { id: 2, name: "Rudraksha Multispeciality Hospital", location: "80 Feet Road, Mandakini Society", factor: 1.02 },
    { id: 3, name: "Ram Krishna Medical College Hospital", location: "Inayatpur, Kolar Road", factor: 1.12 },
    { id: 4, name: "Arihant Kidney & Multispeciality Hospital", location: "Akbarpur, Kolar Road", factor: 1.05 },
    { id: 5, name: "Shree Vinayak Hospital", location: "Mandakini Colony", factor: 0.96 },
    { id: 6, name: "Orthocare Hospital", location: "Danish Kunj Chouraha", factor: 1.00 },
    { id: 7, name: "Galaxy Hospital", location: "Banjari, Danish Kunj", factor: 1.10 },
    { id: 8, name: "Medicare Hospital", location: "Lalita Nagar, Kolar Road", factor: 0.94 },
    { id: 9, name: "R.R. Hospital", location: "80 Feet Road, Kolar", factor: 0.98 },
    { id: 10, name: "Anupam Hospital", location: "Vineet Kunj, Kolar Road", factor: 1.04 }
  ];

  // Base sample amounts in INR:
  // Consultation, Diagnostics, Procedure / Stay, Medicines
  const treatments = [
    {
      id: "angiography",
      name: "Cardiac Angiography",
      category: "Cardiology",
      components: [800, 6000, 18000, 2500]
    },
    {
      id: "knee-replacement",
      name: "Knee Replacement",
      category: "Orthopedics",
      components: [1000, 12000, 180000, 18000]
    },
    {
      id: "cataract",
      name: "Cataract Surgery",
      category: "Ophthalmology",
      components: [500, 2500, 28000, 3000]
    },
    {
      id: "normal-delivery",
      name: "Normal Delivery",
      category: "Maternity",
      components: [1000, 6000, 35000, 7000]
    },
    {
      id: "appendectomy",
      name: "Appendectomy",
      category: "Surgery",
      components: [1000, 8000, 65000, 8000]
    },
    {
      id: "health-checkup",
      name: "Full Body Health Check-up",
      category: "General Medicine",
      components: [500, 3500, 0, 1000]
    },
    {
      id: "dialysis",
      name: "Dialysis (One Session)",
      category: "Nephrology",
      components: [500, 1200, 1800, 500]
    }
  ];

  const componentNames = [
    "Consultation",
    "Diagnostics",
    "Procedure / Stay",
    "Medicines"
  ];

  function roundToHundred(amount) {
    return Math.round(amount / 100) * 100;
  }

  function getEstimate(treatmentId, hospitalId) {
    const treatment = treatments.find(t => t.id === treatmentId);
    const hospital = hospitals.find(h => String(h.id) === String(hospitalId));

    if (!treatment || !hospital) return null;

    const components = treatment.components.map((baseAmount, index) => ({
      name: componentNames[index],
      amount: roundToHundred(baseAmount * hospital.factor)
    }));

    const total = components.reduce((sum, item) => sum + item.amount, 0);

    return {
      treatment,
      hospital,
      components,
      total,
      low: roundToHundred(total * 0.85),
      high: roundToHundred(total * 1.15)
    };
  }

  window.TreatmentDemoData = {
    hospitals,
    treatments,
    componentNames,
    getEstimate
  };
})();
