/* Guided demo: spotlights one part of the UI at a time and walks the core
   flow on ZT-1042. Each step can wait for the viewer to do the action
   themselves (done), or Next does it for them (action). */

const Z = 'ZT-1042';
const st = () => live(Z).status;
const tickAll = sel => { let b; while ((b = document.querySelector(`${sel}:not(:checked)`))) b.click(); };

const TOUR = [
  { route: '#/overview', target: '.kpis', title: 'Your security overview',
    body: 'ZeroTrace watches calls, email, chat and AI assistants for AI-driven attacks. These are the headline numbers. Demo data has been reset for this walkthrough.' },
  { route: '#/overview', target: '.queue', title: 'What needs a response',
    body: 'Open threats ranked by urgency: critical unreviewed alerts first, then ongoing investigations. Blocked alerts stay here until containment is verified.' },
  { route: '#/overview', target: `[data-open="${Z}"] .risk-cell`, title: 'Risk at a glance',
    body: 'Every alert gets a risk score out of 100 and a severity level. 97 is Critical: someone used a deepfake of the CFO’s voice to ask Finance for a $48,500 transfer.' },
  { route: '#/overview', target: `[data-open="${Z}"]`, title: 'Open the alert',
    body: 'Click the row to open the alert, or press Next.',
    action: () => { location.hash = `#/alert/${Z}`; }, done: () => location.hash === `#/alert/${Z}` },
  { route: `#/alert/${Z}`, target: '.workspace .stack > .card:first-child', title: 'Why it’s critical',
    body: 'A plain-language reason for the score, and where it falls on the scale. The red tag next to the detection time is the response deadline for critical alerts: 15 minutes.' },
  { route: `#/alert/${Z}`, target: '.signals', title: 'What the model found',
    body: 'Each signal says what was detected. Model confidence (how likely the voice is synthetic) is kept separate from risk (how much harm it could do). The scope check shows whether anyone else was targeted.' },
  { route: `#/alert/${Z}`, target: '.transcript', title: 'Hear the evidence',
    body: 'The flagged segment is marked in red. Press play to listen; once it finishes, the evidence check is marked as reviewed. Or press Next to move on.' },
  { route: `#/alert/${Z}`, target: '.panel', title: 'The response workflow',
    body: 'Every alert follows four steps: review, confirm a containment action, verify containment, and log the outcome. The bar at the top shows where you are.' },
  { route: `#/alert/${Z}`, target: '[data-act="start"]', title: 'Start the review',
    body: 'This moves the alert to In review and assigns it to you. Click Start review, or press Next.',
    action: () => ACT.start(), done: () => st() !== 'pending' },
  { route: `#/alert/${Z}`, target: '.panel .checklist', title: 'Work through the checks',
    body: 'Tick each check as you go: review the evidence, verify the executive’s identity through the directory, and confirm the payment status with Finance.',
    action: () => tickAll('[data-review]'), done: () => Object.values(S.wf[Z].review).filter(Boolean).length === 3 },
  { route: `#/alert/${Z}`, target: '[data-act="ask-block"]', title: 'Block the caller',
    body: 'Organization-wide actions always ask for confirmation first. Click Block caller…, or press Next.',
    action: () => ACT['ask-block'](), done: () => !!document.querySelector('.dialog') },
  { target: '.dialog', title: 'Confirm with full context', place: 'right',
    body: 'The dialog says exactly what the block does and what it doesn’t: it will NOT stop a bank transfer. Cancel is focused by default so a stray Enter is safe. Click Confirm block, or press Next.',
    action: () => document.querySelector('[data-act="confirm-block"]')?.click(), done: () => st() === 'blocked' },
  { route: `#/alert/${Z}`, target: '.panel .ack', title: 'Blocked, but not finished',
    body: 'Future calls from this number are blocked across the organization. The toast at the bottom offers Undo for a few seconds in case of a mistake.' },
  { route: `#/alert/${Z}`, target: '.panel .checklist', title: 'Verify containment',
    body: 'Blocking the caller doesn’t stop the money. Confirm with Maya on a trusted channel and with Finance that the transfer was stopped. Mark contained unlocks when both are done.',
    action: () => tickAll('[data-verify]'), done: () => Object.values(S.wf[Z].verify).filter(Boolean).length === 2 },
  { route: `#/alert/${Z}`, target: '[data-act="contain"]', title: 'Log the outcome',
    body: 'Click Mark contained, or press Next. This records the verified outcome and archives the incident.',
    action: () => ACT.contain(), done: () => st() === 'contained' },
  { route: `#/alert/${Z}`, target: '.banner', title: 'Incident resolved',
    body: 'The alert is Contained and archived with its full record. Next in queue takes you straight to the next open alert.' },
  { route: `#/alert/${Z}`, target: '.timeline', title: 'A complete audit trail',
    body: 'Every automatic and human action, with timestamps and who did it. This is what a security lead or auditor reviews later.' },
  { route: '#/alerts', target: '.filters', title: 'Find any alert',
    body: 'Filter by risk, status and team, or search by person, alert ID or channel. Press ? at any time for keyboard shortcuts.' },
  { route: '#/alerts', target: '.alerts-card .table', title: 'That’s the core flow',
    body: 'ZT-1042 is now Contained. The other alerts run the same workflow with their own playbooks: block a sender, suspend an account, block a meeting link. Try one yourself.' },
];

