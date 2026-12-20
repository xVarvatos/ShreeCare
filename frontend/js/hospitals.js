/* Hospital discovery, map, filters and saved hospitals. */
(() => {
  if (!$("#cards")) return;
  let H=Data.H, selectedId=null, localityFilter="", near=new URLSearchParams(location.search).get("near")==="1";
  const saved=()=>userStore.get("sc_saved",[]);
  function fillFilters(){
    const specialties=[...new Set(H.flatMap(h=>h.s))].sort();
    $("#spec").innerHTML='<option value="">All specialties</option>'+specialties.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join("");
    const localities=["Shyamla Hills","Kolar Road","New Market","Arera Colony","BHEL","Hoshangabad Road"];
    const mapSelect=$("#mapLocality");if(mapSelect)mapSelect.value=localityFilter;
    $("#locs").innerHTML=['All',...localities].map(l=>`<button type="button" class="chip${l==="All"?" on":""}" data-l="${l==="All"?"":esc(l)}">${esc(l)}</button>`).join("");
  }
  function render(){
    const query=$("#q").value.toLowerCase(), specialty=$("#spec").value;
    let list=H.filter(h=>(!specialty||h.s.includes(specialty))&&(!localityFilter||h.l===localityFilter)&&(!query||(h.n+h.l+h.s.join(" ")).toLowerCase().includes(query)));
    if(near)list=[...list].sort((a,b)=>Math.hypot(a.x-50,a.y-45)-Math.hypot(b.x-50,b.y-45));
    const savedIds=saved();
    $("#cards").innerHTML=list.map(h=>`<article class="hc glass${h.id===selectedId?" sel":""}" data-id="${h.id}" tabindex="0"><h3>${esc(h.n)} <span class="demo-label">Demo data</span></h3><div class="meta">📍 ${esc(h.l)}, Bhopal · ★ ${h.r} · ${h.beds} beds</div><div class="tags">${h.s.map(s=>`<span class="tag">${esc(s)}</span>`).join("")}${h.er?'<span class="tag er">24x7 Emergency</span>':""}</div><div class="meta">${esc(h.ins)}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn p sm" href="estimator.html?hospital=${h.id}">Estimate cost</a><button type="button" class="btn s sm" data-act="save" data-id="${h.id}">${savedIds.includes(h.id)?"★ Saved":"☆ Save"}</button><a class="btn s sm" href="planner.html?hospital=${h.id}">Book visit</a></div></article>`).join("")||'<p class="empty">No hospitals match. Try clearing filters.</p>';
  }
  function select(id){selectedId=Number(id);render();const card=$(`.hc[data-id="${id}"]`);if(card)card.scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});}
  $("#q").addEventListener("input",render);$("#spec").addEventListener("change",render);
  $("#locs").addEventListener("click",e=>{const chip=e.target.closest(".chip");if(!chip)return;localityFilter=chip.dataset.l||"";$$('#locs .chip').forEach(c=>c.classList.toggle("on",c===chip));render();});
  $("#loc").addEventListener("click",()=>{near=true;render();toast("Sorted by approximate city-centre proximity (demo)");});
  $("#mapLocality")?.addEventListener("change",e=>{localityFilter=e.target.value;$$("#locs .chip").forEach(c=>c.classList.toggle("on",(c.dataset.l||"")===localityFilter));render();});
  document.addEventListener("shreecare:locality",e=>{localityFilter=e.detail.locality;$("#mapLocality").value=localityFilter;$$("#locs .chip").forEach(c=>c.classList.toggle("on",(c.dataset.l||"")===localityFilter));render();});
  $("#cards").addEventListener("click",e=>{const save=e.target.closest('[data-act="save"]');if(save){e.stopPropagation();if(!Auth.current()){location.href=`login.html?next=${encodeURIComponent(location.pathname+location.search)}`;return;}const id=Number(save.dataset.id),ids=userStore.get("sc_saved",[]);userStore.set("sc_saved",ids.includes(id)?ids.filter(x=>x!==id):[...ids,id]);render();toast("Saved hospitals updated");return;}const card=e.target.closest(".hc");if(card&&!e.target.closest("a,button"))select(card.dataset.id);});

  $("#cards").addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.classList.contains("hc")){e.preventDefault();select(e.target.dataset.id);}});
  (async()=>{const result=await Data.api("/hospitals",Data.H);H=Array.isArray(result)?result:Data.H;Data.H=H;fillFilters();render();if(window.Map_&&Array.isArray(result))Map_.renderHospitals(result);})();
})();
