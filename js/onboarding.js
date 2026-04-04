// === onboarding.js — Conversational chat UI + persona routing ===
'use strict';

(function() {
  const { State, PhaseRegistry, EventBus } = window.App;

  const PERSONA_HOOKS = {
    knowledge_worker: "So you know what it's like — Slack says you're Active, your calendar owns your day, and everyone needs something from you right now. Let's see how your brain handles that.",
    student: "The assignment's due soon. The group chat won't stop. Your friend just sent you something you know is going to be funny. Sound familiar? Let's see what actually happens to your focus.",
    creative: "You opened the browser to find one reference image. Twenty minutes later you've scrolled through 200 posts and can't remember what you were looking for. We're about to recreate that — on purpose.",
    other: "You pick up your phone to do one thing. Ten minutes later you don't remember what it was. That's not a you problem — it's by design. Let's show you exactly how it works."
  };

  PhaseRegistry.register('onboarding', runOnboarding);

  async function runOnboarding() {
    const container = document.getElementById('phase-onboarding');
    container.classList.add('active');
    container.innerHTML = '';

    const chat = document.createElement('div');
    chat.className = 'chat-container';
    container.appendChild(chat);

    // Q1: What do you do?
    const role = await askQuestion(chat,
      "Hey. Quick question — what do you do?",
      [
        { label: '🏢 Knowledge Worker', value: 'knowledge_worker' },
        { label: '🎓 Student', value: 'student' },
        { label: '🎨 Creative', value: 'creative' },
        { label: '📱 None of these', value: 'other' }
      ]
    );
    State.persona = role;

    // Persona-specific hook
    await addSystemBubble(chat, PERSONA_HOOKS[role] || PERSONA_HOOKS.other);
    await delay(1200);

    // Q2: Age range (optional)
    const age = await askQuestion(chat,
      "One more — age range? Helps us compare you to peers. Totally optional.",
      [
        { label: '18-24', value: '18-24' },
        { label: '25-34', value: '25-34' },
        { label: '35-44', value: '35-44' },
        { label: '45+', value: '45+' },
        { label: 'Skip', value: null }
      ]
    );
    State.age = age;

    // Framing
    await addSystemBubble(chat, "This will take about 2.5 minutes. It's going to feel mentally taxing. That's the point.");
    await delay(1000);
    await addSystemBubble(chat, "We're compressing a full day's worth of digital disruptions into two minutes. Don't rush — this isn't about speed. It's about what happens to your focus when everything wants your attention at once.");
    await delay(1500);

    // Ready?
    await askQuestion(chat,
      "Ready?",
      [{ label: "Let's go", value: true }]
    );

    await delay(400);
    container.classList.remove('active');
  }

  function addSystemBubble(chat, text) {
    return new Promise(resolve => {
      const typing = document.createElement('div');
      typing.className = 'typing-indicator';
      typing.innerHTML = '<div class="dot"></div><div class="dot"></div><div class="dot"></div>';
      chat.appendChild(typing);
      chat.scrollTop = chat.scrollHeight;

      const typingDelay = Math.min(text.length * 12, 1000);

      setTimeout(() => {
        typing.remove();
        const bubble = document.createElement('div');
        bubble.className = 'chat-bubble system';
        bubble.innerHTML = text;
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
