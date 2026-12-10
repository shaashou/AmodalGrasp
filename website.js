const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const videoVisibility=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(!isIntersecting){target.pause();continue;}
    if(target.hasAttribute('data-autoplay')&&!reducedMotion.matches)target.play().catch(()=>{});
  }
},{threshold:0.25});
document.querySelectorAll('video').forEach(video=>videoVisibility.observe(video));
