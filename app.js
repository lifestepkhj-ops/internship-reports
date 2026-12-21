(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const prefix = 'ls.internship.';
  const get = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(prefix+key) ?? 'null') ?? fallback; }
    catch { return fallback; }
  };
  const put = (key, value) => {
    try { localStorage.setItem(prefix+key, JSON.stringify(value)); }
    catch { /* 저장이 허용되지 않는 환경에서도 열려 있는 화면에서는 이용할 수 있다. */ }
  };
  let saved = new Set(get('saved', []));
  let refresh = () => {};
  function showSaved() {
    for (const btn of all('.save')) {
      const active = saved.has(btn.dataset.id);
      btn.setAttribute('aria-pressed', String(active));
      btn.title = active ? '북마크 해제' : '북마크 추가';
    }
    refresh();
  }
  for (const btn of all('.save')) {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      if (saved.has(id)) saved.delete(id); else saved.add(id);
      put('saved', [...saved]);
      showSaved();
    });
  }
  function sync(){ saved = new Set(get('saved', [])); showSaved(); }
  window.addEventListener('pageshow',sync);
  window.addEventListener('storage',sync);

  if ($('.shelf')) {
    const q = $('#query'), items = all('.card');
    const normalize = s => s.normalize('NFC').toLowerCase().replace(/\s+/g,'');
    const texts = items.map(x => normalize(x.textContent + x.dataset.keywords + x.querySelector('.save').dataset.id));
    const params = new URLSearchParams(location.search);
    let onlySaved = params.has('saved');
    let round = params.get('round') || '';
    if (!all('[data-round]').some(b => b.dataset.round === round)) round = '';
    q.value = params.get('q') || '';
    function layout(mode) {
      $('.shelf').classList.toggle('list',mode==='list');
      all('[data-layout]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.layout===mode)));
    }
    layout(get('layout','grid'));
    all('[data-layout]').forEach(b=>b.onclick=()=>{ layout(b.dataset.layout); put('layout',b.dataset.layout); });
    refresh = () => {
      const words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean).map(normalize);
      let total=0, count=0;
      items.forEach((x,i)=>{
        const pinned = saved.has(x.querySelector('.save').dataset.id);
        if (pinned) count++;
        x.hidden = (onlySaved && !pinned) || (round && x.dataset.session!==round) || !words.every(w=>texts[i].includes(w));
        if (!x.hidden) total++;
      });
      $('#save-count').hidden=!count;
      $('#save-count').textContent=count;
      $('#saved').setAttribute('aria-pressed', String(onlySaved));
      $('#all').setAttribute('aria-pressed', String(!onlySaved));
      all('[data-round]').forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.round===round)));
      $('.empty').hidden=total>0;
      $('.empty p').textContent=onlySaved && !count ? '아직 북마크한 자료가 없습니다.' : '조건에 맞는 자료가 없습니다.';
      $('#results').textContent=total+'건의 자료가 있습니다.';
      const view = new URL(location.href);
      if (q.value) view.searchParams.set('q',q.value); else view.searchParams.delete('q');
      if (onlySaved) view.searchParams.set('saved','1'); else view.searchParams.delete('saved');
      if (round) view.searchParams.set('round',round); else view.searchParams.delete('round');
      if(location.protocol!=='file:' && view.href!==location.href) history.replaceState(null,'',view);
    };
    all('[data-round]').forEach(b=>b.onclick=()=>{round=b.dataset.round;refresh();});
    $('#saved').onclick=()=>{onlySaved=true;round='';q.value='';refresh();};
    $('#reset').onclick=$('#all').onclick=()=>{onlySaved=false;round='';q.value='';refresh();};
    q.addEventListener('input',refresh);
    document.addEventListener('keydown',e=>{
      if(e.key==='/' && document.activeElement!==q && !e.ctrlKey && !e.altKey && !e.metaKey){e.preventDefault();q.focus();}
      if(e.key==='Escape' && document.activeElement===q){q.value='';q.blur();refresh();}
    });
  } else {
    $('.print').onclick=()=>window.print();
    const headings=all('.prose h2'), links=all('.contents a');
    const bar=$('.progress');
    all('.mobile-toc a').forEach(link=>link.addEventListener('click',()=>{ $('.mobile-toc').open=false; }));
    let current;
    function track(){
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max<=0 ? 1 : Math.min(1, Math.max(0, window.scrollY/max));
      bar.style.width = (progress * 100) + '%';
      const target = progress>.998 ? headings.at(-1) : headings.filter(h=>h.getBoundingClientRect().top<=138).at(-1) || headings[0];
      if(current!==target && target){
        current=target;
        for (const link of links) {
          if(link.hash==='#'+target.id) link.setAttribute('aria-current','true'); else link.removeAttribute('aria-current');
        }
      }
    }
    window.addEventListener('scroll',track,{passive:true});
    window.addEventListener('resize',track);
    track();
  }
  showSaved();
})();
