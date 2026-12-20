/* Bilingual healthcare-navigation assistant and floating chat widget. It does not diagnose. */
(() => {
  if (!$("#chat") || !$("#fab")) return;
  const rules=[
    [/emergency|ambulance|urgent|आपात|एम्बुलेंस|इमरजेंसी/i,{en:"If this is an emergency, call 112 now (or 108 for an ambulance). Please seek urgent help. Hospitals marked 24x7 Emergency are listed in Discover.",hi:"आपात स्थिति में तुरंत 112 (या एम्बुलेंस के लिए 108) पर कॉल करें। तुरंत सहायता लें। 24x7 इमरजेंसी वाले अस्पताल खोजें पेज पर दिखते हैं."}],
    [/cost|price|estimate|kharch|खर्च|कीमत|अनुमान/i,{en:"Use the cost estimator to choose a treatment and hospital. It shows an indicative range based on sample data; confirm actual charges with the hospital.",hi:"खर्च अनुमानक में इलाज और अस्पताल चुनें। यह नमूना डेटा पर आधारित केवल अनुमानित रेंज दिखाता है; वास्तविक शुल्क अस्पताल से पुष्टि करें."}],
    [/compare|तुलना|versus|vs/i,{en:"The comparison page lets you compare up to three hospitals by indicative cost, listed specialties, rating and facilities.",hi:"तुलना पेज पर आप अधिकतम तीन अस्पतालों की अनुमानित लागत, विशेषताओं, रेटिंग और सुविधाओं की तुलना कर सकते हैं."}],
    [/appoint|book|remind|अपॉइंटमेंट|बुक|रिमाइंडर/i,{en:"Open My Planner to add appointments, review reminders, see saved hospitals and track your budget.",hi:"अपॉइंटमेंट, रिमाइंडर, सेव किए गए अस्पताल और बजट देखने के लिए मेरा प्लानर खोलें."}],
    [/hospital|doctor|near|find|अस्पताल|डॉक्टर|नज़दीक|पास/i,{en:"Open Discover to search hospitals by name, locality or specialty. The map is illustrative and not to scale.",hi:"नाम, इलाके या विशेषता से अस्पताल खोजने के लिए खोजें पेज खोलें। नक्शा केवल उदाहरण है, वास्तविक पैमाने पर नहीं."}],
    [/hello|hi\b|hey|नमस्ते|हेलो/i,{en:"Hello! I can help you navigate hospital discovery, indicative costs, comparisons and care planning. I cannot diagnose or replace a clinician.",hi:"नमस्ते! मैं अस्पताल खोजने, अनुमानित खर्च, तुलना और देखभाल की योजना बनाने में मदद कर सकता हूँ। मैं निदान या डॉक्टर की सलाह नहीं देता."}]
  ];
  function add(message,who){const bubble=document.createElement("div");bubble.className="b "+who;bubble.textContent=message;$("#msgs").append(bubble);$("#msgs").scrollTop=$("#msgs").scrollHeight;}
  function fallback(message){for(const [pattern,answer] of rules)if(pattern.test(message))return {text:answer[currentLang]||answer.en};return {text:currentLang==="hi"?"मैं अस्पताल खोजने, अनुमानित खर्च, तुलना और योजना में मदद कर सकता हूँ। मैं निदान नहीं करता। चिकित्सा सलाह के लिए डॉक्टर से संपर्क करें।":"I can help with hospital discovery, indicative costs, comparisons and planning. I do not diagnose. Please consult a qualified healthcare professional for medical advice."};}
  async function reply(message){add(message,"me");const local=fallback(message);const response=await Data.api("/chat",local,{method:"POST",body:JSON.stringify({message,lang:currentLang})});const answer=typeof response==="string"?response:(response.text||response.reply||local.text);add(answer,"bot");}
  function refreshChips(){const quick=currentLang==="hi"?["अस्पताल खोजें","खर्च अनुमान","आपातकाल"]:["Find hospitals","Cost estimate","Emergency"];$("#qs").innerHTML=quick.map(q=>`<button type="button">${q}</button>`).join("");}
  window.ShreeAssistant={reply,refreshChips};
  const toggle=open=>{$("#chat").classList.toggle("open",open);$("#fab").setAttribute("aria-expanded",String(open));if(open)$("#ci").focus();};
  $("#fab").addEventListener("click",()=>toggle(!$("#chat").classList.contains("open")));$("#cx").addEventListener("click",()=>toggle(false));
  const askFooter=$("#askF");if(askFooter)askFooter.addEventListener("click",e=>{e.preventDefault();toggle(true);});
  $("#cf").addEventListener("submit",e=>{e.preventDefault();const input=$("#ci"),message=input.value.trim();if(!message)return;input.value="";reply(message);});
  $("#qs").addEventListener("click",e=>{const button=e.target.closest("button");if(button)reply(button.textContent);});
  refreshChips();add("Namaste! I’m the ShreeCare assistant. I can help you find hospitals, understand indicative costs and plan visits. I cannot diagnose or provide medical advice.","bot");
})();
