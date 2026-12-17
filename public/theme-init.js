// Aplica el tema guardado antes de que arranque Angular para evitar el destello claro.
(function () {
  var guardado = localStorage.getItem('vac-theme');
  var oscuro = guardado ? guardado === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (oscuro) document.documentElement.classList.add('cl-inverted');
})();
