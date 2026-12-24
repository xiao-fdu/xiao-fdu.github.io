'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const papers = $$('.paper');
const filters = $$('.filters button');
const search = $('#searchfield');
const menu = $('.menu');
const nav = $('#links');
let filter = 'selected';
let chinese = false;
const local = (en, zh) => chinese ? zh : en;
const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[–—‐‑\-:,.]/g,' ').replace(/\s+/g,' ').trim();
const index = papers.map(p => normalize(p.textContent));

function render() {
  const query = normalize(search.value);
  let count = 0;
  filters.forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === filter));
  papers.forEach((p,i) => {
    const match = filter === 'all' || (filter === 'selected' ? p.hasAttribute('data-selected') : p.dataset.kind === filter);
    const visible = match && query.split(' ').every(t => index[i].includes(t));
    p.hidden = !visible;
    if (visible) count++;
  });
  $('.empty').hidden = count > 0;
  $('.show-all').hidden = filter !== 'selected' || !!query;
  $('#results').textContent = local(count + (count === 1 ? ' paper' : ' papers'), '共 ' + count + ' 篇论文');
  updateNav();
}
filters.forEach(button => button.addEventListener('click', () => {
  filter = button.dataset.filter;
  render();
}));
$('.show-all').addEventListener('click', () => {
  filter = 'all';
  render();
  filters[3].focus({preventScroll:true});
  $('#publications').scrollIntoView({block:'start'});
});
let beforeSearch;
function toggleSearch(show) {
  $('#searchbar').hidden = !show;
  $('.searchBtn').setAttribute('aria-expanded', show);
  if (show) {
    beforeSearch = filter;
    filter = 'all';
    search.focus({preventScroll:true});
  } else {
    search.value = '';
    filter = beforeSearch;
    $('.searchBtn').focus({preventScroll:true});
  }
  render();
}
$('.searchBtn').addEventListener('click', () => toggleSearch($('#searchbar').hidden));
$('#reset').addEventListener('click', () => toggleSearch(false));
search.addEventListener('input', render);

function expand(button) {
  const section = document.getElementById(button.getAttribute('aria-controls'));
  section.hidden = !section.hidden;
  button.setAttribute('aria-expanded', !section.hidden);
}
$$('.reveal, .bib-toggle').forEach(button => button.addEventListener('click', () => expand(button)));
$$('.copy').forEach(button => button.addEventListener('click', async () => {
  const pre = button.previousElementSibling;
  const original = button.innerHTML;
  if (button.disabled) return;
  button.disabled = true;
  try {
    await navigator.clipboard.writeText(pre.textContent);
    button.textContent = local('Copied', '已复制');
  } catch {
    const range = document.createRange();
    range.selectNodeContents(pre);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    button.textContent = local('Selected · Ctrl/Cmd+C', '已选中，请复制');
  }
  setTimeout(() => { button.innerHTML = original; button.disabled = false; }, 2100);
}));

