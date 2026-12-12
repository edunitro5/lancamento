/**
 * Relatórios EH Tech — recebe os PDFs do app "Lançamento do Dia" e grava no Google Drive.
 *
 * Estrutura criada no Drive da conta da empresa:
 *   Relatórios EH Tech/
 *     <TÉCNICO>/
 *       2026-11/
 *         Relatorio_0123_CLIENTE_03-11.pdf
 *
 * Cada técnico tem uma chave própria. A chave fica guardada aqui (Propriedades do script),
 * nunca no código do app, que é público.
 *
 * Como instalar: veja o arquivo LEIAME.md desta pasta.
 */

// ===== 1. PREENCHA AQUI =====
// nome: exatamente como o técnico digita em Ajustes > "Nome do técnico" no app
//       (maiúsculas e acentos não importam).
// email: conta Google do técnico, para ele ver a própria pasta (pode deixar '' ).
const TECNICOS = [
  { nome: 'TÉCNICO 1', email: '' },
  { nome: 'TÉCNICO 2', email: '' },
  { nome: 'TÉCNICO 3', email: '' },
  { nome: 'TÉCNICO 4', email: '' },
  { nome: 'TÉCNICO 5', email: '' },
];
const PASTA_RAIZ = 'Relatórios EH Tech';
const TAMANHO_MAX_MB = 20;
// Aviso por e-mail a cada relatório que chega.
// Em branco = manda para a própria conta da empresa (a dona do script).
// Para mais de um destinatário, separe por vírgula: 'voce@gmail.com, escritorio@empresa.com.br'
const AVISAR_EMAIL = '';
const AVISAR_ANEXAR_PDF = false;   // true = o PDF vai anexado no e-mail, além do link
// ============================

const PROPS = PropertiesService.getScriptProperties();

/** Normaliza o nome: sem acento, maiúsculas, espaços simples. */
function norm_(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toUpperCase().replace(/\s+/g, ' ').trim();
}

function novaChave_() {
  return Utilities.getUuid().replace(/-/g, '').slice(0, 20).toUpperCase();
}

function pastaRaiz_() {
  const id = PROPS.getProperty('raiz');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* apagada: cria outra */ } }
  const it = DriveApp.getFoldersByName(PASTA_RAIZ);
  const f = it.hasNext() ? it.next() : DriveApp.createFolder(PASTA_RAIZ);
  PROPS.setProperty('raiz', f.getId());
  return f;
}

function subpasta_(pai, nome) {
  const it = pai.getFoldersByName(nome);
  return it.hasNext() ? it.next() : pai.createFolder(nome);
}

/**
 * 2. RODE ESTA FUNÇÃO uma vez (e de novo sempre que mudar a lista TECNICOS).
 * Cria as pastas, gera as chaves que faltam, compartilha cada pasta com o e-mail do técnico
 * e mostra no "Registro de execução" a chave de cada um. Chaves já criadas são mantidas.
 */
function configurar() {
  const raiz = pastaRaiz_();
  const linhas = [];
  TECNICOS.forEach(t => {
    const k = 'tec:' + norm_(t.nome);
    const reg = JSON.parse(PROPS.getProperty(k) || '{}');
    const pasta = subpasta_(raiz, t.nome.trim());
    reg.pasta = pasta.getId();
    reg.nome = t.nome.trim();
    if (!reg.chave) reg.chave = novaChave_();
    if (t.email) {
      try { pasta.addViewer(t.email); } catch (e) { linhas.push('  (não consegui compartilhar com ' + t.email + ': ' + e.message + ')'); }
    }
    PROPS.setProperty(k, JSON.stringify(reg));
    linhas.push(reg.nome + '  →  chave: ' + reg.chave);
  });
  Logger.log('Pasta: ' + raiz.getUrl() + '\n\n' + linhas.join('\n'));
}

/** Mostra de novo as chaves no Registro de execução. */
function listarChaves() {
  const p = PROPS.getProperties();
  const linhas = Object.keys(p).filter(k => k.indexOf('tec:') === 0).sort()
    .map(k => { const r = JSON.parse(p[k]); return r.nome + '  →  chave: ' + r.chave; });
  Logger.log(linhas.join('\n') || 'Nenhum técnico configurado. Rode configurar().');
}

/**
 * Troca a chave de um técnico (celular perdido, técnico saiu…).
 * Escreva o nome abaixo, rode a função e passe a chave nova para ele.
 */
function trocarChave() {
  const nome = 'TÉCNICO 1';   // <- quem vai receber chave nova
  const k = 'tec:' + norm_(nome);
  const reg = JSON.parse(PROPS.getProperty(k) || 'null');
  if (!reg) { Logger.log('Técnico não encontrado: ' + nome); return; }
  reg.chave = novaChave_();
  PROPS.setProperty(k, JSON.stringify(reg));
  Logger.log(reg.nome + '  →  chave NOVA: ' + reg.chave + '\n(a chave antiga deixou de funcionar)');
}

function resp_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/** Comparação que não revela, pelo tempo, quantos caracteres da chave estão certos. */
function igual_(a, b) {
  a = String(a || ''); b = String(b || '');
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}

