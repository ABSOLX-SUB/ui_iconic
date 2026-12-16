import {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Marquee} from '@/components/ui/3d-testimonails';
import {Avatar,AvatarFallback} from '@/components/ui/avatar';
import {Card,CardContent} from '@/components/ui/card';

type Testimonial={name:string;role:string;product:string;quote:string};

function TestimonialCard({review}:{review:Testimonial}){
  return <Card className="im-card"><CardContent className="im-content">
    <figure>
      <figcaption>
        <Avatar className={`im-avatar im-avatar-${review.product.toLowerCase()}`}>
          <AvatarFallback>{review.name.split(' ').map(part=>part[0]).join('')}</AvatarFallback>
        </Avatar>
        <div><cite>{review.name}</cite><span>{review.role}</span></div>
      </figcaption>
      <blockquote>“{review.quote}”</blockquote>
    </figure>
  </CardContent></Card>;
}

export function AccountTestimonials({items}:{items:Testimonial[]}){
  const ref=useRef<HTMLDivElement>(null);
  const [paused,setPaused]=useState(false);
  useEffect(()=>{
    const host=ref.current;if(!host)return;
    let visible=false;
    const sync=()=>setPaused(!visible||document.hidden);
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
    observer.observe(host);document.addEventListener('visibilitychange',sync);
    return ()=>{observer.disconnect();document.removeEventListener('visibilitychange',sync);};
  },[]);
  return <div className="im-scene im-rows" ref={ref} tabIndex={0} data-paused={paused}
    role="group" aria-label="Illustrative testimonial cards. Focus or hover to pause scrolling.">
      {[0,1].map(row=><Marquee key={row} pauseOnHover
        reverse={row===1} repeat={3} className={`im-row im-row-${row}`}>
        {items.filter((_,index)=>index%2===row).map(review=><TestimonialCard key={review.name} review={review}/>)}
      </Marquee>)}
  </div>;
}

export function mountAccountTestimonials(host:HTMLElement,items:Testimonial[]){
  const root=createRoot(host);
  root.render(<AccountTestimonials items={items}/>);
  return ()=>root.unmount();
}
