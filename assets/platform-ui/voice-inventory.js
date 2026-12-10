// Product inventory supplied by ICORENIC. Labels are provisional, not engine IDs.
export const VOICE_COLLECTIONS = [
 {language:'si',name:'Sinhala',native:'සිංහල',count:25,note:'Voices close to home'},
 {language:'ta',name:'Tamil',native:'தமிழ்',count:10,note:'Find your next voice'},
 {language:'en',name:'English',native:'Aa',count:10,note:'Find your next voice'}
];
const names={
 'si-male':['Sahan · සහන්','Kavindu · කවිඳු','Dinuka · දිනුක','Nuwan · නුවන්','Kasun · කසුන්','Isuru · ඉසුරු','Tharindu · තරිඳු','Lahiru · ලහිරු','Dilan · දිලාන්','Ravindu · රවිඳු'],
 'si-female':['Nethmi · නෙත්මි','Dinithi · දිනිති','Yasara · යසාරා','Hiruni · හිරුණි','Tharushi · තරුෂි','Sachini · සචිනි','Imasha · ඉමාෂා','Pavithra · පවිත්‍රා','Sanduni · සඳුනි','Oshadi · ඕෂධී'],
 'si-kids':['Chuti · චූටි','Bimsi · බිම්සි','Mihidu · මිහිඳු','Senu · සෙනු','Thinu · තිනු'],
 'ta-unspecified':['Kavin','Nila','Arun','Yazhini','Mithran','Thendral','Iniya','Aadhavan','Kayal','Vetri'],
 'en-unspecified':['Alex','Clara','Elliot','Grace','Noah','Isla','Oliver','Maya','Leo','Sophie']
};
const group=(language,type,count)=>Array.from({length:count},(_,i)=>({
 id:`catalog-${language}-${type}-${i+1}`,language,type,
 name:names[`${language}-${type}`][i],
 color:(i+({male:0,female:3,kids:7,unspecified:2}[type]))%8,
 category:type==='kids'?'Characters':['Conversational','Narration','Educational','Advertisement'][i%4],
 number:String(i+1).padStart(2,'0'),engineId:null,audio:null
}));
export const VOICE_INVENTORY=[...group('si','male',10),...group('si','female',10),...group('si','kids',5),...group('ta','unspecified',10),...group('en','unspecified',10)];
const featured=['catalog-si-male-1','catalog-si-female-1','catalog-si-male-2','catalog-si-female-2','catalog-si-kids-1','catalog-si-female-3'];
const featuredRank=id=>{const rank=featured.indexOf(id);return rank<0?featured.length:rank;};
export function filterVoiceInventory({query='',language='all',type='all',category='all',savedOnly=false,saved=[],sort='featured'}={}){
 const result=VOICE_INVENTORY.filter(v=>(language==='all'||v.language===language)&&(type==='all'||v.type===type)&&(category==='all'||v.category===category)&&(!savedOnly||saved.includes(v.id))&&`${v.name} ${v.type} ${VOICE_COLLECTIONS.find(c=>c.language===v.language).name}`.toLowerCase().includes(query.trim().toLowerCase()));
 return sort==='name'?result.sort((a,b)=>a.name.localeCompare(b.name)):result.sort((a,b)=>featuredRank(a.id)-featuredRank(b.id));
}
