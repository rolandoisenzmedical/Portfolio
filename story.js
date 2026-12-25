const sample=document.querySelector('.sample button')
sample?.addEventListener('click',()=>{
  const done=sample.getAttribute('aria-pressed')==='false'
  sample.setAttribute('aria-pressed',String(done))
  sample.textContent=done?'Undo Reading Check-In':'Mark Reading Complete'
  sample.nextElementSibling.textContent=(done?5:4)+' of 7 days complete'
})
const pictures=[...document.querySelectorAll('.gallery-grid img,.case-page .project-thumbnail:not(.habitivity-thumbnail) img')]
if(pictures.length){
  const dialog=document.createElement('dialog')
  dialog.setAttribute('aria-label','Project gallery')
  dialog.innerHTML='<img alt=""><p aria-live="polite"></p><div><button>Previous</button><button>Close</button><button>Next</button></div>'
  document.body.append(dialog)
  const [prev,close,next]=dialog.querySelectorAll('button')
  let current=0
  function show(index){
    current=(index+pictures.length)%pictures.length
    const copy=pictures[current].cloneNode()
    copy.removeAttribute('width')
    copy.removeAttribute('height')
    for(const key of ['role','tabindex','aria-label']) copy.removeAttribute(key)
    copy.loading='eager'
    dialog.querySelector('img').replaceWith(copy)
    dialog.querySelector('p').textContent=copy.alt
  }
  prev.hidden=next.hidden=pictures.length<2
  prev.onclick=()=>show(current-1)
  next.onclick=()=>show(current+1)
  close.onclick=()=>dialog.close()
  dialog.onkeydown=e=>{
    if(e.key==='ArrowLeft')prev.click()
    if(e.key==='ArrowRight')next.click()
  }
  pictures.forEach((img,index)=>{
    img.tabIndex=0
    img.setAttribute('role','button')
    img.setAttribute('aria-label','Enlarge '+img.alt)
    img.onclick=()=>{show(index);dialog.showModal();close.focus()}
    img.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();img.click()}}
  })
}
const nav=[...document.querySelectorAll('.site-nav a')]
const sections=[...document.querySelectorAll('main section[id]')]
function updateNav(){
  const current=innerHeight+scrollY>=document.documentElement.scrollHeight-2 ? sections.at(-1) : sections.filter(el=>el.getBoundingClientRect().top<innerHeight*.42).pop()
  nav.forEach(a=>a.classList.toggle('active',a.hash==='#'+current?.id))
}
addEventListener('scroll',updateNav,{passive:true})
updateNav()
