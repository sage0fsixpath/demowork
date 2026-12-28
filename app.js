const C = window.COURSE, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// Best score per quiz, kept in this browser only. shortcut: no accounts or server, add one when results must reach a trainer.
let scores = {}; try { scores = JSON.parse(localStorage.getItem('flowmeter-scores')) || {}; } catch {}
const saveScore = (id, n) => { scores[id] = Math.max(n, scores[id] ?? 0); try { localStorage.setItem('flowmeter-scores', JSON.stringify(scores)); } catch {} };
const passed = id => (scores[id] ?? 0) >= C.pass;
const by = `<p class="by"><b aria-hidden="true">${C.author.split(' ').map(w => w[0]).join('')}</b>${esc(C.author)}</p>`;
const paras = b => (b || []).map(p => `<p>${p}</p>`).join('');
const pic = (f, alt) => f ? `<figure><img src="img/${f}" alt="${esc(alt)}" loading="lazy"></figure>` : '';
const LESSONS = [...C.modules.map((m, i) => ({ id: m.id, name: `Module ${i + 1}: ${m.title}` })), { id: 'final', name: 'Final Quiz' }];

function nav(cur) {
  const done = LESSONS.filter(l => passed(l.id)).length;
  $('#nav').innerHTML = `<a class="t" href="#home">${esc(C.title)}</a><progress max="${LESSONS.length}" value="${done}" aria-label="Quizzes passed"></progress><small>${done} of ${LESSONS.length} quizzes passed</small><ol>${LESSONS.map(l => `<li><a href="#${l.id}" ${l.id === cur ? 'aria-current="page"' : ''}>${esc(l.name)}${passed(l.id) ? '<span class="ok">Passed</span>' : ''}</a></li>`).join('')}</ol>`;
}
function home() {
  return `<header class="hero" style="--img:url('img/${C.cover}')">${by}<h1>${esc(C.title)}</h1></header><div class="wrap">${paras(C.intro)}<ul class="list">${LESSONS.map((l, i) => `<li><a href="#${l.id}">${esc(l.name)}<span>${C.modules[i] ? clock(C.modules[i].duration) + ' video + quiz' : C.final.length + ' questions'}</span></a></li>`).join('')}</ul><a class="btn" href="#m1">Start course</a></div>`;
}
const head = (n, title) => `<header class="lesson-head"><em>Lesson ${n} of ${LESSONS.length}</em><h1>${esc(title)}</h1>${by}</header>`;
const slot = (m, a, b, thumb, text, file = m.id) => `<div class="slot" data-a="${a}" data-b="${b}" data-file="${file}"><button type="button" aria-label="${esc(text)}"><img src="video/thumbs/${file}-${thumb}.jpg" alt="" loading="lazy"><span>${esc(text)}</span></button></div>`;
const part = (m, x) => x.at ? slot(m, x.at[0], x.at[1], x.id, `Watch: ${x.title} (${clock(x.at[1] - x.at[0])})`) : '';

