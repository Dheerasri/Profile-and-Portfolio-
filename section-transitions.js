/* A one-time editorial reveal for each homepage section. No hidden content,
   scroll interception, snapping, layout changes, or animation on detail pages. */
(()=>{
  'use strict';
  if(!('IntersectionObserver' in window)||typeof Element.prototype.animate!=='function')return;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const sections=[...document.querySelectorAll('#homepage > section')];
  if(!sections.length)return;
  const seen=new WeakSet(),active=new Map();
  let observer;
  function cancel(section){
    const animation=active.get(section);
    if(animation){active.delete(section);animation.cancel();}
  }
  function stop(){
    observer?.disconnect();observer=null;
    for(const section of active.keys())cancel(section);
  }
  function start(){
    if(motion.matches||observer)return;
    observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting||entry.intersectionRatio<=0)continue;
        const section=entry.target;
        observer?.unobserve(section);
        if(seen.has(section))continue;
        seen.add(section);
        if(motion.matches||section.closest('[hidden]')||section.contains(document.activeElement))continue;
        // Content remains fully present, even while the subtle reveal runs.
        const animation=section.animate(
          [{opacity:0.91,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0px)'}],
          {duration:380,easing:'cubic-bezier(0.22,0.61,0.36,1)'}
        );
        animation.id='portfolio-section-reveal';
        active.set(section,animation);
        const clear=()=>{if(active.get(section)===animation)active.delete(section);};
        animation.addEventListener('finish',clear,{once:true});
        animation.addEventListener('cancel',clear,{once:true});
      }
    },{rootMargin:'0px 0px -8% 0px',threshold:0});
    for(const section of sections)if(!seen.has(section))observer.observe(section);
  }
  // Focused controls should never be moving while a visitor interacts with them.
  document.addEventListener('focusin',event=>{
    const section=event.target.closest?.('#homepage > section');
    if(section){seen.add(section);observer?.unobserve(section);cancel(section);}
  });
  const change=()=>motion.matches?stop():start();
  if(motion.addEventListener)motion.addEventListener('change',change);
  else motion.addListener?.(change);
  start();
})();
