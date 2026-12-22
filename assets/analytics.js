// Analytics: PostHog (EU cloud, Frankfurt) behind a small consent banner.
// Everyone is counted anonymously, with nothing stored in their browser. Only visitors who press "Allow"
// get cookies, which turns on session recordings and lets PostHog recognise them when they come back.
// Pages call window.track(name, properties) for their own events; any element with data-cookie-settings reopens the banner.
(function(){
  "use strict";
  const KEY="phc_CE2ibUPcEZMeHSnzUxaQP2xpcUVBJfPNDkwMyz4Aa9sd";                                   // PostHog project key (phc_...). Empty = analytics off.
  const HOST="https://eu.i.posthog.com",LIB="https://eu-assets.i.posthog.com/static/array.js";
  let ready=false;const queue=[];
  window.track=function(name,props){if(!KEY)return;if(ready)window.posthog.capture(name,props);else if(queue.length<200)queue.push([name,props])};
  if(!KEY)return;

  function banner(){
    if(document.getElementById("consent"))return;
    const b=document.createElement("div");b.id="consent";b.setAttribute("role","dialog");b.setAttribute("aria-label","Cookies");
    b.style.cssText="position:fixed;left:16px;bottom:16px;z-index:1000;max-width:300px;padding:12px 14px;background:#0b0b0d;color:#ecebe6;border:1px solid #5a5a60;font:12px/1.5 'Space Mono',Menlo,monospace";
    const p=document.createElement("p");p.style.margin="0";
    p.textContent="I count visits anonymously. With your OK I also set cookies and record how the page is used (clicks, scrolling), to see what works.";
    const row=document.createElement("div");row.style.cssText="display:flex;gap:8px;margin-top:10px";
    const mk=(label,solid,fn)=>{const x=document.createElement("button");x.type="button";x.textContent=label;
      x.style.cssText="font:inherit;cursor:pointer;padding:5px 10px;border:1px solid #ecebe6;background:"+(solid?"#ecebe6":"none")+";color:"+(solid?"#0b0b0d":"#ecebe6");
      x.onclick=()=>{fn();b.remove()};return x};
    row.append(mk("Allow",true,()=>window.posthog.opt_in_capturing()),mk("No thanks",false,()=>window.posthog.opt_out_capturing()));
    b.append(p,row);document.body.appendChild(b);
  }
  document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("[data-cookie-settings]");if(a){e.preventDefault();if(ready)banner()}});

  const s=document.createElement("script");s.src=LIB;s.async=true;
  s.onload=function(){
    window.posthog.init(KEY,{
      api_host:HOST,defaults:"2025-05-24",
      cookieless_mode:"on_reject",                 // no cookies or storage until the visitor allows them
      session_recording:{captureCanvas:{recordCanvas:true,canvasFps:4,canvasQuality:"0.4"}},   // so recordings show the canvas world
      loaded:function(ph){
        ready=true;for(const[n,pr]of queue.splice(0))ph.capture(n,pr);
        if(ph.get_explicit_consent_status()==="pending")banner();
      }
    });
  };
  document.head.appendChild(s);
})();
