// === debrief.js — Chatbot debrief with behavioral reveals ===
'use strict';

(function() {
  const { State, PhaseRegistry } = window.App;

  PhaseRegistry.register('debrief', runDebrief);

  async function runDebrief() {
    const container = document.getElementById('phase-debrief');
    container.classList.add('active');
    container.innerHTML = '';

    const chat = document.createElement('div');
    chat.className = 'chat-container';
    container.appendChild(chat);

    // Gather real data
    const totalTimeMs = (State.phases.clean.time || 0) +
      (State.phases.light.time || 0) +
      (State.phases.cascade.time || 0) +
      (State.phases.recovery.time || 0);
    const totalSec = Math.round(totalTimeMs / 1000);
    const timeDisplay = totalSec > 60
      ? `${Math.floor(totalSec / 60)} minutes and ${totalSec % 60} seconds`
      : `${totalSec} seconds`;

    const allClicked = [
      ...(State.phases.light.notificationsClicked || []),
      ...(State.phases.cascade.notificationsClicked || [])
    ];
    const socialClicked = allClicked.filter(n => n.category === 'social').length;
    const totalClicked = allClicked.length;

    const cleanSec = ((State.phases.clean.time || 0) / 1000).toFixed(1);
    const cascadeSec = ((State.phases.cascade.time || 0) / 1000).toFixed(1);
    const ratio = State.phases.clean.time > 0
      ? (State.phases.cascade.time / State.phases.clean.time).toFixed(1) : '—';

    const recoveryDelta = ((State.phases.recovery.refocusDelta || 0) / 1000).toFixed(1);

    // --- Chat flow ---
    await bubble(chat, "Okay. Let's talk about what just happened.");
    await delay(1500);

    await bubble(chat, `That was <strong>${timeDisplay}</strong>. In 2004, most people could stay focused on a single task for that long.`);
    await delay(2000);

    if (totalClicked > 0) {
      await bubble(chat, `You were hit with notifications across all four phases. You checked <strong>${totalClicked}</strong> of them.`);
      await delay(1500);
    }

    await bubble(chat, "Here's what we were actually measuring:");
    await delay(1000);

    // Reveal 1: Mouse
    await revealCard(chat, '🖱', 'Your mouse told on you',
      'In Phase 1, your cursor moved in clean, deliberate lines. By Phase 3, it was scattered — darting between the task and notification areas. That\'s your focus fragmenting in real time.');
    await delay(1800);

    // Reveal 2: Notifications
    if (totalClicked > 0) {
      const costPerCheck = Math.max(2, Math.min(8,
        Math.abs(Math.round(((State.phases.cascade.time || 0) - (State.phases.clean.time || 0)) / totalClicked / 100) / 10)
      ));
      let mechanism = '';
      if (socialClicked > 0) {
        mechanism = ' Message previews show just enough to create an open loop your brain wants to close.';
      }
      await revealCard(chat, '🔔', `You checked ${totalClicked} notification${totalClicked !== 1 ? 's' : ''}`,
        `${socialClicked > 0 ? socialClicked + ' were social. ' : ''}Each one cost you ~${costPerCheck} seconds of refocus time.${mechanism}`);
      await delay(1800);
    }

    // Reveal 3: Baseline
    await revealCard(chat, '⏱', 'Your baseline vanished',
      `Phase 1 (no distractions): <strong>${cleanSec}s</strong>. Phase 3 (full cascade): <strong>${cascadeSec}s</strong>. Same difficulty. That's a <strong>${ratio}x slowdown</strong> — and you probably didn't feel it.`);
    await delay(1800);

    // Reveal 4: Residue
    if (parseFloat(recoveryDelta) > 0.5) {
      await revealCard(chat, '🧠', 'The silence was the hardest part',
        `Phase 4 had zero distractions — but it took you <strong>${recoveryDelta}s longer</strong> than Phase 1. The notifications stopped. Their effect didn't.`);
      await delay(1800);
    }

    // Transition
    await bubble(chat, "None of that is about willpower. Those apps are <strong>engineered</strong> to pull you. Ready to see your full profile?");
    await delay(800);

    // Show me button
    await new Promise(resolve => {
      const wrap = document.createElement('div');
      wrap.className = 'chat-options';
      const btn = document.createElement('button');
      btn.className = 'chat-option-btn';
      btn.textContent = 'Show me →';
      btn.style.cssText = 'background:rgba(0,212,170,0.15);border:1px solid rgba(0,212,170,0.3);color:#00d4aa;font-weight:600;';
      btn.addEventListener('click', () => { wrap.remove(); resolve(); });
      wrap.appendChild(btn);
      chat.appendChild(wrap);
      chat.scrollTop = chat.scrollHeight;
    });

    await delay(400);
    container.classList.remove('active');
  }

  function bubble(chat, html) {
    return new Promise(resolve => {
      const typing = document.createElement('div');
      typing.className = 'typing-indicator';
      typing.innerHTML = '<div class="dot"></div><div class="dot"></div><div class="dot"></div>';
      chat.appendChild(typing);
      chat.scrollTop = chat.scrollHeight;
      setTimeout(() => {
        typing.remove();
        const el = document.createElement('div');
        el.className = 'chat-bubble system';
        el.innerHTML = html;
        chat.appendChild(el);
        chat.scrollTop = chat.scrollHeight;
        resolve();
      }, Math.min(html.length * 8, 800));
    });
  }

  function revealCard(chat, icon, title, body) {
    return new Promise(resolve => {
      const card = document.createElement('div');
      card.style.cssText = 'background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:14px 16px;margin:8px 0;opacity:0;transform:translateY(8px);transition:opacity 0.4s ease, transform 0.4s ease;';
      card.innerHTML = `<div style="display:flex;gap:10px;align-items:start;">
        <div style="font-size:20px;flex-shrink:0;margin-top:2px;">${icon}</div>
        <div><div style="font-size:14px;font-weight:600;color:#fff;margin-bottom:4px;">${title}</div>
        <div style="font-size:13px;color:#999;line-height:1.5;">${body}</div></div>
      </div>`;
      chat.appendChild(card);
      chat.scrollTop = chat.scrollHeight;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        card.style.opacity = '1';
        card.style.transform = 'translateY(0)';
      }));
      setTimeout(resolve, 500);
    });
  }

  function delay(ms) { return new Promise(r => setTimeout(r, ms)); }
})();
