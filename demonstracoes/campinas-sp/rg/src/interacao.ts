const header = document.querySelector('header')!
const menu = header.querySelector('button')!
function toggle(open:boolean){
  menu.setAttribute('aria-expanded',String(open))
  menu.textContent=open?'Fechar':'Menu'
}
document.documentElement.classList.add('js')
menu.onclick=()=>toggle(menu.getAttribute('aria-expanded')!=='true')
document.addEventListener('click',e=>{if(e.target!==menu)toggle(false)})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && menu.getAttribute('aria-expanded')==='true'){toggle(false);menu.focus()}
})
header.addEventListener('focusout',e=>{if(!header.contains(e.relatedTarget as Node))toggle(false)})
const scrollState=()=>header.classList.toggle('solid',scrollY>30)
scrollState()
window.addEventListener('scroll',scrollState,{passive:true})

const parts=document.querySelectorAll<HTMLDetailsElement>('.partes details')
const pins=document.querySelectorAll<HTMLButtonElement>('.planta button')
pins.forEach((pin,i)=>{
  pin.onclick=()=>{parts[i].open=true}
  parts[i].ontoggle=()=>{
    pin.setAttribute('aria-pressed',String(parts[i].open))
    document.querySelectorAll('.planta g')[i].classList.toggle('ativo',parts[i].open)
  }
})
const box=document.querySelector('#pedido')!
const link=box.querySelector('a')!
const original=link.href
box.addEventListener('change',()=>{
  const selected=Array.from(box.querySelectorAll<HTMLInputElement>('input:checked'),el=>el.value.toLowerCase())
  const message=selected.length?'Tenho estes dados para compartilhar — '+selected.join(', ')+'.':''
  box.querySelector('.resumo')!.textContent=message
  link.href=original+encodeURIComponent(' '+message)
})

