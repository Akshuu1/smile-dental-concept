const h=document.querySelector('header'),m=document.getElementById('menu');
const onScroll=()=>h.classList.toggle('on',scrollY>40);addEventListener('scroll',onScroll,{passive:true});onScroll();
m.addEventListener('click',()=>{const o=h.classList.toggle('open');m.setAttribute('aria-expanded',o);m.textContent=o?'Close':'Menu'});
const shots=[...document.querySelectorAll('.stage img')],rows=[...document.querySelectorAll('.rows a')];
const pick=i=>{shots.forEach((s,j)=>s.classList.toggle('show',i===j));rows.forEach((r,j)=>r.classList.toggle('on',i===j))};
rows.forEach((r,i)=>['mouseenter','focus'].forEach(e=>r.addEventListener(e,()=>pick(i))));if(shots.length)pick(0);
document.querySelectorAll('.ba input').forEach(r=>r.addEventListener('input',()=>{r.dataset.used=1;r.parentElement.style.setProperty('--x',r.value+'%')}));
document.querySelectorAll('form').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();const d=new FormData(f);
 open('https://wa.me/919826092665?text='+encodeURIComponent(`Hello, I am ${d.get('name')} (${d.get('phone')}). I would like an appointment for: ${d.get('treatment')}. Preferred day: ${d.get('day')||'any'}. ${d.get('note')||''}`),'_blank','noopener')}));
if(window.gsap&&window.ScrollTrigger){
 gsap.registerPlugin(ScrollTrigger);
 gsap.matchMedia().add('(prefers-reduced-motion: no-preference)',()=>{
  if(window.Lenis){const l=new Lenis({duration:1.1,anchors:true});l.on('scroll',ScrollTrigger.update);gsap.ticker.add(t=>l.raf(t*1000));gsap.ticker.lagSmoothing(0)}
  if(document.querySelector('.hero')){
   gsap.from('.hero h1 b',{yPercent:110,duration:1.4,ease:'expo.out',stagger:.12});
   gsap.from('.hero-media img',{scale:1.18,duration:2.2,ease:'expo.out'});
   gsap.from('.float',{scale:.6,opacity:0,duration:1.2,delay:.5,ease:'expo.out'});
   const c=document.querySelector('.cmp'),sw={v:92};if(c)gsap.to(sw,{v:50,duration:2,delay:.4,ease:'power3.inOut',onStart:()=>c.style.setProperty('--x','92%'),onUpdate:()=>{if(!c.querySelector('input').dataset.used)c.style.setProperty('--x',sw.v+'%')}});
   gsap.to('.float',{y:-110,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
  }
  gsap.utils.toArray('.frame.par img').forEach(i=>gsap.fromTo(i,{yPercent:-12},{yPercent:0,ease:'none',scrollTrigger:{trigger:i.parentElement,start:'top bottom',end:'bottom top',scrub:true}}));
 });
}