// HUD: a fixed panel burned into the recorded video, re-created after navigations.
// page.addInitScript(HUD_INIT) once, then setHud(page, lines).
const HUD_INIT = `
  (() => {
    const ensure = () => {
      if (!document.body) return;
      let el = document.getElementById('evidence-hud');
      if (!el) {
        el = document.createElement('div');
        el.id = 'evidence-hud';
        el.style.cssText = 'position:fixed;right:12px;top:12px;z-index:2147483647;width:520px;max-height:70vh;overflow:hidden;' +
          'background:rgba(17,24,39,.92);color:#f9fafb;font:13px/1.45 ui-monospace,Menlo,monospace;padding:12px 14px;border-radius:10px;' +
          'box-shadow:0 8px 24px rgba(0,0,0,.35);pointer-events:none;white-space:pre-wrap';
        document.body.appendChild(el);
      }
      el.textContent = window.__hudText || '';
    };
    window.__setHud = (t) => { window.__hudText = t; ensure(); };
    document.addEventListener('DOMContentLoaded', ensure);
    setInterval(ensure, 300);
  })();
`;

const setHud = (page, lines) =>
  page.evaluate((t) => window.__setHud && window.__setHud(t), [].concat(lines).join("\n")).catch(() => {});

module.exports = { HUD_INIT, setHud };
