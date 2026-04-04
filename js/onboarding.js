// === onboarding.js — Conversational chat UI + persona routing ===
'use strict';

(function() {
  const { State, PhaseRegistry, EventBus } = window.App;

  PhaseRegistry.register('onboarding', runOnboarding);

  async function runOnboarding() {
    const container = document.getElementById('phase-onboarding');
    container.classList.add('active');
    container.innerHTML = '';

    const chat = document.createElement('div');
    chat.className = 'chat-container';
    container.appendChild(chat);

    await showFraming(chat);

    const role = await askQuestion(chat,
      "Hey — what do you do?",
      [
        { label: 'Student', value: 'student' },
        { label: 'Knowledge Worker', value: 'knowledge_worker' },
        { label: 'Creative', value: 'creative' },
        { label: 'Other', value: 'other' }
      ]
    );
    State.persona = role;

    const age = await askQuestion(chat,
      "One more — age range? This helps us compare you to peers. Totally optional.",
      [
        { label: '18-24', value: '18-24' },
        { label: '25-34', value: '25-34' },
        { label: '35-44', value: '35-44' },
        { label: '45+', value: '45+' },
        { label: 'Skip', value: null }
      ]
    );
    State.age = age;

    await addSystemBubble(chat, "Got it. Let's see how you handle your " +
      (State.device === 'phone' ? 'phone' : 'computer') + ".");
    await delay(800);
    await addSystemBubble(chat, "We're about to simulate a few minutes of your digital life. Stay focused — or don't. We're watching either way.");
    await delay(1500);

    container.classList.remove('active');
  }

  async function showFraming(chat) {
    const framing = document.createElement('div');
    framing.className = 'chat-framing';
    framing.innerHTML = `
      <h2>Attention Diagnostic</h2>
      <p>This will take about 2.5 minutes.</p>
      <p>It will be mentally taxing.</p>
      <p style="color: var(--teal); margin-top: 8px;">We're simulating a work day's worth of distractions in 2 minutes.</p>
    `;
    chat.appendChild(framing);
    await delay(2000);
  }

  function addSystemBubble(chat, text) {
    return new Promise(resolve => {
      const typing = document.createElement('div');
      typing.className = 'typing-indicator';
      typing.innerHTML = '<div class="dot"></div><div class="dot"></div><div class="dot"></div>';
      chat.appendChild(typing);
      chat.scrollTop = chat.scrollHeight;

      const typingDelay = Math.min(text.length * 15, 1200);

      setTimeout(() => {
        typing.remove();
        const bubble = document.createElement('div');
        bubble.className = 'chat-bubble system';
        bubble.textContent = text;
        chat.appendChild(bubble);
        chat.scrollTop = chat.scrollHeight;
        resolve();
      }, typingDelay);
    });
  }

  function addUserBubble(chat, text) {
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble user';
    bubble.textContent = text;
    chat.appendChild(bubble);
    chat.scrollTop = chat.scrollHeight;
  }

  function askQuestion(chat, question, options) {
    return new Promise(async resolve => {
      await addSystemBubble(chat, question);
      await delay(300);

      const optionsDiv = document.createElement('div');
      optionsDiv.className = 'chat-options';

      options.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'chat-option-btn';
        btn.textContent = opt.label;
        btn.addEventListener('click', () => {
          optionsDiv.remove();
          addUserBubble(chat, opt.label);
          resolve(opt.value);
        });
        optionsDiv.appendChild(btn);
      });

      chat.appendChild(optionsDiv);
      chat.scrollTop = chat.scrollHeight;
      optionsDiv.querySelector('.chat-option-btn')?.focus();
    });
  }

  function delay(ms) {
    return new Promise(r => setTimeout(r, ms));
  }
})();
