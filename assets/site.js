(function () {
  const filters=document.querySelectorAll('[data-feed]');
  filters.forEach(btn=>btn.addEventListener('click',()=>{
    filters.forEach(b=>b.setAttribute('aria-pressed',String(btn===b)));
    document.querySelectorAll('.journal .post-row').forEach(row=>row.hidden=row.dataset[btn.dataset.feed]!=='yes');
  }));
  const root=document.documentElement;
  const theme=document.querySelector('#theme-toggle');
  let transitionActive=false;
  function applyTheme(next){
    root.dataset.theme=next;
    try{localStorage.setItem('jianxin-blog-theme',next)}catch{}
    theme.setAttribute('aria-label',next==='dark'?'切换浅色主题':'切换深色主题');
    document.querySelector('meta[name=theme-color]').setAttribute('content',next==='dark'?'#1b1b1e':'#fbfaf7');
  }
  applyTheme(root.dataset.theme || 'light');
  theme.addEventListener('click',()=>{
    if(transitionActive)return;
    const next=root.dataset.theme==='dark'?'light':'dark';
    if(!document.startViewTransition||matchMedia('(prefers-reduced-motion: reduce)').matches){
      applyTheme(next);return;
    }
    const rect=theme.getBoundingClientRect();
    const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
    const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
    root.style.setProperty('--theme-x',x+'px');
    root.style.setProperty('--theme-y',y+'px');
    root.style.setProperty('--theme-r',Math.ceil(radius)+'px');
    root.classList.add('theme-switching');transitionActive=true;
    const finish=()=>{root.classList.remove('theme-switching');transitionActive=false};
    try{
      const transition=document.startViewTransition(()=>applyTheme(next));
      transition.ready.catch(()=>{});
      transition.finished.then(finish,finish);
    }catch{applyTheme(next);finish()}
  });

  const searchDialog=document.querySelector('#search-dialog'), input=document.querySelector('#search-input'), results=document.querySelector('#search-results');
  let data=[];
  try{data=JSON.parse(document.querySelector('#search-data').textContent)}catch{}
  function search(){
    const query=input.value.trim().toLocaleLowerCase();
    const matching=query?data.filter(item=>[item.title,item.description,item.body,item.category,...item.tags].join(' ').toLocaleLowerCase().includes(query)):data.slice(0,6);
    results.replaceChildren();
    if(!matching.length){const p=document.createElement('p');p.className='search-empty';p.textContent='没有找到相关文章。';results.append(p);return}
    matching.forEach(item=>{
      const link=document.createElement('a');link.className='search-row';link.href=item.href;
      const title=document.createElement('strong');title.textContent=item.title;
      const meta=document.createElement('div');meta.className='post-meta';meta.textContent=item.category+' · '+item.date;
      link.append(title,meta);results.append(link);
    });
  }
  function openSearch(){if(searchDialog.open)return;searchDialog.showModal();search();input.focus()}
  document.querySelector('#search-open').addEventListener('click',openSearch);
  document.querySelector('#search-close').addEventListener('click',()=>searchDialog.close());
  input.addEventListener('input',search);
  searchDialog.addEventListener('click',event=>{if(event.target===searchDialog)searchDialog.close()});
  document.addEventListener('keydown',event=>{
    if(document.querySelector('dialog[open]'))return;
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();openSearch()}
  });
  document.querySelector('#back-top').addEventListener('click',()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));

  const article=document.querySelector('.article-content');
  if(article){
    const progress=document.querySelector('.reading-progress');
    const headings=[...article.querySelectorAll('h2[id],h3[id]')];
    const tocLinks=[...document.querySelectorAll('[data-toc]')];
    let scheduled=false;
    function updateReading(){
      scheduled=false;
      if(progress){
        const start=article.getBoundingClientRect().top+window.scrollY;
        const height=article.scrollHeight;
        const value=Math.max(0,Math.min(100,Math.round((window.scrollY+window.innerHeight-start)/Math.max(1,height)*100)));
        progress.firstElementChild.style.width=value+'%';
        progress.setAttribute('aria-valuenow',String(value));
      }
      let current=headings[0];
      for(const heading of headings){if(heading.getBoundingClientRect().top<=120)current=heading;else break}
      tocLinks.forEach(link=>{
        const selected=current&&link.dataset.toc===current.id;
        if(selected&&!link.classList.contains('active')&&link.closest('.toc-block')){
          const nav=link.parentElement, offset=link.getBoundingClientRect().top-nav.getBoundingClientRect().top;
          if(offset<0||offset+link.offsetHeight>nav.clientHeight)nav.scrollTop+=offset-nav.clientHeight/3;
        }
        link.classList.toggle('active',!!selected);
        if(selected)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
      });
    }
    function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(updateReading)}}
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule,{passive:true});updateReading();

    article.querySelectorAll('pre').forEach(pre=>{
      const code=pre.querySelector('code');
      if(!code)return;
      const frame=document.createElement('div');frame.className='code-frame';
      const button=document.createElement('button');button.className='copy-button';button.type='button';button.textContent='复制代码';
      pre.before(frame);frame.append(pre,button);
      button.addEventListener('click',async()=>{
        try{
          if(navigator.clipboard&&isSecureContext)await navigator.clipboard.writeText(code.textContent || '');
          else{
            const area=document.createElement('textarea');area.value=code.textContent || '';area.style.position='fixed';area.style.opacity='0';document.body.append(area);area.select();
            const success=document.execCommand('copy');area.remove();if(!success)throw Error('copy');
          }
          button.textContent='已复制';
        }catch{button.textContent='复制失败'}
        setTimeout(()=>button.textContent='复制代码',1800);
      });
    });

    const imageDialog=document.querySelector('#image-dialog'), zoomed=document.querySelector('#zoomed-image');
    function showImage(img){zoomed.src=img.currentSrc||img.src;zoomed.alt=img.alt;imageDialog.showModal()}
    article.querySelectorAll('img').forEach(img=>{
      img.addEventListener('load',schedule);img.tabIndex=0;img.setAttribute('role','button');img.setAttribute('aria-label','放大图片：'+(img.alt||'文章图片'));
      img.addEventListener('click',()=>showImage(img));
      img.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();showImage(img)}});
    });
    document.querySelector('#image-close').addEventListener('click',()=>imageDialog.close());
    imageDialog.addEventListener('click',event=>{if(event.target===imageDialog)imageDialog.close()});
  }
})();
