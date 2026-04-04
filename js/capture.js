// === capture.js — Share mechanics, email capture, CTA ===
'use strict';

(function() {
  const { State, PhaseRegistry } = window.App;

  PhaseRegistry.register('capture', runCapture);

  async function runCapture() {
    // Capture renders inside the reveal container (continuous scroll), not a separate phase
    const revealContainer = document.getElementById('phase-reveal');
    const wrapper = revealContainer.querySelector('.reveal-container');

    if (!wrapper) {
      // Fallback: render in capture phase if reveal didn't create a container
      const container = document.getElementById('phase-capture');
      container.classList.add('active');
      const fallback = document.createElement('div');
      fallback.className = 'reveal-container';
      container.appendChild(fallback);
      return runCaptureInWrapper(fallback);
    }

    return runCaptureInWrapper(wrapper);
  }

  async function runCaptureInWrapper(wrapper) {
    const section = document.createElement('div');
    section.className = 'reveal-section';
    section.style.width = '100%';

    const cohortData = await (await fetch('data/cohorts.json')).json();
    const profile = cohortData.profileTypes[State.score.profileType] || {};

    section.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 16px; width: 100%; max-width: 480px; margin: 0 auto;">
        <button id="share-btn" style="
          width: 100%; padding: 16px; border-radius: 12px;
          background: var(--teal); color: #000; font-size: 16px;
          font-weight: 600; border: none; cursor: pointer;
          font-family: var(--font);
        ">Challenge Someone</button>

        <div style="
          padding: 20px; border-radius: 12px;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.08);
          text-align: center;
        ">
          <p style="font-size: 14px; color: #888; margin-bottom: 8px;">Get your full report</p>
          <div style="display: flex; gap: 8px;">
            <input id="email-input" type="email" placeholder="you@email.com" style="
              flex: 1; padding: 12px 16px; border-radius: 8px;
              background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1);
              color: var(--text); font-size: 14px; font-family: var(--font); outline: none;
            ">
            <button id="email-btn" style="
              padding: 12px 20px; border-radius: 8px;
              background: rgba(255,255,255,0.1); color: var(--text);
              border: 1px solid rgba(255,255,255,0.15);
              font-size: 14px; cursor: pointer; font-family: var(--font);
            ">Send</button>
          </div>
          <p id="email-confirm" style="display: none; color: var(--teal); font-size: 13px; margin-top: 8px;">
            Saved! We'll be in touch.
          </p>
        </div>

        <a href="https://intension.us" target="_blank" rel="noopener" style="
          display: block; padding: 20px; border-radius: 12px;
          background: rgba(0, 212, 170, 0.08);
          border: 1px solid rgba(0, 212, 170, 0.15);
          text-decoration: none; text-align: center;
        ">
          <p style="font-size: 15px; color: var(--teal); font-weight: 600; margin: 0 0 4px;">
            Get the Real Thing
          </p>
          <p style="font-size: 13px; color: #888; margin: 0;">
            This was 2.5 minutes. The Mac app tracks 170+ signals, 24/7.
          </p>
        </a>

        <p style="font-size: 12px; color: #555; text-align: center; margin-top: 8px;">
          The more people take this, the better your score gets.<br>Send it to 3 friends.
        </p>
      </div>

      <p style="font-size: 11px; color: #444; text-align: center; margin-top: 24px;">
        This is an awareness tool, not a clinical test.
        If you have concerns about attention or focus, please consult a healthcare professional.
      </p>
    `;

    wrapper.appendChild(section);
    await delay(300);
    section.classList.add('visible');

    document.getElementById('share-btn').addEventListener('click', async () => {
      const shareText = `I scored ${State.score.attentionSeconds}s on the Intension Attention Diagnostic. ` +
        `I'm a "${profile.label || 'mystery type'}." What's your distraction type?`;
      const shareUrl = buildShareUrl();

      if (navigator.share) {
        try { await navigator.share({ text: shareText, url: shareUrl }); }
        catch (e) { /* user cancelled */ }
      } else {
        await navigator.clipboard.writeText(shareText + ' ' + shareUrl);
        const btn = document.getElementById('share-btn');
        btn.textContent = 'Copied to clipboard!';
        setTimeout(() => { btn.textContent = 'Challenge Someone'; }, 2000);
      }
    });

    document.getElementById('email-btn').addEventListener('click', () => {
      const email = document.getElementById('email-input').value;
      if (email && email.includes('@')) {
        localStorage.setItem('attention_diagnostic_email', email);
        localStorage.setItem('attention_diagnostic_score', JSON.stringify(State.score));
        document.getElementById('email-confirm').style.display = 'block';
        document.getElementById('email-input').disabled = true;
        document.getElementById('email-btn').disabled = true;
      }
    });
  }

  function buildShareUrl() {
    const params = new URLSearchParams({
      s: State.score.attentionSeconds,
      p: State.score.profileType,
      e: State.score.eraYear
    });
    return window.location.origin + window.location.pathname + '?' + params.toString();
  }

  function delay(ms) { return new Promise(r => setTimeout(r, ms)); }
})();
