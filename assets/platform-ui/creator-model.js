export const CREATOR_VOICES = [
  {id:'warm',name:'Warm',description:'A familiar, welcoming hello.',language:'si',category:'Conversational',color:0,audio:'greeting-warm.mp3'},
  {id:'expressive',name:'Expressive',description:'Bright, playful, full of character.',language:'si',category:'Social media',color:1,audio:'greeting-expressive.mp3'},
  {id:'clear',name:'Clear',description:'Every word, easy to follow.',language:'si',category:'Educational',color:2,audio:'greeting-clear.mp3'},
  {id:'calm',name:'Calm',description:'A little space. A gentler pace.',language:'si',category:'Narration',color:3,audio:'greeting-calm.mp3'},
  {id:'narration',name:'Storyteller',description:'Set the scene for your next story.',language:'en',category:'Narration',color:4,audio:'library-narration.wav'},
  {id:'advertisement',name:'Campaign',description:'Make your next introduction count.',language:'en',category:'Advertisement',color:5,audio:'library-advertisement.wav'},
  {id:'educational',name:'Explainer',description:'Bring useful ideas into focus.',language:'en',category:'Educational',color:2,audio:'library-educational.wav'},
  {id:'characters',name:'Character',description:'An imaginative voice for new worlds.',language:'en',category:'Characters',color:1,audio:'library-characters.wav'}
];
export const CREATOR_TOOLS = [
  {id:'creator-producer',name:'Script planner',icon:'spark',tag:'START WITH AN IDEA',title:'Give your next script a clear direction.',description:'Plan a Sinhala voiceover for your video, client ad, or book explainer. Keep the audience, message, and delivery together before you write.',placeholder:'A 30-second Sinhala ad for a neighbourhood café. Warm, inviting, with a clear ending.',examples:['A product launch voiceover','A short video introduction','Explain a chapter in Sinhala']},
  {id:'creator-voice-design',name:'Voice direction',icon:'mic',tag:'FIND YOUR SOUND',title:'How should your story sound?',description:'Keep notes on the tone, pace, and pronunciation you want for your voiceover. Compare samples in the voice library, then refine your script.',placeholder:'A warm Sinhala narrator with a thoughtful pace and a clear, natural delivery.',examples:['Warm & conversational','Calm documentary narrator','Bright product announcement']},
];
export function filterCreatorVoices({query='',language='all',category='all',savedOnly=false,saved=[],sort='featured'}={}){
  const result=CREATOR_VOICES.filter(v=>(language==='all'||v.language===language)&&(category==='all'||v.category===category)&&(!savedOnly||saved.includes(v.id))&&`${v.name} ${v.description} ${v.category}`.toLowerCase().includes(query.trim().toLowerCase()));
  return sort==='name'?result.sort((a,b)=>a.name.localeCompare(b.name)):result;
}
export function validateAsset(file){
  if(file.size>25*1024*1024)return 'Choose a file smaller than 25 MB.';
  if(!/\.(mp3|wav|m4a|ogg|mp4|webm|png|jpe?g|webp|txt|pdf)$/i.test(file.name))return 'Choose audio, video, an image, a PDF, or a text file.';
  return '';
}
export async function assetStore(action,record){
  const db=await new Promise((resolve,reject)=>{const request=indexedDB.open('icorenic-creative-assets',1);request.onupgradeneeded=()=>request.result.createObjectStore('files',{keyPath:'id'});request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
  try{return await new Promise((resolve,reject)=>{const transaction=db.transaction('files',action==='list'?'readonly':'readwrite'),store=transaction.objectStore('files');const request=action==='list'?store.getAll():store.put(record);let value;request.onsuccess=()=>{value=request.result;};transaction.oncomplete=()=>resolve(value);transaction.onerror=()=>reject(transaction.error);transaction.onabort=()=>reject(transaction.error);});}finally{db.close();}
}

export const RETIRED_CREATOR_ROUTES = ["creator-sound-effects","creator-image-video","creator-isolator","creator-music","creator-changer","creator-dubbing"];
