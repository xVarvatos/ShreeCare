/* Leaflet map module. Locality pins are approximate; never treat them as hospital coordinates. */
(() => {
  if (!document.querySelector("#bhopalMap") || !window.L) return;
  const localities={"Shyamla Hills":[23.238,77.392],"Kolar Road":[23.178,77.420],"New Market":[23.232,77.402],"Arera Colony":[23.213,77.435],"BHEL":[23.265,77.465],"Hoshangabad Road":[23.185,77.455]};
  const safe=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;", "\'":"&#39;"}[ch]));
  const map=L.map("bhopalMap",{scrollWheelZoom:false}).setView([23.230,77.410],11);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
  const layer=L.layerGroup().addTo(map),select=document.querySelector("#mapLocality");
  Object.keys(localities).forEach(name=>{const option=document.createElement("option");option.value=name;option.textContent=name;select.append(option);const [lat,lng]=localities[name];L.marker([lat,lng]).addTo(layer).bindPopup(`<strong>${name}</strong><br><small>Approximate locality marker · demo</small><br><button type="button" class="map-show" data-locality="${name}">Show hospitals here</button>`);});
  map.on("popupopen",event=>{const button=event.popup.getElement().querySelector(".map-show");if(button)button.addEventListener("click",()=>{select.value=button.dataset.locality;select.dispatchEvent(new Event("change"));});});
  select.addEventListener("change",()=>{if(!select.value){map.setView([23.230,77.410],11);return;}map.setView(localities[select.value],14);document.dispatchEvent(new CustomEvent("shreecare:locality",{detail:{locality:select.value}}));});
  window.Map_={renderHospitals(records){records.forEach(h=>{if(!Number.isFinite(Number(h.lat))||!Number.isFinite(Number(h.lng)))return;L.marker([Number(h.lat),Number(h.lng)]).addTo(layer).bindPopup(`<strong>${safe(h.name||"Hospital")}</strong><br>${safe(h.locality||"")}<br><small>Hospital record supplied by connected data</small>`);});}};
  setTimeout(()=>map.invalidateSize(),250);
})();
