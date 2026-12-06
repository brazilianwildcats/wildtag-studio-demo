// WildTag Studio — idioma do programa (português = padrão e chave; inglês, alemão e espanhol em idiomas/<código>.json).
// Todo texto da tela passa por t('texto em português'); no HTML, elementos com data-t são traduzidos ao abrir.
const IDIOMAS = { pt: "Português", en: "English", de: "Deutsch", es: "Español" };
let IDIOMA = "pt", TR = {};

function idiomaInicial() {
  const g = localStorage.getItem("wildtag-idioma");
  if (g && IDIOMAS[g]) return g;
  const n = (navigator.language || "pt").slice(0, 2).toLowerCase();
  return IDIOMAS[n] ? n : "en";
}

async function carregaIdioma(i) {
  IDIOMA = IDIOMAS[i] ? i : "pt";
  TR = {};
  if (IDIOMA !== "pt") {
    try { TR = await (await fetch(`static/idiomas/${IDIOMA}.json`, { cache: "no-store" })).json(); } catch (e) { TR = {}; }
  }
  document.documentElement.lang = IDIOMA;
}

function t(s, vars) {
  let r = (IDIOMA !== "pt" && TR[s]) || s;
  if (vars) for (const k in vars) r = r.split("{" + k + "}").join(vars[k]);
  return r;
}

function traduzTela(raiz = document) {
  raiz.querySelectorAll("[data-t]").forEach(el => {
    if (!el.dataset.orig) el.dataset.orig = el.textContent.trim();
    el.textContent = t(el.dataset.orig);
  });
  raiz.querySelectorAll("[data-tp]").forEach(el => {
    if (!el.dataset.origp) el.dataset.origp = el.getAttribute("placeholder") || "";
    el.setAttribute("placeholder", t(el.dataset.origp));
  });
  raiz.querySelectorAll("[data-tt]").forEach(el => {
    if (!el.dataset.origt) el.dataset.origt = el.getAttribute("title") || "";
    el.setAttribute("title", t(el.dataset.origt));
  });
}
