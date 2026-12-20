/* Demo-only authentication. Never use real passwords on this prototype. */
(() => {
  const USERS_KEY="sc_users", SESSION_KEY="sc_sess";
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch(_){return fallback}};
  const write=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
  const bytesToHex=bytes=>Array.from(new Uint8Array(bytes)).map(b=>b.toString(16).padStart(2,"0")).join("");
  function sha256Fallback(text){
    // Small SHA-256 fallback for browsers where SubtleCrypto is unavailable (for example file:// previews).
    const K=[1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298];
    const H=[1779033703,3144134277,1013904242,2773480762,1359893119,2600822924,528734635,1541459225];
    const bytes=Array.from(unescape(encodeURIComponent(text)),c=>c.charCodeAt(0));const bitLen=bytes.length*8;bytes.push(128);while(bytes.length%64!==56)bytes.push(0);for(let i=7;i>=0;i--)bytes.push(Math.floor(bitLen/2**(i*8))&255);
    const rotr=(x,n)=>(x>>>n)|(x<<(32-n));
    for(let offset=0;offset<bytes.length;offset+=64){const w=new Array(64);for(let i=0;i<16;i++){const j=offset+i*4;w[i]=((bytes[j]<<24)|(bytes[j+1]<<16)|(bytes[j+2]<<8)|bytes[j+3])>>>0;}for(let i=16;i<64;i++){const a=w[i-15],b=w[i-2],s0=rotr(a,7)^rotr(a,18)^(a>>>3),s1=rotr(b,17)^rotr(b,19)^(b>>>10);w[i]=(w[i-16]+s0+w[i-7]+s1)>>>0;}
      let [a,b,c,d,e,f,g,h]=H;for(let i=0;i<64;i++){const S1=rotr(e,6)^rotr(e,11)^rotr(e,25),ch=(e&f)^(~e&g),t1=(h+S1+ch+K[i]+w[i])>>>0,S0=rotr(a,2)^rotr(a,13)^rotr(a,22),maj=(a&b)^(a&c)^(b&c),t2=(S0+maj)>>>0;h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;}[a,b,c,d,e,f,g,h].forEach((v,i)=>H[i]=(H[i]+v)>>>0);
    }return H.map(v=>v.toString(16).padStart(8,"0")).join("");
  }
  async function hash(password,salt){
    const input=`${salt}:${password}`;
    if(window.crypto?.subtle){const data=new TextEncoder().encode(input);return bytesToHex(await crypto.subtle.digest("SHA-256",data));}
    return sha256Fallback(input);
  }
  const current=()=>{const session=read(SESSION_KEY,null);if(!session)return null;return read(USERS_KEY,[]).find(u=>u.phone===session.phone)||null;};
  const nextUrl=()=>{const next=new URLSearchParams(location.search).get("next");return next&&next.startsWith("/")&&!next.startsWith("//")?next:"planner.html";};
  const redirectAfterLogin=()=>{const next=new URLSearchParams(location.search).get("next");location.href=next&&next.startsWith("/")&&!next.startsWith("//")?next:"planner.html";};
  window.Auth={current,logout(){localStorage.removeItem(SESSION_KEY);},consumeWelcome(){const session=read(SESSION_KEY,null);if(session?.welcome){session.welcome=false;write(SESSION_KEY,session);return true;}return false;},async signup({name,phone,password}){const users=read(USERS_KEY,[]);if(users.some(u=>u.phone===phone))throw Error("An account with this mobile number already exists.");const salt=window.crypto?.getRandomValues?bytesToHex(crypto.getRandomValues(new Uint8Array(16))):`${Date.now()}-${Math.random().toString(36).slice(2)}`;users.push({name:name.trim(),phone,salt,hash:await hash(password,salt)});write(USERS_KEY,users);write(SESSION_KEY,{phone,createdAt:Date.now(),welcome:true});},async login({phone,password}){const user=read(USERS_KEY,[]).find(u=>u.phone===phone);if(!user||user.hash!==await hash(password,user.salt))throw Error("Mobile number or password is incorrect.");write(SESSION_KEY,{phone,createdAt:Date.now(),welcome:true});}};
  const phoneValid=value=>/^[6-9]\d{9}$/.test(value);
  document.addEventListener("DOMContentLoaded",()=>{
    if(document.body.dataset.protected==="true"&&!current()){location.replace(`login.html?next=${encodeURIComponent(location.pathname+location.search)}`);return;}
    const login=document.querySelector("#loginForm"),signup=document.querySelector("#signupForm");
    const nextParam=new URLSearchParams(location.search).get("next");
    document.querySelectorAll('a[href="signup.html"],a[href="login.html"]').forEach(link=>{if(nextParam)link.href+=`?next=${encodeURIComponent(nextParam)}`;});
    document.querySelectorAll("[data-toggle-password]").forEach(button=>button.addEventListener("click",()=>{const input=document.getElementById(button.dataset.togglePassword);if(input){input.type=input.type==="password"?"text":"password";button.textContent=input.type==="password"?"Show":"Hide";}}));
    if(login)login.addEventListener("submit",async e=>{e.preventDefault();const error=document.querySelector("#authError");error.textContent="";const phone=document.querySelector("#phone").value.trim(),password=document.querySelector("#password").value;if(!phoneValid(phone)){error.textContent="Enter a valid 10-digit Indian mobile number starting with 6–9.";return;}try{await Auth.login({phone,password});location.href=nextUrl();}catch(err){error.textContent=err.message;}});
    if(signup)signup.addEventListener("submit",async e=>{e.preventDefault();const error=document.querySelector("#authError");error.textContent="";const name=document.querySelector("#name").value.trim(),phone=document.querySelector("#phone").value.trim(),password=document.querySelector("#password").value,confirm=document.querySelector("#confirmPassword").value;if(name.length<2){error.textContent="Please enter your full name.";return;}if(!phoneValid(phone)){error.textContent="Enter a valid 10-digit Indian mobile number starting with 6–9.";return;}if(password.length<6){error.textContent="Password must be at least 6 characters.";return;}if(password!==confirm){error.textContent="Passwords do not match.";return;}try{await Auth.signup({name,phone,password});location.href=nextUrl();}catch(err){error.textContent=err.message;}});
  });
})();
