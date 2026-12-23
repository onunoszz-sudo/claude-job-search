/* Painel de candidaturas (plugin busca-de-vagas).
   Feito primeiro para o celular: 3 abas embaixo, resumo com filtro de período, um cartão por processo, "Precisa de você", grupos recolhíveis.
   Dados: lidos ao vivo da planilha de controle (gviz), sem servidor. */
(function () {
  'use strict';
  // CONFIGURE AQUI: o ID da sua planilha (trecho entre /d/ e /edit do endereço) e a meta de candidaturas por semana
  const SHEET = 'COLE_AQUI_O_ID_DA_PLANILHA';
  const NAMES = { all: 'Todas as candidaturas', ativas: 'Candidaturas ativas', pend: 'Pendências', tl: 'Linha do tempo' };
  const META_SEMANA = 10, STALE_DAYS = 15, DAY = 864e5;
  const CACHE_KEY = 'painel-vagas-dados-v1';
  const app = document.getElementById('app');
  const S = { aba: 'hoje', per: null, q: '', data: {}, stamps: {}, erro: null, cache: false, M: null };
  const ABAS = [
    ['hoje', 'Hoje', 'M3 12l9-8 9 8v8a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z'],
    ['processos', 'Processos', 'M4 8h16a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1zm5 0V6a1 1 0 011-1h4a1 1 0 011 1v2M3 13h18'],
    ['funil', 'Funil', 'M4 5h16l-6 7v6l-4 2v-8z'],
  ];
  const ETAPA = { 0: 'Esperando resposta', 1: 'Teste ou vídeo', 2: '2º teste ou case', 3: '1ª entrevista', 4: '2ª entrevista', 5: 'Entrevista final', 6: 'Proposta', R: 'Recusada', X: 'Sem retorno' };
  const ETAPA_C = { 1: 'Teste', 2: 'Case', 3: '1ª entrev.', 4: '2ª entrev.', 5: 'Final', 6: 'Proposta' };
  const COR = { 0: 'var(--tx3)', 1: 'var(--warn)', 2: 'var(--warn)', 3: 'var(--rx)', 4: 'var(--rx)', 5: 'var(--ok)', 6: 'var(--ok)', R: 'var(--bad)', X: 'var(--tx3)' };
  const VIEWS = {};

  /* ---------- utilidades ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const isUrl = (s) => /^https?:\/\//i.test(String(s || '').trim());
  const hoje0 = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
  const SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const p2 = (n) => ('0' + n).slice(-2);
  const br = (d) => (d ? p2(d.getDate()) + '/' + p2(d.getMonth() + 1) : '');
  const semBr = (d) => SEM[d.getDay()] + ', ' + br(d);
  const ha = (m) => (m == null || isNaN(m) ? 'nunca' : m < 2 ? 'agora' : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.floor(m / 60)} h` : `há ${Math.floor(m / 1440)} d`);
  const haD = (n) => (n == null ? '–' : n <= 0 ? 'hoje' : `há ${n} d`);
  const pref = (k, v) => { try { if (v === undefined) return localStorage.getItem('pv_' + k); localStorage.setItem('pv_' + k, v); } catch (e) { return null; } };
  const pill = (t, cls) => `<span class="pill ${cls || ''}">${esc(t)}</span>`;
  const vazio = (t) => `<div class="vazio">${esc(t)}</div>`;
  const curto = (emp) => String(emp || '').replace(/\s*\(.*$/, '').trim();
  const empKey = (s) => norm(s).replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  // logomarcas: arquivo em logos/, chave = nome da empresa em minúsculas, sem acento e sem símbolos. Sem logo, mostra a inicial.
  // Exemplo: { 'empresa exemplo': 'empresa-exemplo.png' }
  const LOGOS = {};
  const av = (x, cls = '') => {
    const lg = LOGOS[empKey(curto(x.emp))];
    return `<span class="av ${cls}${lg ? ' logo' : ''}" style="--pc:${COR[x.st] || 'var(--tx3)'}">${lg ? `<img src="logos/${lg}" alt="">` : esc((curto(x.emp)[0] || '?').toUpperCase())}</span>`;
  };
  // como um processo encerrado terminou
  function fimDe(x) {
    if (x.st === 'R') return 'Recusada';
    const t = norm(x.status + ' ' + x.loss);
    if (/retirou a oferta|oferta retirada/.test(t)) return 'Oferta retirada';
    if (/sem contratar|fechou a vaga|vaga (foi )?(fechada|cancelada|encerrada)|vaga fechou/.test(t)) return 'Vaga fechada';
    if (/sem retorno/.test(t) || (x.auto && !/^\s*(encerrad|pausad)/.test(norm(x.status)))) return 'Sem retorno';
    return 'Encerrada';
  }
  const pct = (a, b) => (b ? Math.round((a / b) * 100) + '%' : '–');
  const corta = (s, n) => { s = String(s || '').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; };
  const valorCurto = (v) => String(v || '').replace(/^[^A-Za-z0-9$]*(informado|estimado|pedido)\s*:\s*/i, '').trim();
  const dataBr = (t) => String(t || '').replace(/(\d{4})-(\d{2})-(\d{2})/g, '$3/$2');
  const plural = (n, s, p) => n + ' ' + (n === 1 ? s : p);
  const tema = () => pref('tema') || (matchMedia('(prefers-color-scheme: light)').matches ? 'claro' : 'escuro');
  function aplicarTema() {
    const t = tema(); document.documentElement.dataset.tema = t;
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'claro' ? '#f4f4f7' : '#08080a';
  }

  /* ---------- leitura da planilha (regras iguais às da versão anterior) ---------- */
  const rows = (v) => (v && v.values ? v.values : []);
  function keyOf(emp, vaga) {
    const e = norm(emp).replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, ' ').replace(/\b(marketing|agency|careers|inc|llc|ltd|co|com)\b/g, ' ').replace(/\s+/g, ' ').trim();
    const v = norm(vaga).replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    return e + '|' + v;
  }
  // etapa: a coluna "Etapa" (1 a 6) vale primeiro; sem ela, lê o texto do status
  function classify(status, override) {
    const o = norm(override).trim();
    if (o) {
      if (/sem retorno|encerr|pausad/.test(o)) return 'X';
      if (/^r$|recus|declin/.test(o)) return 'R';
      const m = o.match(/[1-6]/); if (m) return +m[0];
      if (/candidat|enviad|aplicad/.test(o)) return 0;
      if (/encontr/.test(o)) return -1;
    }
    const s = norm(status);
    if (!s) return -1;
    if (/duplicad/.test(s)) return null;
    if (/^\s*(descartad|pulad)/.test(s)) return -1;
    if (/recusad|rejeitad|declinad|reprovad|rejected/.test(s)) return 'R';
    if (/^\s*(encerrad|pausad)|retirou a oferta|sem retorno/.test(s)) return 'X';
    if (/\boferta\b|\boffer\b|proposta recebid/.test(s)) return 6;
    if (/(3a|terceira|#3|third)\s*entrevista|entrevista\s*(#?3|3a)|third interview/.test(s)) return 5;
    if (/(2a|segunda|#2|second|final)\s*entrevista|entrevista\s*(#?2|2a|final)|second interview|final interview/.test(s)) return 4;
    if (/entrevista em video|video interview|bt1|spark ?hire|entrevista (falada )?(com|por) ia|ai interview/.test(s)) return 1;
    if (/entrevista|interview|call com/.test(s)) return 3;
    if (/cognitiv|\bqi\b|\biq\b|estudo de caso|case study|teste tecnico/.test(s)) return 2;
    if (/teste|assessment|avaliacao|pre-triagem|pre triagem|culture|fit cultural|video feito|digitacao|em processo/.test(s)) return 1;
    if (/enviad|aplicad|applied|visualizad|candidatura (feita|enviada)/.test(s)) return 0;
    return -1;
  }
  const isEnd = (st) => st === 'R' || st === 'X';
  function pday(s) {
    s = String(s || '').trim(); let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null;
  }
  // último contato = data mais recente (até hoje) entre a candidatura e as datas escritas no status, na próxima ação e no prazo;
  // uma data futura conta como compromisso marcado
  function lastContact(x, today) {
    let best = pday(x.date), next = null;
    [x.status, x.next, x.prazo].forEach((t) => {
      String(t || '').replace(/(\d{4})-(\d{1,2})-(\d{1,2})|\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/g, (all, y, mo, d, d2, mo2, y2) => {
        let dt;
        if (y) dt = new Date(+y, +mo - 1, +d);
        else {
          if (+mo2 < 1 || +mo2 > 12 || +d2 < 1 || +d2 > 31) return all;
          dt = new Date(y2 ? +y2 : today.getFullYear(), +mo2 - 1, +d2);
          if (!y2 && dt - today > 200 * DAY) dt.setFullYear(dt.getFullYear() - 1);
        }
        if (dt > today) { if (!next || dt < next) next = dt; } else if (!best || dt > best) best = dt;
        return all;
      });
    });
    return { last: best, next };
  }
  const mondayOf = (d) => { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate()); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; };
  // etapa mais longe que a vaga já chegou (também nas encerradas)
  function reached(x) {
    let r = typeof x.st === 'number' ? Math.max(0, x.st) : 0; const t = norm(x.status + ' ' + x.loss), n = norm(x.note);
    if (/oferta recebida|retirou a oferta|oferta retirada/.test(t)) return 6;
    if (isEnd(x.st)) {
      if (/entrevista final|final interview|etapa final/.test(t)) r = Math.max(r, 5);
      if (/entrevista|interview|call com|fit-check|chat de triagem|call introdut/.test(t) || /triagem de \d+ min|call de \d+ min|panel interview|fit-check|chat de triagem/.test(n)) r = Math.max(r, 3);
      if (/assessment|teste|avaliacao|amostra|video (feito|enviado)/.test(t)) r = Math.max(r, 1);
    }
    return r;
  }
  const linkKey = (u) => { u = String(u || '').trim().toLowerCase(); if (!/^https?:\/\//.test(u)) return ''; return u.replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/(apply)?\/?$/, ''); };
  const normBy = (v) => String(v || '').replace(/\s*\(.*$/, '').trim();

  function compute() {
    const map = {}, D = S.data;
    function add(emp, vaga, status, extra) {
      if (!String(emp || '').trim()) return;
      const st = classify(status, extra.override); if (st === null) return;
      let k = keyOf(emp, vaga), cur = map[k]; const lk = linkKey(extra.link);
      if (cur && extra.fromAtivas && lk && cur.atLinks && cur.atLinks.length && cur.atLinks.indexOf(lk) < 0) { k = k + '#' + lk; cur = map[k]; }
      const rec = { emp, vaga, status: status || '', next: extra.next || '', prazo: extra.prazo || '', link: extra.link || '', st, date: extra.date || '', ativas: !!extra.fromAtivas,
        by: normBy(extra.by), note: extra.note || '', loss: extra.loss || '', chan: String(extra.chan || '').trim(), valor: String(extra.valor || '').trim() };
      rec.atLinks = (extra.fromAtivas && lk) ? [lk] : [];
      if (!cur) { map[k] = rec; return; }
      const links = (cur.atLinks || []).concat(rec.atLinks.filter((x) => (cur.atLinks || []).indexOf(x) < 0));
      const keepBy = cur.by || rec.by, keepAt = cur.ativas || rec.ativas; let win;
      if (isEnd(cur.st)) win = cur; else if (isEnd(st)) win = rec;
      else if (st > cur.st || (st === cur.st && rec.ativas)) win = rec; else win = cur;
      win.by = keepBy; win.ativas = keepAt; win.atLinks = links; map[k] = win;
    }
    rows(D.ativas).slice(1).forEach((r) => add(r[1], r[2], r[3], { date: r[12] || r[0], next: r[4], prazo: r[5], link: r[6], note: r[7], override: r[8], by: r[9], valor: r[10], loss: r[11], chan: r[13], fromAtivas: true }));
    const akeys = Object.keys(map);
    rows(D.all).slice(1).forEach((r) => {
      if (!String(r[1] || '').trim()) return;
      const k = keyOf(r[1], r[2]);
      const hit = akeys.filter((x) => x === k || x.indexOf(k + '#') === 0);
      if (hit.length) { hit.forEach((x) => { if (!map[x].by) map[x].by = normBy(r[10]); }); return; }
      add(r[1], r[2], r[7], { date: r[11] || r[0], link: r[6], note: r[8], by: r[10] });
    });
    const list = Object.keys(map).map((k) => map[k]);
    const today = hoje0();
    list.forEach((x) => {
      const lc = lastContact(x, today);
      x.last = lc.last; x.nextDate = lc.next; x.age = lc.last ? Math.round((today - lc.last) / DAY) : null;
      // 15+ dias sem contato e nada marcado = sem retorno
      if (!isEnd(x.st) && x.st >= 0 && !x.nextDate && x.age != null && x.age > STALE_DAYS) { x.st = 'X'; x.auto = true; }
      // motivo da perda preenchido (coluna L) = processo encerrado
      if (!isEnd(x.st) && String(x.loss || '').trim()) { x.st = /recus|declin/.test(norm(x.loss)) ? 'R' : 'X'; x.auto = true; }
      // atrasado = processo ativo cujo prazo prometido já passou, sem nada marcado depois
      const pz = pday(x.prazo);
      x.late = !isEnd(x.st) && x.st >= 1 && !x.nextDate && !!pz && pz < today;
      x.reached = reached(x);
      x.sent = isEnd(x.st) || x.st >= 0; // foi enviada
    });
    const c = { applied: 0, adv: 0, wait: 0, s1: 0, s2: 0, s3: 0, s4: 0, s5: 0, s6: 0, dec: 0, stale: 0, everOffer: 0, offerNames: [], h1: 0, h3: 0, h5: 0, late: 0, first: null };
    list.forEach((x) => {
      if (x.st === 6 || (isEnd(x.st) && /oferta recebida|retirou a oferta|oferta retirada|offer letter/.test(norm(x.status + ' ' + x.note)))) { c.everOffer++; c.offerNames.push(curto(x.emp)); x.reached = 6; }
      if (!x.sent) return;
      c.applied++;
      if (x.reached >= 1) c.h1++; if (x.reached >= 3) c.h3++; if (x.reached >= 5) c.h5++;
      const d = pday(x.date); if (d && (!c.first || d < c.first)) c.first = d;
      if (x.st === 'R') { c.dec++; return; }
      if (x.st === 'X') { c.stale++; return; }
      if (x.st === 0) c.wait++;
      if (x.st >= 1) { c.adv++; c['s' + x.st]++; if (x.late) c.late++; }
    });
    c.live = c.adv - c.late;
    return { list, c };
  }

  // aba "Linha do tempo": uma linha por evento (data, empresa, vaga, evento, etapa, canal, observação, data da candidatura)
  function eventos() {
    return rows(S.data.tl).slice(1).map((r) => ({ d: pday(r[0]), t: norm(r[3]), ev: String(r[3] || ''), st: String(r[4] || '').trim(), obs: String(r[6] || ''), app: pday(r[7]), k: norm(r[1] + '|' + r[2]), ek: empKey(r[1]), emp: r[1] })).filter((e) => e.d);
  }
  const PERS = [['week', 'Semana'], ['7', '7 dias'], ['30', '30 dias'], ['all', 'Tudo']];
  const perAtual = () => { const p = S.per || pref('per') || 'week'; return PERS.some((x) => x[0] === p) ? p : 'week'; };
  function periodo(M) {
    const per = perAtual(), today = hoje0();
    const sent = M.list.filter((x) => x.sent && pday(x.date));
    const first = M.c.first;
    let from = per === 'week' ? mondayOf(today) : per === '7' ? new Date(today - 6 * DAY) : per === '30' ? new Date(today - 29 * DAY) : (first || new Date(today - 29 * DAY));
    from = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    const to = today, inR = (d) => d && d >= from && d <= to;
    const byK = {}; M.ev.forEach((e) => { if (e.d <= today) (byK[e.k] = byK[e.k] || []).push(e); });
    const isProg = (t) => /teste|video|case|entrevista|oferta/.test(t), isBad = (t) => /recusa|encerrada/.test(t);
    const news = [], movs = {}, offs = {}, starts = [], moves = [], offers = []; let recs = 0, nInt = 0, nTest = 0;
    Object.keys(byK).forEach((k) => {
      const l = byK[k].sort((a, b) => a.d - b.d), f = l.filter((e) => !isBad(e.t))[0];
      if (f) { starts.push(f.d); if (inR(f.d)) news.push(curto(f.emp)); }
      l.forEach((e) => {
        if (isProg(e.t)) { moves.push(e.d); if (inR(e.d)) { movs[k] = 1; if (/entrevista/.test(e.t)) nInt++; else if (!/oferta/.test(e.t)) nTest++; } }
        if (/oferta/.test(e.t)) { offers.push(e.d); if (inR(e.d)) offs[k] = 1; }
        if (/recusa/.test(e.t) && inR(e.d)) recs++;
      });
    });
    const apps = sent.map((x) => pday(x.date));
    const dias = Math.round((to - from) / DAY) + 1, daily = dias <= 21, B = [];
    const key = (d) => (daily ? new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() : mondayOf(d).getTime());
    if (daily) for (let i = 0; i < dias; i++) B.push(new Date(from.getFullYear(), from.getMonth(), from.getDate() + i));
    else for (let w = mondayOf(from); w <= to; w = new Date(w.getFullYear(), w.getMonth(), w.getDate() + 7)) B.push(w);
    const Mb = {}; B.forEach((d) => { Mb[d.getTime()] = { d, s: 0, nw: 0, mv: 0, of: 0 }; });
    const add = (arr, f) => arr.forEach((d) => { if (!inR(d)) return; const b = Mb[key(d)]; if (b) b[f]++; });
    add(apps, 's'); add(starts, 'nw'); add(moves, 'mv'); add(offers, 'of');
    const rot = { week: 'nesta semana', 7: 'em 7 dias', 30: 'em 30 dias', all: 'desde ' + br(from) }[per];
    return { per, from, to, rot, nSent: apps.filter(inR).length, news, nMov: Object.keys(movs).length, nInt, nTest, nOff: Object.keys(offs).length, recs, bs: B.map((d) => Mb[d.getTime()]), daily };
  }
  // semana a semana e tempo médio de cada etapa
  function historico(M) {
    const today = hoje0(), W = {};
    const wk = (d) => { const k = mondayOf(d).getTime(); return W[k] || (W[k] = { d: new Date(k), env: 0, ev1: 0, resp: 0, test: 0, int: 0, rt: [] }); };
    M.list.forEach((x) => { if (!x.sent) return; const d = pday(x.date); if (!d) return; const w = wk(d); w.env++; if (x.reached >= 1) w.ev1++; });
    const byK = {}; M.ev.forEach((e) => { (byK[e.k] = byK[e.k] || []).push(e); });
    const T = { app1: [], appI: [], i12: [], i2f: [], dec: [] };
    Object.keys(byK).forEach((k) => {
      const l = byK[k].filter((e) => e.d <= today).sort((a, b) => a.d - b.d); if (!l.length) return;
      const f = l[0]; let ap = l.filter((e) => e.app)[0]; ap = ap && ap.app;
      wk(f.d).resp++;
      if (ap) { T.app1.push((f.d - ap) / DAY); wk(ap).rt.push((f.d - ap) / DAY); }
      const i1 = l.filter((e) => /1[aª] entrevista/.test(e.t))[0], i2 = l.filter((e) => /2[aª] entrevista/.test(e.t))[0];
      const fin = l.filter((e) => /entrevista final/.test(e.t) || (/case/.test(e.t) && e.st === '5'))[0];
      const dec = l.filter((e) => /oferta|recusa|encerrada/.test(e.t))[0];
      if (i1 && ap) T.appI.push((i1.d - ap) / DAY);
      if (i1 && i2) T.i12.push((i2.d - i1.d) / DAY);
      if (i2 && fin) T.i2f.push((fin.d - i2.d) / DAY);
      const lastStep = l.filter((e) => /entrevista|case/.test(e.t) && (!dec || e.d <= dec.d)).pop();
      if (dec && lastStep) T.dec.push((dec.d - lastStep.d) / DAY);
    });
    M.ev.forEach((e) => { if (e.d > today) return; const w = wk(e.d); if (/teste|case/.test(e.t)) w.test++; if (/entrevista/.test(e.t)) w.int++; });
    const ws = Object.keys(W).map(Number).sort((a, b) => a - b).map((k) => W[k]);
    return { ws, T };
  }
  // aba "Pendências": só o que está aberto
  function pendencias() {
    const now = new Date(), today = hoje0();
    const pdate = (s) => { const m = String(s || '').match(/(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T]+(\d{1,2})[:h](\d{2}))?/); if (!m) return null; return { d: new Date(+m[1], +m[2] - 1, +m[3]), h: m[4] != null ? +m[4] : null, mi: m[5] != null ? +m[5] : 0 }; };
    const U = { alta: 0, media: 1, baixa: 2 };
    const all = rows(S.data.pend).slice(1).map((r, i) => ({ t: String(r[0] || '').trim(), co: String(r[1] || ''), u: norm(r[2]).trim(), tempo: String(r[4] || '').trim(), who: norm(r[6]), status: norm(r[7]), link: String(r[8] || '').trim(), i, p: pdate(r[5]) }))
      .filter((x) => x.t && !/feit|conclu|done|ok$|cancel|descart|duplic/.test(x.status));
    const EVT = /^(call|entrevista|reuni)/i, NOTEVT = /\bia\b|v[ií]deo|ai interview/i;
    const ev = [], minhas = [];
    all.forEach((x) => {
      if (/^\s*(o\s+)?(claude|agente|ia)\s*$/.test(x.who)) return; // com o Claude: não é tarefa sua
      x.n = x.p ? Math.round((x.p.d - today) / DAY) : null;
      if (EVT.test(x.t) && !NOTEVT.test(x.t) && x.p && x.p.h != null) { if (x.n >= 0) ev.push(x); return; }
      minhas.push(x);
    });
    const tkey = (x) => (x.p ? x.p.d.getTime() + (x.p.h == null ? 86399000 : (x.p.h * 3600 + x.p.mi * 60) * 1000) : 9e15);
    const rk = (v) => (U[v] == null ? 3 : U[v]);
    const srt = (a, b) => tkey(a) - tkey(b) || rk(a.u) - rk(b.u) || a.i - b.i;
    ev.sort(srt); minhas.sort(srt);
    // vencida há mais de 7 dias deixa de ser urgente
    minhas.forEach((x) => { x.urg = x.n != null && x.n <= 0 && x.n >= -7; x.quando = x.n == null ? '' : x.n < 0 ? 'venceu ' + br(x.p.d) : x.n === 0 ? 'vence hoje' : x.n === 1 ? 'até amanhã' : 'até ' + semBr(x.p.d); });
    ev.forEach((x) => { x.hm = p2(x.p.h) + ':' + p2(x.p.mi); x.passou = x.n === 0 && (now.getHours() * 60 + now.getMinutes()) > (x.p.h * 60 + x.p.mi + 60); });
    return { ev, minhas };
  }
  function montar() {
    const r = compute();
    const M = { list: r.list, c: r.c, ev: eventos(), pend: pendencias() };
    M.ativos = M.list.filter((x) => !isEnd(x.st) && x.st >= 1).sort((a, b) => (a.late - b.late) || b.st - a.st || (a.age == null ? 999 : a.age) - (b.age == null ? 999 : b.age));
    M.hist = historico(M);
    S.M = M;
  }

  /* ---------- carregar ---------- */
  function toValues(t) {
    const hdr = t.cols.map((c) => c.label || '');
    const rs = (t.rows || []).map((r) => (r.c || []).map((c) => (c == null ? '' : (c.f != null ? String(c.f) : (c.v == null ? '' : String(c.v))))));
    return { values: [hdr].concat(rs) };
  }
  function load(key) {
    return new Promise((res, rej) => {
      const cb = '__cb_' + key + '_' + Date.now(), s = document.createElement('script'); let done = false;
      const end = () => { done = true; try { delete window[cb]; } catch (e) { window[cb] = undefined; } s.remove(); };
      window[cb] = (resp) => { if (done) return; end(); if (!resp || resp.status === 'error' || !resp.table) rej('sheet'); else res(toValues(resp.table)); };
      s.onerror = () => { if (done) return; end(); rej('private'); };
      setTimeout(() => { if (done) return; end(); rej('private'); }, 15000);
      s.src = 'https://docs.google.com/spreadsheets/d/' + SHEET + '/gviz/tq?headers=1&sheet=' + encodeURIComponent(NAMES[key]) + '&tqx=' + encodeURIComponent('out:json;responseHandler:' + cb) + '&_=' + Date.now();
      document.body.appendChild(s);
    });
  }
  let ocupado = false;
  async function carregar() {
    if (ocupado) return;
    if (/^COLE_AQUI/.test(SHEET)) { semDados(); return; }
    ocupado = true;
    let firstErr = null, okAny = false;
    await Promise.all(Object.keys(NAMES).map((k) => load(k).then((v) => { S.data[k] = v; S.stamps[k] = Date.now(); okAny = true; }).catch((e) => { firstErr = firstErr || e; })));
    ocupado = false;
    S.erro = firstErr;
    if (okAny) { S.cache = false; try { localStorage.setItem(CACHE_KEY, JSON.stringify({ data: S.data, stamps: S.stamps })); } catch (e) { /* sem espaço: segue sem guardar */ } }
    if (S.data.ativas || S.data.all) { montar(); render(); } else semDados();
  }
  function semDados() {
    if (/^COLE_AQUI/.test(SHEET)) { app.innerHTML = '<div class="login"><div class="card"><b>Falta ligar a planilha.</b><p class="sub">Abra o arquivo app.js e troque COLE_AQUI_O_ID_DA_PLANILHA pelo ID da sua planilha.</p></div></div>'; return; }
    app.innerHTML = `<div class="login"><div class="card"><b>Não consegui ler a planilha.</b><p class="sub">Ela precisa estar compartilhada como "Qualquer pessoa com o link pode ver". Se já está, o Google pode estar lento.</p><button class="btn pri" data-acao="recarregar">Tentar de novo</button></div></div>`;
  }

  /* ---------- casca ---------- */
  function render() {
    if (!S.M) return;
    const M = S.M, c = M.c, today = hoje0();
    const ts = Object.keys(S.stamps).map((k) => S.stamps[k]).filter(Boolean);
    const m = ts.length ? Math.round((Date.now() - Math.min.apply(null, ts)) / 6e4) : null;
    const cls = S.cache || S.erro ? (m == null || m > 180 ? 'ruim' : 'meio') : m > 10 ? 'meio' : 'bom';
    const ico = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
    const nUrg = c.late + M.pend.minhas.filter((x) => x.urg).length;
    const fnav = ABAS.map(([k, t, d]) => `<button data-aba="${k}" class="${S.aba === k ? 'on' : ''}" aria-label="${t}">${ico(d)}<span>${t}</span>${k === 'hoje' && nUrg ? `<em>${nUrg}</em>` : ''}</button>`).join('');
    const tit = S.aba === 'hoje' ? semBr(today) : ABAS.find((a) => a[0] === S.aba)[1];
    const dia = c.first ? Math.round((today - c.first) / DAY) + 1 : null;
    const abertos = [...document.querySelectorAll('details[open] > summary')].map((s) => s.textContent);
    app.innerHTML = `<div class="corpo">
      <header class="topo"><div class="tt"><small>Vagas${dia ? ' · dia ' + dia : ''}</small><h1>${tit}</h1></div>
        <button class="frescor ${cls}" data-acao="recarregar" aria-label="Recarregar"><i></i><span><b>${m == null ? 'sem dados' : 'atualizado ' + ha(m)}</b><small>${S.cache ? 'dados salvos no aparelho' : 'planilha ao vivo'}</small></span></button>
        <button class="tema" data-acao="tema" aria-label="Trocar tema claro/escuro">${tema() === 'claro' ? '☾' : '☀'}</button></header>
      ${S.cache ? `<div class="aviso meio">Sem resposta do Google agora: mostrando os últimos dados lidos neste aparelho.</div>` : ''}
      ${!S.cache && S.erro ? `<div class="aviso meio">Uma aba da planilha não respondeu. O painel tenta de novo em um minuto.</div>` : ''}
      <main id="v">${VIEWS[S.aba]()}</main>
      <p class="rodape">Lê a planilha de controle direto do Google e atualiza sozinho a cada minuto. <a href="https://docs.google.com/spreadsheets/d/${SHEET}/edit" target="_blank" rel="noopener">Abrir a planilha</a></p></div>
      <nav class="fnav" aria-label="Abas">${fnav}</nav>`;
    document.querySelectorAll('details > summary').forEach((s) => { if (abertos.includes(s.textContent)) s.parentNode.open = true; });
  }
  const chipsPer = () => `<div class="chips">${PERS.map(([k, t]) => `<button class="chip ${k === perAtual() ? 'on' : ''}" data-per="${k}">${t}</button>`).join('')}</div>`;

  /* ---------- Hoje ---------- */
  function cartaoResumo(P) {
    const M = S.M, c = M.c;
    const partes = [[5, 'final'], [6, 'proposta'], [4, '2ª entrev.'], [3, '1ª entrev.'], [2, 'case'], [1, 'teste']].filter((p) => c['s' + p[0]]).map((p) => c['s' + p[0]] + ' ' + p[1]);
    const top = M.ativos.filter((x) => !x.late).slice(0, 3);
    const lnk = (x) => (isUrl(x.link) ? `href="${esc(x.link)}" target="_blank" rel="noopener"` : '');
    return `<section class="sec resumo">${chipsPer()}
      <div class="kpis k4">
        <div class="kpi des"><small>Processos ativos</small><b>${c.live}</b><span>${partes.length ? esc(partes.join(' · ')) : 'nenhum agora'}</span></div>
        <div class="kpi"><small>Enviadas</small><b>${P.nSent}</b><span>${P.rot}</span></div>
        <div class="kpi"><small>Novos processos</small><b>${P.news.length}</b><span>${P.news.length ? esc(P.news.slice(0, 2).join(' · ')) + (P.news.length > 2 ? ' +' + (P.news.length - 2) : '') : 'nenhum no período'}</span></div>
        <div class="kpi"><small>Avançaram de etapa</small><b>${P.nMov}</b><span>${P.nMov ? [P.nInt ? plural(P.nInt, 'entrevista', 'entrevistas') : '', P.nTest ? plural(P.nTest, 'teste', 'testes') : '', P.nOff ? plural(P.nOff, 'proposta', 'propostas') : ''].filter(Boolean).join(' · ') : 'nenhum no período'}</span></div>
      </div>
      ${top.length ? `<div class="top"><h3>Mais perto de fechar</h3>${top.map((x, i) => `<a class="tp" ${lnk(x)}><span class="n">${i + 1}</span>${av(x, 'p')}<span class="tn"><b>${esc(curto(x.emp))}</b><small>${esc(x.vaga)}</small></span><b class="vw et">${ETAPA_C[x.st]}</b></a>`).join('')}</div>` : ''}
      <div class="mini-l"><span>Esperando resposta <b>${c.wait}</b></span><span>Recusas ${P.rot} <b>${P.recs}</b></span><span>Propostas no total <b>${c.everOffer}</b></span></div></section>`;
  }
  function cartaoMeta() {
    const M = S.M, seg = mondayOf(hoje0());
    const l = M.list.filter((x) => x.sent && pday(x.date) && pday(x.date) >= seg).sort((a, b) => pday(b.date) - pday(a.date));
    const n = l.length, cel = [];
    for (let i = 0; i < Math.max(META_SEMANA, Math.min(n, META_SEMANA)); i++) cel.push(i < n ? 'pub' : 'vz');
    return `<section class="sec"><h2>Candidaturas da semana <span class="cont ${n >= META_SEMANA ? 'ok' : ''}">${n}/${META_SEMANA}</span></h2>
      <div class="caixa"><div class="mbar">${cel.map((k) => `<i class="m-${k}"></i>`).join('')}</div>
      ${n ? `<details class="dia"><summary>Ver as ${n} enviadas desde segunda</summary><ul class="posts">${l.map((x) => `<li class="ps ok"><time>${br(pday(x.date))}</time><span class="pn"><b class="q">${esc(curto(x.emp))}</b> ${esc(x.vaga)}</span>${x.st === 0 ? '<em>enviada</em>' : `<em>${esc(ETAPA_C[x.st] || ETAPA[x.st] || '')}</em>`}</li>`).join('')}</ul></details>` : `<p class="vazio">Nenhuma enviada desde segunda.</p>`}</div></section>`;
  }
  function barraEtapa(st) {
    let h = '';
    for (let i = 1; i <= 6; i++) h += `<i class="${i < st ? 'm-pub' : i === st ? 'm-ag' : ''}" title="${ETAPA[i]}"></i>`;
    return `<div class="mbar">${h}</div>`;
  }
  const partesStatus = (s) => String(s || '').split(/\s+\|\s+/).map((t) => t.trim()).filter(Boolean);
  function cartaoProcesso(x) {
    const ps = partesStatus(x.status);
    return `<article class="conta" style="--pc:${COR[x.st]}">
      <header>${av(x)}<div class="id"><b>${esc(curto(x.emp))}</b><span class="vaga">${esc(x.vaga)}</span></div>
        <div class="placar ${x.late ? 'ruim' : x.st >= 5 ? 'ok' : ''}"><b>${x.st}<small>/6</small></b><small>etapa</small></div></header>
      ${x.late ? `<div class="aviso ruim mini">Prazo vencido (${esc(dataBr(x.prazo))}) e nenhuma resposta ainda.</div>` : ''}
      <div class="nums3"><div><small>Último contato</small><b>${haD(x.age)}</b></div><div><small>Próximo</small><b>${x.nextDate ? br(x.nextDate) : '–'}</b></div><div><small>No processo</small><b>${pday(x.date) ? Math.round((hoje0() - pday(x.date)) / DAY) + ' d' : '–'}</b></div></div>
      <div class="meta"><div class="meta-t"><span>${ETAPA[x.st]}</span>${x.valor ? `<span class="est">${esc(valorCurto(x.valor))}</span>` : ''}</div>${barraEtapa(x.st)}</div>
      <details class="dia"><summary>Status e próxima ação</summary><div class="txt">${ps[0] ? `<p>${esc(ps[0])}</p>` : ''}${x.next ? `<p><b>Próxima ação:</b> ${esc(x.next)}</p>` : ''}${x.prazo ? `<p><b>Prazo:</b> ${esc(dataBr(x.prazo))}</p>` : ''}</div></details>
    </article>`;
  }
  function cartaoVoce() {
    const M = S.M;
    const urg = [
      ...M.ativos.filter((x) => x.late).map((x) => `<li class="urg"><b>${esc(curto(x.emp))}</b> prazo vencido (${esc(dataBr(x.prazo))}) sem resposta: cobrar ou encerrar</li>`),
      ...M.pend.minhas.filter((x) => x.urg).map((x) => `<li class="urg"><details><summary><span><b>${esc(corta(x.co.split(/\s+[–—-]\s+/)[0].replace(/\s*\(.*$/, '') || 'Tarefa', 40))}</b> ${esc(x.quando)}: ${esc(corta(x.t, 70))}</span></summary><p>${esc(x.t)}${x.link ? '<br>' + (isUrl(x.link) ? `<a href="${esc(x.link)}" target="_blank" rel="noopener">abrir o link</a>` : esc(x.link)) : ''}</p></details></li>`),
    ];
    const pl = M.pend.minhas.filter((x) => !x.urg).map((x) => `<li><details><summary><span>${esc(corta(x.t, 90))}</span></summary><p>${x.t.length > 90 ? esc(x.t) + '<br>' : ''}${[x.co ? '<b>' + esc(x.co) + '</b>' : '', esc(x.tempo), esc(x.quando)].filter(Boolean).join(' · ')}${x.link ? '<br>' + (isUrl(x.link) ? `<a href="${esc(x.link)}" target="_blank" rel="noopener">abrir o link</a>` : esc(x.link)) : ''}</p></details></li>`);
    if (!urg.length && !pl.length) return '';
    const mostra = Math.max(0, 3 - urg.length);
    return `<section class="sec"><h2>Precisa de você <span class="cont ${urg.length ? 'ruim' : ''}">${urg.length + pl.length}</span></h2><ul class="voce">${urg.join('')}${pl.slice(0, mostra).join('')}</ul>
      ${pl.length > mostra ? `<details class="mais"><summary>Ver mais ${pl.length - mostra}</summary><ul class="voce">${pl.slice(mostra).join('')}</ul></details>` : ''}</section>`;
  }
  function cartaoAgenda() {
    const M = S.M, its = [];
    M.pend.ev.forEach((x) => its.push({ d: x.p.d, hm: x.hm, emp: x.co.split(/\s+[–—-]\s+/)[0], txt: x.t, k: empKey(x.co).split(' ')[0], passou: x.passou }));
    M.list.forEach((x) => {
      if (isEnd(x.st) || x.st < 0 || !x.nextDate) return;
      const k = empKey(x.emp).split(' ')[0];
      if (its.some((i) => i.k === k && i.d.getTime() === x.nextDate.getTime())) return;
      its.push({ d: x.nextDate, hm: '', emp: curto(x.emp), txt: x.next || partesStatus(x.status)[0] || 'compromisso marcado', k });
    });
    its.sort((a, b) => a.d - b.d || (a.hm || '99').localeCompare(b.hm || '99'));
    return `<section class="sec agenda"><h2>Próximas datas <span class="cont">${its.length ? plural(its.length, 'data', 'datas') : ''}</span></h2>
      ${its.length ? `<ul class="posts">${its.map((i) => `<li class="ps ag${i.passou ? ' pass' : ''}"><time>${semBr(i.d)}${i.hm ? ' ' + i.hm : ''}</time><span class="pn"><b class="q">${esc(i.emp)}</b> ${esc(i.txt)}</span></li>`).join('')}</ul>` : vazio('Nenhuma data marcada nos processos.')}</section>`;
  }
  VIEWS.hoje = function () {
    const M = S.M, P = periodo(M);
    const n = M.ativos.length;
    return `${cartaoResumo(P)}${cartaoVoce()}
      <section class="sec"><h2>Em processo <span class="cont ${M.c.late ? 'meio' : ''}">${plural(n, 'ativo', 'ativos')}${M.c.late ? ' · ' + M.c.late + ' com prazo vencido' : ''}</span></h2>
        ${n ? `<div class="contas">${M.ativos.map(cartaoProcesso).join('')}</div>
        <div class="leg"><span><i class="m-pub"></i>etapa feita</span><span><i class="m-ag"></i>etapa atual</span><span><i></i>falta</span></div>` : vazio('Nenhum processo ativo agora.')}</section>
      ${cartaoAgenda()}${cartaoMeta()}`;
  };

  /* ---------- Processos ---------- */
  function cartaoCompleto(x) {
    const today = hoje0(), ap = pday(x.date), ek = empKey(x.emp);
    const hs = S.M.ev.filter((e) => e.ek && (e.ek === ek || ek.indexOf(e.ek + ' ') === 0 || e.ek.indexOf(ek + ' ') === 0)).sort((a, b) => b.d - a.d);
    const ps = partesStatus(x.status);
    return `<article class="perfil" style="--pc:${COR[x.st]}">
      <header>${av(x, 'g')}<div class="id"><b>${esc(curto(x.emp))}</b><span class="vaga">${esc(x.vaga)}</span></div></header>
      <div class="fase">${pill(ETAPA[x.st], 'e' + x.st)}${x.chan ? pill(x.chan) : ''}${x.by ? pill(x.by) : ''}${x.late ? pill('prazo vencido', 'r') : ''}</div>
      ${isUrl(x.link) ? `<div class="redes"><a class="rede" href="${esc(x.link)}" target="_blank" rel="noopener"><i>↗</i>Abrir a vaga</a></div>` : ''}
      <div class="nums4"><div><small>Candidatura</small><b>${ap ? br(ap) : '–'}</b></div><div><small>No processo</small><b>${ap ? Math.round((today - ap) / DAY) + ' d' : '–'}</b></div><div><small>Último contato</small><b>${haD(x.age)}</b></div><div><small>Próximo</small><b>${x.nextDate ? br(x.nextDate) : '–'}</b></div></div>
      <div class="meta"><div class="meta-t"><span>Etapa ${x.st} de 6</span>${x.valor ? `<span class="est">${esc(valorCurto(x.valor))}</span>` : ''}</div>${barraEtapa(x.st)}</div>
      ${ps.length ? `<h3>Agora</h3><div class="txt"><p>${esc(ps[0])}</p></div>` : ''}
      ${x.next || x.prazo ? `<h3>Próxima ação</h3><div class="txt">${x.next ? `<p>${esc(x.next)}</p>` : ''}${x.prazo ? `<p><b>Prazo:</b> ${esc(dataBr(x.prazo))}</p>` : ''}</div>` : ''}
      ${hs.length ? `<details class="nota"><summary>Histórico (${hs.length})</summary><ul class="posts">${hs.map((e) => `<li class="ps"><time>${br(e.d)}</time><span class="pn solto"><b class="q">${esc(e.ev)}</b>${e.obs ? ' ' + esc(e.obs) : ''}</span></li>`).join('')}</ul></details>` : ''}
      ${ps.length > 1 ? `<details class="nota"><summary>Anotações anteriores (${ps.length - 1})</summary><div class="txt">${ps.slice(1).map((t) => `<p>${esc(t)}</p>`).join('')}</div></details>` : ''}
    </article>`;
  }
  const linha = (x, dir) => `<${isUrl(x.link) ? `a href="${esc(x.link)}" target="_blank" rel="noopener"` : 'div'} class="lin"><span class="ln"><b>${esc(curto(x.emp))}</b><small>${esc(x.vaga)}</small></span>${dir}</${isUrl(x.link) ? 'a' : 'div'}>`;
  const grupo = (cab, corpo, aberto) => `<details class="grp"${aberto ? ' open' : ''}><summary>${cab}</summary><div class="lins">${corpo}</div></details>`;
  const cabGrupo = (ini, cor, nome, sub, n) => `<span class="av p" style="--pc:${cor}">${ini}</span><span class="gt"><b>${esc(nome)}</b><small>${esc(sub)}</small></span><span class="gm"><b>${n}</b></span>`;
  function listaProcessos() {
    const M = S.M, q = norm(S.q), seg = pref('seg') || 'ativos';
    const f = (x) => !q || norm(x.emp + ' ' + x.vaga + ' ' + x.status + ' ' + x.next).indexOf(q) >= 0;
    if (seg === 'ativos') {
      const l = M.ativos.filter(f);
      return l.length ? `<div class="perfis">${l.map(cartaoCompleto).join('')}</div>` : vazio(q ? 'Nada com essa busca.' : 'Nenhum processo ativo agora.');
    }
    if (seg === 'esperando') {
      const l = M.list.filter((x) => x.st === 0 && f(x)).sort((a, b) => String(b.date).localeCompare(String(a.date)));
      return `<p class="sub">Enviadas há até ${STALE_DAYS} dias que ainda não responderam. Depois disso saem sozinhas para "Sem retorno".</p>` +
        (l.length ? `<div class="lins solta">${l.map((x) => linha(x, `<span class="ld"><b>${br(pday(x.date))}</b><small>${haD(x.age)}</small></span>`)).join('')}</div>` : vazio(q ? 'Nada com essa busca.' : 'Nenhuma candidatura esperando resposta.'));
    }
    const enc = M.list.filter((x) => isEnd(x.st) && f(x)).sort((a, b) => b.reached - a.reached || String(b.date).localeCompare(String(a.date)));
    const onde = (x) => (x.reached >= 6 ? 'chegou a proposta' : x.reached >= 5 ? 'chegou à final' : x.reached >= 3 ? 'chegou a entrevista' : x.reached >= 1 ? 'chegou a teste' : '');
    const dir = (x) => { const f = fimDe(x); return `<span class="ld"><b>${br(pday(x.date)) || '–'}</b><small>${[f === 'Recusada' || f === 'Sem retorno' ? '' : f.toLowerCase(), onde(x)].filter(Boolean).join(' · ')}</small></span>`; };
    const rec = enc.filter((x) => x.st === 'R'), sem = enc.filter((x) => x.st === 'X');
    return (rec.length || sem.length ? `<div class="grps">
      ${rec.length ? grupo(cabGrupo('R', COR.R, 'Recusadas', `${rec.filter((x) => x.reached >= 3).length} depois de entrevista`, rec.length), rec.map((x) => linha(x, dir(x))).join(''), !!q) : ''}
      ${sem.length ? grupo(cabGrupo('X', COR.X, 'Sem retorno ou encerradas', `${STALE_DAYS}+ dias sem contato, pausadas ou encerradas por você`, sem.length), sem.map((x) => linha(x, dir(x))).join(''), !!q) : ''}</div>` : vazio('Nada com essa busca.'));
  }
  VIEWS.processos = function () {
    const M = S.M, seg = pref('seg') || 'ativos';
    const n = { ativos: M.ativos.length, esperando: M.c.wait, encerrados: M.c.dec + M.c.stale };
    return `<input class="busca" id="q" type="search" placeholder="Buscar empresa, vaga ou status" aria-label="Buscar" value="${esc(S.q)}">
      <div class="chips seg">${[['ativos', 'Ativos'], ['esperando', 'Esperando'], ['encerrados', 'Encerrados']].map(([k, t]) => `<button class="chip ${seg === k ? 'on' : ''}" data-seg="${k}">${t} <small>${n[k]}</small></button>`).join('')}</div>
      <div id="pl">${listaProcessos()}</div>`;
  };

  /* ---------- Funil ---------- */
  function grafico(bs, keys, cls, aria, estrela) {
    const Wd = 420, Hd = 170, L = 8, Rr = 8, Tp = 18, Bt = 22, iw = Wd - L - Rr, ih = Hd - Tp - Bt, step = iw / Math.max(1, bs.length);
    const mx = Math.max.apply(null, [1].concat(bs.map((b) => Math.max.apply(null, keys.map((k) => b[k])))));
    const gw = Math.min(40, step * 0.7), bw = gw / keys.length, y = (v) => Tp + ih - (v / mx) * ih;
    const cada = bs.length > 14 ? Math.ceil(bs.length / 10) : 1;
    let s = `<svg viewBox="0 0 ${Wd} ${Hd}" role="img" aria-label="${aria}"><line x1="${L}" x2="${Wd - Rr}" y1="${Tp + ih}" y2="${Tp + ih}" class="g"/>`;
    bs.forEach((b, i) => {
      const cx = L + step * i + step / 2, x0 = cx - gw / 2;
      keys.forEach((k, j) => { const v = b[k]; if (!v) return; const xx = x0 + bw * j; s += `<rect x="${xx + 1}" y="${y(v)}" width="${Math.max(2, bw - 2)}" height="${Tp + ih - y(v)}" rx="3" class="${cls[j]}"/>`; if (step > 14) s += `<text x="${xx + bw / 2}" y="${y(v) - 4}" class="bv" text-anchor="middle">${v}</text>`; });
      if (estrela && b.of) s += `<text x="${cx}" y="${Tp - 4}" class="of" text-anchor="middle">★${b.of > 1 ? b.of : ''}</text>`;
      if (i % cada === 0 || i === bs.length - 1) s += `<text x="${cx}" y="${Hd - 6}" class="ax" text-anchor="middle">${b.d.getDate()}/${b.d.getMonth() + 1}</text>`;
    });
    return s + '</svg>';
  }
  VIEWS.funil = function () {
    const M = S.M, c = M.c, P = periodo(M), H = M.hist;
    // funil histórico: até onde as candidaturas chegaram desde o começo (inclui as encerradas)
    const F = [['Enviadas', c.applied], ['Teste ou mais', c.h1], ['Conversa com pessoa', c.h3], ['Etapa final', c.h5], ['Proposta', c.everOffer]];
    const funil = F.map((s, i) => `<div class="fu"><span class="fn">${s[0]}</span><b>${s[1]}</b><small>${i ? pct(s[1], F[i - 1][1]) + ' da anterior' : 'desde ' + (c.first ? br(c.first) : 'o início')}</small><div class="prog"><span style="width:${Math.max(1.5, (s[1] / Math.max(1, c.applied)) * 100)}%"></span></div></div>`).join('');
    // até onde chegaram: um grupo por etapa mais longe
    const sent = M.list.filter((x) => x.sent);
    const estado = (x) => `<span class="ld"><b class="${isEnd(x.st) ? '' : 'ok'}">${isEnd(x.st) ? fimDe(x) : 'ativo'}</b><small>${br(pday(x.date))}</small></span>`;
    const G = [['6', COR[6], 'Proposta', 'receberam oferta', (x) => x.reached >= 6], ['5', COR[5], 'Etapa final', 'pararam ou estão na final', (x) => x.reached === 5],
      ['3', COR[3], 'Entrevista', '1ª ou 2ª conversa com pessoa', (x) => x.reached >= 3 && x.reached < 5], ['1', COR[1], 'Teste ou vídeo', 'passaram da triagem do currículo', (x) => x.reached >= 1 && x.reached < 3]];
    const grupos = G.map(([ini, cor, nome, sub, f]) => { const l = sent.filter(f).sort((a, b) => (isEnd(a.st) - isEnd(b.st)) || String(b.date).localeCompare(String(a.date))); return l.length ? grupo(cabGrupo(ini, cor, nome, sub, l.length), l.map((x) => linha(x, estado(x))).join('')) : ''; }).join('');
    // por canal (coluna "Canal" da aba Candidaturas ativas)
    const CH = {}; sent.forEach((x) => { if (!x.chan) return; const o = CH[x.chan] = CH[x.chan] || { n: 0, a: 0, v: 0, f: 0, o: 0 }; o.n++; if (x.reached >= 1) o.a++; if (x.reached >= 3) o.v++; if (x.reached >= 5) o.f++; if (x.reached >= 6) o.o++; });
    const canais = Object.keys(CH).sort((a, b) => CH[b].n - CH[a].n).map((k) => { const o = CH[k]; return `<details class="cu"><summary><span class="cun"><b>${esc(k === 'Volume' ? 'Recrutadora de volume' : k)}</b><small>${plural(o.n, 'enviada', 'enviadas')}</small></span><span class="cuv"><b>${pct(o.v, o.n)}</b><small>viram conversa</small></span><div class="prog"><span style="width:${o.n ? (o.v / o.n) * 100 : 0}%"></span></div></summary>
      <ul><li><span>${o.a}</span><em>chegaram a teste ou mais</em><b>${pct(o.a, o.n)}</b></li><li><span>${o.v}</span><em>conversa com pessoa</em><b>${pct(o.v, o.n)}</b></li><li><span>${o.f}</span><em>etapa final</em><b>${pct(o.f, o.n)}</b></li><li><span>${o.o}</span><em>proposta</em><b>${pct(o.o, o.n)}</b></li></ul></details>`; }).join('');
    const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
    const T = H.T, TS = [['Candidatura → 1º retorno', T.app1], ['Candidatura → 1ª entrevista', T.appI], ['1ª → 2ª entrevista', T.i12], ['2ª entrevista → final', T.i2f], ['Última etapa → decisão', T.dec]];
    const tempos = TS.map((s) => { const a = avg(s[1]); return `<div class="kpi"><small>${s[0]}</small><b>${a == null ? '–' : Math.round(a) + ' d'}</b><span>${s[1].length ? plural(s[1].length, 'caso', 'casos') : 'sem dado ainda'}</span></div>`; }).join('');
    const f1 = (v) => (v == null ? '–' : (Math.round(v * 10) / 10).toString().replace('.', ',') + ' d');
    const semanas = H.ws.slice().reverse().map((w) => `<tr><td><b>${br(w.d)}</b></td><td>${w.env}</td><td>${w.ev1} <small>${w.env ? pct(w.ev1, w.env) : ''}</small></td><td>${w.resp}</td><td>${w.test}</td><td>${w.int}</td><td>${f1(avg(w.rt))}</td></tr>`).join('');
    return `<section class="sec resumo"><h3 class="ttl in">Funil desde o início</h3><div class="fus">${funil}</div>
        <div class="mini-l"><span>Esperando resposta <b>${c.wait}</b></span><span>Recusas <b>${c.dec}</b></span><span>Sem retorno <b>${c.stale}</b></span></div></section>
      <section class="sec"><h2>Até onde chegaram</h2>${grupos ? `<div class="grps">${grupos}</div>` : vazio('Nenhuma candidatura passou da triagem ainda.')}</section>
      <section class="sec"><h2>No período</h2>${chipsPer()}
        <div class="graf"><div class="caixa"><h4>Candidaturas enviadas <small>${P.nSent}</small></h4>${P.nSent ? grafico(P.bs, ['s'], ['bs'], 'Candidaturas enviadas por ' + (P.daily ? 'dia' : 'semana')) : '<p class="vazio">Nenhuma enviada no período.</p>'}</div>
        <div class="caixa"><h4>Processos <small>${P.news.length} novos · ${P.nMov} avançaram</small></h4>${P.bs.some((b) => b.nw || b.mv || b.of) ? grafico(P.bs, ['nw', 'mv'], ['bn', 'bm'], 'Novos processos e avanços', true) : '<p class="vazio">Nenhum movimento no período.</p>'}
          <div class="leg"><span><i class="m-ag"></i>novos processos</span><span><i class="m-pub"></i>avanços de etapa</span><span>★ proposta</span></div></div></div></section>
      ${canais ? `<section class="sec custos"><h2>Por canal</h2><div class="culist">${canais}</div></section>` : ''}
      <section class="sec"><h2>Tempo médio de cada etapa</h2><div class="kpis k2">${tempos}</div></section>
      ${semanas ? `<details class="sec paradas"><summary>Tabela semana a semana</summary><div class="tw"><table class="mt"><thead><tr><th>Semana</th><th>Envio</th><th>Evoluiu</th><th>Retornos</th><th>Testes</th><th>Entrev.</th><th>1º ret.</th></tr></thead><tbody>${semanas}</tbody></table></div>
        <p class="sub pq">Evoluiu = enviadas naquela semana que chegaram a teste, entrevista ou proposta. 1º ret. = dias médios entre o envio e o primeiro contato.</p></details>` : ''}`;
  };

  /* ---------- eventos ---------- */
  app.addEventListener('click', async (e) => {
    const ch = e.target.closest('[data-per],[data-seg]');
    if (ch) { if (ch.dataset.per) { S.per = ch.dataset.per; pref('per', S.per); } else pref('seg', ch.dataset.seg); const y = scrollY; render(); scrollTo(0, y); return; }
    const t = e.target.closest('[data-aba],[data-acao]');
    if (!t) return;
    if (t.dataset.aba) { S.aba = t.dataset.aba; pref('aba', S.aba); history.replaceState(null, '', '#' + S.aba); render(); window.scrollTo(0, 0); }
    else if (t.dataset.acao === 'recarregar') { await recarregar(); }
    else if (t.dataset.acao === 'tema') { pref('tema', tema() === 'claro' ? 'escuro' : 'claro'); aplicarTema(); render(); }
  });
  app.addEventListener('input', (e) => { if (e.target.id !== 'q') return; S.q = e.target.value; const pl = document.getElementById('pl'); if (pl) pl.innerHTML = listaProcessos(); });
  const abaDoHash = () => { const a = location.hash.slice(1); return { pipeline: 'processos', visao: 'hoje', resumo: 'hoje' }[a] || a; };
  window.addEventListener('hashchange', () => { const a = abaDoHash(); if (S.M && ABAS.some((x) => x[0] === a) && a !== S.aba) { S.aba = a; render(); } });

  aplicarTema();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  S.aba = abaDoHash() || pref('aba') || 'hoje';
  if (!ABAS.some((a) => a[0] === S.aba)) S.aba = 'hoje';
  // últimos dados lidos ficam guardados neste aparelho, para abrir rápido e sem internet
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (saved && saved.data && (saved.data.ativas || saved.data.all)) { S.data = saved.data; S.stamps = saved.stamps || {}; S.cache = true; montar(); render(); }
  } catch (e) { /* cache inválido: lê da planilha */ }

  // recarrega: no botão de frescor, puxando a tela, ao voltar para o app e sozinho a cada minuto com a tela aberta
  const ptr = document.createElement('div'); ptr.className = 'ptr'; ptr.textContent = '↻'; document.body.appendChild(ptr);
  async function recarregar() {
    if (ocupado) return; ptr.classList.add('on', 'gira');
    try { const y = scrollY; await carregar(); scrollTo(0, y); } finally { ptr.classList.remove('on', 'gira'); ptr.style.transform = ''; }
  }
  const buscando = () => document.activeElement && document.activeElement.id === 'q';
  let y0 = null, puxou = 0;
  addEventListener('touchstart', (e) => { y0 = scrollY <= 0 ? e.touches[0].clientY : null; puxou = 0; }, { passive: true });
  addEventListener('touchmove', (e) => { if (y0 == null) return; puxou = Math.max(0, e.touches[0].clientY - y0); if (puxou > 10) { ptr.classList.add('on'); ptr.style.transform = `translate(-50%, ${Math.min(puxou, 110) * 0.6}px)`; } }, { passive: true });
  addEventListener('touchend', () => { if (y0 == null) return; y0 = null; if (puxou > 80) recarregar(); else { ptr.classList.remove('on'); ptr.style.transform = ''; } });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !buscando()) recarregar(); });
  setInterval(() => { if (document.visibilityState === 'visible' && !buscando()) recarregar(); }, 6e4);
  carregar();
})();
