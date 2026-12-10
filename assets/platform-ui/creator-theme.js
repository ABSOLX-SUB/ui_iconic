const KEY='icorenic.workspace.theme';
export function readCreatorTheme(){
  try{return localStorage.getItem(KEY)==='dark'?'dark':'light';}catch{return 'light';}
}
export function setCreatorTheme(theme){
  const value=theme==='dark'?'dark':'light';
  document.body.dataset.creatorTheme=value;
  try{localStorage.setItem(KEY,value);}catch{/* Theme still works when storage is unavailable. */}
}
