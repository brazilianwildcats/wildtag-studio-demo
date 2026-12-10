// WildTag Studio — telas. Aba 1 = igual ao "🎨 Visual do canal" do Editor Trail Cam: prévia grande com o puma (dia/noite),
// cores, tamanho (minimalista/completo), os 30 temas do Editor em grupos + "Meus temas"; no fim da página, personalizar
// peça por peça (miniaturas já com a troca) + ajuste fino. Aba 2 = gerar as etiquetas.
const q = s => document.querySelector(s);
const qa = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const S = {
  estado: null, temas: [], rotulos: {}, historico: [], escolhida: null, salva: false, mod: false, nomeAuto: true,
  fundo: "dia", foto: "", animais: [], filtro: "Natureza", aba: "criar",
};
// animal da prévia da aba 1: o puma das fotos (nome no idioma da etiqueta)
const PUMA = { pt: "Onça-parda", en: "Puma", de: "Puma", es: "Puma" };
const MANTER = ["estilo", "posicao", "escala", "vel", "iucn", "iucnCor", "barra", "mostrarSp"];   // ao trocar de tema, isso continua
const GRUPOS = [["Natureza", "Natureza"], ["Câmera de trilha", "Câmera de trilha"], ["Minimalistas (de autoria)", "Minimalistas"],
  ["Expedição na floresta", "Expedição"], ["Saarland (Sarre), Alemanha", "Saarland"], ["meus", "Meus temas"]];

