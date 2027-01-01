(() => {
  const posters = [...document.querySelectorAll('.open')];
  const viewer = document.getElementById('viewer');
  const stage = viewer.querySelector('.stage');
  const listen = document.getElementById('listen');
  let at = 0;

  function show(i) {
    at = (i + posters.length) % posters.length;
    const { song, link } = posters[at].dataset;
    // A fresh iframe each time keeps poster changes out of the browser history.
    const frame = stage.firstElementChild.cloneNode();
    frame.src = `posters/${song}.html`;
    stage.replaceChildren(frame);
    stage.style.cssText = posters[at].style.cssText;
    const name = posters[at].getAttribute('aria-label').replace('Open ', '');
    viewer.setAttribute('aria-label', name);
    listen.href = link;
    listen.setAttribute('aria-label', `${name} on ncs.io`);
  }

  posters.forEach((button, i) => button.addEventListener('click', () => {
    show(i);
    viewer.showModal();
    document.getElementById('close').focus();
    document.documentElement.classList.add('viewing');
  }));
  document.getElementById('prev').addEventListener('click', () => show(at - 1));
  document.getElementById('next').addEventListener('click', () => show(at + 1));
  document.getElementById('close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(at - 1);
    if (e.key === 'ArrowRight') show(at + 1);
  });
  viewer.addEventListener('close', () => {
    if (viewer.open) return; // opened again before this event arrived
    document.documentElement.classList.remove('viewing');
    stage.firstElementChild.removeAttribute('src');
    posters[at].focus();
  });
})();
