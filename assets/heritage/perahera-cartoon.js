// One shared cast and ground line across three contiguous animated panels.
const C={ink:'#3c201c',skin:'#dca34e',paper:'#fff5df',red:'#a52b2c',gold:'#e7bf70'};
const flower=(x,y,r=16)=>`<g transform="translate(${x} ${y})" fill="${C.paper}" stroke="${C.gold}" stroke-width="1.5">${Array.from({length:8},(_,i)=>`<ellipse cy="-10" rx="4" ry="9" transform="rotate(${i*45})"/>`).join('')}<circle r="6" fill="${C.red}"/><circle r="2" fill="${C.gold}"/></g>`;
function person(x,kind,phase,pid){
 const dance=kind==='dancer',flag=kind==='flag',umbrella=kind==='parasol';
 return `<g transform="translate(${x} 113)" class="p-person" style="--beat:${phase}s">
 <ellipse cx="49" cy="260" rx="39" ry="4" fill="#45161a" stroke="none" opacity=".22"/>
 <g class="p-bob">
 <g class="p-leg p-leg-back"><path d="M62 165L72 211L57 246L78 249Q87 256 73 258L47 258Q40 255 44 244L54 208L45 174Z" fill="${C.skin}"/><path d="M46 241L61 245" fill="none"/></g>
 <g class="p-leg p-leg-front"><path d="M39 168L32 213L22 248L3 250Q-6 257 8 259L36 259L48 215L57 176Z" fill="${C.skin}"/><path d="M23 242L39 247" fill="none"/></g>
 <path d="${dance?'M25 115Q50 105 76 116L101 192Q50 217 0 191Z':'M24 114L76 116L83 221Q57 230 28 222L14 206Z'}" fill="url(#${pid}-cloth)"/>
 <path d="${dance?'M12 168Q50 182 89 169M5 187Q50 205 96 188':'M25 126Q48 172 77 206M24 146Q38 192 72 221'}" fill="none" stroke="${C.red}" stroke-width="3"/>
 ${dance?'<path d="M29 124L18 190M42 126L39 199M55 126L60 199M68 124L81 192" fill="none" stroke="#a52b2c" stroke-width="1.5"/>':''}
 <path d="M29 63Q49 54 69 65L77 117Q50 132 22 116Z" fill="${C.skin}"/>
 <path d="M31 64L25 102L46 117L69 101L65 65" fill="none" stroke="${C.paper}" stroke-width="9"/>
 ${dance?'<path d="M28 75Q48 101 70 75L67 103L48 113L28 100Z" fill="#fff5df"/><path d="M32 80L48 101L65 80M30 93L67 93" fill="none" stroke="#d6a447" stroke-width="3"/>':''}
 <path d="M21 111Q50 119 79 111L80 125Q49 133 20 125Z" fill="${C.red}"/>
 ${[28,40,52,64,76].map(cx=>`<circle cx="${cx}" cy="120" r="3" fill="${C.gold}" stroke="none"/>`).join('')}
 <g class="p-head">
 <path d="M43 46L42 66Q52 76 61 64L59 44" fill="${C.skin}"/>
 <path d="M69 20Q71 3 51 1Q29 0 23 18L22 28L14 36L25 40Q24 53 39 58Q58 64 67 46Z" fill="${C.skin}"/>
 <path d="M23 19Q32 6 49 10L59 27Q67 18 68 37Q80 17 68 4Q40-14 23 8Z" fill="${C.ink}"/>
 <path d="M26 28Q34 23 40 28" fill="none"/><path d="M28 31Q33 27 39 31Q34 36 28 31Z" fill="${C.paper}"/><circle cx="31" cy="31" r="2.5" fill="${C.ink}" stroke="none"/>
 <path d="M26 46Q34 49 39 43" fill="none"/><circle cx="62" cy="40" r="5" fill="none" stroke="${C.gold}" stroke-width="3"/>
 ${dance?`<path d="M23 16L17 1L29-5L35-19L47-11L58-22L64-6L77-2L70 18Z" fill="${C.paper}"/><path d="M23 10L69 10M29 1L64 1" stroke="${C.red}" stroke-width="3"/><circle cx="48" cy="-6" r="5" fill="${C.red}"/>`:`<path d="M20 16Q18-1 40-5Q66-10 74 11L68 23Q44 8 20 16Z" fill="${C.paper}"/><path d="M25 6L66 19M35 0L72 13M22 12L54 21" stroke="${C.red}" stroke-width="2"/>`}
 </g>
 ${flag||umbrella?`<g class="p-standard"><path d="M6-74L6 240" stroke="${C.gold}" stroke-width="5"/>
 ${flag?`<path class="p-banner" d="M7-67Q49-82 98-64L79-40L105-17Q55-34 7-18Z" fill="${C.red}" stroke="${C.gold}" stroke-width="3"/>${flower(46,-46)}`:`<path d="M-61-63Q5-124 73-63Z" fill="${C.paper}" stroke="${C.gold}" stroke-width="3"/><path d="M-61-63Q7-46 73-63L73-53Q7-36-61-53Z" fill="${C.red}" stroke="${C.gold}"/><path d="M6-109L6-61M6-109L-30-59M6-109L41-58" stroke="${C.red}" fill="none"/>${[-54,-34,-14,6,26,46,66].map(cx=>`<path d="M${cx}-50v12" stroke="${C.gold}" stroke-width="4"/>`).join('')}`}
 <path d="M30 75L15 103L4 100M65 78L52 113L9 117" fill="none" stroke="${C.skin}" stroke-width="14" stroke-linecap="round"/>
 </g>`:dance?`<g class="p-dance-arm"><path d="M28 76L0 90L-25 67" fill="none" stroke="${C.skin}" stroke-width="15" stroke-linecap="round"/><path d="M-25 67L-33 51M-25 64L-40 60" fill="none" stroke="${C.skin}" stroke-width="6" stroke-linecap="round"/></g><g class="p-dance-arm p-arm-other"><path d="M67 77L94 56L82 28" fill="none" stroke="${C.skin}" stroke-width="14" stroke-linecap="round"/><path d="M82 28L81 15M82 28L92 19" stroke="${C.skin}" stroke-width="5" stroke-linecap="round"/></g>`:`<path d="M29 70L70 151" stroke="${C.red}" stroke-width="4"/>
 <g class="p-drum"><path d="M-1 112Q47 98 91 121L87 158Q40 173-6 148Z" fill="${C.red}"/><ellipse cx="-3" cy="130" rx="12" ry="20" fill="${C.paper}"/><ellipse cx="89" cy="140" rx="10" ry="20" fill="${C.paper}"/><path d="M8 113L18 153L31 109L44 160L57 113L71 160L81 120" fill="none" stroke="${C.gold}" stroke-width="2"/></g>
 <g class="p-drum-arm"><path d="M29 78L6 99L-5 123" fill="none" stroke="${C.skin}" stroke-width="14" stroke-linecap="round"/></g><g class="p-drum-arm p-arm-other"><path d="M67 78L92 104L86 132" fill="none" stroke="${C.skin}" stroke-width="14" stroke-linecap="round"/></g>`}
 </g></g>`;
}
function elephant(x,pid){
 return `<g transform="translate(${x} 0)">
 <ellipse cx="205" cy="374" rx="171" ry="5" fill="#45161a" stroke="none" opacity=".22"/>
 ${[105,265,142,310].map((cx,i)=>`<g class="p-elephant-leg ${i%2?'p-leg-other':''}" style="transform-origin:${cx}px 260px"><path d="M${cx-23} 246L${cx+22} 246L${cx+17} 365Q${cx-9} 381 ${cx-32} 367Z" fill="${i<2?'#b48c67':'#e4cda0'}"/><path d="M${cx-29} 353L${cx+17} 353" stroke="${C.red}" stroke-width="9"/><path d="M${cx-22} 369v-8m12 10v-10m12 8v-8" stroke="${C.paper}" stroke-width="6"/></g>`).join('')}
 <g class="p-elephant-body">
 <path d="M330 181Q384 202 370 284" fill="none" stroke="#d8bd91" stroke-width="9"/><path class="p-tail" d="M371 276Q391 294 373 311Q359 292 371 276" fill="${C.ink}"/>
 <path d="M102 139Q174 94 282 126Q350 143 351 218L337 275Q236 310 111 267L69 214Z" fill="#e4cda0"/>
 <path d="M126 128Q234 103 322 148L329 268Q222 291 120 254Z" fill="${C.red}" stroke="${C.gold}" stroke-width="6"/>
 <path d="M139 141Q228 120 309 158L314 250Q226 269 135 244Z" fill="url(#${pid}-royal)" stroke="${C.paper}" stroke-width="3"/>
 ${flower(224,196)}${[140,165,190,215,240,265,290,315].map((cx,i)=>`<path d="M${cx} ${260+(i<4?i*3:21-i*2)}v15" stroke="${C.gold}" stroke-width="4"/><circle cx="${cx}" cy="${280+(i<4?i*3:21-i*2)}" r="4" fill="${C.gold}"/>`).join('')}
 <path d="M112 146Q57 115 33 165Q15 196 35 235L86 252Q125 232 131 194Z" fill="#e4cda0"/>
 <g class="p-ear"><path d="M102 163Q59 143 57 184Q56 225 99 239Q114 214 102 163Z" fill="#cba985"/><path d="M98 174Q71 164 68 188Q70 216 95 226" fill="none" stroke="${C.paper}" stroke-width="2"/></g>
 <path class="p-trunk" d="M35 211Q17 252 20 290Q25 320 48 303Q58 288 47 277Q75 288 62 318Q36 350 9 322Q-11 299 5 240L12 210Z" fill="#e4cda0"/>
 <path d="M38 219Q12 244-10 241Q16 261 49 233Z" fill="${C.paper}"/>
 <path d="M34 166Q45 157 57 165M35 177Q45 172 54 179" fill="none"/><circle cx="42" cy="178" r="4" fill="${C.ink}"/>
 <path d="M28 157Q42 128 70 141L84 161L59 170Z" fill="${C.red}" stroke="${C.gold}" stroke-width="3"/><circle cx="52" cy="151" r="5" fill="${C.paper}"/>
 <path d="M162 120V83Q223 53 282 83V127" fill="${C.red}" stroke="${C.gold}" stroke-width="4"/>
 <path d="M143 82Q218 6 297 82Z" fill="${C.red}" stroke="${C.gold}" stroke-width="4"/><path d="M161 74L219 22L280 74Z" fill="url(#${pid}-royal)"/><circle cx="220" cy="16" r="8" fill="${C.gold}"/>
 <path d="M148 84H292M171 90V115M194 85V117M220 84V119M246 86V121M274 91V125" stroke="${C.gold}" stroke-width="4"/>
 </g></g>`;
}
export function peraheraPanel(index,copy){
 const id='perahera-'+copy+'-'+index;
 const cast=index===0
 ?person(90,'flag',-.2,id)+person(285,'drummer',-.7,id)+person(490,'dancer',-.1,id)+person(715,'drummer',-.5,id)+person(910,'dancer',-.8,id)
 :index===1?person(100,'parasol',-.4,id)+elephant(330,id)+person(850,'drummer',-.3,id)
 :person(100,'dancer',-.3,id)+person(300,'drummer',-.8,id)+person(505,'flag',-.2,id)+person(710,'dancer',-.6,id)+person(915,'parasol',-.1,id);
 return `<svg class="p-cartoon-panel" viewBox="0 0 1080 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><pattern id="${id}-cloth" width="18" height="22" patternUnits="userSpaceOnUse"><rect width="18" height="22" fill="${C.paper}"/><path d="M9 5l3 6-3 6-3-6Z" fill="${C.red}" opacity=".7"/></pattern><pattern id="${id}-royal" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="${C.red}"/><path d="M20 7L33 20L20 33L7 20Z" fill="none" stroke="${C.gold}" stroke-width="2"/><circle cx="20" cy="20" r="4" fill="${C.paper}"/></pattern></defs><g stroke="${C.ink}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${cast}</g></svg>`;
}
