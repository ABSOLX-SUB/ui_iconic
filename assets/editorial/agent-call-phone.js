import {uiIcon} from './ui-icons.js';

// Scripted bilingual captions for the illustrative hospital call.
export const callStages=[
 {name:'The first hello',time:'9:41 am',label:'THE INCOMING CALL',title:'A familiar voice answers.',copy:'Dinithi calls iCare Hospital to book a children’s specialist. Nethmi welcomes her and listens to what she needs.',status:'Call answered · children’s specialist requested',result:'A familiar hello, in Sinhala.',ticket:['Visit','Children’s specialist'],lines:[
  ['Nethmi','ආයුබෝවන්! iCare හොස්පිටල් එකෙන් නෙත්මි කතා කරන්නේ. මම ඔයාට කොහොමද උදව් කරන්නේ?','Hello, this is iCare Hospital. I’m Nethmi. How can I help?'],
  ['Dinithi','මගේ දුවට ළමා ඩොක්ටර් කෙනෙක්ව හම්බවෙන්න වෙලාවක් ගන්න ඕනේ.','I’d like to book a children’s doctor for my daughter.']
 ]},
 {name:'Choose a doctor',time:'9:42 am',label:'THE DOCTORS',title:'The right doctor. The right day.',copy:'Nethmi explains the specialists’ visiting days so Dinithi can choose a session that suits her.',status:'Dr. Aruni selected · today’s session requested',result:'Dr. Aruni · Weekdays',ticket:['Doctor','Dr. Aruni'],lines:[
  ['Nethmi','ඩොක්ටර් අරුණි එන්නේ සතියේ දවස්වල. ඩොක්ටර් කසුන් එන්නේ සති අන්තේ.','Dr. Aruni visits on weekdays. Dr. Kasun visits on weekends.'],
  ['Dinithi','අද ඩොක්ටර් අරුණිව හම්බවෙන්න පුළුවන්ද?','Can I see Dr. Aruni today?']
 ]},
 {name:'Find a time',time:'9:43 am',label:'THE AVAILABILITY',title:'Let me check her schedule.',copy:'In this example, Nethmi checks the hospital calendar and offers Dinithi an available appointment.',status:'5:30 pm selected · Dinithi agrees to proceed',result:'Today · 5:30 pm',ticket:['Time','Today · 5:30 pm'],lines:[
  ['Nethmi','අද හවස 5:30ට වෙලාවක් තියෙනවා. ඒක බුක් කරන්නද?','There’s an appointment today at 5:30 pm. Shall I book it?'],
  ['Dinithi','ඔව්, ඒ වෙලාව අපිට හරි.','Yes, that time works for us.']
 ]},
 {name:'Details & fee',time:'9:44 am',label:'DETAILS & FEE',title:'Everything clear before booking.',copy:'Nethmi collects the patient’s details and a contact number, explains the example fee, and asks for confirmation.',status:'Patient details captured · example fee explained',result:'Example total · LKR 3,500',ticket:['Patient & fee','Thinuli, 6 · LKR 3,500'],lines:[
  ['Nethmi','දුවගේ නමයි වයසයි කියන්නකෝ.','Your daughter’s name and age, please.'],
  ['Dinithi','තිනුලි පෙරේරා. හය අවුරුද්දයි. චාජ් එක කීයද?','Thinuli Perera, six. What is the fee?'],
  ['Nethmi','ඔක්කොම එකට රුපියල් 3,500ක් වෙනවා.','Example total, including hospital fee: LKR 3,500.']
 ]},
 {name:'Confirm the booking',time:'9:45 am',label:'THE CONFIRMATION',title:'Your appointment is booked.',copy:'The example booking is confirmed. Dinithi receives the details and agrees to a reminder call before her visit.',status:'Booking confirmed · reminder agreed',result:'Thinuli · Dr. Aruni · 5:30 pm',ticket:['Status','Booked'],lines:[
  ['Nethmi','හරි, අද හවස 5:30ට බුක් කළා. පැය දෙකකට කලින් මම කෝල් කරලා මතක් කරන්නද?','You’re booked for 5:30 pm today. Would you like a call two hours before?'],
  ['Dinithi','ඔව්, ඒක ගොඩක් උදව්වක්. ස්තූතියි!','Yes, that would really help. Thank you!']
 ]},
 {name:'A timely reminder',time:'3:30 pm',label:'THE REMINDER CALL',title:'A little reminder. Right on time.',copy:'Two hours before the appointment, Nethmi calls Dinithi with the doctor, hospital, and visit time.',status:'Reminder delivered · Dinithi confirms attendance',result:'Your visit is in 2 hours',ticket:['Reminder','3:30 pm · Delivered'],lines:[
  ['Nethmi','හලෝ, මතක් කරන්න කෝල් කළේ. තිනුලිට අද හවස 5:30ට iCare එකේ ඩොක්ටර් අරුණිව හම්බවෙන්න තියෙනවා.','A reminder: Thinuli’s visit with Dr. Aruni is today at 5:30 pm at iCare Hospital.'],
  ['Dinithi','ස්තූතියි! අපි වෙලාවට එනවා.','Thank you. We’ll be there on time.']
 ]}
];

const speakerIcon='<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z M17 8a6 6 0 0 1 0 8 M20 5a10 10 0 0 1 0 14"/></svg>';
const translateIcon='<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 5h12M9 2v3M6 5c1 6 4 8 8 10M12 5c-1 6-4 9-9 11M13 22l4-11 4 11m-6-4h5"/></svg>';

export function callPhone(index){
 const stage=callStages[index];
 return `<figure class="aj-phone-stage" aria-label="Illustrative Sinhala call with English translations">
  <div class="aj-phone">
   <div class="aj-phone-status" aria-hidden="true"><span>${stage.time.split(' ')[0]}</span><i class="aj-phone-island"></i><span class="aj-phone-signal">▂▄▆ <i></i></span></div>
   <div class="aj-phone-contact"><span class="aj-phone-call-label">${index===5?'REMINDER CALL':'ICORENIC AGENT'}</span><div class="aj-phone-avatar"><span class="activity-orb" data-journey-orb aria-hidden="true"></span></div><strong>Nethmi</strong><span>iCare Hospital</span><div class="aj-phone-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="aj-phone-language"><span lang="si">සිංහල</span><span aria-hidden="true">→</span><span>English captions</span></div></div>
   <div class="aj-phone-messages">${stage.lines.map(([speaker,sinhala,english],i)=>`<div class="aj-phone-message ${speaker==='Dinithi'?'aj-phone-customer':''}" style="--message-index:${i}"><span class="aj-phone-speaker">${speaker}</span><span class="aj-phone-dots" aria-hidden="true"><i></i><i></i><i></i></span><p lang="si">${sinhala}</p><p lang="en">${english}</p></div>`).join('')}</div>
   <div class="aj-phone-result">${uiIcon('check')}<span>${stage.result}</span></div>
   <div class="aj-phone-controls" aria-hidden="true"><span>${uiIcon('mic')}</span><span>${speakerIcon}</span><span>${translateIcon}</span><span class="aj-phone-hangup">${uiIcon('phone')}</span></div>
   <div class="aj-phone-home" aria-hidden="true"></div>
  </div>
  <figcaption>Illustrative call <span>·</span> Sinhala with English translations</figcaption>
 </figure>`;
}
