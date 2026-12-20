/* ShreeCare AI-Powered Healthcare Navigation Assistant
 * Hybrid: Instant safety + symptom-to-specialty fallback + FastAPI /api/chat (LLM)
 * Scope: Navigation, general health info & specialty suggestions only. NEVER diagnoses.
 */
(() => {
  const chatBox = document.getElementById("chat");
  const fabButton = document.getElementById("fab");
  const messagesEl = document.getElementById("msgs");
  const chipsEl = document.getElementById("qs");
  const formEl = document.getElementById("cf");
  const inputEl = document.getElementById("ci");
  const closeBtn = document.getElementById("cx");

  if (!chatBox || !fabButton || !messagesEl || !chipsEl || !formEl || !inputEl) {
    return;
  }

  // Safely resolve internal links whether on index.html or inside pages/*.html
  function pageUrl(target) {
    const clean = String(target || "").replace(/^\/+/, "");
    if (!/^(pages\/)?[a-z0-9_-]+\.html(\?[a-z0-9_=&%-]*)?$/i.test(clean)) {
      return "";
    }
    const inPagesFolder = location.pathname.includes("/pages/");
    if (inPagesFolder) {
      return clean.replace(/^pages\//, "");
    }
    return clean.startsWith("pages/") ? clean : "pages/" + clean;
  }

  function currentPageName() {
    const parts = location.pathname.split("/");
    return parts[parts.length - 1] || "index.html";
  }

  function activeLang() {
    return window.currentLang === "hi" ? "hi" : "en";
  }

  // 1. EMERGENCY GUARDRAIL — runs locally FIRST, never waits for network or LLM
  const emergencyPattern =
    /emergency|ambulance|chest pain|heart attack|stroke|severe bleeding|unconscious|not breathing|difficulty breathing|can't breathe|urgent|आपात|एम्बुलेंस|इमरजेंसी|सीने में दर्द|दिल का दौरा|बेहोश|सांस लेने में तकलीफ|खून बहना|गंभीर/i;

  function emergencyResponse(lang) {
    if (lang === "hi") {
      return {
        reply:
          "आपात स्थिति में तुरंत 112 (या एम्बुलेंस के लिए 108) पर कॉल करें। चैट के जवाब का इंतज़ार न करें। 24x7 इमरजेंसी वाले अस्पताल आप खोजें पेज पर देख सकते हैं।",
        actions: [{ label: "अस्पताल खोजें", href: "hospitals.html" }],
        suggestions: ["खर्च अनुमान", "तुलना करें", "मेरा प्लानर"]
      };
    }
    return {
      reply:
        "If this is a medical emergency, call 112 immediately (or 108 for an ambulance). Do not wait for a chat reply. You can also view demo hospitals marked 24x7 Emergency in Discover.",
      actions: [{ label: "Open Discover", href: "hospitals.html" }],
      suggestions: ["Cost estimate", "Compare hospitals", "Open planner"]
    };
  }

  // 2. SYMPTOM → SPECIALTY MAPPER (guidance only, never a diagnosis)
  const specialtyRules = [
    {
      specialty: "Cardiology",
      pattern:
        /palpitation|irregular heartbeat|high bp|blood pressure|hypertension|cholesterol|cardiac|heart check|दिल|धड़कन|ब्लड प्रेशर|बीपी|कोलेस्ट्रॉल/i,
      en: "For heart-related concerns like palpitations or blood pressure checks, consider consulting a Cardiology specialist. (This is not a diagnosis—if you have severe chest pain or shortness of breath, call 112 or 108 immediately.)",
      hi: "धड़कन बढ़ने या ब्लड प्रेशर जैसी हृदय-संबंधी चिंताओं के लिए आप Cardiology (हृदय रोग) विशेषज्ञ से परामर्श कर सकते हैं। (यह निदान नहीं है—यदि तेज़ सीने में दर्द या सांस लेने में तकलीफ हो, तो तुरंत 112 या 108 पर कॉल करें।)"
    },
    {
      specialty: "Orthopedics",
      pattern:
        /knee|joint|bone|fracture|sprain|back pain|spine|shoulder|arthritis|ortho|घुटना|जोड़ों में दर्द|हड्डी|कमर दर्द|पीठ दर्द|मोच|फ्रैक्चर/i,
      en: "For bone, joint, back, or knee pain, an Orthopedics specialist is usually the right starting point. (This is navigation guidance, not a diagnosis.)",
      hi: "हड्डी, जोड़ों, कमर या घुटने के दर्द के लिए Orthopedics (हड्डी रोग) विशेषज्ञ से मिलना सामान्यतः उपयुक्त रहता है। (यह केवल मार्गदर्शन है, निदान नहीं।)"
    },
    {
      specialty: "Ophthalmology",
      pattern:
        /eye|vision|blurry|cataract|red eye|glasses|itchy eye|आंख|आँख|धुंधला|मोतियाबिंद|नज़र/i,
      en: "For vision changes, eye irritation, or cataract checks, consider consulting an Ophthalmology (eye) specialist. (This is not a diagnosis.)",
      hi: "नज़र में बदलाव, आँखों में जलन या मोतियाबिंद की जांच के लिए Ophthalmology (नेत्र रोग) विशेषज्ञ से परामर्श करें। (यह निदान नहीं है।)"
    },
    {
      specialty: "Maternity",
      pattern:
        /pregnan|maternity|delivery|prenatal|period|gynec|gynaec|women health|गर्भवती|गर्भावस्था|प्रसव|महिला|मातृत्व/i,
      en: "For pregnancy, prenatal care, or women’s health concerns, consider a Maternity / Obstetrics specialist. (This is not a diagnosis.)",
      hi: "गर्भावस्था, प्रसव पूर्व देखभाल या महिला स्वास्थ्य के लिए Maternity / स्त्री रोग विशेषज्ञ से परामर्श लें। (यह निदान नहीं है।)"
    },
    {
      specialty: "Pediatrics",
      pattern:
        /child|baby|infant|kid|toddler|vaccination|vaccine|pediatric|बच्चा|बच्चे|शिशु|टीका|टीकाकरण/i,
      en: "For health concerns, growth checks, or vaccinations involving infants or children, consider consulting a Pediatrics specialist. (This is not a diagnosis.)",
      hi: "शिशुओं या बच्चों की स्वास्थ्य समस्याओं, जांच या टीकाकरण के लिए Pediatrics (बाल रोग) विशेषज्ञ से परामर्श लें। (यह निदान नहीं है।)"
    },
    {
      specialty: "Surgery",
      pattern:
        /surgery|appendic|hernia|gallstone|lump|operation|ऑपरेशन|सर्जरी|हर्निया|अपेंडिक्स|गांठ/i,
      en: "For surgical evaluations or conditions like hernias or appendicitis questions, a General Surgery specialist can advise you after an in-person exam. (This is not a diagnosis.)",
      hi: "सर्जरी से जुड़ी सलाह, हर्निया या अपेंडिक्स जैसी स्थितियों के मूल्यांकन के लिए General Surgery विशेषज्ञ से मिलें। (यह निदान नहीं है।)"
    },
    {
      specialty: "General Medicine",
      pattern:
        /fever|cold|cough|flu|headache|stomach|acidity|fatigue|weakness|vomit|diarrhea|checkup|check-up|बुखार|खांसी|जुकाम|सिरदर्द|पेट दर्द|कमजोरी|थकान|उल्टी|दस्त|जांच/i,
      en: "For everyday symptoms like fever, cough, cold, headache, fatigue, or a routine check-up, start with a General Medicine physician who can evaluate you and refer you to a specialist if needed. (This is not a diagnosis.)",
      hi: "बुखार, खांसी, जुकाम, सिरदर्द, थकान या सामान्य स्वास्थ्य जांच के लिए General Medicine (सामान्य चिकित्सक) से शुरुआत करें। आवश्यकता होने पर वे विशेषज्ञ के पास भेज सकते हैं। (यह निदान नहीं है।)"
    }
  ];

  // 3. PLATFORM NAVIGATION RULES
  const navigationRules = [
    {
      pattern: /cost|price|estimate|fee|charge|bill|kharch|खर्च|कीमत|अनुमान|बिल/i,
      en: {
        reply:
          "Use the Cost Estimator to select a treatment and hospital. It shows an indicative range with consultation, diagnostics, procedure and medicine breakdown (sample data only).",
        actions: [{ label: "Open Cost Estimator", href: "estimator.html" }],
        suggestions: ["Compare hospitals", "Find hospitals", "Open planner"]
      },
      hi: {
        reply:
          "खर्च अनुमानक में इलाज और अस्पताल चुनकर आप परामर्श, जांच, प्रक्रिया और दवाइयों का अनुमानित खर्च देख सकते हैं। यह केवल नमूना डेटा है, वास्तविक शुल्क अस्पताल से पुष्टि करें।",
        actions: [{ label: "खर्च अनुमानक खोलें", href: "estimator.html" }],
        suggestions: ["तुलना करें", "अस्पताल खोजें", "मेरा प्लानर"]
      }
    },
    {
      pattern: /compare|versus|\bvs\b|difference|better|तुलना|अंतर/i,
      en: {
        reply:
          "On the Compare page you can view up to three hospitals side by side for one treatment—including indicative cost, rating, beds, facilities and insurance notes.",
        actions: [{ label: "Compare Hospitals", href: "comparison.html" }],
        suggestions: ["Cost estimate", "Find hospitals", "Open planner"]
      },
      hi: {
        reply:
          "तुलना पेज पर आप एक इलाज के लिए अधिकतम तीन अस्पतालों की अनुमानित लागत, रेटिंग, बेड, सुविधाओं और बीमा जानकारी की तुलना कर सकते हैं।",
        actions: [{ label: "अस्पतालों की तुलना करें", href: "comparison.html" }],
        suggestions: ["खर्च अनुमान", "अस्पताल खोजें", "मेरा प्लानर"]
      }
    },
    {
      pattern: /appoint|book|remind|planner|budget|saved|save|अपॉइंटमेंट|बुक|रिमाइंडर|प्लानर|बजट/i,
      en: {
        reply:
          "Open My Planner to manage appointments, reminders, saved hospitals, saved cost plans and your monthly healthcare budget. Planner requires demo login.",
        actions: [{ label: "Open Planner", href: "planner.html" }],
        suggestions: ["Find hospitals", "Cost estimate", "Compare hospitals"]
      },
      hi: {
        reply:
          "अपॉइंटमेंट, रिमाइंडर, सेव किए गए अस्पताल, खर्च योजना और मासिक बजट देखने के लिए मेरा प्लानर खोलें। इसके लिए डेमो लॉगिन आवश्यक है।",
        actions: [{ label: "मेरा प्लानर खोलें", href: "planner.html" }],
        suggestions: ["अस्पताल खोजें", "खर्च अनुमान", "तुलना करें"]
      }
    },
    {
      pattern:
        /hospital|doctor|near|clinic|map|bhopal|locality|specialty|kolar|arera|bhel|shyamla|new market|hoshangabad|अस्पताल|डॉक्टर|नज़दीक|पास|नक्शा/i,
      en: {
        reply:
          "Open Discover to search hospitals by name, specialty or Bhopal locality and explore them on the interactive Leaflet map. Listings are clearly marked as demo data.",
        actions: [{ label: "Discover Hospitals", href: "hospitals.html" }],
        suggestions: ["Cost estimate", "Compare hospitals", "Emergency"]
      },
      hi: {
        reply:
          "नाम, विशेषता या भोपाल के इलाके से अस्पताल खोजने के लिए खोजें पेज खोलें और इंटरैक्टिव Leaflet मैप देखें। सभी लिस्टिंग डेमो डेटा के रूप में चिह्नित हैं।",
        actions: [{ label: "अस्पताल खोजें", href: "hospitals.html" }],
        suggestions: ["खर्च अनुमान", "तुलना करें", "आपातकाल"]
      }
    },
    {
      pattern: /login|sign ?up|account|password|लॉगिन|साइन ?अप|खाता/i,
      en: {
        reply:
          "Demo login lets you save hospitals, cost plans and appointments separately for your profile on this device. Please do not use real passwords.",
        actions: [
          { label: "Log in", href: "login.html" },
          { label: "Sign up", href: "signup.html" }
        ],
        suggestions: ["Open planner", "Find hospitals", "Cost estimate"]
      },
      hi: {
        reply:
          "डेमो लॉगिन से आप अस्पताल, खर्च योजना और अपॉइंटमेंट अपने प्रोफ़ाइल में अलग से सेव कर सकते हैं। कृपया असली पासवर्ड का उपयोग न करें।",
        actions: [
          { label: "लॉगिन करें", href: "login.html" },
          { label: "साइन अप करें", href: "signup.html" }
        ],
        suggestions: ["मेरा प्लानर", "अस्पताल खोजें", "खर्च अनुमान"]
      }
    },
    {
      pattern: /hello|\bhi\b|hey|namaste|नमस्ते|हेलो/i,
      en: {
        reply:
          "Namaste! Tell me what you’re looking for—you can describe symptoms to find the right medical specialty, search Bhopal hospitals, estimate indicative costs, or plan visits. I do not provide a diagnosis.",
        actions: [{ label: "Explore Hospitals", href: "hospitals.html" }],
        suggestions: ["I have knee pain", "Find hospitals", "Cost estimate", "Compare hospitals", "Emergency"]
      },
      hi: {
        reply:
          "नमस्ते! आप अपने लक्षण बताकर सही मेडिकल विशेषज्ञ खोज सकते हैं, भोपाल में अस्पताल देख सकते हैं, या अनुमानित खर्च जान सकते हैं। मैं निदान नहीं करता।",
        actions: [{ label: "अस्पताल खोजें", href: "hospitals.html" }],
        suggestions: ["घुटने में दर्द है", "अस्पताल खोजें", "खर्च अनुमान", "तुलना करें", "आपातकाल"]
      }
    }
  ];

  function buildFallback(message, lang) {
    // Check symptom → specialty rules first
    for (const rule of specialtyRules) {
      if (rule.pattern.test(message)) {
        return {
          reply: lang === "hi" ? rule.hi : rule.en,
          actions: [
            {
              label: lang === "hi" ? `${rule.specialty} अस्पताल देखें` : `Find ${rule.specialty} Hospitals`,
              href: "hospitals.html"
            },
            {
              label: lang === "hi" ? "खर्च अनुमानक" : "Estimate Cost",
              href: "estimator.html"
            }
          ],
          suggestions:
            lang === "hi"
              ? ["खर्च अनुमान", "तुलना करें", "मेरा प्लानर", "आपातकाल"]
              : ["Cost estimate", "Compare hospitals", "Open planner", "Emergency"]
        };
      }
    }

    // Check navigation rules
    for (const rule of navigationRules) {
      if (rule.pattern.test(message)) {
        return rule[lang] || rule.en;
      }
    }

    // General default response
    if (lang === "hi") {
      return {
        reply:
          "मैं आपके लक्षणों के आधार पर उपयुक्त मेडिकल विशेषज्ञ सुझाने, भोपाल में अस्पताल खोजने, अनुमानित खर्च जानने और देखभाल योजना में मदद कर सकता हूँ। मैं निदान नहीं करता—सही सलाह के लिए डॉक्टर से मिलें। आपातकाल में 112 या 108 पर कॉल करें।",
        actions: [
          { label: "अस्पताल खोजें", href: "hospitals.html" },
          { label: "खर्च अनुमानक", href: "estimator.html" }
        ],
        suggestions: ["घुटने में दर्द है", "अस्पताल खोजें", "खर्च अनुमान", "आपातकाल"]
      };
    }
    return {
      reply:
        "I can help suggest relevant medical specialties based on symptoms (without diagnosing), find Bhopal hospitals, estimate indicative costs, and compare options. For medical advice, please consult a qualified doctor. For emergencies, call 112 or 108.",
      actions: [
        { label: "Discover Hospitals", href: "hospitals.html" },
        { label: "Cost Estimator", href: "estimator.html" }
      ],
      suggestions: ["I have knee pain", "Find hospitals", "Cost estimate", "Emergency"]
    };
  }

  function normalizeResponse(raw, fallbackObj) {
    if (typeof raw === "string") {
      return { reply: raw, actions: fallbackObj.actions || [], suggestions: fallbackObj.suggestions || null };
    }
    if (!raw || typeof raw !== "object") {
      return fallbackObj;
    }
    return {
      reply: raw.reply || raw.text || fallbackObj.reply,
      actions: Array.isArray(raw.actions) ? raw.actions : (fallbackObj.actions || []),
      suggestions: Array.isArray(raw.suggestions) ? raw.suggestions : (fallbackObj.suggestions || null)
    };
  }

  function addMessage(text, who, actions = []) {
    const bubble = document.createElement("div");
    bubble.className = "b " + who;
    bubble.textContent = text;

    if (who === "bot" && Array.isArray(actions) && actions.length > 0) {
      const actionWrap = document.createElement("div");
      actionWrap.className = "chat-actions";

      actions.forEach(action => {
        const href = pageUrl(action.href);
        if (!href || !action.label) return;
        const link = document.createElement("a");
        link.className = "chat-action-btn";
        link.href = href;
        link.textContent = action.label;
        actionWrap.appendChild(link);
      });

      if (actionWrap.children.length > 0) {
        bubble.appendChild(actionWrap);
      }
    }

    messagesEl.appendChild(bubble);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return bubble;
  }

  function defaultChips(lang) {
    return lang === "hi"
      ? ["घुटने में दर्द है", "अस्पताल खोजें", "खर्च अनुमान", "तुलना करें", "आपातकाल"]
      : ["I have knee pain", "Find hospitals", "Cost estimate", "Compare hospitals", "Emergency"];
  }

  function refreshChips(customList) {
    const list = Array.isArray(customList) && customList.length > 0 ? customList : defaultChips(activeLang());
    chipsEl.innerHTML = "";
    list.forEach(label => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = label;
      chipsEl.appendChild(btn);
    });
  }

  async function reply(message) {
    const lang = activeLang();
    addMessage(message, "me");

    // Step 1: Instant emergency check
    if (emergencyPattern.test(message)) {
      const urgent = emergencyResponse(lang);
      addMessage(urgent.reply, "bot", urgent.actions);
      refreshChips(urgent.suggestions);
      return;
    }

    // Step 2: Prepare fallback + typing indicator
    const localFallback = buildFallback(message, lang);
    const typingBubble = addMessage(lang === "hi" ? "टाइप कर रहा है..." : "Typing...", "bot typing");

    // Step 3: Send to FastAPI /api/chat (falls back automatically if offline)
    const raw = await window.Data.api("/chat", localFallback, {
      method: "POST",
      body: JSON.stringify({
        message,
        lang,
        page: currentPageName()
      })
    });

    typingBubble.remove();

    const result = normalizeResponse(raw, localFallback);
    addMessage(result.reply, "bot", result.actions);
    if (result.suggestions) {
      refreshChips(result.suggestions);
    }
  }

  function toggleChat(open) {
    chatBox.classList.toggle("open", open);
    fabButton.setAttribute("aria-expanded", String(open));
    if (open) inputEl.focus();
  }

  window.ShreeAssistant = { reply, refreshChips };

  fabButton.addEventListener("click", () => toggleChat(!chatBox.classList.contains("open")));
  if (closeBtn) closeBtn.addEventListener("click", () => toggleChat(false));

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && chatBox.classList.contains("open")) {
      toggleChat(false);
    }
  });

  formEl.addEventListener("submit", event => {
    event.preventDefault();
    const message = inputEl.value.trim();
    if (!message) return;
    inputEl.value = "";
    reply(message);
  });

  chipsEl.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button) reply(button.textContent);
  });

  refreshChips();
  addMessage(
    "Namaste! I’m the ShreeCare assistant. Tell me your symptoms to find a relevant specialty (no diagnosis), search Bhopal hospitals, estimate indicative costs, or plan visits. In an emergency, call 112 or 108.",
    "bot"
  );
})();