function section(m, s) {
  const lead = `<h2>${esc(s.title)}</h2>`, items = s.items || [];
  if (s.type === 'quote') return `<section class="quote"><blockquote>${s.body[0]}</blockquote>${part(m, s)}</section>`;
  let h = lead + paras(s.body) + part(m, s) + (s.type === 'tabs' && s.at ? '' : pic(s.img, s.title));
  if (s.link) h += `<p style="margin-top:16px"><a href="${s.link[1]}" target="_blank" rel="noopener">${esc(s.link[0])}</a></p>`;
  if (s.type === 'flip') h += items.map(i => `<div class="term"><div><h3>${esc(i.title)}</h3>${paras(i.body)}</div>${part(m, i)}</div>`).join('');
  if (s.type === 'steps') h += items.map((i, n) => `<div class="step"><span>Step ${n + 1}</span><h3>${esc(i.title)}</h3>${paras(i.body)}${part(m, i)}</div>`).join('') + `<p>${s.after}</p>`;
  if (s.type === 'stack') h += items.map(i => `<div class="step"><h3>${esc(i.title)}</h3>${paras(i.body)}${part(m, i)}${pic(i.img, i.title)}</div>`).join('');
  if (s.type === 'tabs') h += `<div class="tabs"><div class="tablist" role="tablist" aria-label="${esc(s.title)}" style="--n:${items.length > 5 ? 3 : items.length}">${items.map((i, n) => `<button type="button" role="tab" id="t-${i.id}" aria-controls="p-${i.id}" aria-selected="${!n}" tabindex="${n ? -1 : 0}">${esc(i.title)}</button>`).join('')}</div>${items.map((i, n) => `<div class="panel" role="tabpanel" id="p-${i.id}" aria-labelledby="t-${i.id}" ${n ? 'hidden' : ''}>${part(m, i)}${paras(i.body)}${pic(i.img, i.title)}</div>`).join('')}</div>`;
  return `<section>${h}</section>`;
}
function lesson(m, n) {
  return `<div class="wrap">${head(n + 1, `Module ${n + 1}: ${m.title}`)}<h2>Watch the full lesson</h2>${m.options.length ? '<h3>Option 1: Animated lesson</h3>' : ''}${slot(m, 0, m.duration, 'intro', `Play the full lesson (${clock(m.duration)})`)}${m.options.map((o, i) => `<p class="or">or</p><h3>Option ${i + 2}: ${esc(o.name)}</h3>${slot(m, 0, o.duration, 'intro', `Play option ${i + 2} (${clock(o.duration)})`, o.file)}<p class="note">${esc(o.note)}</p>`).join('')}<button type="button" class="btn alt" data-goto="quiz">Go to the module quiz</button>${m.sections.map(s => section(m, s)).join('')}<section class="quiz" id="quiz"><h2>Module Quiz</h2>${quizForm(m.quiz)}</section></div>`;
}
const finalPage = () => `<div class="wrap">${head(5, 'Wrap-Up and Final Quiz')}${paras(C.wrap)}<section class="quiz" id="quiz"><h2>Final Quiz</h2>${quizForm(C.final)}</section></div>`;

function quizForm(qs) {
  return `<p>You need ${C.pass}% to pass. You can try again as often as you like.</p><div class="out" tabindex="-1" aria-live="polite"></div><form novalidate>${qs.map((q, i) => `<fieldset data-i="${i}"><legend><small>Question ${String(i + 1).padStart(2, '0')}/${String(qs.length).padStart(2, '0')}</small>${esc(q.q)}</legend>${q.type === 'mc' ? q.options.map((o, k) => `<label class="opt"><input type="radio" name="q${i}" value="${k}"><span>${esc(o)}</span></label>`).join('') : q.pairs.map((p, k) => `<label class="pair"><span>${esc(p[0])}</span><select name="q${i}_${k}"><option value="">Choose a match</option>${q.options.map((o, v) => `<option value="${v}">${esc(o)}</option>`).join('')}</select></label>`).join('')}</fieldset>`).join('')}<p class="err" role="alert"></p><button class="btn">Submit answers</button></form>`;
}
// Pure scoring: a matching question counts only when every pair is right.
const grade = (qs, ans) => { const ok = qs.map((q, i) => q.type === 'mc' ? ans[i] === q.answer : q.pairs.every((p, k) => ans[i][k] === p[1])); return { ok, right: ok.filter(Boolean).length, pct: Math.round(ok.filter(Boolean).length / qs.length * 100) }; };

