(() => {
  const delay = Number(document.querySelector('main').dataset.wait);
  // Recheck the server clock at opening, even if a visitor left this tab open.
  const refresh = () => {
    if (delay > 2_147_000_000) return;
    window.location.reload();
  };
  if (delay <= 2_147_000_000) setTimeout(refresh, delay + 75);
  else setTimeout(() => window.location.reload(), 2_147_000_000);
})();