/** Abrir o endereço no navegador só confirma que o script está no ar. */
function doGet() {
  return resp_({ ok: true, app: 'relatorios-ehtech' });
}

/**
 * Recebe do app: { tecnico, chave, nome, mes: 'AAAA-MM', pdf: base64 }  ou  { tecnico, chave, teste: true }
 * Responde:      { ok: true, arquivo, url }  ou  { ok: false, erro }
 */
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return resp_({ ok: false, erro: 'Pedido inválido.' }); }

  const reg = JSON.parse(PROPS.getProperty('tec:' + norm_(d.tecnico)) || 'null');
  if (!reg || !igual_(d.chave, reg.chave)) {
    Utilities.sleep(800);   // atrasa quem tenta adivinhar chave
    return resp_({ ok: false, erro: 'Técnico ou chave não conferem. Confira em Ajustes.' });
  }
  if (d.teste) return resp_({ ok: true, teste: true, tecnico: reg.nome });

  const nome = String(d.nome || '').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 150);
  if (!/\.pdf$/i.test(nome) || !d.pdf) return resp_({ ok: false, erro: 'Arquivo inválido.' });
  const mes = /^\d{4}-\d{2}$/.test(d.mes) ? d.mes : Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'yyyy-MM');

  let bytes;
  try { bytes = Utilities.base64Decode(d.pdf); } catch (err) { return resp_({ ok: false, erro: 'PDF corrompido.' }); }
  if (bytes.length > TAMANHO_MAX_MB * 1048576) return resp_({ ok: false, erro: 'PDF maior que ' + TAMANHO_MAX_MB + ' MB.' });
  if (String.fromCharCode.apply(null, bytes.slice(0, 4).map(b => b & 255)) !== '%PDF') return resp_({ ok: false, erro: 'O arquivo não é um PDF.' });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  const cache = CacheService.getScriptCache(), idEnvio = d.id ? 'id:' + String(d.id).slice(0, 60) : null;
  try {
    // o app reenviou um PDF que já tinha chegado (a resposta se perdeu no caminho): não duplica
    const ja = idEnvio && cache.get(idEnvio);
    if (ja) return resp_(JSON.parse(ja));
    let pastaTec;
    try { pastaTec = DriveApp.getFolderById(reg.pasta); } catch (err) { pastaTec = subpasta_(pastaRaiz_(), reg.nome); }
    const pastaMes = subpasta_(pastaTec, mes);
    // mesmo nome já existe (relatório gerado de novo): guarda os dois, "(2)", "(3)"…
    let final = nome, n = 2;
    const base = nome.replace(/\.pdf$/i, '');
    while (pastaMes.getFilesByName(final).hasNext()) final = base + ' (' + (n++) + ').pdf';
    const arq = pastaMes.createFile(Utilities.newBlob(bytes, 'application/pdf', final));
    const r = { ok: true, arquivo: final, url: arq.getUrl() };
    if (idEnvio) cache.put(idEnvio, JSON.stringify(r), 21600);   // lembra por 6 h
    avisar_(reg.nome, final, mes, arq, pastaMes);
    return resp_(r);
  } finally {
    lock.releaseLock();
  }
}

/** Manda o e-mail de aviso. Se falhar, o relatório continua salvo normalmente. */
function avisar_(tecnico, nome, mes, arq, pasta) {
  try {
    const para = AVISAR_EMAIL || Session.getEffectiveUser().getEmail();
    if (!para) return;
    const quando = Utilities.formatDate(new Date(), 'America/Sao_Paulo', "dd/MM/yyyy 'às' HH:mm");
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const opc = {
      name: 'Relatórios EH Tech',
      htmlBody: '<p>Chegou um relatório novo no Drive.</p>' +
        '<p><b>Técnico:</b> ' + esc(tecnico) + '<br><b>Arquivo:</b> ' + esc(nome) +
        '<br><b>Mês:</b> ' + esc(mes) + '<br><b>Recebido:</b> ' + quando + '</p>' +
        '<p><a href="' + arq.getUrl() + '">Abrir o PDF</a> · <a href="' + pasta.getUrl() + '">Abrir a pasta</a></p>',
    };
    if (AVISAR_ANEXAR_PDF) opc.attachments = [arq.getBlob()];
    MailApp.sendEmail(para, 'Relatório recebido: ' + tecnico + ' · ' + nome, 'Relatório ' + nome + ' de ' + tecnico + ': ' + arq.getUrl(), opc);
  } catch (e) {
    console.error('Aviso por e-mail falhou: ' + e.message);
  }
}

/** Rode uma vez para autorizar o envio de e-mail e conferir se o aviso chega. */
function testarAviso() {
  const para = AVISAR_EMAIL || Session.getEffectiveUser().getEmail();
  MailApp.sendEmail(para, 'Teste: aviso de relatórios EH Tech', 'Se este e-mail chegou, os avisos de relatório estão funcionando.');
  Logger.log('E-mail de teste enviado para ' + para);
}
