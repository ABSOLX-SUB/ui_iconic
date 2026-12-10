// Standard public prices checked 2026-12-08. Promotions are not included.
// Reference: https://elevenlabs.io/pricing and /pricing/agents and /pricing/api.
// Round subscription totals to whole USD; retain cents for metered rates.
export const PRICE_MULTIPLIER=1.25;
export const markedPrice=(base,precision=0)=>Math.round((base*PRICE_MULTIPLIER+Number.EPSILON)*10**precision)/10**precision;
export const pricingPlans=[
 {id:'free',name:'Free',baseMonthly:0,baseAnnual:0,credits:10000,minutes:15,seats:1,description:'Find your starting point.'},
 {id:'starter',name:'Starter',baseMonthly:6,baseAnnual:60,credits:30000,minutes:75,seats:1,description:'For your first customer workflows.'},
 {id:'creator',name:'Growth',baseMonthly:22,baseAnnual:220,credits:121000,minutes:275,seats:1,description:'For growing customer conversations.',featured:true},
 {id:'pro',name:'Pro',baseMonthly:99,baseAnnual:990,credits:600000,minutes:1238,seats:1,description:'For more ambitious workloads.'},
 {id:'scale',name:'Scale',baseMonthly:299,baseAnnual:2990,credits:1800000,minutes:3738,seats:3,description:'For teams building momentum.'},
 {id:'business',name:'Business',baseMonthly:990,baseAnnual:9900,credits:6000000,minutes:12375,seats:10,description:'For larger, ongoing operations.'}
].map(p=>({...p,monthly:markedPrice(p.baseMonthly),annual:markedPrice(p.baseAnnual)}));
export const apiPrices=[
 {id:'speech',name:'Text to speech',label:'Speech',base:.08,unit:1000,unitLabel:'1,000 characters',inputLabel:'Characters per month',initial:100000,description:'Turn written content into a voice for your product.',features:['Spoken articles and updates','Content for your own interface','Voice and language setup']},
 {id:'transcription',name:'Speech to text',label:'Transcription',base:.20,unit:1,unitLabel:'hour of audio',inputLabel:'Audio hours per month',initial:100,description:'Make recordings useful as written content.',features:['Transcripts for your workflow','Audio notes and searchable content','Integration planning']},
 {id:'sessions',name:'Voice sessions',label:'Conversation',base:.08,unit:1,unitLabel:'minute',inputLabel:'Conversation minutes per month',initial:1000,description:'Bring a live voice experience into your application.',features:['Browser voice experiences','Session and access planning','Human handoff design']}
].map(p=>({...p,rate:markedPrice(p.base,2)}));
export const usd=(value,decimals=0)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:decimals,maximumFractionDigits:decimals}).format(value);
export function estimateApi(serviceId,quantity){const service=apiPrices.find(s=>s.id===serviceId),n=Number(quantity);if(!service||String(quantity).trim()===''||!Number.isFinite(n)||n<0||n>1e9)return null;return Math.round((n/service.unit*service.rate+Number.EPSILON)*100)/100;}
