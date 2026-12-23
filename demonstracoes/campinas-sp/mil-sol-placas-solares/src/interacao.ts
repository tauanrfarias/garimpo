import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
const menu=document.querySelector<HTMLDetailsElement>('.menu')!
document.addEventListener('click', e=>{
 const el=e.target as Element
 if(el.closest('a')||!menu.contains(el)) menu.open=false
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary')?.focus()}
})
gsap.registerPlugin(ScrollTrigger)
gsap.matchMedia().add('(prefers-reduced-motion: no-preference)',()=>{
 gsap.timeline().from('.intro > *',{y:15,opacity:.4,duration:.55,ease:'power2.out',stagger:.07,clearProps:'opacity,transform'})
 gsap.utils.toArray<HTMLElement>('.pad h2').forEach(el=>gsap.from(el,{y:18,duration:.65,clearProps:'transform',scrollTrigger:{trigger:el,start:'top 94%',once:true}}))
 document.querySelectorAll('details').forEach(el=>el.addEventListener('toggle',()=>ScrollTrigger.refresh()))
})
const header=document.querySelector('header')!
function pin(){header.classList.toggle('fixed-bar',scrollY>24)}
pin()
addEventListener('scroll',pin,{passive:true})
menu.addEventListener('focusout',()=>requestAnimationFrame(()=>{
 if(!menu.contains(document.activeElement))menu.open=false
}))
const box=document.querySelector<HTMLElement>('#media')!
const fields=Array.from(box.querySelectorAll('input'))
const result=box.querySelector('output')!
const link=document.querySelector<HTMLAnchorElement>('#calcular')!
const initial=link.href
box.hidden=false
box.addEventListener('input',()=>{
 const values=fields.map(field=>{
  const raw=field.value.trim()
  const valid=/^\d+(?:[,.]\d{1,2})?$/.test(raw)
  field.setAttribute('aria-invalid',String(!!raw&&!valid))
  return valid?Number(raw.replace(',','.')):NaN
 })
 link.href=initial
 if(values.some(Number.isNaN)){
  result.textContent=box.querySelector('[aria-invalid=true]')?'Use números positivos ou zero, sem separador de milhar.':'Digite o consumo em kWh de cada mês.'
  return
 }
 const average=(values.reduce((a,b)=>a+b)/3).toLocaleString('pt-BR',{maximumFractionDigits:2})
 result.textContent='Média mensal de '+average+' kWh nesses três meses.'
 link.href=initial.split('?')[0]+'?text='+encodeURIComponent('Olá, Mil Sol! Minha média em três meses foi de '+average+' kWh por mês. Gostaria de um orçamento para instalação.')
})
const copy=document.querySelector<HTMLButtonElement>('#copiar')!
if(navigator.clipboard){
 copy.hidden=false
 copy.onclick=async()=>{
  try{
   await navigator.clipboard.writeText(document.querySelector<HTMLElement>('#endereco')!.innerText.replaceAll('\n',', '))
   copy.textContent='Endereço copiado'
  }catch{copy.textContent='Selecione o endereço para copiar'}
  setTimeout(()=>copy.textContent='Copiar endereço',3000)
 }
}