/* ------------------------------------------------------------------ servidor e avisos */
async function api_servidor(caminho, corpo) {
  const r = await fetch(caminho, corpo === undefined ? { headers: { "X-Idioma": IDIOMA } }
    : { method: "POST", headers: { "Content-Type": "application/json", "X-Idioma": IDIOMA }, body: JSON.stringify(corpo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.erro || r.statusText); e.dados = j; e.status = r.status; throw e; }
  return j;
}
function aviso(msg, bom) {
  const el = document.createElement("div");
  el.className = "toast " + (bom ? "ok" : "err");
  el.textContent = msg;
  q("#toasts").appendChild(el);
  setTimeout(() => el.remove(), bom ? 4000 : 8000);
}

/* ------------------------------------------------------------------ nomes das peças (traduzidos por t()) */
const NOMES = {
  forma: { pill: "Cápsula", round: "Arredondada", rect: "Retângulo", hex: "Ponta em hexágono", chevron: "Ponta em seta", wave: "Onda",
    brush: "Pincelada", fita: "Fita", tag: "Etiqueta de papel", sd: "Cartão SD", none: "Sem painel" },
  borda: { acc: "Cor de destaque", acc2: "Segunda cor", grad: "Degradê", none: "Sem borda" },
  icone: { bussola: "Bússola", folha: "Folha", onda: "Onda", sol: "Sol", flor: "Flor", bandeira: "Bandeira", lupa: "Lupa",
    lanterna: "Lanterna", barraca: "Barraca", remo: "Remo", remos: "Dois remos", rede: "Rede", mosquetao: "Mosquetão", mira: "Mira",
    camera: "Câmera", led: "LED", pir: "Sensor de movimento", sd: "Cartão SD", lua: "Lua", binoculo: "Binóculo", pino: "Pino de mapa",
    termometro: "Termômetro", fivela: "Fivela",
    lontra1: "Lontra-europeia (foto, de frente)", lontra2: "Lontra-europeia (foto, três quartos)", saarschleife: "Saarschleife (foto)",
    bostalsee: "Bostalsee (foto)", voelklingen: "Völklinger Hütte (foto)" },
  deco: { nenhuma: "Nenhum", palmeira: "Palmeira", samambaia: "Samambaia", planta: "Planta", lirio: "Lírio", savana: "Savana", rio: "Rio",
    folhas: "Folhas", seca: "Árvores secas", lago: "Lago", faixas: "Faixas", prensada: "Folha prensada", lanterna: "Facho de lanterna",
    acampamento: "Acampamento", canoa: "Canoa", rede: "Rede na mata", corda: "Corda", visor: "Visor da câmera", tarja: "Tarja de dados",
    leds: "LEDs", pir: "Zonas do sensor", camuflagem: "Camuflagem", sd: "Contatos do cartão", correia: "Correia na árvore",
    noturna: "Visão noturna", binoculo: "Vista do binóculo", mapa: "Curvas de nível",
    ondas: "Ondas na água", juncos: "Juncos", saarschleife: "Meandro do rio", bostalsee: "Lago e veleiro", huette: "Altos-fornos" },
  extra: { "": "Nenhum", chevrons: "Setas na ponta", cantos: "Cantos de visor", risco: "Risco embaixo", sublinhado: "Sublinhado",
    barra: "Barra e ponto", pautas: "Pautas de caderno", listras: "Listras", barbante: "Barbante" },
  selo: { "circle|solid": "Cheio", "circle|dark": "Escuro com aro", "hex|dark": "Hexágono", "circle|anel": "Só o aro",
    "circle|carimbo": "Carimbo", "hex|colmeia": "Colmeia", "circle|solid|folhas": "Cheio com folhas", "|nenhum": "Sem selo" },
  fonte: { "Lato Black": "Lato Black", "Inter B": "Inter Bold", "DejaVu Sans B": "DejaVu Sans Bold", "DejaVu Serif B": "DejaVu Serif Bold",
    "STIX B": "STIX Bold", "Inter SBI": "Inter Italic", "Inter BI": "Inter Bold Italic", "DejaVu Serif I": "DejaVu Serif Italic",
    "DejaVu Sans I": "DejaVu Sans Oblique", "STIX I": "STIX Italic" },
  modelo: { completo: "Completo", mini: "Minimalista" },
  entrada: { abre: "Painel abre da esquerda", sobe: "Sobe de baixo", surge: "Surge crescendo" },
  posicao: { "inf-esq": "Embaixo à esquerda", "inf-dir": "Embaixo à direita", "sup-esq": "No alto à esquerda", "sup-dir": "No alto à direita", "inf-centro": "Embaixo no centro" },
};
const chaveSelo = m => [m.forma || "", m.estilo, m.folhas ? "folhas" : ""].filter((x, i) => i < 2 || x).join("|");
const seloDe = k => { const [forma, estilo, f] = k.split("|"); const m = { estilo }; if (forma) m.forma = forma; if (f) m.folhas = true; return m; };
const nomeTema = x => t(x.nome.replace(/^\d+ · /, ""));
const baseDe = d => TEMAS.find(x => x.id === (d && d.base)) || null;

/* ------------------------------------------------------------------ desenho das etiquetas */
const FONTES_CARREGAR = ["Lato Black", "Inter B", "Inter SB", "Inter M", "Inter SBI", "Inter BI", "DejaVu Sans B", "DejaVu Serif B",
  "DejaVu Serif I", "DejaVu Sans I", "DejaVu Sans BI", "STIX I", "STIX B"];
const fontesProntas = Promise.all(FONTES_CARREGAR.map(f => document.fonts.load(`40px "${f}"`))).catch(() => {});

function cfgDe(d, animal, dur = 5.5) {
  const a = d.ajustes, rot = S.rotulos[idiomaEtq()] || S.rotulos.en || {};
  const code = a.iucn !== false ? (animal.iucn || "") : "";
  return { estilo: a.estilo, nome: animal.nome || "—", sci: animal.sci || "", iucn: code, iucnCor: !!a.iucnCor, barra: !!a.barra, dur,
    acc: a.acc, acc2: a.acc2, panel: a.panel, alpha: a.alpha, fonteNome: a.fonteNome, fonteSci: a.fonteSci, vel: a.vel, entrada: a.entrada,
    spLbl: a.mostrarSp === false ? " " : (rot.SPECIES || "SPECIES"), iucnLbl: code ? (rot[code] || "") : "" };
}

function animalExemplo(gerar) {
  if (gerar) { const a = S.animais.find(x => x.nome); if (a) return a; }
  return { nome: PUMA[idiomaEtq()] || "Puma", sci: "Puma concolor", iucn: "LC" };
}
const classeFundo = () => (S.fundo === "foto" && S.foto ? "" : "fundo-" + (S.fundo === "noite" ? "noite" : "dia"));
function poeFundo(el) {
  el.classList.remove("fundo-dia", "fundo-noite");
  const c = classeFundo(); if (c) el.classList.add(c);
  el.style.backgroundImage = S.fundo === "foto" && S.foto ? `url(${S.foto})` : "";
}

// caixa: elemento 16:9; dentro, um "palco" 1920 × 1080 reduzido com a foto atrás e a etiqueta no lugar certo
function desenha(caixa, d, animal, vertical, zoomPedido = 1) {
  let zoom = zoomPedido === "auto" ? 1 : zoomPedido;
  let palco = caixa.querySelector(".palco");
  if (!palco) { palco = document.createElement("div"); caixa.prepend(palco); }
  const W = vertical ? 1080 : 1920, H = vertical ? 1920 : 1080;
  palco.className = "palco" + (vertical ? " vertical" : "");
  poeFundo(palco);
  const pos0 = d.ajustes.posicao || "inf-esq";
  const ajusta = () => {
    const cw = caixa.clientWidth, ch = caixa.clientHeight, k = (Math.min(cw / W, ch / H) || 0.2) * zoom;
    palco.style.transform = `scale(${k})`;
    const dx = cw - W * k, dy = ch - H * k;
    palco.style.left = (zoom === 1 ? dx / 2 : pos0.endsWith("dir") ? dx : pos0 === "inf-centro" ? dx / 2 : 0) + "px";
    palco.style.top = (zoom === 1 ? dy / 2 : pos0.startsWith("sup") ? 0 : dy) + "px";
  };
  ajusta();
  if (!caixa._ro) { caixa._ro = new ResizeObserver(() => caixa._ajusta && caixa._ajusta()); caixa._ro.observe(caixa); }
  caixa._ajusta = ajusta;
  if (caixa._tl) { caixa._tl._emLoop = false; caixa._tl.pause(); }
  palco.innerHTML = "";
  const a = d.ajustes, base = (vertical ? 0.9 : 1) * (a.escala || 1), mx = Math.round(52 * base), my = Math.round(70 * base);
  const box = document.createElement("div");
  box.className = "tagbox";
  const st = { "inf-esq": `left:${mx}px;bottom:${my}px;transform-origin:0 100%`, "inf-dir": `right:${mx}px;bottom:${my}px;transform-origin:100% 100%`,
    "sup-esq": `left:${mx}px;top:${my}px;transform-origin:0 0`, "sup-dir": `right:${mx}px;top:${my}px;transform-origin:100% 0`,
    "inf-centro": `left:50%;bottom:${my}px;transform-origin:0 100%` }[pos0];
  box.style.cssText = st;
  palco.appendChild(box);
  let tl;
  try {
    const { el, linha } = construir(d.pecas, cfgDe(d, animal));
    box.appendChild(el);
    const k = Math.min(base, W * 0.88 / Math.max(1, el.offsetWidth));
    box.style.transform = (pos0 === "inf-centro" ? "translateX(-50%) " : "") + `scale(${k})`;
    if (zoomPedido === "auto") {   // a etiqueta ocupa ~85% da largura (cartões e "Aproximar")
      zoom = Math.max(1, Math.min(3.2, 0.85 * W / (el.offsetWidth * k + mx * 2), 0.8 * H / (el.offsetHeight * k + my * 2)));
      ajusta();
    }
    tl = linha();   // linha do tempo da Anime.js (parada; tempos em milissegundos)
    tl.seek(3800);
  } catch (e) { console.error(e); box.textContent = "⚠ " + e.message; }
  caixa._tl = tl;
  return tl;
}
const toca = caixa => { const tl = caixa._tl; if (tl) { tl._emLoop = false; tl.restart(); } };
// toca sem parar, com 1,2 s parada no fim de cada volta
function emLoop(caixa) {
  const tl = caixa._tl; if (!tl) return;
  tl._emLoop = true;
  tl.onComplete = () => setTimeout(() => { if (tl._emLoop && caixa._tl === tl) tl.restart(); }, 1200);
  tl.restart();
}

// miniatura parada no meio da animação (cartões dos temas e tamanhos), como no Editor
let MINIS = [];
function miniatura(cena, d, k) {
  const slot = document.createElement("div"); slot.className = "slot"; cena.appendChild(slot);
  const { el, linha } = construir(d.pecas, cfgDe(d, animalExemplo()));
  slot.appendChild(el);
  const tl = linha(); tl.seek(3200); MINIS.push(tl);
  return { el, slot };
}

/* ------------------------------------------------------------------ 1. visual da etiqueta */
function temaDaBase(id) {
  const d = deBase(id);
  if (S.escolhida) for (const k of MANTER) if (S.escolhida.ajustes[k] !== undefined) d.ajustes[k] = S.escolhida.ajustes[k];
  return d;
}
function nomeAtual() {
  const d = S.escolhida, b = baseDe(d);
  if (d.nome) return d.nome;
  return (b ? nomeTema(b) : t("Meu tema")) + (S.mod ? " · " + t("modificado") : "");
}

function escolheBase(id) {
  if (S.escolhida) lembra();
  S.escolhida = temaDaBase(id);
  S.salva = false; S.mod = false;
  if (S.nomeAuto || !q("#nome-tema").value.trim()) { q("#nome-tema").value = nomeTema(TEMAS.find(x => x.id === id)); S.nomeAuto = true; }
  tudo();
}

function mudou(redesenharGrade, soTamanho) {
  S.salva = false; S.mod = true;
  if (S.escolhida.nome) delete S.escolhida.nome;
  desenhaPrevia(); desenhaLado(); status();
  if (soTamanho) return;   // arrastando a barra do tamanho: os cartões já foram ajustados, guarda no fim
  montaTamanhos(); guarda();
  if (redesenharGrade) { clearTimeout(mudou.t); mudou.t = setTimeout(() => { montaGrade(); montaPecas(); }, 250); }
}

function desenhaPrevia() {
  const cx = q("#previa");
  desenha(cx, S.escolhida, animalExemplo(), false, ZOOM_GRANDE ? "auto" : 1);
  emLoop(cx);
  qa("[data-fundo]").forEach(b => b.classList.toggle("on", b.dataset.fundo === S.fundo));
}
let ZOOM_GRANDE = false;

function desenhaLado() {
  const d = S.escolhida, a = d.ajustes, b = baseDe(d);
  q("#vz-nome").textContent = nomeAtual();
  q("#vz-sub").textContent = (b ? t(b.sub) + " · " : "") + (a.estilo === "mini" ? t("minimalista") : t("completo"));
  q("#amostras").innerHTML = [a.acc, a.acc2, a.panel].map(v => `<i style="background:${esc(v)}"></i>`).join("");
  q("#cor-acc").value = a.acc; q("#cor-acc2").value = a.acc2; q("#cor-panel").value = a.panel; q("#cor-alpha").value = a.alpha;
  q("#rot-acc2").textContent = t((b && b.rot2) || "Segunda cor");
  q("#bt-restaurar").disabled = !b;
  q("#contraste").hidden = !!d.pecas.tinta || !(luz(a.panel) > 0.35 && a.alpha > 0.5);
  q("#bt-voltar").disabled = !S.historico.length;
}

// tamanho no vídeo: barra de 60% a 150% com 3 pontos prontos; perto de um ponto, a barra "gruda" nele
const TAM_PONTOS = [[70, "Pequeno"], [100, "Médio"], [130, "Grande"]], TAM_MIN = 60, TAM_MAX = 150, TAM_IMA = 3;
function posTam(v) { const p = (v - TAM_MIN) / (TAM_MAX - TAM_MIN); return `calc(${(p * 100).toFixed(2)}% + ${((0.5 - p) * 16).toFixed(1)}px)`; }
function montaTamanhoBarra() {
  if (!q("#tam-pontos").children.length) {
    q("#tam-pontos").innerHTML = TAM_PONTOS.map(([v]) => `<i data-e="${v}" style="left:${posTam(v)}"></i>`).join("");
    q("#tam-nomes").innerHTML = TAM_PONTOS.map(([v, n]) => `<button data-e="${v}" style="left:${posTam(v)}">${esc(t(n))}</button>`).join("");
    qa("#tam-nomes button").forEach(b => b.onclick = () => trocaTamanho(+b.dataset.e, true, true));
    const bar = q("#tam");
    bar.onpointerdown = () => { if (!bar._lembrou) { lembra(); bar._lembrou = true; } };
    bar.oninput = () => {
      let v = +bar.value;
      const p = TAM_PONTOS.find(([x]) => Math.abs(v - x) <= TAM_IMA); if (p) v = p[0];
      trocaTamanho(v, false);
    };
    bar.onchange = () => { bar._lembrou = false; trocaTamanho(+bar.value, false, true); };
  }
  const v = Math.round((S.escolhida.ajustes.escala || 1) * 100);
  q("#tam").value = v; q("#tam-v").textContent = v + "%";
  qa("#tam-caixa [data-e]").forEach(e => e.classList.toggle("on", +e.dataset.e === v));
}
let _tamRaf = 0;
function trocaTamanho(v, lembrar, fim) {
  if (lembrar) lembra();
  S.escolhida.ajustes.escala = Math.max(TAM_MIN, Math.min(TAM_MAX, v)) / 100;
  montaTamanhoBarra(); ajustaTamanhos();
  clearTimeout(_tamRaf);   // a prévia grande refaz no máximo ~30 vezes por segundo enquanto arrasta
  _tamRaf = setTimeout(() => mudou(false, true), 30);
  if (fim) guarda();
}
// os dois cartões (Minimalista / Completo) acompanham o tamanho escolhido, sem redesenhar a etiqueta
function ajustaTamanhos() {
  const e = S.escolhida.ajustes.escala || 1;
  qa("#tamanhos .vz-opcao").forEach(o => {
    if (!o._slot) return;
    o._slot.style.transform = `scale(${e})`;
    o.querySelector(".vz-medida").textContent = t("~{p}% da largura", { p: Math.round(o._w * e / 19.2) });
  });
}
function montaTamanhos() {
  montaTamanhoBarra();
  qa("#tamanhos .vz-opcao").forEach(o => {
    o.classList.toggle("on", o.dataset.v === S.escolhida.ajustes.estilo);
    const cena = o.querySelector(".vz-cena"), caixa = o.querySelector(".vz-cena-tam");
    cena.innerHTML = ""; poeFundo(cena);
    const d = copia(S.escolhida); d.ajustes.estilo = o.dataset.v;
    const { el, slot } = miniatura(cena, d);
    slot.style.cssText = "left:52px;bottom:70px;transform:scale(1)";
    const k = caixa.clientWidth / 1300; cena.style.transform = `scale(${k})`; caixa.style.height = Math.round(330 * k) + "px";
    o._slot = slot; o._w = el.offsetWidth;
    const sm = o.querySelector(".vz-txt-op small"); if (sm) o.title = sm.textContent;   // a frase fica no "parar o mouse em cima"
  });
  ajustaTamanhos();
}

function montaAbas() {
  const b = baseDe(S.escolhida);
  q("#abas").innerHTML = GRUPOS.map(([v, n]) => {
    const qt = v === "meus" ? S.temas.length : TEMAS.filter(x => x._g === v).length;
    const marca = v === "meus" ? (S.escolhida.nome && S.salva) : (b && b._g === v && !S.escolhida.nome);
    return `<button class="vz-aba ${S.filtro === v ? "on" : ""}" data-v="${esc(v)}">${esc(t(n))}<span class="q">${qt}</span>${marca ? '<span class="pt">●</span>' : ""}</button>`;
  }).join("");
  qa("#abas button").forEach(bt => bt.onclick = () => { S.filtro = bt.dataset.v; guarda(); montaAbas(); montaGrade(); });
  q("#temas-dica").textContent = t("São {n} temas prontos em {g} grupos. Clique num tema para ver na prévia. Os que você salvar ficam em \"Meus temas\".", { n: TEMAS.length, g: GRUPOS.length - 1 });
}

function montaGrade() {
  MINIS.forEach(x => x.pause()); MINIS = [];
  const grade = q("#grade"); esquece(grade); grade.innerHTML = "";
  const cartao = (d, titulo, sub, on, clique) => {
    const card = document.createElement("div"); card.className = "vz-cartao" + (on ? " on" : "");
    card.innerHTML = `<div class="vz-mini"><div class="vz-cena"></div></div>
      <div class="b"><b>${esc(titulo)}${on ? ` <span class="selo ok">✓ ${esc(t("Escolhido"))}</span>` : ""}</b><small>${esc(sub)}</small></div>`;
    card.onclick = clique;
    grade.appendChild(card);
    const cena = card.querySelector(".vz-cena");
    quandoVisivel(card, () => { const { el, slot } = miniatura(cena, d); return { card, cena, slot, el }; });
    return card;
  };
  if (S.filtro === "meus") {
    if (!S.temas.length) { grade.innerHTML = `<div class="vz-vazio">${esc(t("Nenhum tema salvo ainda. Escolha um tema, ajuste e clique em \"💾 Salvar o tema\" lá embaixo."))}</div>`; return; }
    S.temas.forEach((tm, i) => {
      const on = S.salva && S.escolhida.nome === tm.nome;
      const card = cartao(tm, tm.nome, (tm.ajustes.estilo === "mini" ? t("minimalista") : t("completo")), on, () => abreTema(i));
      const x = document.createElement("button"); x.className = "apaga"; x.textContent = "✕"; x.title = t("Apagar este tema");
      x.onclick = e => { e.stopPropagation(); apagaTema(tm); };
      card.appendChild(x);
    });
    return;
  }
  const b = baseDe(S.escolhida);
  TEMAS.filter(x => x._g === S.filtro).forEach(x => {
    const on = b && b.id === x.id && !S.escolhida.nome;
    cartao(on ? S.escolhida : temaDaBase(x.id), nomeTema(x), t(x.sub), on, () => escolheBase(x.id));
  });
}

function montaPaletas() {
  q("#paletas").innerHTML = PALETAS.map((p, i) => `<button data-i="${i}" title="${esc(t(p.nome))}"><i><b style="background:${p.acc}"></b><b style="background:${p.acc2}"></b></i>${esc(t(p.nome))}</button>`).join("");
  qa("#paletas button").forEach(bt => bt.onclick = () => { lembra(); const p = PALETAS[+bt.dataset.i]; Object.assign(S.escolhida.ajustes, { acc: p.acc, acc2: p.acc2 }); mudou(true); });
  const muda = (k, v) => { S.escolhida.ajustes[k] = v; if (k === "panel") corrige(S.escolhida, true); mudou(true); };
  q("#cor-acc").oninput = e => muda("acc", e.target.value);
  q("#cor-acc2").oninput = e => muda("acc2", e.target.value);
  q("#cor-panel").oninput = e => muda("panel", e.target.value);
  q("#cor-alpha").oninput = e => muda("alpha", +e.target.value);
  q("#bt-restaurar").onclick = () => { const b = baseDe(S.escolhida); if (!b) return; lembra(); Object.assign(S.escolhida.ajustes, b.cores); corrige(S.escolhida); mudou(true); };
}

function status() {
  const el = q("#status-tema");
  el.innerHTML = S.salva && S.escolhida.nome
    ? `✓ <b>${esc(S.escolhida.nome)}</b> — ${esc(t("salvo. Pronto para gerar as etiquetas."))}`
    : `<b>${esc(nomeAtual())}</b> · ${esc(t("ainda não salvo: dê um nome e salve para usar na aba 2."))}`;
  qa(".etapa").forEach(b => b.classList.toggle("feita", b.dataset.aba === "criar" && S.temas.length > 0 && S.aba !== "criar"));
}

function tudo() { desenhaPrevia(); desenhaLado(); montaTamanhos(); montaAbas(); montaGrade(); montaPecas(); montaAjustes(); status(); guarda(); }

/* ---------- fim da página: personalizar peça por peça (miniaturas de cada peça, já com a troca) ---------- */
const lembra = () => { S.historico.push({ escolhida: copia(S.escolhida) }); if (S.historico.length > 40) S.historico.shift(); };
// cada linha: rótulo, lista de valores, como aplicar e se o valor está em uso
// todas as peças; no "Personalize" só as que mudam bem o visual da miniatura (pedido do usuário, 06/12/2026),
// as outras (borda, detalhe, fontes, entrada) ficam como listas no Ajuste fino
const TODAS_PECAS = () => [
  { rot: "Forma do painel", vals: PECAS.formas.concat(PECAS.formas.includes("none") ? [] : ["none"]).filter((v, i, l) => l.indexOf(v) === i), nome: v => NOMES.forma[v] || v,
    usa: (d, v) => d.pecas.forma === v, aplica: (d, v) => { d.pecas.forma = v; } },
  { rot: "Borda", vals: Object.keys(NOMES.borda), nome: v => NOMES.borda[v], usa: (d, v) => d.pecas.borda === v, aplica: (d, v) => { d.pecas.borda = v; } },
  { rot: "Selo", vals: Object.keys(NOMES.selo), nome: v => NOMES.selo[v], usa: (d, v) => chaveSelo(d.pecas.med) === v, aplica: (d, v) => { d.pecas.med = seloDe(v); } },
  { rot: "Ícone do selo", vals: Object.keys(ICONES), nome: v => NOMES.icone[v] || v, usa: (d, v) => d.pecas.icone === v, aplica: (d, v) => { d.pecas.icone = v; } },
  { rot: "Desenho do painel", vals: ["nenhuma", ...Object.keys(DECO)], nome: v => NOMES.deco[v] || v, usa: (d, v) => d.pecas.deco === v, aplica: (d, v) => { d.pecas.deco = v; } },
  { rot: "Detalhe", vals: Object.keys(NOMES.extra), nome: v => NOMES.extra[v], usa: (d, v) => (d.pecas.extra || "") === v,
    aplica: (d, v) => { if (v) d.pecas.extra = v; else delete d.pecas.extra; } },
  { rot: "Fonte do nome", vals: PECAS.fontesNome, nome: v => NOMES.fonte[v] || v, usa: (d, v) => d.ajustes.fonteNome === v, aplica: (d, v) => { d.ajustes.fonteNome = v; } },
  { rot: "Fonte do nome científico", vals: PECAS.fontesSci, nome: v => NOMES.fonte[v] || v, usa: (d, v) => d.ajustes.fonteSci === v, aplica: (d, v) => { d.ajustes.fonteSci = v; } },
  { rot: "Entrada", vals: PECAS.entradas, nome: v => NOMES.entrada[v], usa: (d, v) => d.ajustes.entrada === v, aplica: (d, v) => { d.ajustes.entrada = v; }, anima: true },
];
const VISUAIS = ["Forma do painel", "Selo", "Ícone do selo", "Desenho do painel"];
const LINHAS_PECAS = () => TODAS_PECAS().filter(L => VISUAIS.includes(L.rot));
const LINHAS_FINO = () => TODAS_PECAS().filter(L => !VISUAIS.includes(L.rot));
let PECAS_TL = [], _pecasAbertas = null;
// opções que combinam com o resto da etiqueta (o corrige() desfaz as outras: sem painel não tem borda nem desenho,
// pautas só no retângulo claro…) — só essas aparecem, para nenhum clique ficar sem efeito
function valores(L) {
  return L.vals.filter(v => { if (L.usa(S.escolhida, v)) return true; const d = copia(S.escolhida); L.aplica(d, v); corrige(d, true); return L.usa(d, v); });
}
function montaPecas() {
  PECAS_TL.forEach(x => x.pause()); PECAS_TL = [];
  if (q("#criar").classList.contains("fechado")) { esquece(q("#pecas")); q("#pecas").innerHTML = ""; return; }   // recolhido: nada a desenhar
  const caixa = q("#pecas");
  if (_pecasAbertas === null) _pecasAbertas = new Set(JSON.parse(localStorage.getItem("wildtag-pecas-abertas") || '["Forma do painel","Selo","Ícone do selo"]'));
  esquece(caixa); caixa.innerHTML = "";
  for (const L of LINHAS_PECAS()) {
    const atual = L.vals.find(v => L.usa(S.escolhida, v)), vals = valores(L), fora = L.vals.length - vals.length;
    const det = document.createElement("details");
    det.className = "pc-linha"; det.open = _pecasAbertas.has(L.rot); det._vals = vals;
    det.innerHTML = `<summary><b>${esc(t(L.rot))}</b> <span class="mut small">${esc(atual !== undefined ? t(L.nome(atual)) : "")}</span>
      <span class="faint small">· ${vals.length}</span>${fora ? ` <span class="faint small">· ${esc(fora === 1 ? t("1 não combina com esta forma") : t("{n} não combinam com esta forma", { n: fora }))}</span>` : ""}</summary><div class="vz-grade pc-grade"></div>`;
    det.ontoggle = () => {
      if (det.open) _pecasAbertas.add(L.rot); else _pecasAbertas.delete(L.rot);
      localStorage.setItem("wildtag-pecas-abertas", JSON.stringify([..._pecasAbertas]));
      if (det.open && !det._feito) desenhaLinha(det, L);
    };
    caixa.appendChild(det);
    if (det.open) desenhaLinha(det, L);
  }
}
function desenhaLinha(det, L) {
  det._feito = true;
  const grade = det.querySelector(".pc-grade");
  for (const v of det._vals || L.vals) {
    const d = copia(S.escolhida); L.aplica(d, v); corrige(d, true);
    const on = L.usa(S.escolhida, v);
    const card = document.createElement("div"); card.className = "vz-cartao" + (on ? " on" : "");
    card.innerHTML = `<div class="vz-mini"><div class="vz-cena"></div></div><div class="b"><b>${esc(t(L.nome(v)))}${on ? ` <span class="selo ok">✓</span>` : ""}</b></div>`;
    // a troca de peça não muda os 30 temas da grade: só a prévia e estas miniaturas (clique rápido)
    card.onclick = () => { if (on) return; lembra(); L.aplica(S.escolhida, v); corrige(S.escolhida, true); mudou(false); montaGrade(); montaPecas(); montaAjustes(); };
    grade.appendChild(card);
    const cena = card.querySelector(".vz-cena");
    quandoVisivel(card, () => {
      const slot = document.createElement("div"); slot.className = "slot"; cena.appendChild(slot);
      const { el, linha } = construir(d.pecas, cfgDe(d, animalExemplo()));
      slot.appendChild(el);
      const tl = linha(); tl.seek(3200); PECAS_TL.push(tl);
      return { card, cena, slot, el };
    });
  }
}
/* Cada miniatura custa ~45 ms (a linha do tempo da Anime.js do motor). Para o clique não travar a tela, só se desenham as
   que estão na tela (ou perto), aos poucos, em fatias de ~30 ms; a prévia grande muda na hora. */
let FILA = [], FILA_RODANDO = false, OBS = null;
function quandoVisivel(card, desenha) {
  card._desenha = desenha;
  if (!OBS) OBS = new IntersectionObserver(es => {
    for (const e of es) if (e.isIntersecting) { OBS.unobserve(e.target); FILA.push(e.target); }
    rodaFila();
  }, { rootMargin: "400px 0px" });
  OBS.observe(card);
}
function esquece(caixa) { if (OBS) caixa.querySelectorAll(".vz-cartao").forEach(c => OBS.unobserve(c)); }
function rodaFila() {
  if (FILA_RODANDO) return;
  FILA_RODANDO = true;
  const passo = () => {
    const t0 = performance.now(), medir = [];
    while (FILA.length && performance.now() - t0 < 30) {
      const c = FILA.shift();
      if (!c.isConnected || !c._desenha) continue;
      try { medir.push(c._desenha()); } catch (e) { console.error(e); }
      c._desenha = null;
    }
    encaixa(medir);
    if (FILA.length) setTimeout(passo, 0); else FILA_RODANDO = false;
  };
  setTimeout(passo, 0);
}
/* encaixa as miniaturas no cartão: lê todos os tamanhos de uma vez e só depois escreve (um cálculo de página só,
   em vez de um por miniatura — era o que deixava cada clique lento) */
function encaixa(lista, H = 62) {
  const med = lista.map(m => ({ ...m, w: m.card.clientWidth, h: m.card.querySelector(".vz-mini").clientHeight || H, ew: m.el.offsetWidth, eh: m.el.offsetHeight }));
  for (const m of med) {
    const k = Math.min((m.w - 14) / m.ew, (m.h - 8) / m.eh);
    m.slot.style.cssText = "left:7px;bottom:6px;transform:scale(1)";
    m.cena.style.transform = `scale(${k})`; m.cena.style.top = `${m.h - 300 * k}px`;
  }
}
function surpresa() {
  lembra();
  const d = gerarOpcoes("", [], 1)[0];
  d.ajustes.estilo = S.escolhida.ajustes.estilo;
  S.escolhida = d; S.salva = false; S.mod = true;
  if (S.nomeAuto) q("#nome-tema").value = "";
  tudo();
}

function opts(mapa, atual) {
  return Object.entries(mapa).map(([k, v]) => `<option value="${esc(k)}"${k === atual ? " selected" : ""}>${esc(t(v))}</option>`).join("");
}
function montaAjustes() {
  const a = S.escolhida.ajustes;
  q("#ajustes").innerHTML = `
    <div class="grupo">${esc(t("Lugar e velocidade"))}</div>
    <label>${esc(t("Posição"))}<select data-a="posicao">${opts(NOMES.posicao, a.posicao)}</select></label>
    <label>${esc(t("Velocidade"))} <span>${a.vel < .9 ? esc(t("lenta")) : a.vel > 1.15 ? esc(t("rápida")) : esc(t("normal"))}</span><input type="range" data-a="vel" min="0.6" max="1.6" step="0.05" value="${a.vel}"></label>
    <div class="grupo">${esc(t("Peças do desenho"))}</div>
    ${LINHAS_FINO().map((L, i) => `<label>${esc(t(L.rot))}<select data-p="${i}">${valores(L).map(v =>
      `<option value="${esc(String(v))}"${L.usa(S.escolhida, v) ? " selected" : ""}>${esc(t(L.nome(v)))}</option>`).join("")}</select></label>`).join("")}
    <div class="grupo">${esc(t("Mostrar"))}</div>
    <label class="chk"><input type="checkbox" data-a="iucn"${a.iucn !== false ? " checked" : ""}> ${esc(t("Status de conservação (IUCN)"))}</label>
    <label class="chk"><input type="checkbox" data-a="iucnCor"${a.iucnCor ? " checked" : ""}> ${esc(t("Código IUCN colorido"))}</label>
    <label class="chk"><input type="checkbox" data-a="mostrarSp"${a.mostrarSp !== false ? " checked" : ""}> ${esc(t("Rótulo \"ESPÉCIE\""))}</label>
    <label class="chk"><input type="checkbox" data-a="barra"${a.barra ? " checked" : ""}> ${esc(t("Barra de tempo"))}</label>`;
  qa("#ajustes [data-a]").forEach(el => el.oninput = () => {
    const k = el.dataset.a;
    a[k] = el.type === "checkbox" ? el.checked : el.type === "range" ? +el.value : el.value;
    if (el.type === "range" && el.previousElementSibling && el.previousElementSibling.tagName === "SPAN") {
      el.previousElementSibling.textContent = a.vel < .9 ? t("lenta") : a.vel > 1.15 ? t("rápida") : t("normal");
    }
    mudou(el.type === "checkbox");
  });
  qa("#ajustes [data-p]").forEach(el => el.onchange = () => {
    const L = LINHAS_FINO()[+el.dataset.p], v = L.vals.find(x => String(x) === el.value);
    lembra(); L.aplica(S.escolhida, v); corrige(S.escolhida, true); mudou(false); montaGrade(); montaPecas(); montaAjustes();
  });
}

/* ---------- salvar, abrir e apagar temas ---------- */
async function salvaTema(substituir) {
  const nome = q("#nome-tema").value.trim();
  if (!nome) { q("#nome-tema").focus(); return aviso(t("Dê um nome ao tema.")); }
  const tema = { ...copia(S.escolhida), nome, programa: "WildTag Studio", formato: 1 };
  try {
    const r = await api("/api/temas", { tema, substituir: !!substituir });
    S.temas = r.temas; S.salva = true; S.mod = false; S.nomeAuto = false;
    S.escolhida.nome = nome;
    montaTemas(nome); montaAbas(); montaGrade(); desenhaLado(); status(); guarda();
    aviso(demoSalvo(), true);
  } catch (e) {
    if (e.status === 409 && confirm(t("Já existe um tema chamado \"{n}\". Substituir?", { n: nome }))) return salvaTema(true);
    if (e.status !== 409) aviso(e.message);
  }
}
function abreTema(i) {
  const tm = S.temas[i]; if (!tm) return;
  lembra();
  S.escolhida = copia(tm); delete S.escolhida.arquivo;
  S.salva = true; S.mod = false; S.nomeAuto = false;
  q("#nome-tema").value = tm.nome;
  tudo();
}
async function apagaTema(tm) {
  if (!confirm(t("Apagar o tema \"{n}\"? Ele vai para a pasta dos temas apagados (dá para recuperar).", { n: tm.nome }))) return;
  try {
    const r = await api("/api/temas/apagar", { arquivo: tm.arquivo });
    S.temas = r.temas;
    if (S.escolhida.nome === tm.nome) { S.salva = false; delete S.escolhida.nome; }
    montaTemas(); montaAbas(); montaGrade(); status(); guarda();
  } catch (e) { aviso(e.message); }
}
function montaTemas(selecionar) {
  const tg = q("#tema-gerar");
  const atual = S.escolhida && !S.salva ? `<option value="atual">${esc(t("Tema atual (ainda não salvo)"))}</option>` : "";
  tg.innerHTML = atual + S.temas.map((x, i) => `<option value="${i}">${esc(x.nome)}</option>`).join("");
  if (selecionar !== undefined) { const i = S.temas.findIndex(x => x.nome === selecionar); if (i >= 0) tg.value = String(i); }
  else {
    const v = localStorage.getItem("wildtag-tema-gerar");
    if (v && [...tg.options].some(o => o.value === v)) tg.value = v;
    else if (S.salva && S.escolhida.nome) { const i = S.temas.findIndex(x => x.nome === S.escolhida.nome); if (i >= 0) tg.value = String(i); }
  }
}

function guarda() {
  try {
    localStorage.setItem("wildtag-sessao", JSON.stringify({ escolhida: S.escolhida, historico: S.historico.slice(-15),
      nome: q("#nome-tema").value, salva: S.salva, mod: S.mod, nomeAuto: S.nomeAuto,
      fundo: S.fundo === "foto" ? "dia" : S.fundo, filtro: S.filtro, versao: 2 }));
    localStorage.setItem("wildtag-animais", JSON.stringify(S.animais));
  } catch (e) { /* cheio: tudo bem */ }
}

/* ------------------------------------------------------------------ 2. gerar */
const idiomaEtq = () => (q("#idioma-etq") && q("#idioma-etq").value) || IDIOMA;

function temaParaGerar() {
  const v = q("#tema-gerar").value;
  if (v === "atual" && S.escolhida) return { ...copia(S.escolhida), nome: q("#nome-tema").value.trim() || t("Tema sem nome") };
  return S.temas[+v] ? copia(S.temas[+v]) : null;
}
function desenhaGerar() {
  const tm = temaParaGerar(), cx = q("#previa-gerar");
  qa("[data-fundo]").forEach(b => b.classList.toggle("on", b.dataset.fundo === S.fundo));
  if (!tm) { const p = cx.querySelector(".palco"); if (p) p.innerHTML = ""; return; }
  desenha(cx, tm, animalExemplo(true), q("#resolucao").value === "vertical");
  emLoop(cx);
}

function montaAnimais() {
  const tb = q("#animais tbody");
  q("#sem-animais").hidden = S.animais.length > 0;
  q("#animais").hidden = !S.animais.length;
  tb.innerHTML = S.animais.map((a, i) => `<tr class="${a.confira ? "confira" : ""}">
    <td><input data-i="${i}" data-k="nome" value="${esc(a.nome)}"></td>
    <td><input class="sci" data-i="${i}" data-k="sci" value="${esc(a.sci)}"></td>
    <td><select data-i="${i}" data-k="iucn">${["", "LC", "NT", "VU", "EN", "CR", "DD", "EW"].map(c => `<option value="${c}"${c === (a.iucn || "") ? " selected" : ""}>${c || "—"}</option>`).join("")}</select></td>
    <td class="pronta" data-p="${i}"></td>
    <td><button data-x="${i}" title="${esc(t("Tirar da lista"))}">✕</button></td></tr>`).join("");
  pintaProntas();
  qa("#animais [data-k]").forEach(el => el.onchange = async () => {
    const a = S.animais[+el.dataset.i], k = el.dataset.k;
    a[k] = el.value.trim(); a.confira = false;
    if (k === "nome") a.editado = true;
    montaAnimais(); guarda(); desenhaGerar();
  });
  qa("#animais [data-x]").forEach(b => b.onclick = () => { S.animais.splice(+b.dataset.x, 1); montaAnimais(); guarda(); desenhaGerar(); });
  statusGerar();
}
/* ---------- etiquetas que já estão prontas: não refaz (a não ser com "Refazer"), e mostra o ✓ na lista ---------- */
function corpoGerar() {
  const tema = temaParaGerar();
  return tema && { tema, animais: S.animais.map(a => ({ nome: a.nome, sci: a.sci, iucn: a.iucn })), resolucao: q("#resolucao").value,
    formato: q("#formato").value, dur: +q("#dur").value, fps: +q("#fps").value, idiomaEtiqueta: idiomaEtq() };
}
let _prT, _prN = 0;
function checaProntas() {
  clearTimeout(_prT);
  _prT = setTimeout(async () => {
    const corpo = corpoGerar(), n = ++_prN;
    if (!corpo || !S.animais.length) { S.prontas = []; return pintaProntas(); }
    try {
      const r = await api("/api/prontas", corpo);
      if (n !== _prN) return;
      S.prontas = r.animais; S.pastaFormato = r.pasta;
      if (r.pasta && !(_job && _job.rodando)) q("#bt-pasta").dataset.pasta = r.pasta;
      pintaProntas();
    } catch (e) { }
  }, 250);
}
function pintaProntas() {
  const pr = S.prontas || [];
  qa("#animais td.pronta").forEach(td => {
    const p = pr[+td.dataset.p];
    td.innerHTML = !p || !p.pronta ? `<span class="faint">—</span>`
      : p.igual ? `<span class="ok" title="${esc(t("Já está pronta: não será feita de novo."))}">✓</span>`
      : `<span class="ok outra" title="${esc(t("Já está pronta, mas foi feita com outro visual, outra duração ou outro texto. Marque \"Refazer\" para fazer de novo."))}">✓ *</span>`;
  });
  const prontas = pr.filter(p => p && p.pronta).length, outras = pr.filter(p => p && p.pronta && !p.igual).length;
  q("#dica-refazer").textContent = !prontas ? ""
    : q("#refazer").checked ? t("{n} de {t} já estão prontas e serão feitas de novo.", { n: prontas, t: S.animais.length })
    : t("{n} de {t} já estão prontas (✓) e serão puladas; só as que faltam serão feitas.", { n: prontas, t: S.animais.length })
      + (outras ? " " + t("✓ * = feita com outro visual, outra duração ou outro texto.") : "");
}
function statusGerar() {
  const tm = temaParaGerar();
  q("#status-gerar").innerHTML = tm
    ? t("Tema: <b>{t}</b> · {n} animal(is)", { t: esc(tm.nome), n: S.animais.length })
      + ` · ${q("#resolucao").value === "vertical" ? "1080 × 1920" : q("#resolucao").value} · ${{ mov: ".mov", png: "PNG", verde: "MP4" }[q("#formato").value] || ""}`
    : esc(t("Nenhum tema ainda — crie um na aba 1"));
  dicaFormato();
}

async function adicionaTaxon(id, confira) {
  const d = await api(`/api/especie?id=${id}&idioma=${idiomaEtq()}&br=${q("#lista-br").checked ? 1 : 0}`);
  if (S.animais.some(a => a.id === d.id)) return aviso(t("Esse animal já está na lista."));
  S.animais.push({ id: d.id, nome: d.nome || d.sci, sci: d.sci, iucn: d.iucn || "", confira: confira || !d.nome, idioma: idiomaEtq() });
  montaAnimais(); guarda(); desenhaGerar();
}

let _buscaT, _buscaN = 0, _sel = -1;
function busca() {
  clearTimeout(_buscaT);
  const txt = q("#busca").value.trim(), caixa = q("#sugestoes");
  if (txt.length < 2) { caixa.hidden = true; return; }
  _buscaT = setTimeout(async () => {
    const n = ++_buscaN;
    try {
      const r = await api(`/api/inat?q=${encodeURIComponent(txt)}&idioma=${idiomaEtq()}`);
      if (n !== _buscaN) return;
      _sel = -1;
      caixa.innerHTML = r.length ? r.map((x, i) => `<div class="sug" data-id="${x.id}" data-i="${i}">
          <img src="${esc(x.foto)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
          <div><b>${esc(x.nome || x.sci)}</b><br><span class="sci">${esc(x.sci)}</span></div></div>`).join("")
        : `<div class="sug">${esc(t("Nada encontrado. Tente o nome científico ou em outra língua."))}</div>`;
      caixa.hidden = false;
      qa("#sugestoes .sug[data-id]").forEach(el => el.onclick = () => escolheSug(el.dataset.id));
    } catch (e) { aviso(e.message); }
  }, 280);
}
async function escolheSug(id) {
  q("#sugestoes").hidden = true; q("#busca").value = "";
  try { await adicionaTaxon(id); } catch (e) { aviso(e.message); }
  q("#busca").focus();
}

async function colarLista() {
  const nomes = q("#lista-nomes").value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  if (!nomes.length) return;
  const bt = q("#bt-colar"); bt.disabled = true;
  const falhas = [];
  for (const [i, n] of nomes.entries()) {
    bt.textContent = t("Procurando {i} de {n}…", { i: i + 1, n: nomes.length });
    try {
      const r = await api(`/api/inat?q=${encodeURIComponent(n)}&idioma=${idiomaEtq()}`);
      if (r.length) await adicionaTaxon(r[0].id, true); else falhas.push(n);
    } catch (e) { falhas.push(n); }
  }
  bt.disabled = false; bt.textContent = t("Procurar todos");
  q("#lista-nomes").value = falhas.join("\n");
  aviso(falhas.length ? t("Não achei: {l}. Eles ficaram na caixa para você corrigir.", { l: falhas.join(", ") }) : t("Pronto! Confira os nomes na lista (linhas marcadas)."), !falhas.length);
}

async function trocaIdiomaEtq(salvar = true) {
  if (salvar === true) api("/api/prefs", { idiomaEtiqueta: idiomaEtq() }).catch(() => {});
  for (const a of S.animais) {
    if (!a.id || a.editado) continue;
    try { const d = await api(`/api/especie?id=${a.id}&idioma=${idiomaEtq()}&br=${q("#lista-br").checked ? 1 : 0}`); a.nome = d.nome || a.nome; a.iucn = d.iucn || ""; a.idioma = idiomaEtq(); } catch (e) { }
  }
  montaAnimais(); guarda(); desenhaGerar();
  if (S.escolhida) tudo();
}

const DICA_FORMATO = {
  mov: "Arraste o .mov para uma trilha acima do vídeo: o fundo já é transparente. Arquivo grande, qualidade máxima.",
  png: "Uma pasta por animal com os quadros numerados (PNG com transparência). No editor, importe como \"sequência de imagens\".",
  verde: "O fundo sai verde (azul ou magenta, se a etiqueta tiver verde: o nome do arquivo diz qual). No CapCut: Sobrepor → selecione a etiqueta → Remover fundo → Chroma key → toque na cor do fundo.",
};
function dicaFormato() {
  const seg = { "1080p": 25, "1440p": 35, "2160p": 60, vertical: 28 }[q("#resolucao").value] * (+q("#fps").value / 30) * (+q("#dur").value / 5.5);
  const n = Math.max(1, S.animais.length);
  q("#dica-formato").textContent = t(DICA_FORMATO[q("#formato").value]) + " " + t("Tempo estimado: ~{m} min para {n} etiqueta(s).", { m: Math.max(1, Math.round(seg * n / 60)), n });
  q("#dur-v").textContent = (+q("#dur").value).toLocaleString(IDIOMA) + " s";
  checaProntas();
}

async function gera() {
  const tema = temaParaGerar();
  if (!tema || !S.animais.length) { if (tema) q("#busca").focus(); return aviso(t("Escolha um tema e pelo menos um animal.")); }
  const corpo = corpoGerar();
  corpo.refazer = q("#refazer").checked;
  api("/api/prefs", { resolucao: corpo.resolucao, formato: corpo.formato, dur: corpo.dur, fps: corpo.fps }).catch(() => {});
  try { await api("/api/gerar", corpo); } catch (e) { return aviso(e.message); }
  acompanha();
}

/* ---------- progresso: tempo de cada etiqueta + log recolhido e exportável (como no Editor Trail Cam) ---------- */
const hora = ts => new Date(ts * 1000).toLocaleTimeString(IDIOMA, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
function duracao(seg) {
  seg = Math.max(0, Math.round(seg));
  const m = Math.floor(seg / 60), s2 = seg % 60;
  return m ? `${m} min ${String(s2).padStart(2, "0")} s` : `${s2} s`;
}
let _acT, _job = null, _logN = 0, _logInicio = 0;
async function acompanha() {
  clearTimeout(_acT);
  let j; try { j = await api("/api/job?log=" + _logN); } catch (e) { _acT = setTimeout(acompanha, 2000); return; }
  if (j.inicio !== _logInicio) {   // geração nova: o log começa do zero
    _logInicio = j.inicio; _logN = 0; q("#log").textContent = "";
    if (j.log_n && j.log.length < j.log_n) { _acT = setTimeout(acompanha, 50); return; }
  }
  _job = j;
  if (!j.total) return;
  q("#progresso").hidden = false;
  if (j.log.length) {
    const pre = q("#log"), noFim = pre.scrollTop + pre.clientHeight >= pre.scrollHeight - 30;
    pre.textContent += (pre.textContent ? "\n" : "") + j.log.join("\n");
    _logN = j.log_n;
    if (noFim) pre.scrollTop = pre.scrollHeight;
  }
  const feitos = j.feitos.length + j.erros.length + j.pulados.length;
  q(".barra i").style.width = Math.round(100 * (feitos + (j.rodando ? .3 : 0)) / j.total) + "%";
  q("#bt-gerar").disabled = j.rodando; q("#bt-cancelar").hidden = !j.rodando;
  const quando = j.inicio ? `<br><span class="small mut">${esc(t("Começou às {a}", { a: hora(j.inicio) }))}`
    + (j.fim ? ` · ${esc(t("Terminou às {b}", { b: hora(j.fim) }))} · ${esc(t("Total {d}", { d: duracao(j.fim - j.inicio) }))}`
      : ` · ${esc(t("Até agora {d}", { d: duracao(j.agora - j.inicio) }))}`) + "</span>" : "";
  q("#progresso-txt").innerHTML = (j.rodando
    ? esc(t("Gerando {i} de {n}: {a}…", { i: Math.min(feitos + 1, j.total), n: j.total, a: j.atual }))
      + (j.atual_inicio ? ` <span class="mut">(${esc(duracao(j.agora - j.atual_inicio))})</span>` : "")
    : `<b class="ok">${esc(t("Pronto! {n} etiqueta(s) em:", { n: j.feitos.length + j.pulados.length }))}</b> ${esc(j.pasta)}`
      + (j.erros.length ? `<br><span class="erro">${esc(t("{n} com erro:", { n: j.erros.length }))} ${esc(j.erros.map(e => e.nome).join(", "))}</span>` : "")) + quando;
  q("#feitos").innerHTML =
    j.pulados.map(f => `<li class="pulada">✓ ${esc(f.nome)}<span class="tempo">${esc(t("já estava pronta"))}</span></li>`).join("")
    + j.feitos.map(f => `<li>✔ ${esc(f.nome)}<span class="tempo">${esc(t("feita em {d}", { d: duracao(f.seg || 0) }))}</span></li>`).join("")
    + j.erros.map(f => `<li class="erro" title="${esc(f.erro)}">✖ ${esc(f.nome)}<span class="tempo">${esc(t("erro depois de {d} — detalhes no log abaixo", { d: duracao(f.seg || 0) }))}</span></li>`).join("");
  q("#bt-pasta").dataset.pasta = j.pasta || "";
  const nFeitas = j.feitos.length + j.pulados.length;   // o ✓ da lista aparece logo que cada etiqueta fica pronta
  if (!j.rodando || nFeitas !== acompanha.n) { acompanha.n = nFeitas; checaProntas(); }
  if (j.rodando) _acT = setTimeout(acompanha, 1000);
}
function exportaLog() {
  const j = _job; if (!j) return;
  const d = new Date((j.inicio || Date.now() / 1000) * 1000), p2 = n => String(n).padStart(2, "0");
  const nome = `WildTag Studio - log ${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}-${p2(d.getMinutes())}.txt`;
  const linhas = [t("WildTag Studio — log da geração"),
    t("Começou às {a}", { a: hora(j.inicio) }) + (j.fim ? " · " + t("Terminou às {b}", { b: hora(j.fim) }) + " · " + t("Total {d}", { d: duracao(j.fim - j.inicio) }) : ""),
    "", ...j.pulados.map(f => "✓ " + f.nome + " — " + t("já estava pronta")),
    ...j.feitos.map(f => "✔ " + f.nome + " — " + t("feita em {d}", { d: duracao(f.seg || 0) })),
    ...j.erros.map(f => "✖ " + f.nome + " — " + f.erro), "", ...q("#log").textContent.split(String.fromCharCode(10))];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + linhas.join("\r\n")], { type: "text/plain;charset=utf-8" }));
  a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ------------------------------------------------------------------ começo */
