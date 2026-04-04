// === reveal.js — Indie game chronotype reveal sequence ===
'use strict';

(function() {
  const { State, PhaseRegistry } = window.App;

  let cohortsData = null;
  let chronotypesData = null;

  async function loadCohorts() {
    if (cohortsData) return cohortsData;
    const resp = await fetch('data/cohorts.json');
    cohortsData = await resp.json();
    return cohortsData;
  }

  async function loadChronotypes() {
    if (chronotypesData) return chronotypesData;
    const resp = await fetch('data/chronotypes.json');
    chronotypesData = await resp.json();
    return chronotypesData;
  }

  // ========================================
  // SHARE CARD — Canvas-to-PNG
  // ========================================
  function drawCardPattern(ctx, W, H, profileType, color) {
    ctx.save();
    ctx.strokeStyle = hexToCanvasColor(color, 0.04);
    ctx.lineWidth = 0.5;

    switch (profileType) {
      case 'magnet': {
        // Radiating concentric circles from center
        const cx = W / 2, cy = H * 0.35;
        for (let r = 30; r < W * 0.8; r += 18) {
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Radiating lines
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) {
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30);
          ctx.lineTo(cx + Math.cos(a) * W * 0.6, cy + Math.sin(a) * W * 0.6);
          ctx.stroke();
        }
        break;
      }
      case 'rabbit': {
        // Spiral from center
        const cx = W / 2, cy = H * 0.35;
        ctx.beginPath();
        for (let t = 0; t < Math.PI * 10; t += 0.05) {
          const r = t * 8;
          const x = cx + Math.cos(t) * r;
          const y = cy + Math.sin(t) * r;
          if (t === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        // Small circles at spiral intersections
        for (let t = 0; t < Math.PI * 8; t += Math.PI / 2) {
          const r = t * 8;
          ctx.beginPath();
          ctx.arc(W / 2 + Math.cos(t) * r, H * 0.35 + Math.sin(t) * r, 3, 0, Math.PI * 2);
          ctx.stroke();
        }
        break;
      }
      case 'checker': {
        // Crosshatch grid
        const spacing = 24;
        for (let x = 0; x < W; x += spacing) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, H);
          ctx.stroke();
        }
        for (let y = 0; y < H; y += spacing) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(W, y);
          ctx.stroke();
        }
        // Diagonal crosses at intersections
        ctx.strokeStyle = hexToCanvasColor(color, 0.025);
        for (let x = 0; x < W; x += spacing) {
          for (let y = 0; y < H; y += spacing) {
            ctx.beginPath();
            ctx.moveTo(x - 4, y - 4);
            ctx.lineTo(x + 4, y + 4);
            ctx.moveTo(x + 4, y - 4);
            ctx.lineTo(x - 4, y + 4);
            ctx.stroke();
          }
        }
        break;
      }
      case 'fortress': {
        // Hexagonal grid
        const size = 28;
        const h = size * Math.sqrt(3);
        for (let row = -1; row < H / h + 1; row++) {
          for (let col = -1; col < W / size / 1.5 + 1; col++) {
            const cx = col * size * 1.5;
            const cy = row * h + (col % 2 ? h / 2 : 0);
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
              const angle = Math.PI / 3 * i - Math.PI / 6;
              const px = cx + size * 0.8 * Math.cos(angle);
              const py = cy + size * 0.8 * Math.sin(angle);
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
          }
        }
        break;
      }
      case 'drifter':
      default: {
        // Flowing wave lines
        for (let y = 20; y < H; y += 20) {
          ctx.beginPath();
          for (let x = 0; x < W; x += 2) {
            const wave = Math.sin(x * 0.015 + y * 0.1) * 8 + Math.sin(x * 0.008 - y * 0.05) * 5;
            if (x === 0) ctx.moveTo(x, y + wave);
            else ctx.lineTo(x, y + wave);
          }
          ctx.stroke();
        }
        break;
      }
    }
    ctx.restore();
  }

  function generateShareCard(chronotype, score, callback) {
    const W = 540, H = 720;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const color = chronotype.color || '#a855f7';
    const colorDim = hexToCanvasColor(color, 0.3);
    const colorFaint = hexToCanvasColor(color, 0.08);

    // Background — deep dark with subtle radial glow
    ctx.fillStyle = '#08080c';
    ctx.fillRect(0, 0, W, H);
    const radGrad = ctx.createRadialGradient(W/2, H*0.35, 20, W/2, H*0.35, W*0.7);
    radGrad.addColorStop(0, hexToCanvasColor(color, 0.06));
    radGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, W, H);

    // Engraved background pattern (unique per type)
    drawCardPattern(ctx, W, H, score.profileType || 'drifter', color);

    // Outer frame — double border (engraved style)
    ctx.strokeStyle = hexToCanvasColor(color, 0.15);
    ctx.lineWidth = 1;
    roundRect(ctx, 16, 16, W-32, H-32, 16);
    ctx.stroke();
    ctx.strokeStyle = hexToCanvasColor(color, 0.3);
    ctx.lineWidth = 1.5;
    roundRect(ctx, 24, 24, W-48, H-48, 12);
    ctx.stroke();

    // Corner ornaments (small diamonds)
    const corners = [[36, 36], [W-36, 36], [36, H-36], [W-36, H-36]];
    corners.forEach(([cx, cy]) => {
      ctx.fillStyle = colorDim;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    });

    // Top label — type subtitle
    ctx.font = '600 10px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = hexToCanvasColor(color, 0.5);
    ctx.textAlign = 'center';
    ctx.letterSpacing = '4px';
    ctx.fillText(chronotype.subtitle.toUpperCase(), W/2, 60);
    ctx.letterSpacing = '0px';

    // Divider line under subtitle
    ctx.strokeStyle = hexToCanvasColor(color, 0.15);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(W*0.25, 72);
    ctx.lineTo(W*0.75, 72);
    ctx.stroke();
    // Center diamond on divider
    ctx.fillStyle = colorDim;
    ctx.save();
    ctx.translate(W/2, 72);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();

    // Icon — large, centered
    ctx.font = '80px serif';
    ctx.textAlign = 'center';
    ctx.fillText(chronotype.icon, W/2, 150);

    // Type name — large engraved feel
    ctx.font = '800 42px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(chronotype.label.toUpperCase(), W/2, 210);

    // Identity quote — italic, subtle
    ctx.font = 'italic 14px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = '#777';
    wrapText(ctx, '"' + chronotype.identity + '"', W/2, 255, W - 100, 20);

    // Divider before stats
    ctx.strokeStyle = hexToCanvasColor(color, 0.12);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(60, 320);
    ctx.lineTo(W-60, 320);
    ctx.stroke();
    ctx.fillStyle = colorDim;
    ctx.save();
    ctx.translate(W/2, 320);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();

    // Stats — attribute style (left-aligned label, right-aligned value)
    const statsY = 355;
    const statsX = 70;
    const statsXR = W - 70;
    const statsLineH = 50;

    const reached = State?.game?.highestReached || 0;
    const maxStreak = State?.game?.maxStreak || 0;
    const statItems = [
      { label: 'REACHED', value: '#' + reached, color: '#00d4aa' },
      { label: 'BEST STREAK', value: maxStreak + 'x', color: color },
      { label: 'YOUR ERA', value: score.eraYear + ' — ' + score.era, color: '#ff9f43' },
      { label: 'PERCENTILE', value: score.percentile + '%', color: '#ccc' }
    ];

    statItems.forEach((s, i) => {
      const y = statsY + i * statsLineH;

      // Faint line
      if (i > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.04)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(statsX, y - 12);
        ctx.lineTo(statsXR, y - 12);
        ctx.stroke();
      }

      // Label (left)
      ctx.font = '500 10px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillStyle = '#555';
      ctx.textAlign = 'left';
      ctx.letterSpacing = '1.5px';
      ctx.fillText(s.label, statsX, y + 4);
      ctx.letterSpacing = '0px';

      // Value (right)
      ctx.font = '700 18px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillStyle = s.color;
      ctx.textAlign = 'right';
      ctx.fillText(s.value, statsXR, y + 4);
    });

    // Bottom divider
    const bottomY = statsY + statItems.length * statsLineH + 15;
    ctx.strokeStyle = hexToCanvasColor(color, 0.12);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(60, bottomY);
    ctx.lineTo(W-60, bottomY);
    ctx.stroke();
    ctx.fillStyle = colorDim;
    ctx.save();
    ctx.translate(W/2, bottomY);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();

    // Footer — branding
    ctx.font = '600 11px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = hexToCanvasColor(color, 0.4);
    ctx.textAlign = 'center';
    ctx.letterSpacing = '3px';
    ctx.fillText('INTENSION', W/2, H - 55);
    ctx.letterSpacing = '0px';

    ctx.font = '400 10px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = '#333';
    ctx.fillText('intension.us/diagnostic', W/2, H - 36);

    canvas.toBlob(blob => callback(blob, canvas), 'image/png');
  }

  function hexToCanvasColor(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let currentY = y;
    for (const word of words) {
      const testLine = line + word + ' ';
      if (ctx.measureText(testLine).width > maxWidth && line !== '') {
        ctx.fillText(line.trim(), x, currentY);
        line = word + ' ';
        currentY += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line.trim(), x, currentY);
  }

  PhaseRegistry.register('reveal', runReveal);

  async function runReveal() {
    const scoreResult = window.Scoring.calculateScore(State.phases, State.passive, State.game);
    Object.assign(State.score, scoreResult);

    const cohorts = await loadCohorts();
    const chronotypes = await loadChronotypes();

    const roleCohort = cohorts.byRole[State.persona] || cohorts.byRole.other;
    State.score.percentile = window.Scoring.calculatePercentile(
      State.score.attentionSeconds, roleCohort.median
    );

    const container = document.getElementById('phase-reveal');
    container.classList.add('active');
    container.innerHTML = '';

    // Beat 1: Particles converge to form the number — full screen, no content yet
    const canvasEl = document.getElementById('canvas-overlay');
    if (canvasEl) canvasEl.style.zIndex = '100'; // canvas on top during convergence

    const reached = State.game.highestReached;

    if (!State.flags.reducedMotion && window.Canvas) {
      const tealRatio = Math.min(reached / 50, 1);
      window.Canvas.convergeToNumber(String(reached), tealRatio);
    }

    // Show label below particle convergence
    const numberLabel = document.createElement('div');
    numberLabel.style.cssText = 'position:fixed;top:55%;left:50%;transform:translate(-50%,0);text-align:center;opacity:0;transition:opacity 1s ease;z-index:101;';
    numberLabel.innerHTML = `
      <div style="font-size:18px;color:#666;text-transform:uppercase;letter-spacing:2px;">reached</div>
      <div style="font-size:14px;color:#555;margin-top:6px;">in 60 seconds</div>
    `;
    container.appendChild(numberLabel);

    // Wait for particles to converge, then show label
    await delay(3000);
    numberLabel.style.opacity = '1';
    await delay(2500);

    // Scatter particles and transition to scrollable reveal
    if (window.Canvas) window.Canvas.clearDots();
    if (canvasEl) {
      canvasEl.style.transition = 'opacity 0.8s ease';
      canvasEl.style.opacity = '0';
    }
    numberLabel.style.transition = 'opacity 0.5s ease';
    numberLabel.style.opacity = '0';
    await delay(800);
    numberLabel.remove();
    if (canvasEl) canvasEl.style.display = 'none'; // hide canvas for scrollable content

    // Now show scrollable reveal content
    const wrapper = document.createElement('div');
    wrapper.className = 'reveal-container';
    container.appendChild(wrapper);
    container.style.overflowY = 'auto';

    // Beat 2: The number + what it means
    await showNumberStatic(wrapper);
    await delay(1000);

    // Beat 3: Your card
    await showChronotype(wrapper, chronotypes);
    await delay(1000);

    // Beat 4: What happened (distraction cost — SHORT)
    await showMeta(wrapper);
    await delay(1000);

    // Beat 5: Share + CTA
    await showChallenge(wrapper);

    // Beat 6: Get results / email capture
    await showEmailCapture(wrapper);

    // Beat 7: Leaderboard
    await showLeaderboard(wrapper);
  }

  // ========================================
  // BEAT 2: Static number + meaning (after particles)
  // ========================================
  async function showNumberStatic(wrapper) {
    const section = createSection(wrapper);
    const reached = State.game.highestReached;
    const maxStreak = State.game.maxStreak;
    const calmReaction = Math.round(State.phases.calm.avgTapInterval) || 0;
    const chaosReaction = Math.round(State.phases.chaos.avgTapInterval) || 0;
    const slowdownPct = calmReaction > 0 ? Math.round(((chaosReaction - calmReaction) / calmReaction) * 100) : 0;

    const benchmark = reached >= 40 ? ['Above average', '#00d4aa', 'Most people reach 25-35.']
      : reached >= 25 ? ['Average', '#ff9f43', 'Most people reach 25-35.']
      : ['Below average', '#ff5f57', 'Distractions hit you hard.'];

    section.innerHTML = `
      <div style="text-align:center;">
        <div style="font-size:72px;font-weight:800;color:var(--teal);line-height:1;text-shadow:0 0 40px rgba(0,212,170,0.3);">
          ${reached}
        </div>
        <div style="font-size:15px;color:#888;margin-top:12px;line-height:1.5;max-width:320px;margin-left:auto;margin-right:auto;">
          You reached <strong style="color:#ccc;">number ${reached}</strong> in 60 seconds while distractions escalated around you.
        </div>
        <div style="color:${benchmark[1]};font-size:13px;margin-top:6px;">${benchmark[0]}. ${benchmark[2]}</div>
        <div style="margin-top:16px;display:flex;justify-content:center;gap:24px;font-size:13px;">
          <div style="text-align:center;">
            <div style="font-size:20px;font-weight:800;color:var(--teal);">${maxStreak}</div>
            <div style="font-size:10px;color:#555;">Best streak</div>
          </div>
          ${slowdownPct > 0 ? `
          <div style="text-align:center;">
            <div style="font-size:20px;font-weight:800;color:#ff5f57;">${slowdownPct}%</div>
            <div style="font-size:10px;color:#555;">Slower in chaos</div>
          </div>
          ` : ''}
          <div style="text-align:center;">
            <div style="font-size:20px;font-weight:800;color:#ff9f43;">${calmReaction}→${chaosReaction}</div>
            <div style="font-size:10px;color:#555;">Reaction (ms)</div>
          </div>
        </div>
      </div>
    `;
    await delay(300);
    section.classList.add('visible');
  }

  // ========================================
  // BEAT 2: The Meta Moment
  // ========================================
  async function showMeta(wrapper) {
    const section = createSection(wrapper);
    const dismissed = State.game.notificationTaps || [];
    const ignored = State.game.ignoredNotifications || [];
    const dismissedCount = dismissed.length;
    const ignoredCount = ignored.length;
    const dismissRate = (dismissedCount + ignoredCount) > 0 ? dismissedCount / (dismissedCount + ignoredCount) : 0;
    const strategyLabel = dismissRate >= 0.6 ? 'Strategy: The Sweeper — clear the noise fast'
      : dismissRate <= 0.2 ? 'Strategy: The Wall — ignore everything, stay locked in'
      : 'Strategy: Mixed — some dismissed, some ignored';
    const dismissedTimeSec = (dismissed.reduce((s, n) => s + (n.timeSinceAppearance || 0), 0) / 1000).toFixed(1);
    const recoveryMs = State.phases.silence.timeToFirstTap || 0;

    let lines = [];
    if (dismissedCount > 0) {
      lines.push('<span style="color:#a855f7;">' + dismissedCount + ' dismissed</span> — ' + dismissedTimeSec + 's spent clearing them');
    }
    if (ignoredCount > 0) {
      lines.push('<span style="color:#ff5f57;">' + ignoredCount + ' ignored</span> — still slowed you down');
    }
    if (recoveryMs > 200) {
      lines.push('<span style="color:#ff9f43;">' + (recoveryMs / 1000).toFixed(1) + 's</span> to refocus after silence');
    }
    if (lines.length === 0) {
      lines.push('No notifications appeared — clean run');
    }

    section.innerHTML = `
      <div style="text-align:center;">
        <div style="font-size:11px;color:#555;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:10px;">What happened</div>
        <div style="font-size:13px;color:#888;line-height:2;">
          ${lines.join('<br>')}
        </div>
        <div style="font-size:12px;color:#555;font-style:italic;margin-top:8px;">
          ${strategyLabel}
        </div>
      </div>
    `;
    await delay(300);
    section.classList.add('visible');
  }

  // ========================================
  // BEAT 3: Chronotype Card (Indie Game)
  // ========================================
  async function showChronotype(wrapper, chronotypes) {
    const primary = chronotypes.types[State.score.profileType] || chronotypes.types.drifter;
    const secondary = State.score.secondaryType
      ? chronotypes.types[State.score.secondaryType] : null;
    const color = primary.color || '#a855f7';

    const section = createSection(wrapper);
    section.innerHTML = `
      <div class="chronotype-card" style="
        background: linear-gradient(180deg, ${hexToRgba(color, 0.12)} 0%, rgba(10,10,15,0.95) 100%);
        border: 1px solid ${hexToRgba(color, 0.3)};
        border-radius: 20px;
        padding: 32px 28px;
        text-align: center;
        box-shadow: 0 0 60px ${hexToRgba(color, 0.1)};
        position: relative;
        overflow: hidden;
      ">
        <div style="font-size:48px;margin-bottom:12px;">${primary.icon}</div>
        <div style="font-size:28px;font-weight:800;color:${color};letter-spacing:-1px;">${primary.label.toUpperCase()}</div>
        <div style="font-size:12px;color:${hexToRgba(color, 0.6)};letter-spacing:3px;text-transform:uppercase;margin-top:4px;">${primary.subtitle}</div>

        ${secondary ? `<div style="font-size:12px;color:#666;margin-top:8px;">with ${secondary.label} tendencies</div>` : ''}

        <div style="margin:20px 0;font-size:14px;color:#888;font-style:italic;line-height:1.5;max-width:360px;margin-left:auto;margin-right:auto;">
          "${primary.identity}"
        </div>

        <div style="font-size:13px;color:#999;line-height:1.6;max-width:380px;margin:0 auto;">
          ${primary.description}
        </div>

        ${primary.mechanism ? `
          <div style="margin-top:16px;padding:12px 16px;background:rgba(255,255,255,0.03);border-radius:8px;border:1px solid rgba(255,255,255,0.06);font-size:12px;color:#777;line-height:1.5;">
            ${primary.mechanism}
          </div>
        ` : ''}

        <div style="margin-top:20px;display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:14px;">
            <div style="font-size:28px;font-weight:800;color:#00d4aa;">#${State.game.highestReached}</div>
            <div style="font-size:9px;color:#555;text-transform:uppercase;letter-spacing:1.5px;margin-top:4px;">Reached</div>
          </div>
          <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:14px;">
            <div style="font-size:28px;font-weight:800;color:#ff5f57;">${State.game.maxStreak}x</div>
            <div style="font-size:9px;color:#555;text-transform:uppercase;letter-spacing:1.5px;margin-top:4px;">Best Streak</div>
          </div>
          <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:14px;">
            <div style="font-size:28px;font-weight:800;color:${color};">${State.score.percentile}%</div>
            <div style="font-size:9px;color:#555;text-transform:uppercase;letter-spacing:1.5px;margin-top:4px;">Percentile</div>
          </div>
          <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:14px;">
            <div style="font-size:28px;font-weight:800;color:#ff9f43;">${State.score.eraYear}</div>
            <div style="font-size:9px;color:#555;text-transform:uppercase;letter-spacing:1.5px;margin-top:4px;">Your Era</div>
          </div>
        </div>

        ${buildBreakdownBar(State.score.distractionBreakdown, color)}
      </div>
    `;
    await delay(300);
    section.classList.add('visible');
  }

  function buildBreakdownBar(breakdown, accentColor) {
    const entries = Object.entries(breakdown);
    if (entries.length === 0) return '';

    const total = entries.reduce((s, [, d]) => s + d.count, 0) || 1;
    const colors = { social: '#a855f7', content: '#ff6b35', work: '#1e90ff', promo: '#ff9f43' };

    const bars = entries.map(([cat, d]) => {
      const pct = Math.round((d.count / total) * 100);
      const c = colors[cat] || '#666';
      return `<div style="flex:${d.count};background:linear-gradient(90deg,${c},${hexToRgba(c, 0.7)});border-radius:4px;height:8px;"></div>`;
    }).join('');

    const labels = entries.map(([cat, d]) => {
      const pct = Math.round((d.count / total) * 100);
      const c = colors[cat] || '#666';
      return `<span style="color:${c};font-size:10px;">${cat} ${pct}%</span>`;
    }).join('<span style="color:#333;margin:0 4px;">·</span>');

    return `
      <div style="margin-top:16px;">
        <div style="font-size:9px;color:#555;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:6px;">What Got You</div>
        <div style="display:flex;gap:3px;">${bars}</div>
        <div style="margin-top:6px;text-align:center;">${labels}</div>
      </div>
    `;
  }

  // ========================================
  // BEAT 4: Timeline + Peers
  // ========================================
  async function showTimeline(wrapper, cohorts) {
    const eras = cohorts.eras;
    const userEra = State.score.eraYear;
    const roleCohort = cohorts.byRole[State.persona] || cohorts.byRole.other;
    const pct = State.score.percentile;

    let ageLine = '';
    if (State.age && cohorts.byAge[State.age]) {
      const ageCohort = cohorts.byAge[State.age];
      const agePct = window.Scoring.calculatePercentile(State.score.attentionSeconds, ageCohort.median);
      ageLine = `<div style="font-size:13px;color:#666;margin-top:4px;">${agePct}th percentile among ${ageCohort.label}</div>`;
    }

    // Era position as percentage
    const eraIndex = eras.findIndex(e => e.year === userEra);
    const eraPct = eraIndex >= 0 ? (eraIndex / (eras.length - 1)) * 100 : 50;

    const section = createSection(wrapper);
    section.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:20px;">
        <div>
          <div style="font-size:9px;color:#555;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:8px;">Your Era</div>
          <div style="position:relative;height:24px;background:rgba(255,255,255,0.03);border-radius:12px;overflow:visible;">
            <div style="position:absolute;left:0;top:0;bottom:0;width:${eraPct}%;background:linear-gradient(90deg,rgba(0,212,170,0.3),rgba(168,85,247,0.3));border-radius:12px;"></div>
            <div style="position:absolute;left:${eraPct}%;top:50%;transform:translate(-50%,-50%);width:14px;height:14px;background:var(--teal);border-radius:50%;border:2px solid #fff;box-shadow:0 0 12px rgba(0,212,170,0.5);z-index:1;"></div>
            <div style="position:absolute;left:4px;top:50%;transform:translateY(-50%);font-size:9px;color:#00d4aa;font-weight:600;">2004</div>
            <div style="position:absolute;right:4px;top:50%;transform:translateY(-50%);font-size:9px;color:#ff5f57;font-weight:600;">2024</div>
          </div>
          <div style="text-align:center;margin-top:8px;font-size:13px;color:#888;">
            You're in <strong style="color:var(--teal);">${userEra}</strong> — ${State.score.era}
          </div>
        </div>

        <div>
          <div style="font-size:9px;color:#555;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:8px;">How You Compare</div>
          <div class="percentile-bar">
            <div class="percentile-marker" style="left:${pct}%;"></div>
          </div>
          <div style="font-size:13px;color:#888;margin-top:8px;">${pct}th percentile among ${roleCohort.label}</div>
          ${ageLine}
        </div>
      </div>
    `;
    await delay(300);
    section.classList.add('visible');
  }

  // ========================================
  // BEAT 5: Challenge + CTA (with inline share card)
  // ========================================
  async function showChallenge(wrapper) {
    const chronotypes = await loadChronotypes();
    const primary = chronotypes.types[State.score.profileType] || chronotypes.types.drifter;

    const section = createSection(wrapper);
    section.innerHTML = `
      <div style="text-align:center;display:flex;flex-direction:column;gap:16px;align-items:center;">
        <div style="font-size:14px;color:#ccc;line-height:1.6;max-width:400px;">
          Think you can do better?<br>
          <span style="color:#666;">Challenge someone and find out.</span>
        </div>

        <div id="share-card-preview" style="
          margin:8px auto;border-radius:12px;overflow:hidden;
          box-shadow:0 4px 24px rgba(0,0,0,0.4);max-width:270px;
        "></div>

        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
          <button id="download-card-btn" class="app-action-btn" style="font-size:14px;padding:12px 24px;">
            Save Card
          </button>
          <button id="share-challenge-btn" class="app-action-btn" style="font-size:14px;padding:12px 24px;">
            Challenge a Friend
          </button>
        </div>

        <div style="margin-top:16px;padding:16px 20px;background:rgba(0,212,170,0.06);border:1px solid rgba(0,212,170,0.15);border-radius:12px;max-width:400px;">
          <div style="font-size:13px;color:#00d4aa;font-weight:600;">Train your attention daily with Intension.</div>
          <div style="font-size:12px;color:#666;margin-top:4px;">Join the waitlist for the full attention trainer.</div>
          <a href="https://intension.us" target="_blank" style="
            display:inline-block;margin-top:10px;
            background:rgba(0,212,170,0.15);border:1px solid rgba(0,212,170,0.3);
            padding:10px 24px;border-radius:99px;
            color:#00d4aa;font-size:13px;font-weight:600;text-decoration:none;
          ">Get Intension →</a>
        </div>

        <div style="margin-top:8px;font-size:11px;color:#444;text-align:center;">
          This is an awareness tool, not a clinical test.
          If you have concerns about attention or focus, please consult a healthcare professional.
        </div>
      </div>
    `;

    await delay(300);
    section.classList.add('visible');

    // Generate and display the share card
    generateShareCard(primary, State.score, (blob, canvas) => {
      const preview = document.getElementById('share-card-preview');
      if (preview) {
        const img = document.createElement('img');
        img.src = URL.createObjectURL(blob);
        img.style.cssText = 'width:100%;display:block;';
        img.alt = primary.label + ' — ' + State.score.attentionSeconds + 's attention';
        preview.appendChild(img);
      }

      // Download button
      document.getElementById('download-card-btn')?.addEventListener('click', () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'attention-' + State.score.profileType + '-' + State.score.attentionSeconds + 's.png';
        a.click();
      });

      // Share button
      document.getElementById('share-challenge-btn')?.addEventListener('click', async () => {
        const shareText = 'I reached #' + State.game.highestReached + ' on the Intension Attention Trainer. I\'m a "' + primary.label + '." Can you beat me?';
        const shareUrl = buildShareUrl();

        if (navigator.share && navigator.canShare?.({ files: [new File([blob], 'card.png', { type: 'image/png' })] })) {
          try {
            await navigator.share({
              text: shareText,
              url: shareUrl,
              files: [new File([blob], 'attention-diagnostic.png', { type: 'image/png' })]
            });
          } catch (e) { /* user cancelled */ }
        } else if (navigator.share) {
          try { await navigator.share({ text: shareText, url: shareUrl }); }
          catch (e) { /* user cancelled */ }
        } else {
          await navigator.clipboard.writeText(shareText + ' ' + shareUrl);
          const btn = document.getElementById('share-challenge-btn');
          btn.textContent = 'Copied!';
          setTimeout(() => { btn.textContent = 'Challenge a Friend'; }, 2000);
        }
      });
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

  // ========================================
  // BEAT 6: Methodology
  // ========================================
  async function showMethodology(wrapper) {
    const section = createSection(wrapper);
    section.innerHTML = `
      <div style="max-width:400px;margin:0 auto;">
        <div style="font-size:9px;color:#555;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:12px;">How we measured this</div>
        <div style="font-size:13px;color:#777;line-height:1.7;">
          We tracked your tap speed, accuracy, and streak consistency across four phases:
          <span style="color:#00d4aa;">calm</span> (baseline),
          <span style="color:#ff9f43;">creep</span> (light distractions),
          <span style="color:#ff5f57;">chaos</span> (full barrage), and
          <span style="color:#888;">silence</span> (recovery).
          Your score reflects how much distractions degraded your baseline performance — not how fast you tap.
        </div>
        <div style="font-size:12px;color:#555;margin-top:10px;font-style:italic;">
          The task never got harder. Only the distractions changed.
        </div>
      </div>
    `;
    await delay(300);
    section.classList.add('visible');
  }

  // ========================================
  // BEAT 8: Leaderboard
  // ========================================
  const SUPABASE_URL = 'https://ellephqnzxqfwgdgugyd.supabase.co';
  const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVsbGVwaHFuenhxZndnZGd1Z3lkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM4NzMzODUsImV4cCI6MjA4OTQ0OTM4NX0.0AaaczbFN71IFt1q1rk9ybozMJZvZVwWYZuSyKErHzM';

  async function supabaseRequest(path, options = {}) {
    const resp = await fetch(SUPABASE_URL + '/rest/v1/' + path, {
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + SUPABASE_KEY,
        'Content-Type': 'application/json',
        'Prefer': options.prefer || ''
      },
      method: options.method || 'GET',
      body: options.body ? JSON.stringify(options.body) : undefined
    });
    if (!resp.ok) return null;
    const text = await resp.text();
    return text ? JSON.parse(text) : null;
  }

  async function submitScore(name) {
    return supabaseRequest('attention_scores', {
      method: 'POST',
      prefer: 'return=representation',
      body: {
        name: name,
        attention_seconds: State.score.attentionSeconds,
        profile_type: State.score.profileType,
        max_streak: State.game.maxStreak,
        highest_reached: State.game.highestReached,
        era_year: State.score.eraYear,
        device: State.device || (window.innerWidth <= 768 ? 'phone' : 'desktop')
      }
    });
  }

  async function fetchScores(device) {
    const filter = device ? '&device=eq.' + device : '';
    return supabaseRequest('attention_scores?order=highest_reached.desc&limit=15' + filter);
  }

  async function showEmailCapture(wrapper) {
    const section = createSection(wrapper);
    section.innerHTML = `
      <div style="max-width:380px;margin:0 auto;text-align:center;">
        <div style="font-size:15px;font-weight:600;color:#ccc;margin-bottom:4px;">Want your full attention report?</div>
        <div style="font-size:12px;color:#666;margin-bottom:14px;">We'll send your detailed breakdown + how to improve.</div>
        <div style="display:flex;gap:8px;">
          <input id="email-capture" type="email" placeholder="your@email.com" style="
            flex:1;padding:12px 14px;border-radius:10px;
            background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);
            color:var(--text);font-size:14px;font-family:var(--font);outline:none;
          ">
          <button id="email-submit" style="
            padding:12px 18px;border-radius:10px;
            background:var(--teal);color:#000;
            font-size:13px;font-weight:700;border:none;cursor:pointer;
            font-family:var(--font);white-space:nowrap;
          ">Send</button>
        </div>
        <div id="email-status" style="display:none;font-size:12px;color:var(--teal);margin-top:8px;"></div>
        <div style="font-size:10px;color:#444;margin-top:8px;">No spam. Just your report.</div>
      </div>
    `;

    await delay(300);
    section.classList.add('visible');

    document.getElementById('email-submit')?.addEventListener('click', async () => {
      const input = document.getElementById('email-capture');
      const email = input?.value?.trim();
      if (!email || !email.includes('@')) {
        input.style.borderColor = 'var(--red)';
        return;
      }

      const btn = document.getElementById('email-submit');
      btn.textContent = '...';
      btn.disabled = true;

      // Save to Supabase
      try {
        await supabaseRequest('attention_scores', {
          method: 'POST',
          prefer: 'return=minimal',
          body: {
            name: email.split('@')[0],
            attention_seconds: State.score.attentionSeconds,
            profile_type: State.score.profileType,
            max_streak: State.game.maxStreak,
            highest_reached: State.game.highestReached,
            era_year: State.score.eraYear,
            device: State.device || (window.innerWidth <= 768 ? 'phone' : 'desktop')
          }
        });
      } catch (e) { /* silent fail */ }

      // Also store email in localStorage
      localStorage.setItem('attention_diagnostic_email', email);

      input.disabled = true;
      btn.textContent = '✓';
      const status = document.getElementById('email-status');
      if (status) {
        status.style.display = 'block';
        status.textContent = 'Sent! Check your inbox soon.';
      }
    });
  }

  async function showLeaderboard(wrapper) {
    const section = createSection(wrapper);
    const chronotypes = await loadChronotypes();
    const userDevice = window.innerWidth <= 768 ? 'phone' : 'desktop';

    section.innerHTML = `
      <div style="max-width:400px;margin:0 auto;">
        <div style="font-size:9px;color:#555;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:12px;">Add Your Score</div>
        <div style="display:flex;gap:8px;margin-bottom:16px;">
          <input id="lb-name" type="text" placeholder="Your name" maxlength="20" style="
            flex:1;padding:12px 16px;border-radius:10px;
            background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);
            color:var(--text);font-size:14px;font-family:var(--font);outline:none;
          ">
          <button id="lb-submit" style="
            padding:12px 20px;border-radius:10px;
            background:var(--teal);color:#000;
            font-size:14px;font-weight:700;border:none;cursor:pointer;
            font-family:var(--font);
          ">Submit</button>
        </div>
        <div style="display:flex;gap:4px;margin-bottom:12px;">
          <button class="lb-tab active" data-device="phone" style="
            flex:1;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);
            background:rgba(255,255,255,0.06);color:#ccc;font-size:12px;font-weight:600;
            cursor:pointer;font-family:var(--font);transition:all 0.15s;
          ">📱 Phone</button>
          <button class="lb-tab" data-device="desktop" style="
            flex:1;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);
            background:rgba(255,255,255,0.04);color:#888;font-size:12px;font-weight:600;
            cursor:pointer;font-family:var(--font);transition:all 0.15s;
          ">💻 Desktop</button>
        </div>
        <div id="lb-list" style="font-size:13px;color:#666;">Loading scores...</div>
      </div>
    `;

    await delay(300);
    section.classList.add('visible');

    let currentTab = userDevice === 'phone' ? 'phone' : 'desktop';

    // Set initial active tab styles
    const tabs = section.querySelectorAll('.lb-tab');
    tabs.forEach(tab => {
      const isActive = tab.dataset.device === currentTab;
      tab.style.background = isActive ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.02)';
      tab.style.color = isActive ? '#ccc' : '#555';
      tab.style.borderColor = isActive ? 'rgba(0,212,170,0.3)' : 'rgba(255,255,255,0.06)';

      tab.addEventListener('click', async () => {
        currentTab = tab.dataset.device;
        tabs.forEach(t => {
          const active = t.dataset.device === currentTab;
          t.style.background = active ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.02)';
          t.style.color = active ? '#ccc' : '#555';
          t.style.borderColor = active ? 'rgba(0,212,170,0.3)' : 'rgba(255,255,255,0.06)';
        });
        await renderScores(chronotypes, currentTab);
      });
    });

    // Load initial scores
    await renderScores(chronotypes, currentTab);

    // Submit handler
    document.getElementById('lb-submit')?.addEventListener('click', async () => {
      const nameInput = document.getElementById('lb-name');
      const name = nameInput?.value?.trim();
      if (!name) { nameInput.style.borderColor = 'var(--red)'; return; }

      const btn = document.getElementById('lb-submit');
      btn.textContent = '...';
      btn.disabled = true;

      await submitScore(name);
      nameInput.disabled = true;
      btn.textContent = 'Added!';
      await renderScores(chronotypes, currentTab);
    });
  }

  async function renderScores(chronotypes, device) {
    const listEl = document.getElementById('lb-list');
    if (!listEl) return;

    const scores = await fetchScores(device);
    if (!scores || scores.length === 0) {
      listEl.innerHTML = '<div style="color:#555;text-align:center;padding:20px 0;">No scores yet. Be the first!</div>';
      return;
    }

    const typeColors = {};
    for (const [key, val] of Object.entries(chronotypes.types)) {
      typeColors[key] = val.color;
    }

    listEl.innerHTML = `
      <div style="font-size:9px;color:#555;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:10px;">
        ${device === 'phone' ? '📱 Phone' : '💻 Desktop'} Leaderboard
      </div>
      ${scores.map((s, i) => {
        const color = typeColors[s.profile_type] || '#888';
        const typeLabel = chronotypes.types[s.profile_type]?.label || s.profile_type;
        const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '';
        return '<div style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,' + (i < 3 ? '0.04' : '0.02') + ');border:1px solid rgba(255,255,255,0.05);margin-bottom:6px;">' +
          '<div style="font-size:14px;width:24px;text-align:center;">' + (medal || (i + 1)) + '</div>' +
          '<div style="flex:1;min-width:0;"><div style="font-weight:600;color:#ccc;font-size:14px;">' + s.name + '</div><div style="font-size:11px;color:' + color + ';">' + typeLabel + '</div></div>' +
          '<div style="text-align:right;"><div style="font-size:18px;font-weight:800;color:var(--teal);">#' + (s.highest_reached || s.attention_seconds) + '</div><div style="font-size:10px;color:#555;">' + s.max_streak + 'x streak</div></div>' +
        '</div>';
      }).join('')}
    `;
  }

  // ========================================
  // HELPERS
  // ========================================
  function createSection(wrapper) {
    const section = document.createElement('div');
    section.className = 'reveal-section';
    wrapper.appendChild(section);
    return section;
  }

  function hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function delay(ms) { return new Promise(r => setTimeout(r, ms)); }
})();
