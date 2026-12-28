/* Editorial entrance motion: keep the heading and section geometry stable,
   then reveal each incoming content block as it enters the viewport. */
(()=>{
  'use strict';
  if(!('IntersectionObserver' in window)||typeof Element.prototype.animate!=='function')return;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const homepage=document.querySelector('#homepage');
  if(!homepage)return;
  const blocks=[];
  const grouped='.practice-grid,.projects,.aboutgrid,.timeline,.relationship-grid,.researchlist';
  for(const section of homepage.querySelectorAll(':scope > section')){
    for(const child of section.children){
      // Headings, filters and display controls remain stationary.
      if(child.matches('h1,h2,.sectionhead,.filters,.view-controls,[hidden]'))continue;
      if(section.classList.contains('run-teaser')&&child.querySelector('h2'))continue;
      if(child.matches(grouped))blocks.push(...child.children);
      else if(child.matches('.education-details')){
        blocks.push(...[...child.children].filter(el=>!el.matches('h2,h3,h4')));
      }else blocks.push(child);
    }
  }
  const seen=new WeakSet(),active=new Map();
  let observer;
  function cancel(block){
    const animation=active.get(block);
    if(animation){active.delete(block);animation.cancel();}
  }
  function stop(){
    observer?.disconnect();observer=null;
    for(const block of active.keys())cancel(block);
  }
  function start(){
    if(motion.matches||observer)return;
    observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)continue;
        const block=entry.target;
        observer?.unobserve(block);
        if(seen.has(block))continue;
        seen.add(block);
        if(motion.matches||block.closest('[hidden]')||block.contains(document.activeElement))continue;
        // Play in normal document flow: the next row rises and brightens,
        // while the preceding row and heading keep scrolling normally.
        const animation=block.animate(
          [{opacity:0.04,transform:'translateY(64px)'},{opacity:1,transform:'translateY(0px)'}],
          {duration:1000,easing:'cubic-bezier(0.25,0.5,0.35,1)'}
        );
        animation.id='portfolio-section-reveal';
        active.set(block,animation);
        const clear=()=>{if(active.get(block)===animation)active.delete(block);};
        animation.addEventListener('finish',clear,{once:true});
        animation.addEventListener('cancel',clear,{once:true});
      }
    },{threshold:0});
    for(const block of blocks)if(block.isConnected&&!seen.has(block))observer.observe(block);
  }
  // Focused controls should never be dimmed or moving while a visitor interacts.
  document.addEventListener('focusin',event=>{
    for(const block of blocks)if(block.contains(event.target)){
      seen.add(block);observer?.unobserve(block);cancel(block);
    }
  });
  const change=()=>motion.matches?stop():start();
  if(motion.addEventListener)motion.addEventListener('change',change);
  else motion.addListener?.(change);
  start();
})();
