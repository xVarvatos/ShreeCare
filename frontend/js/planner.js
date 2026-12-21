/* Appointments, reminders, saved hospitals and healthcare budget. */
(() => {
  if (!$("#aps")) return;
  let H=Data.H;
  let appointments=userStore.get("sc_ap",[]),plans=userStore.get("sc_plans",[]);
  function render(){
    appointments=userStore.get("sc_ap",[]);plans=userStore.get("sc_plans",[]);const saved=userStore.get("sc_saved",[]);
    const upcoming=[...appointments].sort((a,b)=>a.d.localeCompare(b.d));
    $("#aps").innerHTML=upcoming.map(a=>`<div class="li"><span><b>${esc(a.d)}</b> · ${esc(hn(a.h)?.n||"Hospital")}<br><small>${esc(a.n||"")}</small></span><button type="button" data-del="ap" data-k="${esc(a.k)}" aria-label="Delete appointment">✕</button></div>`).join("")||'<p class="empty">No appointments yet.</p>';
    const today=new Date();today.setHours(0,0,0,0);const reminders=upcoming.map(a=>({a,days:Math.round((new Date(a.d+"T00:00")-today)/86400000)})).filter(x=>x.days>=0).slice(0,4);
    $("#rem").innerHTML=reminders.map(x=>`<div class="li"><span>🔔 ${x.days===0?"Today":x.days===1?"Tomorrow":"In "+x.days+" days"}: ${esc(hn(x.a.h)?.n||"Hospital")}</span></div>`).join("")||'<p class="empty">No upcoming reminders.</p>';
    $("#saved").innerHTML=saved.map(id=>`<div class="li"><span>★ ${esc(hn(id)?.n||"Hospital")}</span><button type="button" data-del="sv" data-k="${id}" aria-label="Remove saved hospital">✕</button></div>`).join("")||'<p class="empty">Save hospitals from Discover.</p>';
    const total=plans.reduce((sum,p)=>sum+(Number(p.hi)||0),0),budget=Number($("#bud").value)||0;
    $("#bt").textContent=inr(total)+(budget?" / "+inr(budget):"");$("#bb").style.width=(budget?Math.min(100,total/budget*100):0)+"%";$("#bb").style.background=budget&&total>budget?"#c24141":"";
    $("#plans").innerHTML=plans.map(p=>`<div class="li"><span>${esc(p.t)}<br><small>${esc(p.h)} · up to ${inr(p.hi)}</small></span><button type="button" data-del="pl" data-k="${esc(p.k)}" aria-label="Remove plan">✕</button></div>`).join("")||'<p class="empty">Save an estimate to track it here.</p>';
  }
  const params=new URLSearchParams(location.search);const selected=params.get("hospital");
  $("#ah").innerHTML=H.map(h=>`<option value="${h.id}">${esc(h.n)}</option>`).join("");if(selected&&hn(selected))$("#ah").value=selected;
  $("#ad").min=new Date().toISOString().slice(0,10);
  $("#apf").addEventListener("submit",e=>{e.preventDefault();if(!$("#ah").value){toast("Select a hospital after the backend records load");return;}if(!$("#ad").value){toast("Please select an appointment date");return;}appointments=userStore.get("sc_ap",[]);appointments.push({k:String(Date.now()),h:String($("#ah").value),d:$("#ad").value,n:$("#an").value});userStore.set("sc_ap",appointments);e.target.reset();if(selected&&hn(selected))$("#ah").value=selected;render();toast("Appointment added on this device");});
  $("#bud").value=userStore.get("sc_bud","");$("#bud").addEventListener("input",()=>{userStore.set("sc_bud",$("#bud").value);render();});
  document.addEventListener("click",e=>{const button=e.target.closest("[data-del]");if(!button)return;const key=button.dataset.k,type=button.dataset.del;if(type==="ap"){appointments=userStore.get("sc_ap",[]).filter(x=>x.k!==key);userStore.set("sc_ap",appointments);}if(type==="sv"){userStore.set("sc_saved",userStore.get("sc_saved",[]).filter(x=>String(x)!==String(key)));}if(type==="pl"){plans=userStore.get("sc_plans",[]).filter(x=>x.k!==key);userStore.set("sc_plans",plans);}render();});
  function renderHospitalOptions(message="Select a hospital") {
    $("#ah").innerHTML = H.length
      ? `<option value="">${esc(message)}</option>` + H.map(h=>`<option value="${h.id}">${esc(h.n)}</option>`).join("")
      : `<option value="">${esc(message)}</option>`;
    if (selected && hn(selected)) $("#ah").value = selected;
  }

  (async()=>{
    $("#ah").innerHTML = '<option value="">Loading hospitals...</option>';
    try {
      H = await Data.loadHospitals();
      Data.H = H;
      renderHospitalOptions();
      render();
      if (!H.length) toast("No hospital records were returned by the backend");
    } catch (error) {
      console.error("Could not load hospitals from ShreeCare API:", error);
      H = [];
      Data.H = H;
      renderHospitalOptions("Could not load hospitals — check backend connection");
      render();
      toast("Could not connect to the hospital API");
    }
  })();
})();
