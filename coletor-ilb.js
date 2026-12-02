/* coletor-ilb.js — envio das respostas dos OAs da ILB ao Apps Script da disciplina.
   Gerado por _scripts/coletor_ilb.py (nao editar a mao). Briefing:
   PRE-integracao-coleta-paginas-novas-oas-ilb-2026-12-02. */
(function () {
  var tag = document.currentScript;
  var TRILHA = tag.getAttribute('data-trilha'), OA = tag.getAttribute('data-oa');
  var VERSAO = tag.getAttribute('data-versao') || '';
  var URL_BASE = ((window.COLETA || {}).url || '').trim();
  var CH_RA = 'ilb_aluno_ra', CH_ENV = 'ilb_envio_' + TRILHA + '_' + OA;
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var css = document.createElement('style');
  css.textContent =
    '.coletor-ilb{max-width:860px;margin:28px auto 18px;padding:18px 20px;border:1px solid #3E8E5A;' +
    'background:rgba(62,142,90,.08);font-family:inherit;line-height:1.5}' +
    '.coletor-ilb h2{margin:0 0 6px;font-size:1.15rem;color:#3E8E5A;border:0;padding:0}' +
    '.coletor-ilb p{margin:.35rem 0}.coletor-ilb .cl-linha{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:.6rem 0}' +
    '.coletor-ilb input{font:inherit;padding:8px 10px;width:10.5em;max-width:100%;border:1px solid #777;background:transparent;color:inherit}' +
    '.coletor-ilb button{font:inherit;padding:9px 16px;border:1px solid #3E8E5A;background:#3E8E5A;color:#fff;cursor:pointer}' +
    '.coletor-ilb button.sec{background:transparent;color:#3E8E5A}.coletor-ilb button:disabled{opacity:.5;cursor:default}' +
    '.coletor-ilb .cl-msg{font-weight:700}.coletor-ilb .cl-ok{color:#3E8E5A}.coletor-ilb .cl-erro{color:#C0392B}' +
    'html[data-tema="claro"] .coletor-ilb h2,html[data-tema="claro"] .coletor-ilb .cl-ok{color:#2C6B43}' +
    '@media print{.coletor-ilb{display:none!important}}';
  document.head.appendChild(css);

  var box = document.createElement('section');
  box.className = 'coletor-ilb';
  box.id = 'enviar';   // ancora do Fique ligado (Envio do Relatorio Completo)
  box.innerHTML =
    '<h2>Enviar ao professor</h2>' +
    '<p>Digite a sua matrícula (RA), confira o nome e envie. Cada objeto aceita <strong>um envio</strong>: ' +
    'revise as respostas antes. Depois, acompanhe em <strong>Minhas entregas</strong>, na página principal, ' +
    'e a correção na <strong>Ficha de Retorno</strong>.</p>' +
    '<div class="cl-linha"><input id="clRA" inputmode="numeric" autocomplete="off" placeholder="RA (7 dígitos)" maxlength="12">' +
    '<button type="button" id="clConf" class="sec">Conferir RA</button></div>' +
    '<p id="clQuem"></p>' +
    '<div class="cl-linha"><button type="button" id="clEnv" disabled>Enviar respostas</button>' +
    '<button type="button" id="clJson" class="sec" hidden>Exportar comprovante (.json)</button></div>' +
    '<p class="cl-msg" id="clMsg" aria-live="polite"></p>';
  /* painel antes do fecho do OA: o rodape mora dentro do <main>, depois do .encerramento (PP/FA/TN/RM/RC)
     ou da barra .rc-nav (RM/RC da T0E); sem rodape, vai ao fim do body */
  var antes = document.querySelector('.ilb-rodape, body > footer');
  while (antes && antes.previousElementSibling &&
         antes.previousElementSibling.matches('.encerramento, nav.rc-nav, [class*="-nav"]')) antes = antes.previousElementSibling;
  if (antes) antes.parentNode.insertBefore(box, antes); else document.body.appendChild(box);

  var inRA = box.querySelector('#clRA'), bConf = box.querySelector('#clConf'), bEnv = box.querySelector('#clEnv');
  var bJson = box.querySelector('#clJson'), quem = box.querySelector('#clQuem'), msg = box.querySelector('#clMsg');
  var raOk = '';
  function aviso(t, ok) { msg.textContent = t; msg.className = 'cl-msg ' + (ok ? 'cl-ok' : 'cl-erro'); }

  /* ---- leitura generica dos campos do OA (nao depende do script de cada OA) ---- */
  function fora(el) { return el.closest('.coletor-ilb, header, nav, footer, .ilb-rodape, .ilb-topo, .ilb-abas, [class*="sidebar"], .escolha'); }
  function rotulo(el) {
    var l = el.closest('label');
    var t = el.getAttribute('aria-label') || el.getAttribute('placeholder') || (l ? l.textContent : '') || '';
    if (!t) { var q = el.closest('.q, .item, .medida, tr, li, p'); if (q) t = q.textContent; }
    return t.replace(/\s+/g, ' ').trim().slice(0, 150);
  }
  function chave(el, i) {
    return el.getAttribute('data-k') || el.getAttribute('data-id') || el.id ||
      (el.getAttribute('name') ? el.getAttribute('name') + (el.type === 'checkbox' ? ':' + (el.value || i) : '') : '') ||
      (el.getAttribute('data-col') ? el.getAttribute('data-col') + '-' + i : '') || ('campo-' + i);
  }
  function coletar() {
    var out = [], n = 0;
    document.querySelectorAll('input, textarea, select').forEach(function (el) {
      n++;
      if (fora(el) || el.type === 'hidden' || el.type === 'button' || el.type === 'file') return;
      var v;
      if (el.type === 'radio' || el.type === 'checkbox') {
        if (!el.checked) return;
        v = el.value && el.value !== 'on' ? el.value : (el.getAttribute('data-ia') || el.getAttribute('data-modo') || 'marcado');
      } else { v = (el.value || '').trim(); if (!v) return; }
      out.push({ id: chave(el, n), rotulo: rotulo(el), resposta: v });
    });
    document.querySelectorAll('.vf-linha').forEach(function (l, i) {
      if (fora(l)) return;
      var s = l.querySelector('.vf-btn.sel');
      if (s) out.push({ id: 'vf-' + (i + 1), rotulo: l.textContent.replace(/\s+/g, ' ').trim().slice(0, 150), resposta: s.getAttribute('data-r') || s.textContent.trim() });
    });
    return out;
  }
  function num(s) { return parseFloat(String(s).replace(',', '.')); }
  function placar() {
    var c = document.querySelector('.cartao.visivel .cartao-nota, .versao.ativa ~ .cartao.visivel .cartao-nota');
    var m = c && /(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)/.exec(c.textContent);
    if (m) return { p: num(m[1]), t: num(m[2]) };
    var p = 0, t = 0, achou = false;
    document.querySelectorAll('.placar-linha .pl-n').forEach(function (x) {
      var k = /(\d+(?:[.,]\d+)?)\s*(?:\/|de)\s*(\d+(?:[.,]\d+)?)/.exec(x.textContent);
      if (k) { p += num(k[1]); t += num(k[2]); achou = true; }
    });
    return achou ? { p: p, t: t } : null;
  }
  function versaoAtual() {
    var a = document.querySelector('.escolha-btn.ativa');
    return VERSAO + (a && a.getAttribute('data-v') ? '-' + a.getAttribute('data-v') : '');
  }
  function pacote() {
    var pl = placar();
    return { estudante: { ra: raOk || inRA.value.replace(/\D/g, '') }, trilha: TRILHA, tipo: OA,
      versao: versaoAtual(), arquivo: location.pathname, pontuacao: pl ? pl.p : null, total: pl ? pl.t : null,
      timestamp: new Date().toISOString(), questoes: coletar() };
  }

  function exportar() {
    var b = new Blob([JSON.stringify(pacote(), null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = 'ILB-' + TRILHA + '-' + OA + '-' + (inRA.value.replace(/\D/g, '') || 'sem-RA') + '.json';
    document.body.appendChild(a); a.click(); a.remove();
  }
  bJson.addEventListener('click', exportar);

  function jaEnviado(quando, comp) {
    bEnv.disabled = true;
    aviso('✓ Já enviado' + (quando ? ' em ' + quando : '') + (comp ? ' — comprovante ' + comp : '') + '.', true);
  }

  if (!URL_BASE) {
    bEnv.hidden = true; bConf.hidden = true; bJson.hidden = false;
    quem.textContent = 'O envio pelo site ainda não está ligado: exporte o comprovante e entregue ao professor.';
  }

  function conferir() {
    var ra = inRA.value.replace(/\D/g, '');
    raOk = ''; bEnv.disabled = true; quem.textContent = '';
    if (ra.length !== 7) { aviso('A matrícula (RA) tem 7 dígitos.'); return; }
    aviso('Conferindo…', true);
    fetch(URL_BASE + '?ra=' + ra).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.ok) { aviso(d.erro || 'RA não encontrado.'); return; }
      raOk = ra; ls(CH_RA, ra);
      inRA.value = ra; inRA.readOnly = true;
      quem.innerHTML = 'Você é <strong>' + esc(d.nome) + '</strong> — turma ' + esc(d.turma) +
        '. <a href="#" id="clTroca">Não sou eu</a>';
      box.querySelector('#clTroca').addEventListener('click', function (e) {
        e.preventDefault(); raOk = ''; inRA.readOnly = false; inRA.value = ''; quem.textContent = '';
        bEnv.disabled = true; aviso('', true); try { localStorage.removeItem(CH_RA); } catch (x) {}
      });
      aviso('', true);
      return fetch(URL_BASE + '?entregas=1&ra=' + ra).then(function (r) { return r.json(); }).then(function (e) {
        var feito = (e.entregas || []).filter(function (x) { return x.trilha === TRILHA && x.oa === OA; })[0];
        if (!feito) { bEnv.disabled = false; return; }
        return fetch(URL_BASE + '?cfg=1&trilha=' + TRILHA + '&oa=' + OA).then(function (r) { return r.json(); }).then(function (c) {
          var lim = (c.cfg && c.cfg.tentativas) || 1;
          if ((feito.tentativa || 1) >= lim) jaEnviado(feito.quando, feito.comprovante);
          else { bEnv.disabled = false; aviso('Você já enviou uma vez; o professor liberou um segundo envio.', true); }
        });
      });
    }).catch(function () { aviso('Sem conexão com o servidor. Tente de novo ou exporte o comprovante.'); bJson.hidden = false; });
  }
  bConf.addEventListener('click', conferir);
  inRA.addEventListener('keydown', function (e) { if (e.key === 'Enter') conferir(); });

  bEnv.addEventListener('click', function () {
    if (!raOk) { aviso('Confira o RA antes de enviar.'); return; }
    var corrigir = document.querySelector('.versao.ativa .btn-corrigir:not([disabled]), .btn-corrigir:not([disabled])');
    if (corrigir && !document.querySelector('.cartao.visivel') &&
        !window.confirm('Você ainda não clicou em Corrigir. Enviar assim mesmo?')) return;
    var p = pacote();
    if (!p.questoes.length && !window.confirm('Nenhuma resposta preenchida. Enviar assim mesmo?')) return;
    bEnv.disabled = true; aviso('Enviando…', true);
    fetch(URL_BASE, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(p) })
      .then(function (r) { return r.json(); }).then(function (d) {
        if (d.ok) {
          ls(CH_ENV, JSON.stringify({ comprovante: d.comprovante, quando: new Date().toLocaleDateString('pt-BR') }));
          aviso('✓ Respostas registradas — comprovante ' + d.comprovante +
            (d.situacao === 'atrasado' ? ' (enviado depois do prazo de ' + d.prazo + ')' : '') + '.', true);
        } else if (d.ja_enviado) { jaEnviado(d.quando, d.comprovante); }
        else { bEnv.disabled = false; aviso(d.erro || 'Não foi possível enviar.'); bJson.hidden = false; }
      }).catch(function () {
        bEnv.disabled = false; bJson.hidden = false;
        aviso('Sem conexão com o servidor. Tente de novo ou exporte o comprovante e entregue ao professor.');
      });
  });

  /* RA lembrado neste aparelho (o do OA, se o OA ja pediu) */
  var raPag = document.querySelector('#ra, [data-k="ra"]');
  var raSalvo = ls(CH_RA) || (raPag && raPag.value) || '';
  if (raSalvo && URL_BASE) { inRA.value = String(raSalvo).replace(/\D/g, ''); conferir(); }
})();
