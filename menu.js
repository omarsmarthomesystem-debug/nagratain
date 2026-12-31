(() => {
  const box = document.querySelector('.clicks');
  const button = box.querySelector('button');
  const links = box.querySelector('nav');

  function close(restore = true) {
    if (links.hidden) return;
    links.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    if (restore) button.focus({preventScroll: true});
  }

  button.addEventListener('click', () => {
    if (!links.hidden) return close();
    button.setAttribute('aria-expanded', 'true');
    links.hidden = false;
    links.querySelector('a').focus({preventScroll: true});
  });
  links.addEventListener('click', event => {
    if (event.target.closest('a')) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
  });
  document.addEventListener('click', event => {
    if (!box.contains(event.target)) close();
  }, true);
  document.addEventListener('focusin', event => {
    if (!box.contains(event.target)) close(false);
  });
})();

// Keep section links when switching languages.
function syncLanguageLinks() {
  const hash = location.hash;
  for (const link of document.querySelectorAll('.language')) {
    link.hash = document.getElementById(hash.slice(1)) ? hash : '';
  }
}
syncLanguageLinks();
addEventListener('hashchange', syncLanguageLinks);
