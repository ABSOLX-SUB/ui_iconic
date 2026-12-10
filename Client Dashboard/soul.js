// Original vector mascot. CSS brand tokens color its body without recoloring its face.
export function soulMascot(instance='launcher') {
 const id='soul-'+instance.replace(/[^a-z0-9-]/gi,'');
 return `<svg class="soul-mascot" viewBox="0 0 160 160" fill="none" aria-hidden="true" focusable="false">
 <defs>
  <linearGradient id="${id}-body" x1="48" y1="26" x2="110" y2="142" gradientUnits="userSpaceOnUse"><stop class="soul-light"/><stop offset=".52" class="soul-base"/><stop offset="1" class="soul-dark"/></linearGradient>
  <linearGradient id="${id}-limb" x1="100" y1="62" x2="139" y2="107" gradientUnits="userSpaceOnUse"><stop class="soul-light"/><stop offset="1" class="soul-dark"/></linearGradient>
  <radialGradient id="${id}-glow" cx="0" cy="0" r="1" gradientTransform="translate(60 48) rotate(60) scale(68 60)" gradientUnits="userSpaceOnUse"><stop stop-color="white" stop-opacity=".34"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
 </defs>
 <ellipse cx="81" cy="148" rx="47" ry="6" fill="#18212d" opacity=".09"/>
 <ellipse cx="57" cy="137" rx="18" ry="11" transform="rotate(-10 57 137)" fill="url(#${id}-body)"/>
 <ellipse cx="107" cy="137" rx="18" ry="11" transform="rotate(9 107 137)" fill="url(#${id}-body)"/>
 <g class="soul-wave"><path d="M122 92c13-2 22-13 24-23 2-8-1-13-6-12-3 0-5 3-6 6 1-7-2-10-6-8-5 3-5 12-6 18l-8 9Z" fill="url(#${id}-limb)"/><path d="m145 44 3-8m5 15 5-4" stroke="var(--soul-base)" stroke-width="5" stroke-linecap="round"/></g>
 <path d="M28 66C25 41 44 21 65 24c15-17 46-10 51 13 22-2 37 19 29 39 14 22 0 46-21 48-8 18-32 20-46 17-22 5-46-2-49-21C5 118 4 80 28 66Z" fill="url(#${id}-body)"/>
 <path d="M28 66C25 41 44 21 65 24c15-17 46-10 51 13 22-2 37 19 29 39 14 22 0 46-21 48-8 18-32 20-46 17-22 5-46-2-49-21C5 118 4 80 28 66Z" fill="url(#${id}-glow)"/>
 <path d="M46 57c3-5 8-7 12-6m40-7c5-2 10 0 13 4" stroke="#26303b" stroke-width="3.5" stroke-linecap="round" opacity=".8"/>
 <g class="soul-eyes"><ellipse cx="59" cy="83" rx="17" ry="22" transform="rotate(12 59 83)" fill="#fffbf0"/><ellipse cx="104" cy="75" rx="17" ry="22" transform="rotate(-12 104 75)" fill="#fffbf0"/>
 <ellipse cx="64" cy="77" rx="10" ry="15" transform="rotate(-10 64 77)" fill="#24212a"/><ellipse cx="109" cy="69" rx="10" ry="15" transform="rotate(-14 109 69)" fill="#24212a"/>
 <ellipse cx="61" cy="71" rx="3.7" ry="5" fill="white"/><ellipse cx="106" cy="63" rx="3.7" ry="5" fill="white"/></g>
 <ellipse cx="41" cy="102" rx="8" ry="4" fill="#f9b4a5" opacity=".45"/><ellipse cx="122" cy="94" rx="7" ry="4" fill="#f9b4a5" opacity=".45"/>
 <path d="M75 105c7 6 15 4 21-4 2-3 4-1 3 3-2 11-13 16-21 10-4-3-6-10-3-9Z" fill="#30242e"/><path d="M80 114c3-5 9-6 13-3-4 5-9 6-13 3Z" fill="#ee998c"/>
 <ellipse cx="31" cy="108" rx="13" ry="20" transform="rotate(34 31 108)" fill="url(#${id}-body)"/>
 </svg>`;
}