function trocaAba(a) {
  S.aba = a;
  qa(".etapa").forEach(b => b.classList.toggle("atual", b.dataset.aba === a));
  q("#aba-criar").classList.toggle("on", a === "criar"); q("#aba-gerar").classList.toggle("on", a === "gerar");
  localStorage.setItem("wildtag-aba", a);
  window.scrollTo({ top: 0 });
  if (a === "gerar") { montaTemas(); desenhaGerar(); statusGerar(); }
  else { tudo(); }
  status();
}
function trocaFundo(f) {
  if (f === "foto") { q("#foto").click(); return; }
  S.fundo = f; guarda();
  if (S.aba === "gerar") desenhaGerar(); else { desenhaPrevia(); montaTamanhos(); }
}

async function inicia() {
  await carregaIdioma(idiomaInicial());
  traduzTela();
  q("#idioma").innerHTML = Object.entries(IDIOMAS).map(([k, v]) => `<option value="${k}"${k === IDIOMA ? " selected" : ""}>${v}</option>`).join("");
  q("#idioma").onchange = () => { localStorage.setItem("wildtag-idioma", q("#idioma").value); api("/api/prefs", { idioma: q("#idioma").value }).finally(() => location.reload()); };
  try { S.estado = await api("/api/estado"); } catch (e) { aviso(t("O programa não respondeu. Feche e abra o WildTag Studio de novo.")); return; }
  S.temas = S.estado.temas; S.rotulos = S.estado.rotulos;
  q("#versao").textContent = S.estado.versao === "dev" ? "" : "· v" + S.estado.versao;
  const pf = S.estado.prefs;
  q("#idioma-etq").innerHTML = Object.entries(IDIOMAS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
  q("#idioma-etq").value = IDIOMAS[pf.idiomaEtiqueta] ? pf.idiomaEtiqueta : IDIOMA;
  q("#lista-br").checked = pf.listaBR === null || pf.listaBR === undefined ? IDIOMA === "pt" : !!pf.listaBR;
  for (const k of ["resolucao", "formato", "fps"]) if (pf[k]) q("#" + k).value = String(pf[k]);
  if (pf.dur) q("#dur").value = pf.dur;
  let g = "Natureza";
  TEMAS.forEach(x => { if (x.grupo) g = x.grupo; x._g = g; });

  // sessão anterior (o que estava na tela continua)
  const ss = JSON.parse(localStorage.getItem("wildtag-sessao") || "null");
  if (ss) {
    q("#nome-tema").value = ss.nome || "";
    S.fundo = ss.versao === 2 && ss.fundo === "noite" ? "noite" : "dia";
    S.historico = ss.historico || []; S.salva = !!ss.salva; S.mod = !!ss.mod;
    S.nomeAuto = ss.nomeAuto !== undefined ? !!ss.nomeAuto : !ss.nome;
    if (GRUPOS.some(([v]) => v === ss.filtro)) S.filtro = ss.filtro;
    if (ss.escolhida && ss.escolhida.pecas) S.escolhida = ss.escolhida;
  }
  if (!S.escolhida) {   // começa no Mapa da trilha (o mesmo visual inicial do Editor para os beta testers)
    S.escolhida = deBase("mapa");
    S.filtro = "Câmera de trilha"; S.nomeAuto = true; q("#nome-tema").value = nomeTema(TEMAS.find(x => x.id === "mapa"));
  }
  // o programa sempre abre com o tamanho COMPLETO (pedido do usuário, 10/12/2026); a pessoa troca para minimalista se quiser
  S.escolhida.ajustes.estilo = "completo";
  try {
    S.animais = JSON.parse(localStorage.getItem("wildtag-animais") || "[]");
  } catch (e) { S.animais = []; }
  montaPaletas(); montaTemas(); montaAnimais();
  await fontesProntas;

  qa(".etapa").forEach(b => b.onclick = () => trocaAba(b.dataset.aba));
  qa("[data-fundo]").forEach(b => b.onclick = () => trocaFundo(b.dataset.fundo));
  q("#foto").onchange = () => {
    const f = q("#foto").files[0]; if (!f) return;
    if (S.foto) URL.revokeObjectURL(S.foto);
    S.foto = URL.createObjectURL(f);   // a foto fica só no navegador: não vai para lugar nenhum
    S.fundo = "foto"; desenhaPrevia(); montaTamanhos();
  };
  q("#bt-denovo").onclick = () => toca(q("#previa"));
  q("#zoom-escolhida").onclick = () => { ZOOM_GRANDE = !ZOOM_GRANDE; q("#zoom-escolhida").textContent = ZOOM_GRANDE ? t("🖼 Quadro inteiro") : t("🔍 Aproximar"); desenhaPrevia(); };
  qa("#tamanhos .vz-opcao").forEach(o => o.onclick = () => { S.escolhida.ajustes.estilo = o.dataset.v; mudou(true); });
  q("#bt-surpresa").onclick = surpresa;
  const abreCriar = () => {
    const fechado = q("#criar").classList.toggle("fechado");
    q("#criar-abre").setAttribute("aria-expanded", String(!fechado));
    montaPecas();
  };
  q("#criar-abre").onclick = abreCriar;
  q("#criar-abre").onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abreCriar(); } };
  q("#bt-voltar").onclick = () => {
    const h = S.historico.pop(); if (!h) return;
    S.escolhida = h.escolhida; S.salva = false; S.mod = true; tudo();
  };
  q("#nome-tema").oninput = () => { S.nomeAuto = false; guarda(); };
  q("#nome-tema").onkeydown = e => { if (e.key === "Enter") salvaTema(false); };
  q("#bt-salvar").onclick = () => salvaTema(false);
  q("#bt-ir-gerar").onclick = () => trocaAba("gerar");
  q("#bt-ir-criar").onclick = () => trocaAba("criar");
  q("#play-gerar").onclick = () => toca(q("#previa-gerar"));
  q("#tema-gerar").onchange = () => { localStorage.setItem("wildtag-tema-gerar", q("#tema-gerar").value); desenhaGerar(); statusGerar(); };
  q("#busca").oninput = busca;
  q("#busca").onkeydown = e => {
    const it = qa("#sugestoes .sug[data-id]"); if (!it.length || q("#sugestoes").hidden) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); _sel = (_sel + (e.key === "ArrowDown" ? 1 : -1) + it.length) % it.length; it.forEach((x, i) => x.classList.toggle("sel", i === _sel)); }
    if (e.key === "Enter") { e.preventDefault(); escolheSug(it[Math.max(0, _sel)].dataset.id); }
    if (e.key === "Escape") q("#sugestoes").hidden = true;
  };
  document.addEventListener("click", e => { if (!e.target.closest(".busca")) q("#sugestoes").hidden = true; });
  q("#bt-colar").onclick = colarLista;
  q("#bt-manual").onclick = () => { S.animais.push({ nome: "", sci: "", iucn: "", confira: true, editado: true }); montaAnimais(); qa("#animais tbody tr:last-child input")[0].focus(); };
  q("#idioma-etq").onchange = () => trocaIdiomaEtq(true);
  q("#lista-br").onchange = () => { api("/api/prefs", { listaBR: q("#lista-br").checked }).catch(() => {}); trocaIdiomaEtq(); };
  for (const k of ["resolucao", "formato", "fps", "dur"]) q("#" + k).oninput = () => { statusGerar(); if (k === "resolucao") desenhaGerar(); };
  q("#bt-gerar").onclick = gera;
  q("#refazer").onchange = pintaProntas;
  q("#bt-log").onclick = exportaLog;
  q("#bt-cancelar").onclick = () => api("/api/cancelar", {}).catch(() => {});
  q("#bt-pasta-temas").onclick = () => api("/api/abrir", { pasta: "temas" }).catch(e => aviso(e.message));
  q("#bt-pasta").onclick = () => api("/api/abrir", { caminho: q("#bt-pasta").dataset.pasta || "" }).catch(e => aviso(e.message));
  addEventListener("resize", () => { clearTimeout(inicia.t); inicia.t = setTimeout(() => { if (S.aba === "criar") { montaTamanhos(); montaGrade(); montaPecas(); } }, 200); });
  trocaAba(localStorage.getItem("wildtag-aba") || (S.temas.length ? "gerar" : "criar"));
  if (S.animais.some(a => a.id && !a.editado && a.idioma !== idiomaEtq())) trocaIdiomaEtq(false);   // nomes no idioma da etiqueta
  acompanha();
}
inicia();