function setLanguage(useChinese) {
  chinese = useChinese;
  document.documentElement.lang = chinese ? 'zh-Hans' : 'en';
  document.body.classList.toggle('cn', chinese);
  document.title = local('Xiao Ren 任潇 | Mathematics at Fudan University', '任潇 Xiao Ren | 复旦大学应用数学中心');
  $('.language').setAttribute('aria-label', local('切换到中文', 'Switch to English'));
  menu.setAttribute('aria-label', local('Menu', '菜单'));
  nav.setAttribute('aria-label', local('Main', '主导航'));
  $('.filters').setAttribute('aria-label',local('Filter publications','论文分类'));
  search.placeholder = local('Search by title, author, journal or year', '搜索标题、作者、期刊或年份');
  search.setAttribute('aria-label',local('Search all papers','搜索全部论文'));
  $('.searchBtn').setAttribute('aria-label',local('Search papers','搜索论文'));
  $$('.reveal').forEach(button => {
    const paper = button.closest('.paper');
    const title = paper.querySelector('h3').innerText;
    button.title = local('Summary and citation', '摘要与引用');
    button.setAttribute('aria-label',button.title + ' — ' + title);
  });
  render();
}
$('.language').addEventListener('click', () => {
  const top = currentSection();
  const prior = top.getBoundingClientRect().top;
  setLanguage(!chinese);
  try {localStorage.setItem('xr-language',chinese?'zh':'en')} catch {}
  if (window.scrollY > 10) window.scrollBy({top:top.getBoundingClientRect().top-prior,behavior:'instant'});
});
function openMenu(show){
  nav.classList.toggle('open',show);
  menu.setAttribute('aria-expanded',show);
}
menu.addEventListener('click', () => openMenu(!nav.classList.contains('open')));
document.addEventListener('click', e => {
  if(!menu.contains(e.target)) openMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if(nav.classList.contains('open')) {
      openMenu(false); menu.focus();
    } else if (!$('#searchbar').hidden) toggleSearch(false);
  }
});
const links = $$('#links a');
const sections = links.map(link => $(link.hash));
function currentSection(){
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) return sections[sections.length-1];
  return sections.slice().reverse().find(s => s.getBoundingClientRect().top <= Math.max(106,window.innerHeight*.22)) || sections[0];
}
function updateNav(){
  const target = currentSection();
  links.forEach(a => {
    if(a.hash === '#' + target.id) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',updateNav,{passive:true});
window.addEventListener('resize',updateNav);
let startCN = false;
try { startCN = localStorage.getItem('xr-language') === 'zh' } catch {}
if (papers.some(p=>location.hash==='#'+p.id)) filter='all';
setLanguage(startCN);

// Original illustration. Compose radial twists of an initially wavy family
// of material lines. This is schematic, not a plot of a particular solution.
const canvas = $('.flow canvas');
const context = canvas.getContext('2d');
if (context) {
  context.scale(canvas.width/700,canvas.height/450);
  drawFlow(context);
}
function drawFlow(g) {
  let seed=876, rnd=()=> ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const vortices=[[354,212,163,14.2],[550,237,90,-10.4],[146,246,76,-8.9]]
  function roll(x,y){
    for (let [a,b,r,w] of vortices) {
      const u=x-a,v=y-b, d=(u*u+v*v)/(r*r), t=w*Math.exp(-d*.82)/(1+4*d), c=Math.cos(t),s=Math.sin(t);
      x=a+u*c-v*s;y=b+u*s+v*c;
    }
    return [x, 223+.92*(y-220)-.171*(x-335)+15*Math.sin(x*.008-1)];
  }
  const N=141;
  for(let k=0;k<N;k++){
    const t=k/(N-1),y0=211+(t-.5)*306;
    let a=.17+.75*Math.pow(Math.sin(Math.PI*t),1.8);
    const col=['#1b559f','#103368','#066fd0','#2859b2','#3275b8','#5d9dec'][Math.floor(rnd()*6)];
    g.strokeStyle=col;
    g.lineWidth=(.35+rnd()*.68);
    g.globalAlpha=a*(.36+.61*rnd());g.beginPath();
    const phi=rnd()*Math.PI*2;
    for(let x=-20;x<=745;x+=.75){
      const y=y0+23*Math.sin(.011*x+1.5*t)+11*Math.sin(.021*x+4*t)+1.0*Math.cos(.033*x+phi);
      let p=roll(x,y);
      g.lineTo(p[0],p[1])
    }
    g.stroke();
  }

  for(let i=0;i<2050;i++){
    let x=rnd()*800-50, y=215+165*(rnd()+rnd()-1)+20*Math.sin(x*.02);
    const [a,b]=roll(x,y);
    g.fillStyle=i%7===0?'#92d4ff':'#0c4ba5';
    g.globalAlpha=.15+rnd()*.58;
    let h=.5+rnd()*.95;g.fillRect(a,b,h,h)
  }
}