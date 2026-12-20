/* Indicative medical cost estimator and save-to-planner action. */
(() => {
  if (!$("#rng")) return;
  let H=Data.H,T=Data.T;
  const colors=["#20A99A","#183B56","#5aa7d6","#e0a63a"],labels=["Consultation","Diagnostics","Procedure / stay","Medicines"];
  function populate(){
    $("#tr").innerHTML=T.map(t=>`<option value="${esc(t.id)}">${esc(t.n)}</option>`).join("");
    $("#eh").innerHTML=H.map(h=>`<option value="${h.id}">${esc(h.n)}</option>`).join("");
    const params=new URLSearchParams(location.search),hospital=params.get("hospital"),treatment=params.get("treatment");
    if(hospital&&hn(hospital))$("#eh").value=hospital;if(treatment&&T.some(t=>t.id===treatment))$("#tr").value=treatment;
  }
  function estimate(){
    const treatment=T.find(t=>t.id===$("#tr").value),hospital=hn($("#eh").value);if(!treatment||!hospital)return null;
    const values=treatment.b.map(value=>value*hospital.m),total=values.reduce((a,b)=>a+b,0),low=total*.85,high=total*1.25;
    $("#rng").textContent=`${inr(low)} – ${inr(high)}`;
    $("#seg").innerHTML=values.map((value,i)=>`<i style="background:${colors[i]}" data-w="${total?value/total*100:0}"></i>`).join("");
    $("#items").innerHTML=values.map((value,i)=>value?`<div class="row" style="--c:${colors[i]}"><span>${labels[i]}</span><b>${inr(value*.85)} – ${inr(value*1.25)}</b></div>`:"").join("");
    requestAnimationFrame(()=>requestAnimationFrame(()=>$("#seg").querySelectorAll("i").forEach(el=>el.style.width=el.dataset.w+"%")));
    return {treatment,hospital,low,high};
  }
  $("#tr").addEventListener("change",estimate);$("#eh").addEventListener("change",estimate);
  $("#savePlan").addEventListener("click",()=>{if(!Auth.current()){location.href=`login.html?next=${encodeURIComponent(location.pathname+location.search)}`;return;}const result=estimate();if(!result)return;const plans=userStore.get("sc_plans",[]);plans.push({k:String(Date.now()),t:result.treatment.n,h:result.hospital.n,hi:result.high,hospitalId:result.hospital.id,treatmentId:result.treatment.id});userStore.set("sc_plans",plans);toast("Plan saved to planner");});
  (async()=>{const [h,t]=await Promise.all([Data.api("/hospitals",Data.H),Data.api("/treatments",Data.T)]);H=Array.isArray(h)?h:Data.H;T=Array.isArray(t)?t:Data.T;Data.H=H;Data.T=T;populate();estimate();})();
})();
