// Keel never runs inside another page's frame, where taps could be tricked.
if (window.top !== window.self) { document.documentElement.hidden = true; throw new Error('framed') }
// Light, Dark, or follow the phone. Kept on this device only, and applied before the first screen is drawn.
(() => {
  const KEY = 'keel.theme';
  const apply = t => {
    const root = document.documentElement;
    if (t === 'light' || t === 'dark') root.dataset.theme = t; else delete root.dataset.theme;
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => {
      const own = m.media.includes('dark') ? 'dark' : 'light';
      m.content = (t === 'light' || t === 'dark' ? t : own) === 'dark' ? '#1a2331' : '#edf6fc';
    });
  };
  const read = () => { try { return localStorage.getItem(KEY) || 'follow' } catch (e) { return 'follow' } };
  window.keelTheme = { read, set: t => { try { localStorage.setItem(KEY, t) } catch (e) {} apply(t) } };
  apply(read());
})();
