/**
 * Tallgrass Voice drop-in widget.
 *
 * Include on any page with:
 *   <script src="https://voice.tallgrassbooks.example/widget.js" defer></script>
 *
 * The script reads its config from /widget/config and mounts a floating
 * microphone button. Clicking it starts a voice session against the
 * configured provider and displays transcribed turns in a small panel.
 */

(function () {
  const ORIGIN = (function () {
    const current = document.currentScript;
    if (!current) return window.location.origin;
    try {
      return new URL(current.src).origin;
    } catch {
      return window.location.origin;
    }
  })();

  async function loadConfig() {
    const response = await fetch(`${ORIGIN}/widget/config`);
    if (!response.ok) throw new Error('widget config fetch failed');
    return response.json();
  }

  function injectStyles(theme) {
    const css = `
      .tg-voice-launch {
        position: fixed;
        right: 24px;
        bottom: 24px;
        background: ${theme.primary};
        color: #fff;
        border: none;
        border-radius: ${theme.radius}px;
        padding: 14px 20px;
        font: 600 15px/1 system-ui, sans-serif;
        box-shadow: 0 8px 24px rgba(0,0,0,0.18);
        cursor: pointer;
        z-index: 9999;
      }
      .tg-voice-launch:focus { outline: 2px solid ${theme.accent}; }
      .tg-voice-panel {
        position: fixed;
        right: 24px;
        bottom: 84px;
        width: 320px;
        max-height: 70vh;
        overflow: auto;
        background: #fff;
        border-radius: ${theme.radius * 1.4}px;
        box-shadow: 0 12px 40px rgba(0,0,0,0.22);
        padding: 18px;
        z-index: 9999;
      }
      .tg-voice-panel header {
        font: 600 16px/1.2 system-ui;
        color: ${theme.primary};
        margin-bottom: 8px;
      }
      .tg-voice-turn { margin: 8px 0; font: 15px/1.4 system-ui; }
      .tg-voice-turn--you { color: #222; }
      .tg-voice-turn--assistant { color: ${theme.primary}; }
      .tg-voice-hint { font-size: 12px; color: #666; margin-top: 12px; }
    `;
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
  }

  function createLaunchButton(label, onClick) {
    const button = document.createElement('button');
    button.className = 'tg-voice-launch';
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', onClick);
    document.body.appendChild(button);
    return button;
  }

  function createPanel(config) {
    const panel = document.createElement('div');
    panel.className = 'tg-voice-panel';
    panel.innerHTML = `
      <header>${config.voice.display_name} from ${config.shop_name}</header>
      <div class="tg-voice-turns" aria-live="polite"></div>
      <p class="tg-voice-hint">${config.prompts.listening_hint}</p>
    `;
    document.body.appendChild(panel);
    return panel;
  }

  function appendTurn(panel, role, text) {
    const turns = panel.querySelector('.tg-voice-turns');
    const el = document.createElement('div');
    el.className = `tg-voice-turn tg-voice-turn--${role}`;
    el.textContent = text;
    turns.appendChild(el);
    turns.scrollTop = turns.scrollHeight;
  }

  async function startSession() {
    const response = await fetch(`${ORIGIN}/voice/session/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    return response.json();
  }

  async function init() {
    let config;
    try {
      config = await loadConfig();
    } catch (err) {
      console.error('[tg-voice] failed to load config', err);
      return;
    }

    injectStyles(config.theme);

    let panel = null;
    createLaunchButton(config.prompts.launch_button, async () => {
      if (panel) {
        panel.remove();
        panel = null;
        return;
      }
      panel = createPanel(config);
      try {
        const session = await startSession();
        appendTurn(panel, 'assistant', session.greeting);
        // The real widget now hands control to the voice provider SDK
        // (Retell/Vapi). Their SDK drives the microphone and calls back
        // with transcripts; we relay those to /voice/turn from server-side
        // webhooks, not from here.
      } catch (err) {
        appendTurn(panel, 'assistant', 'Sorry, something went wrong starting the session.');
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
