/* ShreeCare shared frontend: data, API, utilities and site-wide interactions. */
(() => {
  const H = [
    {id:1,n:"Shyamla Hills Medical Centre",l:"Shyamla Hills",s:["Cardiology","General Medicine","Orthopedics"],r:4.5,beds:320,x:38,y:22,m:1.25,er:1,ins:"Cashless with major insurers",f:["ICU","24x7 Pharmacy","Cath Lab","Ambulance"]},
    {id:2,n:"Kolar Road Heart Institute",l:"Kolar Road",s:["Cardiology"],r:4.6,beds:180,x:30,y:66,m:1.4,er:1,ins:"Cashless, Ayushman accepted",f:["Cath Lab","ICU","Cardiac Rehab","Ambulance"]},
    {id:3,n:"New Market City Hospital",l:"New Market",s:["General Medicine","Surgery","Ophthalmology"],r:4.2,beds:150,x:55,y:44,m:.9,er:1,ins:"Ayushman and TPA accepted",f:["ICU","Eye OT","Lab","Pharmacy"]},
    {id:4,n:"Arera Colony Women & Child Care",l:"Arera Colony",s:["Maternity","Pediatrics"],r:4.4,beds:110,x:62,y:62,m:1.1,er:0,ins:"Cashless with select insurers",f:["NICU","Labour Suite","Lab","Pharmacy"]},
    {id:5,n:"BHEL Township Multispeciality",l:"BHEL",s:["General Medicine","Surgery","Maternity","Cardiology"],r:4.1,beds:260,x:82,y:30,m:.85,er:1,ins:"Government schemes and TPA",f:["ICU","Blood Bank","Dialysis","Ambulance"]},
    {id:6,n:"Hoshangabad Road Ortho & Spine",l:"Hoshangabad Road",s:["Orthopedics","Surgery"],r:4.3,beds:90,x:68,y:78,m:1.05,er:0,ins:"Cashless with major insurers",f:["Physio","Modular OT","Lab","Pharmacy"]}
  ];
  const T = [
    {id:"cardio",n:"Cardiac angiography",sp:"Cardiology",b:[1500,6000,0,2500]},
    {id:"knee",n:"Knee replacement (one knee)",sp:"Orthopedics",b:[2000,9000,170000,14000]},
    {id:"cat",n:"Cataract surgery (one eye)",sp:"Ophthalmology",b:[800,2500,22000,2000]},
    {id:"del",n:"Normal delivery",sp:"Maternity",b:[3000,6000,35000,8000]},
    {id:"app",n:"Appendectomy",sp:"Surgery",b:[1500,5500,55000,7000]},
    {id:"chk",n:"Full health check-up",sp:"General Medicine",b:[500,3500,0,0]}
  ];
  async function api(path, fallback, options={}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    try {
      const response = await fetch("/api" + path, {
        ...options, signal: controller.signal,
        headers: {"Content-Type":"application/json", ...(options.headers || {})}
      });
      clearTimeout(timer);
      if (!response.ok) throw new Error("API request failed");
      const result = await response.json();
      return result;
    } catch (error) {
      clearTimeout(timer);
      return fallback;
    }
  }
  window.Data = {H, T, api, hospitals: H, treatments: T};
  window.$ = selector => document.querySelector(selector);
  window.$$ = selector => [...document.querySelectorAll(selector)];
  window.esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  window.inr = value => "₹" + Math.max(0, Math.round((Number(value)||0)/100)*100).toLocaleString("en-IN");
  window.store = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (_) { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {} }
  };
  window.toast = message => { const el = $("#toast"); if (!el) return; el.textContent = message; el.classList.add("on"); setTimeout(() => el.classList.remove("on"), 2200); };
  window.hn = id => (window.Data.H || []).find(h => h.id == id);
  window.currentLang = "en";
  window.userKey = key => { const user=window.Auth?.current(); return user ? `${key}_${user.phone}` : key; };
  window.userStore = { get(key,fallback){return store.get(userKey(key),fallback);}, set(key,value){store.set(userKey(key),value);} };
  window.renderAuthNav = () => { const area=$("#authArea"); if(!area)return; const user=window.Auth?.current(); area.innerHTML=user?`<span class="nav-user">Hi, ${esc(user.name.split(" ")[0])}</span><button class="btn s sm" id="logoutBtn" type="button">Log out</button>`:`<a class="btn s sm" href="${location.pathname.includes('/pages/')?'':'pages/'}login.html?next=${encodeURIComponent(location.pathname+location.search)}">Log in</a><a class="btn p sm" href="${location.pathname.includes('/pages/')?'':'pages/'}signup.html">Sign up</a>`; const out=$("#logoutBtn");if(out)out.addEventListener('click',()=>{Auth.logout();toast('You have been logged out');renderAuthNav();}); };

  const translations = {hi:{tag:"आपका स्वास्थ्य साथी",h1a:"भोपाल के लिए स्वास्थ्य सेवा, अब आसान।",lead:"ShreeCare सही अस्पताल खोजने, इलाज का अनुमानित खर्च समझने, विकल्प तुलना करने और देखभाल की योजना बनाने में मदद करता है।",c1:"स्वास्थ्य सेवाएँ देखें",c2:"नज़दीकी अस्पताल खोजें",n1:"खोजें",n2:"खर्च",n3:"तुलना",n4:"प्लानर",d1:"सही अस्पताल, आपके पास।",d3:"जाने से पहले संभावित खर्च जानें।",d5:"आमने-सामने तुलना।",d6:"अपॉइंटमेंट, योजना और बजट एक जगह।"}};
  const originalText = new WeakMap();
  $$('[data-i]').forEach(el => originalText.set(el, el.innerHTML));
  function applyLanguage() {
    $$('[data-i]').forEach(el => { const key=el.dataset.i; el.innerHTML = currentLang === "hi" && translations.hi[key] ? translations.hi[key] : originalText.get(el); });
    document.documentElement.lang = currentLang;
    const lang = $("#lang"); if (lang) lang.textContent = currentLang === "en" ? "हि" : "EN";
    const input = $("#ci"); if (input) input.placeholder = currentLang === "hi" ? "हिन्दी या English में पूछें" : "Ask in English or हिन्दी";
    if (window.ShreeAssistant) window.ShreeAssistant.refreshChips();
  }
  const langButton = $("#lang");
  if (langButton) langButton.addEventListener("click", () => { currentLang = currentLang === "en" ? "hi" : "en"; applyLanguage(); });
  // ShreeCare is intentionally light-mode only.
  const burger=$("#burger"), links=$("#links");
  if(burger && links) burger.addEventListener("click",()=>{const open=links.classList.toggle("open");burger.setAttribute("aria-expanded",String(open));});
  if(links) links.addEventListener("click",e=>{if(e.target.closest("a")) links.classList.remove("open");});
  const revealObserver = "IntersectionObserver" in window ? new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("on");revealObserver.unobserve(entry.target);}}),{threshold:.12}) : null;
  $$(".rv").forEach(el=>revealObserver?revealObserver.observe(el):el.classList.add("on"));
  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(!entry.isIntersecting)return;
      $$(".links a").forEach(a=>a.classList.toggle("on",a.getAttribute("href")===entry.target.dataset.pageHref));
    }),{threshold:.5});
    $$("main section[id]").forEach(section=>sectionObserver.observe(section));
  }

  function hero3d() {
    const canvas=$("#three");
    if(!canvas || !window.THREE) return;
    const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer; try { renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true}); } catch (_) { return; }
    const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(45,1,.1,100); camera.position.z=7;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
    const group=new THREE.Group(); scene.add(group);
    const core=new THREE.Mesh(new THREE.SphereGeometry(1.5,48,48),new THREE.MeshStandardMaterial({color:0x20A99A,roughness:.25,metalness:.2,transparent:true,opacity:.85}));
    const wire=new THREE.Mesh(new THREE.IcosahedronGeometry(2.2,2),new THREE.MeshBasicMaterial({color:0x183B56,wireframe:true,transparent:true,opacity:.28}));
    const ring=new THREE.Mesh(new THREE.TorusGeometry(2.9,.02,12,120),new THREE.MeshBasicMaterial({color:0x20A99A})); ring.rotation.x=1.2; group.add(core,wire,ring);
    const positions=new Float32Array(300*3);
    for(let i=0;i<300;i++){const r=3+Math.random()*3,a=Math.random()*6.28,b=Math.acos(2*Math.random()-1);positions.set([r*Math.sin(b)*Math.cos(a),r*Math.sin(b)*Math.sin(a),r*Math.cos(b)],i*3);}
    const geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.BufferAttribute(positions,3));
    const particles=new THREE.Points(geometry,new THREE.PointsMaterial({color:0x20A99A,size:.05,transparent:true,opacity:.7}));scene.add(particles);
    scene.add(new THREE.AmbientLight(0xffffff,.8));const light=new THREE.PointLight(0xffffff,1.2);light.position.set(4,4,6);scene.add(light);
    let mx=0,my=0,scroll=0,visible=true;
    const resize=()=>{const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();group.position.x=w>860?2.3:0;group.scale.setScalar(w>860?1:.7);};
    resize();addEventListener("resize",resize);
    addEventListener("pointermove",e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;},{passive:true});
    addEventListener("scroll",()=>{scroll=Math.min(1,scrollY/innerHeight);},{passive:true});
    if("IntersectionObserver" in window)new IntersectionObserver(entries=>visible=entries[0].isIntersecting).observe(canvas);
    let time=0;const draw=()=>renderer.render(scene,camera);
    function loop(){if(!visible){requestAnimationFrame(loop);return;}time+=.01;core.scale.setScalar(1+Math.sin(time*4)*.03);wire.rotation.y=time*.4+scroll*3;wire.rotation.x=time*.2;ring.rotation.z=time*.5;particles.rotation.y=time*.08;group.rotation.y+=(mx*.8-group.rotation.y)*.04;group.rotation.x+=(my*.5-group.rotation.x)*.04;group.position.y=Math.sin(time)*.15-scroll*1.5;camera.position.z=7+scroll*3;draw();requestAnimationFrame(loop);}
    if(reduce)draw();else loop();
  }
  window.hero3d=hero3d;
  document.addEventListener("DOMContentLoaded",()=>{if($("#three"))hero3d();applyLanguage();window.renderAuthNav?.();if(window.Auth?.consumeWelcome())window.toast(`Welcome to ShreeCare, ${window.Auth.current()?.name.split(" ")[0]||""}!`);});
})();

  // Sliding teal indicator pill inside the desktop navigation bar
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
      pill.style.transform = `translate(${el.offsetLeft}px, ${el.offsetTop}px)`;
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

    // Position on the active page link after fonts settle
    requestAnimationFrame(resetToActive);
    setTimeout(resetToActive, 200);
  }

  document.addEventListener("DOMContentLoaded", initSlidingNavPill);
