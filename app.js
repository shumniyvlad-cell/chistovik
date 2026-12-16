/* Чистовик · логика страницы. Данные теста и плана: data.js (из product/quiz-data.json). */
(function () {
  'use strict';

  /* ===== настройки, которые меняются одной строкой ===== */
  var BOT_USERNAME = '';            // впиши, например, 'lilia_chistovik_bot' после регистрации в BotFather
  var FALLBACK_TG = 'https://t.me/lilu_zep';

  var CH = window.CH || {};
  var Q = CH.quiz || {};
  var html = document.documentElement;
  var motion = html.classList.contains('motion-on');
  var params = new URLSearchParams(location.search);
  var narrowMQ = window.matchMedia('(max-width: 899px)');

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function seg(p, a, b) { var t = clamp((p - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  // короткие слова не висят в конце строки
  function nb(s) { return String(s).replace(/(^|[\s«(])([А-Яа-яЁёA-Za-z]{1,2})\s/g, '$1$2\u00A0').replace(/(^|[\s«(])([А-Яа-яЁёA-Za-z]{1,2})\s/g, '$1$2\u00A0'); }

  function botLink(start) {
    return BOT_USERNAME ? 'https://t.me/' + BOT_USERNAME + '?start=' + encodeURIComponent(start) : FALLBACK_TG;
  }

  /* ===== имя ===== */
  var META0 = (Q.meta || {});
  var AUTHOR_SURNAME = META0.author_surname || 'Никитина'; // утверждено 16.12: Лилия Никитина
  var fullName = AUTHOR_SURNAME ? 'Лилия ' + AUTHOR_SURNAME : 'Лилия';
  var nameEl = $('#authorName'); if (nameEl) nameEl.textContent = fullName;
  $$('.js-author').forEach(function (el) { el.textContent = fullName; });

  /* ===== ссылки на бота ===== */
  $$('[data-bot]').forEach(function (a) { a.href = botLink(a.getAttribute('data-bot')); });

  /* ===== анимация: плашка и ?motion=1 ===== */
  var pill = $('#motionPill');
  if (pill) pill.addEventListener('click', function () {
    params.set('motion', '1');
    location.search = params.toString();
  });

  /* ===== черновик цен: ?prices=1 и тихий переключатель в футере ===== */
  var priceBtn = $('#priceToggle');
  function syncPriceBtn() {
    if (priceBtn) priceBtn.textContent = html.classList.contains('prices-on') ? 'скрыть черновик цен' : 'показать черновик цен';
  }
  syncPriceBtn();
  if (priceBtn) priceBtn.addEventListener('click', function () {
    var on = html.classList.toggle('prices-on');
    if (on) params.set('prices', '1'); else params.delete('prices');
    var qs = params.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    syncPriceBtn();
  });

  /* ===== шапка: светлая или тёмная по секции под ней ===== */
  var bar = $('#bar');
  var themed = $$('[data-theme]');
  function syncBar() {
    var y = 32, theme = 'dark';
    for (var i = 0; i < themed.length; i++) {
      var r = themed[i].getBoundingClientRect();
      if (r.top <= y && r.bottom > y) { theme = themed[i].getAttribute('data-theme'); break; }
    }
    bar.classList.toggle('is-light', theme === 'light');
    bar.classList.toggle('is-solid', theme === 'dark' && window.scrollY > 12);
  }

  /* ===== появление ===== */
  var rv = $$('[data-rv]');
  if (motion && 'IntersectionObserver' in window) {
    // clip-path скрывает сам элемент от IO, поэтому для «дверц» следим за родителем
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        (e.target._rv || [e.target]).forEach(function (el) { el.classList.add('is-in'); });
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    rv.forEach(function (el) {
      var t = el.getAttribute('data-rv') === 'line' ? el : el.parentElement;
      if (t !== el) { (t._rv = t._rv || []).push(el); } else { t._rv = t._rv || [t]; }
      io.observe(t);
    });
    // страховка: через 4 с показать всё, что уже в кадре
    setTimeout(function () {
      rv.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('is-in'); });
    }, 4000);
  } else {
    rv.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ===== фоновые видео: играют только в кадре ===== */
  var autoVids = $$('video.js-auto');
  if (motion && 'IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { v.preload = 'auto'; var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.2 });
    autoVids.forEach(function (v) { vio.observe(v); });
  }

  /* ===== общий выбранный сценарий ===== */
  var ORDER = (Q.scoring && Q.scoring.branch_order) || ['zashchitnik', 'udobnaya', 'estafeta', 'konstanta'];
  var BR = Q.branches || {};
  var current = ORDER[0];
  var listeners = [];
  function selectBranch(id) {
    if (!BR[id]) return;
    current = id;
    listeners.forEach(function (fn) { fn(id); });
  }
  function makeTabs(box, short) {
    if (!box) return;
    box.innerHTML = ORDER.map(function (id) {
      return '<button class="tab" role="tab" type="button" data-b="' + id + '" aria-selected="false">' + esc(BR[id].title) + '</button>';
    }).join('');
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-b]'); if (b) selectBranch(b.getAttribute('data-b'));
    });
    listeners.push(function (id) {
      $$('.tab', box).forEach(function (t) { t.setAttribute('aria-selected', String(t.getAttribute('data-b') === id)); });
      var sel = $('.tab[aria-selected="true"]', box);
      if (sel && box.scrollWidth > box.clientWidth) {
        var l = sel.offsetLeft - box.offsetLeft - 16;
        box.scrollTo({ left: Math.max(0, l), behavior: motion ? 'smooth' : 'auto' });
      }
    });
    // мягкий край справа, пока есть что листать
    function fade() {
      box.classList.toggle('is-more', box.scrollLeft + box.clientWidth < box.scrollWidth - 4);
      box.classList.toggle('is-less', box.scrollLeft > 4);
    }
    box.addEventListener('scroll', fade, { passive: true });
    window.addEventListener('resize', fade);
    setTimeout(fade, 0);
  }

  /* ===== 2 · оптическая дверца ===== */
  var SCENES = {
    zashchitnik: '03-scene-dialogue-burgundy',
    udobnaya: '02-scene-dialogue-emerald',
    estafeta: '04-scene-bolshoi-ballet',
    konstanta: 'scene-winter-borzoi'
  };
  var SCENE_POS = { konstanta: '65% 6%' };
  var SOCRATIC = {
    zashchitnik: [
      'Это правда, что вы больше не можете себе доверять, или сейчас просто очень больно?',
      'Что в той истории зависело от вас, а что было выбором другого человека?',
      'С какими трудностями вы уже справлялись сами?'
    ],
    udobnaya: [
      'Это вина или привычка быть хорошей?',
      'Что на самом деле случится, если кто-то немного обидится?',
      'Чьё это правило: ваше взрослое или из детства?'
    ],
    estafeta: [
      'Что конкретно пойдёт не так, если одно дело подождёт?',
      'Какая часть этого груза на самом деле чужая?',
      'Как вы поймёте, что сделали достаточно хорошо?'
    ],
    konstanta: [
      'Кто решил, что настоящая жизнь начнётся только в паре?',
      'Что вы откладываете до встречи, хотя можно сделать уже сегодня?',
      'Где в вашей жизни уже есть тепло и близость?'
    ]
  };
  var Q_AT = [0.18, 0.30, 0.42];
  var STOPS = [0, 0.22, 0.34, 0.46, 1];

  var track = $('#doorTrack'), stage = $('#doorStage'), dVideo = $('#doorVideo');
  var dDraft = $('#doorDraft'), dDraftT = $('#doorDraftText'), dQs = $('#doorQs');
  var dClean = $('#doorClean'), dCleanT = $('#doorCleanText'), dMeter = $('#doorMeter'), dNext = $('#doorNext');
  var doorP = 0, doorVisible = false, staticP = 0;

  makeTabs($('#doorTabs'));

  function setDoorBranch(id) {
    var b = BR[id];
    dDraftT.textContent = nb(b.draft_thought);
    dCleanT.textContent = nb(b.clean_thought);
    dQs.innerHTML = SOCRATIC[id].map(function (q, i) {
      return '<li><b>Вопрос ' + (i + 1) + '</b><span>' + esc(q) + '</span></li>';
    }).join('');
    var name = SCENES[id];
    var wasPlaying = !dVideo.paused;
    dVideo.poster = 'video/' + name + '-poster.jpg';
    dVideo.style.objectPosition = SCENE_POS[id] || '';
    dVideo.src = 'video/' + name + '.mp4';
    if (wasPlaying || (doorVisible && motion)) { var pr = dVideo.play(); if (pr && pr.catch) pr.catch(function () {}); }
    renderDoor(doorP);
  }
  listeners.push(setDoorBranch);

  function readDoorP() {
    if (!motion) return staticP;
    var r = track.getBoundingClientRect();
    var total = track.offsetHeight - window.innerHeight;
    return total > 0 ? clamp(-r.top / total, 0, 1) : 0;
  }

  function renderDoor(p) {
    doorP = p;
    var o = 0.3 * seg(p, 0.06, 0.5) + 0.7 * seg(p, 0.56, 0.86);
    stage.style.setProperty('--o', o.toFixed(4));
    var narrow = narrowMQ.matches;
    var fadeOut = narrow ? seg(p, 0.5, 0.58) : seg(p, 0.54, 0.66);
    var draftO = narrow ? 1 - seg(p, Q_AT[0] - 0.05, Q_AT[0]) : 1 - fadeOut;
    dDraft.style.opacity = draftO.toFixed(3);
    dDraft.style.transform = 'translateY(' + (-14 * (1 - draftO)).toFixed(1) + 'px)';
    dQs.style.opacity = (1 - fadeOut).toFixed(3);
    $$('li', dQs).forEach(function (li, i) {
      var on = p >= Q_AT[i];
      var past = i < Q_AT.length - 1 && p >= Q_AT[i + 1];
      li.classList.toggle('is-on', on && !past);
      li.classList.toggle('is-past', past);
    });
    var c = seg(p, 0.8, 0.93);
    dClean.style.opacity = c.toFixed(3);
    dClean.style.transform = 'translateY(' + ((1 - c) * 26).toFixed(1) + 'px)';
    dMeter.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    dNext.textContent = p >= 0.97 ? 'Ещё раз сначала' : 'Докрутить мысль';
    if (dVideo.src) {
      if (doorVisible && motion && o > 0.02) { if (dVideo.paused) { var pr = dVideo.play(); if (pr && pr.catch) pr.catch(function () {}); } }
      else if (!dVideo.paused) dVideo.pause();
    }
  }

  dNext.addEventListener('click', function () {
    var p = readDoorP();
    var next = 0;
    if (p < 0.97) for (var i = 0; i < STOPS.length; i++) { if (STOPS[i] > p + 0.01) { next = STOPS[i]; break; } }
    if (motion) {
      var top = track.getBoundingClientRect().top + window.scrollY;
      var total = track.offsetHeight - window.innerHeight;
      window.scrollTo({ top: top + next * total, behavior: 'smooth' });
    } else {
      staticP = next; renderDoor(next);
    }
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      doorVisible = es[0].isIntersecting;
      if (doorVisible) dVideo.preload = 'auto';
      renderDoor(readDoorP());
    }, { threshold: 0.05 }).observe(track);
  } else { doorVisible = true; }

  /* ===== 3 · разбор за 60 секунд ===== */
  var QS = Q.questions || [];
  var answers = [];
  var qBody = $('#quizBody'), qCount = $('#quizCount'), qProg = $('#quizProgress'), qBack = $('#quizBack');
  var result = $('#result'), quizCard = $('#quizCard');
  qProg.innerHTML = QS.map(function () { return '<i></i>'; }).join('');

  function renderQ(i, dir) {
    var q = QS[i];
    function paint() {
      qCount.textContent = 'Вопрос ' + (i + 1) + ' из ' + QS.length;
      $$('i', qProg).forEach(function (el, k) { el.classList.toggle('on', k < i); });
      qBack.hidden = i === 0;
      qBody.innerHTML = '<p class="quiz__q">' + esc(q.text) + '</p><div class="quiz__opts">' +
        q.options.map(function (o, k) {
          var picked = answers[i] && answers[i].id === o.id ? ' is-picked' : '';
          return '<button class="opt' + picked + '" type="button" data-k="' + k + '">' +
            '<span class="opt__n">' + (k + 1) + '</span><span class="opt__l">' + esc(o.label) + '</span>' +
            '<span class="opt__d">' + esc(o.web_detail) + '</span></button>';
        }).join('') + '</div>';
    }
    if (!motion || !dir) { paint(); return; }
    qBody.className = 'quiz__body is-leaving';
    setTimeout(function () {
      paint();
      qBody.className = 'quiz__body is-entering';
      requestAnimationFrame(function () { requestAnimationFrame(function () { qBody.className = 'quiz__body is-entered'; }); });
    }, 200);
  }

  qBody.addEventListener('click', function (e) {
    var b = e.target.closest('.opt'); if (!b || qBody.dataset.lock) return;
    var idx = +qBody.dataset.qi || 0;
    var opt = QS[idx].options[+b.getAttribute('data-k')];
    answers[idx] = opt;
    answers.length = idx + 1;
    $$('.opt', qBody).forEach(function (o) { o.classList.remove('is-picked'); });
    b.classList.add('is-picked');
    qBody.dataset.lock = '1';
    setTimeout(function () {
      delete qBody.dataset.lock;
      if (idx + 1 < QS.length) { qBody.dataset.qi = idx + 1; renderQ(idx + 1, 1); }
      else finish();
    }, motion ? 280 : 120);
  });
  qBack.addEventListener('click', function () {
    var idx = +qBody.dataset.qi || 0; if (idx === 0) return;
    qBody.dataset.qi = idx - 1; renderQ(idx - 1, -1);
  });

  function score() {
    var counts = {};
    answers.forEach(function (a) { counts[a.branch] = (counts[a.branch] || 0) + 1; });
    var max = Math.max.apply(null, ORDER.map(function (b) { return counts[b] || 0; }));
    var tied = ORDER.filter(function (b) { return (counts[b] || 0) === max; });
    if (tied.length === 1) return tied[0];
    var pri = (Q.scoring && Q.scoring.tiebreak_priority) || ['q1', 'q5', 'q2'];
    for (var i = 0; i < pri.length; i++) {
      var qi = QS.findIndex(function (q) { return q.id === pri[i]; });
      var a = answers[qi];
      if (a && tied.indexOf(a.branch) > -1) return a.branch;
    }
    return tied[0];
  }

  var resultBranch = null;
  function finish() {
    $$('i', qProg).forEach(function (el) { el.classList.add('on'); });
    qCount.textContent = 'Готово';
    var id = score(); resultBranch = id;
    var b = BR[id];
    $('#resTitle').textContent = '«' + b.title + '»';
    $('#resSub').textContent = b.subtitle;
    $('#resDraft').textContent = b.draft_thought;
    $('#resClean').textContent = b.clean_thought;
    $('#resSummary').textContent = b.summary;
    $('#resStep').textContent = cap(b.today_step.replace(/^Шаг на 3 минуты сегодня:\s*/, ''));
    var bot = $('#resBot');
    bot.href = botLink(b.deep_link_param || ('site_' + id));
    $('#botBadge').hidden = !!BOT_USERNAME;
    result.hidden = false;
    result.classList.remove('is-new'); void result.offsetWidth; result.classList.add('is-new');
    drawWall(id);
    selectBranch(id);
    var top = result.getBoundingClientRect().top + window.scrollY - 76;
    window.scrollTo({ top: top, behavior: motion ? 'smooth' : 'auto' });
  }

  $('#quizAgain').addEventListener('click', function () {
    answers = []; qBody.dataset.qi = 0; result.hidden = true; renderQ(0);
    var top = quizCard.getBoundingClientRect().top + window.scrollY - 90;
    window.scrollTo({ top: top, behavior: motion ? 'smooth' : 'auto' });
  });

  qBody.dataset.qi = 0;
  if (QS.length) renderQ(0);

  /* ===== обои 1080×1350 на canvas ===== */
  var canvas = $('#wallCanvas'), ctx = canvas.getContext('2d');
  var CEDAR = '#131C17', SAGE = '#CCD6B8';
  var fontsReady = (document.fonts && document.fonts.load) ? Promise.all([
    document.fonts.load('400 88px "Plex Serif"', 'Чистовик'),
    document.fonts.load('italic 400 40px "Plex Serif"', 'Чистовик'),
    document.fonts.load('600 24px "PT Root UI"', 'ЧИСТОВИК'),
    document.fonts.load('500 22px "PT Root UI"', 'чистовик')
  ]).catch(function () {}) : Promise.resolve();

  function wrap(text, maxW) {
    var words = nb(text).split(/ +/), lines = [], line = '';
    words.forEach(function (w) {
      var t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    });
    if (line) lines.push(line);
    return lines;
  }
  function spaced(text, cx, y, sp) {
    var chars = Array.from(text), w = 0;
    chars.forEach(function (c) { w += ctx.measureText(c).width + sp; });
    w -= sp;
    var x = cx - w / 2;
    ctx.textAlign = 'left';
    chars.forEach(function (c) { ctx.fillText(c, x, y); x += ctx.measureText(c).width + sp; });
    ctx.textAlign = 'center';
  }

  function paintWall(id) {
    var w = BR[id].wallpaper, W = 1080, H = 1350;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = CEDAR; ctx.fillRect(0, 0, W, H);
    var g = ctx.createRadialGradient(540, 560, 40, 540, 560, 760);
    g.addColorStop(0, 'rgba(204,214,184,0.11)'); g.addColorStop(1, 'rgba(204,214,184,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // арка-дверца
    function arch(inset, alpha, lw) {
      var x0 = 150 + inset, x1 = 930 - inset, r = (x1 - x0) / 2, cy = 250 + inset + r, bottom = 1180 - inset;
      ctx.beginPath(); ctx.moveTo(x0, bottom); ctx.lineTo(x0, cy); ctx.arc(540, cy, r, Math.PI, 0); ctx.lineTo(x1, bottom);
      ctx.strokeStyle = 'rgba(204,214,184,' + alpha + ')'; ctx.lineWidth = lw; ctx.stroke();
    }
    arch(0, 0.5, 2); arch(20, 0.16, 1.5);
    ctx.beginPath(); ctx.moveTo(150, 1180); ctx.lineTo(930, 1180); ctx.strokeStyle = 'rgba(204,214,184,0.5)'; ctx.lineWidth = 2; ctx.stroke();

    // линза
    ctx.beginPath(); ctx.arc(540, 342, 7, 0, Math.PI * 2); ctx.fillStyle = SAGE; ctx.fill();
    ctx.beginPath(); ctx.arc(540, 342, 20, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(204,214,184,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();

    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = SAGE;
    ctx.font = '600 24px "PT Root UI", sans-serif';
    spaced(w.kicker, 540, 432, 5);

    // заголовок
    var hs = 92, hl;
    do { ctx.font = '400 ' + hs + 'px "Plex Serif", Georgia, serif'; hl = wrap(w.headline, 640); hs -= 4; } while (hl.length > 3 && hs > 60);
    hs += 4;
    var hLH = Math.round(hs * 1.08);
    ctx.font = 'italic 400 40px "Plex Serif", Georgia, serif';
    var ql = wrap(w.quote, 620), qLH = 56;
    var block = hl.length * hLH + 70 + ql.length * qLH;
    var y = Math.max(540, 790 - block / 2) + hs * 0.8;

    ctx.fillStyle = '#E2E8D6';
    ctx.font = '400 ' + hs + 'px "Plex Serif", Georgia, serif';
    hl.forEach(function (l) { ctx.fillText(l, 540, y); y += hLH; });

    y += 6;
    ctx.beginPath(); ctx.moveTo(510, y - hLH + hs * 0.25 + 10); ctx.lineTo(570, y - hLH + hs * 0.25 + 10);
    ctx.strokeStyle = 'rgba(204,214,184,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    y += 40;

    ctx.fillStyle = 'rgba(204,214,184,0.82)';
    ctx.font = 'italic 400 40px "Plex Serif", Georgia, serif';
    ql.forEach(function (l) { ctx.fillText(l, 540, y); y += qLH; });

    ctx.fillStyle = 'rgba(204,214,184,0.62)';
    ctx.font = '500 21px "PT Root UI", sans-serif';
    spaced(w.footer_tag.toUpperCase(), 540, 1128, 4);

    ctx.fillStyle = 'rgba(204,214,184,0.7)';
    ctx.font = 'italic 400 28px "Plex Serif", Georgia, serif';
    ctx.fillText(fullName + ' · психолог', 540, 1262);
  }
  function drawWall(id) { paintWall(id); fontsReady.then(function () { paintWall(id); }); }

  $('#wallDl').addEventListener('click', function () {
    var id = resultBranch || current;
    var name = 'chistovik-oboi-' + id + '.png';
    function viaUrl(url, revoke) {
      var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      if (revoke) setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    }
    if (canvas.toBlob) canvas.toBlob(function (b) { b ? viaUrl(URL.createObjectURL(b), true) : viaUrl(canvas.toDataURL('image/png')); }, 'image/png');
    else viaUrl(canvas.toDataURL('image/png'));
  });

  /* ===== 5 · программа, замер, ежедневные шаги, протокол ===== */
  var DEFAULT_PHASES = [
    { t: 'Я замечаю', a: 1, b: 4 },
    { t: 'Корни и опоры', a: 5, b: 9 },
    { t: 'Сборка чистовика на 2027', a: 10, b: 14 }
  ];
  var planBox = $('#plan'), planGoal = $('#planGoal'), manifest = $('#manifest');
  makeTabs($('#planTabs'));
  var planFirst = true;
  listeners.push(function (id) {
    var days = (CH.plan || {})[id] || [];
    var phases = (CH.phases || {})[id] || DEFAULT_PHASES;
    var goal = (CH.goals || {})[id];
    planGoal.textContent = goal ? cap(goal) : '';
    planGoal.hidden = !goal;
    var man = BR[id] && BR[id].manifesto;
    manifest.hidden = !man;
    if (man) manifest.innerHTML = '<p>«' + esc(nb(man)) + '»</p><cite>манифест этой программы</cite>';
    planBox.innerHTML = phases.map(function (ph) {
      return '<div class="phase"><div class="phase__h"><p class="phase__t">' + esc(ph.t) + '</p><p class="phase__days">Дни ' + ph.a + '–' + ph.b + '</p></div>' +
        days.filter(function (d) { return d.n >= ph.a && d.n <= ph.b; }).map(function (d) {
          return '<div class="day"><span class="day__n">' + d.n + '</span><div><p class="day__t">' + esc(d.t) + '</p><p class="day__d">' + esc(d.d) + '</p>' +
            (d.perm ? '<p class="day__perm">«' + esc(d.perm) + '»</p>' : '') + '</div></div>';
        }).join('') + '</div>';
    }).join('');
    if (!planFirst) { planBox.classList.remove('is-swap'); void planBox.offsetWidth; planBox.classList.add('is-swap'); }
    planFirst = false;
    renderScale(id);
  });

  // замер «До и После»: 10 утверждений ветки, ползунки 0–10, замер «До» хранится в localStorage
  var scaleList = $('#scaleList'), scaleSum = $('#scaleSum'), scaleLegend = $('#scaleLegend'), scaleMode = $('#scaleMode');
  var scaleSave = $('#scaleSave'), scaleRes = $('#scaleRes'), scaleResBig = $('#scaleResBig'), scaleResText = $('#scaleResText');
  var scaleCompare = $('#scaleCompare'), scaleReset = $('#scaleReset');
  var sc = { id: null, mode: 'before', saved: null };
  function fmt1(n) { return n.toFixed(1).replace('.', ','); }
  function skey(id) { return 'chistovik_scale_before_' + id; }
  function loadSaved(id) { try { return JSON.parse(localStorage.getItem(skey(id)) || 'null'); } catch (e) { return null; } }
  function storeSaved(id, v) { try { v ? localStorage.setItem(skey(id), JSON.stringify(v)) : localStorage.removeItem(skey(id)); } catch (e) {} }
  function higher(id) { return (BR[id] && BR[id].scale_direction) === 'higher_is_better'; }
  function avgOf(a) { return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : 0; }
  function values() { return $$('.sc__r', scaleList).map(function (r) { return +r.value; }); }

  function renderScale(id) {
    sc.id = id; sc.saved = loadSaved(id);
    var items = (BR[id] && BR[id].scale_beliefs) || [];
    var hi = higher(id);
    scaleLegend.innerHTML = '<b>0</b> значит «совсем не про меня», <b>10</b> значит «полностью про меня». ' +
      (hi ? 'В этой ветке высокий балл означает высокую опору и доверие себе: к 14-му дню балл растёт.'
          : 'В этой ветке высокий балл означает, что сценарий звучит сильно: к 14-му дню балл снижается, и внутри становится свободнее.');
    var start = sc.saved && sc.saved.scores && sc.saved.scores.length === items.length ? sc.saved.scores : null;
    if (!start) sc.saved = null;
    scaleList.innerHTML = items.map(function (t, i) {
      var v = start ? start[i] : 5;
      return '<li class="sc"><label class="sc__t" for="sc' + i + '">' + esc(nb(t)) + '</label>' +
        '<div class="sc__ctl"><span class="sc__was" hidden></span><input class="sc__r" id="sc' + i + '" type="range" min="0" max="10" step="1" value="' + v + '">' +
        '<output class="sc__v" for="sc' + i + '">' + v + '</output></div></li>';
    }).join('');
    setMode(sc.saved ? 'saved' : 'before');
  }

  function setMode(m) {
    sc.mode = m;
    var rs = $$('.sc__r', scaleList);
    rs.forEach(function (r, i) {
      r.disabled = m === 'saved';
      var was = r.previousElementSibling;
      was.hidden = m !== 'after';
      if (m === 'after') was.textContent = 'до ' + sc.saved.scores[i];
    });
    scaleList.classList.toggle('is-locked', m === 'saved');
    scaleSave.hidden = m !== 'before';
    scaleRes.hidden = m === 'before';
    scaleMode.hidden = m !== 'after';
    scaleMode.textContent = m === 'after' ? 'Замер «После»: подвигайте ползунки так, как чувствуете сейчас. Метка «до» показывает ваш первый замер.' : '';
    scaleCompare.textContent = m === 'after' ? 'Вернуться к замеру «До»' : 'Сравнить с замером «После»';
    if (m === 'saved' && sc.saved) {
      rs.forEach(function (r, i) { r.value = sc.saved.scores[i]; });
      paintResult();
    }
    syncScale();
  }

  function paintResult() {
    var a = sc.saved.avg, hi = higher(sc.id), t;
    scaleResBig.innerHTML = fmt1(a) + ' <small>из 10</small>';
    if (hi) {
      t = a >= 7 ? 'Опора уже заметна: многое из этого про вас. Программа поможет закрепить её.'
        : a >= 4 ? 'Опора есть, но ей нужна поддержка. За 14 дней мы её усилим.'
        : 'Сейчас опоры мало, и это нормальная точка старта. Начнём с бережных шагов.';
      t += ' В этой ветке чем выше балл на 14-й день, тем сильнее сдвиг.';
    } else {
      t = a >= 7 ? 'Сценарий сейчас звучит громко и забирает много сил. Именно с этой точки сдвиг заметен быстрее всего.'
        : a >= 4 ? 'Сценарий заметен в части ситуаций. За 14 дней мы разберём, где именно он включается.'
        : 'Сценарий звучит тихо. Программа поможет закрепить эту свободу.';
      t += ' В этой ветке чем ниже балл на 14-й день, тем спокойнее и свободнее внутри.';
    }
    scaleResText.textContent = t;
  }

  function syncScale() {
    var rs = $$('.sc__r', scaleList);
    rs.forEach(function (r) {
      r.style.setProperty('--v', (r.value * 10) + '%');
      r.nextElementSibling.textContent = r.value;
    });
    var avg = avgOf(values());
    scaleSum.classList.remove('is-good', 'is-bad');
    if (sc.mode === 'after' && sc.saved) {
      var d = avg - sc.saved.avg, hi = higher(sc.id);
      var good = hi ? d > 0.05 : d < -0.05, bad = hi ? d < -0.05 : d > 0.05;
      scaleSum.innerHTML = 'Было <b>' + fmt1(sc.saved.avg) + '</b> → Стало <b>' + fmt1(avg) + '</b> · сдвиг ' + (d > 0 ? '+' : d < 0 ? '−' : '') + fmt1(Math.abs(d)) + '. ' +
        (good ? 'Сдвиг в нужную сторону.' : bad ? 'Пока сдвиг в другую сторону, это тоже важная информация.' : 'Пока без заметных изменений.');
      if (good) scaleSum.classList.add('is-good');
      if (bad) scaleSum.classList.add('is-bad');
      scaleSum.hidden = false;
    } else if (sc.mode === 'before') {
      scaleSum.innerHTML = 'Ваш средний балл сейчас: <b>' + fmt1(avg) + '</b> из 10.';
      scaleSum.hidden = false;
    } else {
      scaleSum.hidden = true;
    }
  }
  scaleList.addEventListener('input', syncScale);
  scaleSave.addEventListener('click', function () {
    var v = values();
    sc.saved = { date: new Date().toISOString().slice(0, 10), scores: v, avg: avgOf(v) };
    storeSaved(sc.id, sc.saved);
    setMode('saved');
    scaleRes.classList.remove('is-new'); void scaleRes.offsetWidth; scaleRes.classList.add('is-new');
    var top = scaleRes.getBoundingClientRect().top + window.scrollY - 120;
    if (scaleRes.getBoundingClientRect().top > innerHeight * 0.7) window.scrollTo({ top: top, behavior: motion ? 'smooth' : 'auto' });
  });
  scaleCompare.addEventListener('click', function () { setMode(sc.mode === 'after' ? 'saved' : 'after'); });
  scaleReset.addEventListener('click', function () {
    storeSaved(sc.id, null);
    renderScale(sc.id);
  });

  var DS = (Q.daily_structure && Q.daily_structure.elements) || [];
  $('#daily').innerHTML = DS.map(function (t, i) {
    return '<li class="track"><span class="track__n">' + (i + 1) + '</span><div><p class="track__t">' + esc(t.replace(/(\d)-(\d)/g, '$1–$2')) + '</p></div><span class="track__d"></span></li>';
  }).join('');

  // тексты из meta (единый источник правды)
  var META = Q.meta || {};
  if (META.hero_subtitle) $('#heroLead').textContent = META.hero_subtitle;
  if (META.author_display) $('#authorRole').textContent = META.author_display.replace(/^Лилия\.\s*/, '');
  if (META.education && META.education.length) {
    $('#eduList').innerHTML = META.education.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('');
  }
  if (META.non_medical_disclaimer) $('#footDisclaimer').textContent = META.non_medical_disclaimer;
  var p11 = Q.offers && Q.offers.personal_1on1;
  if (p11 && p11.summary_line) $('#oneOnOne').textContent = p11.summary_line.replace(/\.?$/, '.');
  if (META.show_prices_in_site_draft === false && params.get('prices') !== '1') html.classList.remove('prices-on');
  $('#protocol').innerHTML = (CH.protocol || []).map(function (s) {
    return '<li class="step"><p class="step__m">' + s.min + '<small>мин</small></p><div><p class="step__t">' + esc(s.t) + '</p><p class="step__d">' + esc(s.d) + '</p></div></li>';
  }).join('');
  var bump = Q.offers && Q.offers.baza && Q.offers.baza.bump;
  if (bump) $('#bumpText').textContent = bump.summary + '.';

  /* ===== плеер ===== */
  var audio = $('#voiceAudio'), voice = $('#voice'), playBtn = $('#playBtn');
  var fill = $('#playFill'), barEl = $('#playBar'), tCur = $('#tCur'), tDur = $('#tDur'), eq = $('#eq');
  var seed = 7; function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
  var bars = ''; for (var k = 0; k < 40; k++) bars += '<i style="--h:' + (0.25 + rnd() * 0.75).toFixed(2) + ';--d:' + (0.45 + rnd() * 0.6).toFixed(2) + 's"></i>';
  eq.innerHTML = bars;
  // слова цитаты подсвечиваются по ходу записи
  var quote = $('#voiceQuote'), words = quote.textContent.trim().split(/\s+/), total = 0, starts = [];
  words.forEach(function (w) { starts.push(total); total += w.length + 1; });
  quote.innerHTML = words.map(function (w) { return '<span class="w">' + esc(w) + '</span>'; }).join(' ');
  var wEls = $$('.w', quote);
  function fmt(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function sync() {
    var d = audio.duration || 33.3, c = audio.currentTime || 0, r = clamp(c / d, 0, 1);
    fill.style.transform = 'scaleX(' + r.toFixed(4) + ')';
    tCur.textContent = fmt(c);
    barEl.setAttribute('aria-valuenow', Math.round(c));
    var lead = clamp((c - 0.3) / (d - 1.2), 0, 1) * total;
    for (var i = 0; i < wEls.length; i++) wEls[i].classList.toggle('said', c > 0 && starts[i] <= lead);
  }
  audio.addEventListener('loadedmetadata', function () { tDur.textContent = fmt(audio.duration); barEl.setAttribute('aria-valuemax', Math.round(audio.duration)); });
  audio.addEventListener('timeupdate', sync);
  audio.addEventListener('play', function () { voice.classList.add('is-playing'); playBtn.setAttribute('aria-pressed', 'true'); playBtn.setAttribute('aria-label', 'Пауза'); });
  audio.addEventListener('pause', function () { voice.classList.remove('is-playing'); playBtn.setAttribute('aria-pressed', 'false'); playBtn.setAttribute('aria-label', 'Слушать'); });
  audio.addEventListener('ended', function () { audio.currentTime = 0; sync(); });
  playBtn.addEventListener('click', function () {
    if (audio.paused) { var pr = audio.play(); if (pr && pr.catch) pr.catch(function () {}); } else audio.pause();
  });
  function seekTo(r) { if (audio.duration) { audio.currentTime = clamp(r, 0, 1) * audio.duration; sync(); } }
  barEl.addEventListener('click', function (e) { var r = barEl.getBoundingClientRect(); seekTo((e.clientX - r.left) / r.width); });
  barEl.addEventListener('keydown', function (e) {
    if (!audio.duration) return;
    if (e.key === 'ArrowRight') { audio.currentTime = Math.min(audio.duration, audio.currentTime + 5); sync(); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { audio.currentTime = Math.max(0, audio.currentTime - 5); sync(); e.preventDefault(); }
  });

  /* ===== старт ===== */
  var startB = params.get('branch');
  selectBranch(BR[startB] ? startB : ORDER[0]);

  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; syncBar(); if (doorVisible || !motion) renderDoor(readDoorP()); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  syncBar(); renderDoor(readDoorP());
})();
