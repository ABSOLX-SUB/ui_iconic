import React, {useEffect, useRef, useState, type ComponentPropsWithoutRef} from 'react';
import {cn} from '@/lib/utils';

interface MarqueeProps extends ComponentPropsWithoutRef<'div'> {
  reverse?: boolean;
  pauseOnHover?: boolean;
  vertical?: boolean;
  repeat?: number;
  autoFill?: boolean;
  ariaLabel?: string;
  ariaLive?: 'off' | 'polite' | 'assertive';
  ariaRole?: React.AriaRole;
}

/** Adapted from the supplied 3d-testimonails component. */
export function Marquee({className, reverse=false, pauseOnHover=false, children,
  vertical=false, repeat=3, autoFill=false, ariaLabel, ariaLive='off',
  ariaRole='group', ...props}: MarqueeProps) {
  const ref=useRef<HTMLDivElement>(null);
  const [copies,setCopies]=useState(Math.max(2,repeat));
  useEffect(()=>{
    if(!autoFill){setCopies(Math.max(2,repeat));return;}
    const host=ref.current,group=host?.firstElementChild;
    if(!host||!group)return;
    const measure=()=>{
      const size=vertical?group.clientHeight:group.clientWidth;
      const viewport=vertical?host.clientHeight:host.clientWidth;
      setCopies(size?Math.max(2,repeat,Math.ceil(viewport/size)+1):Math.max(2,repeat));
    };
    const observer=new ResizeObserver(measure);
    observer.observe(host);observer.observe(group);measure();
    return ()=>observer.disconnect();
  },[autoFill,repeat,vertical]);
  return <div {...props} ref={ref} data-slot="marquee"
    className={cn('im-marquee',vertical?'im-vertical':'im-horizontal',
      reverse&&'im-reverse',pauseOnHover&&'im-hover-pause',className)}
    aria-label={ariaLabel} aria-live={ariaLive} role={ariaRole}>
    {Array.from({length:copies},(_,index)=><div key={index}
      className={cn('im-marquee-group',index>0&&'im-clone')}
      aria-hidden={index>0?true:undefined} inert={index>0?true:undefined}>
      {children}
    </div>)}
  </div>;
}
