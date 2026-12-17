const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const main = $('main')
const slides = all('section')
const stops = all('.snap')
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches
let scene
function sync(){
  const i = Math.max(0, Math.min(2, Math.round(scrollY / stops[0].offsetHeight)))
  if(i === scene) return
  scene = i
  main.dataset.scene = i
  main.style.setProperty('--step', i * 100 + '%')
  slides.forEach((s,j) => s.inert = j !== i)
  all('nav button').forEach((b,j) => b.toggleAttribute('aria-current', j === i))
  $('#num').textContent = '0' + (i+1)
  $('#next').textContent = i === 2 ? 'Top ↑' : 'Scroll ↓'
}
function go(i){
  stops[i].scrollIntoView({behavior:paused ? 'instant' : 'smooth'})
}
addEventListener('scroll',sync,{passive:true})
addEventListener('resize',sync)
sync()
all('[data-go]').forEach(b => b.onclick = () => go(Number(b.dataset.go)))
$('#next').onclick = () => go((scene+1)%3)
all('.notes button').forEach(b => b.onclick = () => {
  const opening = b.getAttribute('aria-expanded') !== 'true'
  all('.notes button').forEach(note => note.setAttribute('aria-expanded', opening && note===b))
})
const bag = new Map()
const dialog = $('dialog')
all('[data-size]').forEach(b => b.onclick = () => {
  all('[data-size]').forEach(size => size.setAttribute('aria-pressed',size===b))
})
function update(size,amount){
  let quantity = (bag.get(size)||0) + amount
  if(quantity) bag.set(size,quantity)
  else bag.delete(size)
  $('#count').textContent = [...bag.values()].reduce((a,b)=>a+b,0)
  $('#items').textContent = bag.size ? '' : 'Your bag is empty.'
  for(const [volume,count] of bag){
    const line = document.createElement('div')
    line.className = 'row'
    line.innerHTML = '<span>Prism / '+ volume +'</span><button aria-label="Reduce '+volume+'">−</button>'+count+'<button aria-label="Increase '+volume+'">+</button>'
    line.querySelectorAll('button').forEach((b,i) => b.onclick = () => update(volume,i?1:-1))
    $('#items').append(line)
  }
}
$('#add').onclick = () => {
  update($('[data-size][aria-pressed=true]').dataset.size,1)
  dialog.showModal()
}
$('#open').onclick = () => dialog.showModal()
$('#close').onclick = () => dialog.close()
update('',0)

const canvas = $('canvas')
const ctx = canvas.getContext('2d')
let frame, bias = 0
main.addEventListener('pointermove',e => bias = e.clientX / innerWidth - .5)
function wave(ms){
  if(!paused) frame=requestAnimationFrame(wave)
  if(scene && !paused) return
  const {width:w,height:h} = canvas.getBoundingClientRect()
  const dpr = Math.min(2,devicePixelRatio)
  if(canvas.width !== Math.round(w*dpr)||canvas.height !== Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr)
    canvas.height=Math.round(h*dpr)
  }
  ctx.setTransform(dpr,0,0,dpr,0,0)
  ctx.clearRect(0,0,w,h)
  ctx.strokeStyle='#1549ef'
  ctx.lineWidth=.85
  for(let j=0;j<24;j++){
    ctx.beginPath()
    for(let k=0;k<=160;k++){
      const x=k/160, t=ms*.0015+j*.108
      const y=Math.sin(x*11-t+bias)*.32+Math.cos(x*16+t)*.15
      ctx.lineTo(x*w,h*(.5+y*Math.sin(x*Math.PI)))
    }
    ctx.stroke()
  }
}
function motion(){
  document.body.classList.toggle('paused',paused)
  $('#motion').setAttribute('aria-label',paused?'Play motion':'Pause motion')
  cancelAnimationFrame(frame)
  wave(performance.now())
}
$('#motion').onclick = () => {paused=!paused;motion()}
motion()
