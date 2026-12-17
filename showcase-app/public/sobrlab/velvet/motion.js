const sections = [...document.querySelectorAll('section')];
const links = document.querySelectorAll('nav a');
const next = document.querySelector('#next');
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting || entry.intersectionRatio < .5) continue;
    const current = sections.indexOf(entry.target);
    document.body.dataset.scene = current;
    sections.forEach((el, n) => el.classList.toggle('active', current === n));
    links.forEach((a,n) => a.toggleAttribute('aria-current', current === n+1));
    document.documentElement.style.setProperty('--progress', ((current+1)*100/3)+'%');
    document.querySelector('#number').textContent = '0'+(current+1);
    next.href = '#'+sections[(current+1)%3].id;
    next.querySelector('span').textContent = ['The scent','The bottle','Back to top'][current];
  }
},{threshold:.5});
sections.forEach(section => observer.observe(section));

const notes = [
  ['Bergamot & pink pepper','A bright twist of citrus gives way to the soft heat of crushed peppercorns.'],
  ['Rose & saffron','Dark rose petals unfold slowly, edged with the dry warmth of saffron.'],
  ['Amber & sandalwood','Hours later, amber settles into soft woods and the warmth of your skin.']
];
const tabs = document.querySelectorAll('.accords button');
const note = document.querySelector('.note');
tabs.forEach((button,n) => button.onclick = () => {
  tabs.forEach((tab,i) => tab.setAttribute('aria-pressed', String(i===n)));
  note.querySelector('h3').textContent = notes[n][0];
  note.querySelector('p').textContent = notes[n][1];
  note.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],450);
});

const sound = document.querySelector('#sound');
let audio, volume;
sound.onclick = () => {
  if (!audio) {
    audio = new AudioContext();
    volume = audio.createGain();
    volume.gain.value = 0;
    volume.connect(audio.destination);
    for (const frequency of [110,164.81,220,220.25,329.63,493.88]) {
      const oscillator = audio.createOscillator();
      oscillator.frequency.value = frequency;
      const gain = audio.createGain();
      gain.gain.value = 100/frequency;
      oscillator.connect(gain).connect(volume);
      oscillator.start();
    }
  }
  audio.resume();
  const on = sound.getAttribute('aria-pressed') === 'false';
  volume.gain.setTargetAtTime(on ? .066 : 0,audio.currentTime,on ? .75 : .1);
  sound.lastChild.nodeValue = on ? 'Sound on' : 'Sound off';
  sound.setAttribute('aria-pressed', String(on));
};

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const particles = Array.from({length:85}, () => ({
  x:Math.random(),y:Math.random(),size:.45+Math.random()*1.5,v:7+Math.random()*17
}));
function resize(){
  canvas.width = innerWidth;
  canvas.height = innerHeight;
}
resize();
window.addEventListener('resize',resize);
function render(time){
  const t = time/1000;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle = '#ffc583';
  for (const p of particles) {
    ctx.globalAlpha = .22+.21*Math.sin(t+p.x*80);
    ctx.beginPath();
    ctx.arc(p.x*canvas.width+Math.cos(t/2+p.y*50)*24,canvas.height-((p.y*canvas.height+t*p.v)%canvas.height),p.size,0,Math.PI*2);
    ctx.fill();
  }
  requestAnimationFrame(render);
}
requestAnimationFrame(render);
