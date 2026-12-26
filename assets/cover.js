(() => {
  const art = document.getElementById('mast-art');
  const covers = JSON.parse(art.dataset.covers);
  function rotate() {
    let last = art.dataset.previous;
    try { last = sessionStorage.getItem('jianxin-last-cover') || last; } catch {}
    const available = covers.filter(cover => cover.id !== last);
    const pool = available.length ? available : covers;
    const next = pool[Math.floor(Math.random() * pool.length)];
    art.dataset.art = art.dataset.previous = next.id;
    art.src = next.src;
    try { sessionStorage.setItem('jianxin-last-cover', next.id); } catch {}
  }
  rotate();
  window.addEventListener('pageshow', event => { if (event.persisted) rotate(); });
})();