function wireQuiz(id, qs) {
  const form = $('form'), out = $('.out'), num = v => v === '' || v == null ? null : +v;
  form.onsubmit = e => {
    e.preventDefault(); const fd = new FormData(form), ans = qs.map((q, i) => q.type === 'mc' ? num(fd.get('q' + i)) : q.pairs.map((_, k) => num(fd.get(`q${i}_${k}`))));
    const miss = ans.findIndex(a => a === null || (Array.isArray(a) && a.includes(null)));
    if (miss >= 0) { $('.err', form).textContent = `Answer question ${miss + 1} before you submit.`; $(`fieldset[data-i="${miss}"] :is(input,select)`).focus(); return; }
    $('.err', form).textContent = ''; const r = grade(qs, ans), pass = r.pct >= C.pass; saveScore(id, r.pct); nav(id);
    qs.forEach((q, i) => { const f = $(`fieldset[data-i="${i}"]`); f.disabled = true;
      if (q.type === 'mc') { const o = $$('.opt', f); o[q.answer].classList.add('right'); if (!r.ok[i]) o[ans[i]].classList.add('wrong'); }
      else $$('.pair', f).forEach((p, k) => { const good = ans[i][k] === q.pairs[k][1]; p.classList.add(good ? 'right' : 'wrong'); if (!good) p.insertAdjacentHTML('beforeend', `<span>Correct match: ${esc(q.options[q.pairs[k][1]])}</span>`); });
      f.insertAdjacentHTML('beforeend', `<p class="fb ${r.ok[i] ? '' : 'no'}">${r.ok[i] ? 'Correct.' : 'Not correct.'} <span>${esc(q.why)}</span></p>`); });
    const next = LESSONS[LESSONS.findIndex(l => l.id === id) + 1];
    out.innerHTML = `<div class="result ${pass ? '' : 'no'}"><h3>${pass ? 'You passed' : 'Not passed yet'}: ${r.pct}%</h3><p>${r.right} of ${qs.length} correct. ${pass ? (next ? 'Continue when you are ready.' : 'You have finished the course.') : 'Review the answers below, watch the lesson again, and retake the quiz.'}</p><div class="row"><button type="button" class="btn alt" data-retry>Retake quiz</button>${pass ? `<a class="btn" href="#${next ? next.id : 'home'}">${next ? 'Continue' : 'Back to course home'}</a>` : ''}</div></div>`;
    $('button.btn:not([type])', form).hidden = true; $('[data-retry]').onclick = () => { $('#quiz').outerHTML = `<section class="quiz" id="quiz"><h2>${id === 'final' ? 'Final Quiz' : 'Module Quiz'}</h2>${quizForm(qs)}</section>`; wireQuiz(id, qs); $('#quiz').scrollIntoView(); };
    out.scrollIntoView({ block: 'center' }); out.focus({ preventScroll: true });
  };
}
// One <video> per page. It moves into whichever slot was clicked and plays only that part.
function wireVideo(m) {
  const v = document.createElement('video'); v.controls = true; v.playsInline = true; v.preload = 'metadata'; const caps = { [m.id]: m.captions, ...Object.fromEntries(m.options.map(o => [o.file, o.captions])) };
  const tr = v.addTextTrack('captions', 'English', 'en'); tr.mode = 'hidden'; let file = '';
  const load = f => { if (f === file) return; file = f; [...(tr.cues || [])].forEach(c => tr.removeCue(c)); caps[f].forEach(c => tr.addCue(new VTTCue(...c))); v.src = `video/${f}.mp4`; };
  let end = Infinity, home = null; const close = () => { if (home) { v.remove(); $('button', home).hidden = false; home = null; } };
  $$('.slot button').forEach(b => b.onclick = async () => { v.pause(); close(); home = b.parentNode; b.hidden = true; home.append(v); load(home.dataset.file); const a = +home.dataset.a; end = +home.dataset.b;
    if (v.readyState < 1) await new Promise(r => v.addEventListener('loadedmetadata', r, { once: true })); v.currentTime = a + .05; v.focus(); v.play().catch(() => {}); });
  // Stop at the end of the part, but let a learner who drags past it keep watching.
  let prev = 0; v.ontimeupdate = () => { const t = v.currentTime; if (!v.seeking && prev < end && t >= end - .15 && t - prev < 1.5 && end < v.duration - 1) { v.pause(); end = Infinity; } prev = t; };
}
function wireTabs() {
  $$('.tablist').forEach(l => { const tabs = $$('[role=tab]', l), pick = t => { $$('video', l.parentNode).forEach(v => v.pause()); tabs.forEach(b => { const on = b === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('#' + b.getAttribute('aria-controls')).hidden = !on; }); };
    tabs.forEach((b, i) => { b.onclick = () => pick(b); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); pick(n); } }; }); });
}
function route() {
  const id = location.hash.slice(1) || 'home', n = C.modules.findIndex(m => m.id === id), m = C.modules[n], main = $('#main');
  $$('video').forEach(v => v.pause()); nav(id); main.innerHTML = m ? lesson(m, n) : id === 'final' ? finalPage() : home();
  document.title = (m ? `Module ${n + 1}: ${m.title}` : id === 'final' ? 'Final Quiz' : C.title);
  if (m) { wireVideo(m); wireTabs(); wireQuiz(m.id, m.quiz); $('[data-goto]').onclick = () => $('#quiz').scrollIntoView(); } else if (id === 'final') wireQuiz('final', C.final);
  scrollTo({ top: 0, behavior: 'instant' });
}
$('#skip').onclick = e => { e.preventDefault(); $('#main').focus(); };
addEventListener('hashchange', route); route();
