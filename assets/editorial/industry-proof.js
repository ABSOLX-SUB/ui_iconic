const lineIcon=path=>`<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;

// Circular orbit artwork, animated with transforms rather than a rendering loop.
function voiceSculpture(){
 return `<svg class="proof-orbit" viewBox="0 0 600 410" fill="none" xmlns="http://www.w3.org/2000/svg">
 <defs><radialGradient id="proof-orbit-core" cx=".3" cy=".25" r=".8"><stop stop-color="#c6c6c2"/><stop offset=".36" stop-color="#696965"/><stop offset=".78" stop-color="#262626"/><stop offset="1" stop-color="#111"/></radialGradient></defs>
 <g stroke="#d9d9d4" stroke-width="1"><circle cx="300" cy="205" r="80"/><circle cx="300" cy="205" r="119"/><circle cx="300" cy="205" r="161"/></g>
 <circle cx="300" cy="205" r="46" fill="url(#proof-orbit-core)"/>
 <g class="proof-orbit-track proof-orbit-inner"><circle cx="380" cy="205" r="6" fill="#171717" stroke="white" stroke-width="3"/></g>
 <g class="proof-orbit-track proof-orbit-middle"><circle cx="300" cy="86" r="8" fill="#73736e" stroke="white" stroke-width="3"/></g>
 <g class="proof-orbit-track proof-orbit-outer"><circle cx="139" cy="205" r="5" fill="#171717" stroke="white" stroke-width="3"/><circle cx="461" cy="205" r="3" fill="#a5a59f"/></g>
 </svg>`;
}

export function industryProof(){return `
<section class="h-section proof-section" id="h-case-study" aria-labelledby="cs-heading">
 <header class="proof-heading h-reveal">
  <div class="proof-eyebrow"><span class="h-kicker">THE ICORENIC EXPERIENCE</span><span>LOCAL VOICES / NEW POSSIBILITIES</span></div>
  <div class="proof-heading-grid"><h2 id="cs-heading">A familiar voice.<br><span>A useful next step.</span></h2><p>Bring your business closer to the people you serve. Start with Sinhala, your knowledge, and a conversation that feels familiar.</p></div>
 </header>
 <article class="proof-feature h-reveal" aria-labelledby="cs-title">
  <div class="proof-feature-main">
   <figure class="proof-art">
    <div class="proof-art-top"><span class="proof-status">MADE FOR THE WAY WE SPEAK</span><span aria-hidden="true">ICORENIC</span></div>
    <div class="proof-sculpture" aria-hidden="true">${voiceSculpture()}</div>
    <div class="proof-art-caption"><span class="proof-art-word">Every voice.<br>A connection.</span><div class="proof-mini-wave" aria-hidden="true">${Array.from({length:19},(_,i)=>'<i style="--bar:'+ (8+Math.round(Math.abs(Math.sin(i*.9))*26))+'px;--delay:'+(-i*.11)+'s"></i>').join('')}</div></div>
    <figcaption>VOICE VISUALIZATION / ILLUSTRATIVE</figcaption>
   </figure>
   <div class="proof-story">
    <div class="proof-partners"><span>ICORENIC Agent Space</span></div>
    <span class="proof-label">YOUR BUSINESS. YOUR CONVERSATION.</span>
    <h3 id="cs-title">A better hello.<br>In a familiar voice.</h3>
    <p>Create an agent in ICORENIC Agent Space around your services, everyday questions, and the way your customers speak. Explore support, appointments, and enquiries with a guided conversation.</p>
    <p class="proof-insight">Start with a simple <span lang="si">“ආයුබෝවන්.”</span><br>Make the next step feel easier.</p>
    <a class="proof-source" href="#product/agents">Explore ICORENIC Agent Space</a>
   </div>
  </div>
  <div class="proof-outcomes proof-product-highlights" aria-label="The icorenic approach">
   <div><span class="proof-label">01 / LANGUAGE</span><strong>Sinhala first.</strong><p>A familiar starting point for local conversations.</p></div>
   <div><span class="proof-label">02 / KNOWLEDGE</span><strong>Your context.</strong><p>Shape answers around your business information.</p></div>
   <div><span class="proof-label">03 / EXPERIENCE</span><strong>People matter.</strong><p>Plan a clear next step with your team.</p></div>
  </div>
 </article>
 <div class="proof-research h-reveal">
  <div class="proof-research-copy"><span class="h-kicker">START WITH ICORENIC</span><h3>One conversation.<br>A place to begin.</h3><p>Choose a customer journey, bring the details, and explore what a voice experience could do for your business.</p><a class="proof-research-link" href="#contact">Plan your first conversation</a></div>
  <ol class="proof-start-steps">
   <li><span>01</span><div><h4>Choose the moment.</h4><p>A service question, a booking enquiry, or a new customer.</p></div></li>
   <li><span>02</span><div><h4>Make it yours.</h4><p>Prepare your information, tone, and Sinhala examples.</p></div></li>
   <li><span>03</span><div><h4>Listen and refine.</h4><p>Try the conversation with your team before planning a pilot.</p></div></li>
  </ol>
 </div>
</section>
<section class="ic-vision-wrap" aria-labelledby="ic-vision-heading"><div class="ic-vision h-reveal">
 <div class="ic-vision-copy"><span class="h-kicker">MADE HERE. BUILT FOR WHAT’S NEXT.</span><h2 id="ic-vision-heading">A voice for<br>Sri Lanka.<br><span>A world of<br>possibility.</span></h2><p>Bring your words, your business, and your next idea closer to the people who matter.</p><a class="h-button h-button-light" href="#contact">Let’s talk</a></div>
 <div class="ic-vision-grid">
  <article>${lineIcon('<path d="M5 16v8m7-14v20m8-27v34m8-25v16m7-12v8"/>')}<h3>Built for real conversations.</h3><p>Build call agents, connect business tools over MCP, and integrate voice through the API.</p><div class="ic-product-links"><a href="#product/enterprise">ICORENIC Enterprise</a><a href="#product/agents">ICORENIC Agent Space</a><a href="#product/api">ICORENIC API</a></div></article>
  <article>${lineIcon('<circle cx="20" cy="20" r="15"/><ellipse cx="20" cy="20" rx="7" ry="15"/><path d="M5 20h30M8 11h24M8 29h24"/>')}<h3>Local language. Real connection.</h3><p>Plan customer conversations in the languages your community speaks.</p><div class="ic-language-list"><span lang="si">සිංහල</span><span lang="ta">தமிழ்</span><span>English</span></div></article>
  <article>${lineIcon('<path d="M8 5h18l6 6v24H8Z M26 5v7h6 M14 18h12 M14 24h12 M14 30h7"/>')}<h3>Your business, in context.</h3><p>Prepare product details, service policies, and approved answers. Give every conversation a useful starting point.</p><a href="#product-sheets">Prepare your knowledge</a></article>
  <article>${lineIcon('<path d="m20 3 13 6v10c0 8-6 14-13 18C13 33 7 27 7 19V9Z M13 20l5 5 10-11"/>')}<h3>Keep your people close.</h3><p>Start with a focused pilot. Review the answers, measure the experience, and plan a clear route to a person.</p><details><summary>A thoughtful launch <span aria-hidden="true">⌄</span></summary><ul><li>Choose one useful customer journey.</li><li>Test pronunciation, answers, and response time.</li><li>Define handoff and fallback paths.</li><li>Review outcomes before expanding.</li></ul></details></article>
 </div>
</div></section>`;}
