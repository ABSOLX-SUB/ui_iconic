import {createRoot} from 'react-dom/client';
import {AiOrb, type AiOrbState} from './ui/ai-orb';

export function mountActivityOrb(host:HTMLElement, initial:AiOrbState='idle'){
 const root=createRoot(host);
 const render=(state:AiOrbState)=>root.render(<AiOrb state={state} size="md" decorative colorToken="--activity-orb-color" />);
 render(initial);
 return {update:render,destroy:()=>root.unmount()};
}