let TI = -1, tourEls = null, wasDone = false, lastTarget = null, rafId = 0;

function tourStart() {
  S = fresh(); S.guideDone = true; save();
  if (!tourEls) {
    const spot = document.createElement('div'); spot.className = 'tour-spot';
    const pop = document.createElement('div'); pop.className = 'tour-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-live', 'polite');
    document.body.append(spot, pop); tourEls = { spot, pop };
  }
  document.body.classList.add('touring');
  tourGo(0);
  cancelAnimationFrame(rafId); rafId = requestAnimationFrame(tourFrame);
}

function tourEnd(finished) {
  TI = -1; cancelAnimationFrame(rafId);
  tourEls?.spot.remove(); tourEls?.pop.remove(); tourEls = null;
  document.body.classList.remove('touring');
  toast(finished ? 'Demo complete · explore on your own, or reset from the ••• menu' : 'Guided demo closed');
}

function tourGo(i) {
  TI = i; const s = TOUR[i];
  if (s.route && location.hash !== s.route) location.hash = s.route;
  wasDone = s.done ? s.done() : false; lastTarget = null;
  const { pop } = tourEls;
  pop.innerHTML = `
    <div class="tp-top"><span class="tp-count">Step ${i + 1} of ${TOUR.length}</span><button class="tp-x" data-tour="end" aria-label="Close guided demo">×</button></div>
    <h3>${s.title}</h3><p>${s.body}</p>
    <div class="tp-progress"><i style="width:${(i + 1) / TOUR.length * 100}%"></i></div>
    <div class="tp-actions">
      <button class="btn btn-secondary" data-tour="back" ${i === 0 ? 'disabled' : ''}>Back</button>
      <button class="btn btn-primary" data-tour="next">${i === TOUR.length - 1 ? 'Finish' : s.action ? 'Do it for me' : 'Next'}</button>
    </div>`;
  pop.classList.remove('in'); void pop.offsetWidth; pop.classList.add('in');
  setTimeout(() => pop.querySelector('[data-tour="next"]')?.focus({ preventScroll: true }), 50);
}

function tourNext() {
  const s = TOUR[TI];
  if (TI === TOUR.length - 1) return tourEnd(true);
  if (s.action && !(s.done && s.done())) { s.action(); return; } // done-watcher advances
  tourGo(TI + 1);
}

function tourFrame() {
  if (TI < 0) return;
  const s = TOUR[TI], { spot, pop } = tourEls;
  // Viewer did the step themselves → move on
  if (s.done) { const d = s.done(); if (d && !wasDone) { wasDone = true; setTimeout(() => TI >= 0 && TOUR[TI] === s && tourGo(TI + 1), 450); } }
  const el = document.querySelector(s.target);
  if (el && el !== lastTarget) {
    const isNew = !lastTarget || !lastTarget.isConnected || lastTarget.dataset.tourKey !== s.target; // re-rendered same target: no glide
    lastTarget = el; el.dataset.tourKey = s.target;
    if (isNew) { spot.classList.add('glide'); pop.classList.add('glide'); clearTimeout(tourFrame.t); tourFrame.t = setTimeout(() => { spot.classList.remove('glide'); pop.classList.remove('glide'); }, 450); }
    const r0 = el.getBoundingClientRect();
    if (r0.top < 80 || r0.bottom > innerHeight - 40) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  if (el) {
    const r = el.getBoundingClientRect(), pad = 6;
    Object.assign(spot.style, { opacity: 1, top: `${r.top - pad}px`, left: `${r.left - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
    const pw = pop.offsetWidth, ph = pop.offsetHeight, vw = innerWidth, vh = innerHeight, gap = 14;
    let top, left;
    if (s.place === 'right' && r.right + gap + pw < vw) { left = r.right + gap; top = r.top; }
    else if (r.bottom + gap + ph < vh) { top = r.bottom + gap; left = r.left; }
    else if (r.top - gap - ph > 0) { top = r.top - gap - ph; left = r.left; }
    else if (r.right + gap + pw < vw) { left = r.right + gap; top = r.top; }
    else { left = r.left - gap - pw; top = r.top; }
    pop.style.top = `${Math.max(12, Math.min(vh - ph - 12, top))}px`;
    pop.style.left = `${Math.max(12, Math.min(vw - pw - 12, left))}px`;
  } else {
    spot.style.opacity = 0;
    pop.style.top = `${(innerHeight - pop.offsetHeight) / 2}px`; pop.style.left = `${(innerWidth - pop.offsetWidth) / 2}px`;
  }
  rafId = requestAnimationFrame(tourFrame);
}

ACT.tour = () => tourStart();
document.addEventListener('click', e => {
  const b = e.target.closest('[data-tour]'); if (!b) return;
  e.stopPropagation();
  ({ next: tourNext, back: () => TI > 0 && tourGo(TI - 1), end: () => tourEnd(false) })[b.dataset.tour]();
}, true);
document.addEventListener('keydown', e => {
  if (TI < 0 || e.target.matches('input, textarea')) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); tourNext(); }
  if (e.key === 'ArrowLeft' && TI > 0) { e.preventDefault(); tourGo(TI - 1); }
  if (e.key === 'Escape' && !document.querySelector('.dialog')) tourEnd(false);
}, true);
