// WildTag Studio — DEMONSTRAÇÃO ONLINE (montada por montar_demo.py a partir do próprio programa).
// Faz no navegador o que o servidor do PC faz: busca de animais direto no iNaturalist (4 idiomas + IUCN global e, se
// pedida, a Lista Nacional do Brasil 2026), temas e preferências guardados no navegador. Gerar os arquivos fica
// desligado: precisa do programa instalado (HyperFrames, Chrome e ffmpeg).

const DEMO_TXT = {
  faixa: {
    pt: "Esta é uma demonstração: experimente à vontade os temas, as cores, os tamanhos e os nomes dos seus animais. Para criar os arquivos das etiquetas, é preciso instalar o WildTag Studio no computador.",
    en: "This is a demo: try the themes, colors, sizes and your own animal names as much as you like. To create the label files, install WildTag Studio on your computer.",
    de: "Das ist eine Demo: Probiere Themen, Farben, Größen und die Namen deiner Tiere nach Belieben aus. Um die Label-Dateien zu erstellen, installiere WildTag Studio auf deinem Computer.",
    es: "Esta es una demostración: prueba como quieras los temas, los colores, los tamaños y los nombres de tus animales. Para crear los archivos de las etiquetas, instala WildTag Studio en tu computadora.",
  },
  // botão do alto: leva ao repositório público da versão beta, com o instalador (liberado pelo usuário em 10/12/2026)
  baixar: { pt: "⬇ Baixar o WildTag Studio (beta) no GitHub", en: "⬇ Download WildTag Studio (beta) on GitHub", de: "⬇ WildTag Studio (Beta) auf GitHub herunterladen", es: "⬇ Descargar WildTag Studio (beta) en GitHub" },
  gerar: {
    pt: "Na demonstração dá para ver e testar tudo, mas gerar os arquivos (.mov com transparência, PNG ou MP4 com fundo verde) precisa do WildTag Studio instalado no computador (Windows 10 e 11).",
    en: "In the demo you can see and try everything, but making the files (.mov with transparency, PNG or green-screen MP4) needs WildTag Studio installed on your computer (Windows 10 and 11).",
    de: "In der Demo kannst du alles ansehen und ausprobieren, aber die Dateien (.mov mit Transparenz, PNG oder MP4 mit Greenscreen) erstellt nur das installierte WildTag Studio (Windows 10 und 11).",
    es: "En la demo puedes ver y probar todo, pero generar los archivos (.mov con transparencia, PNG o MP4 con fondo verde) necesita WildTag Studio instalado en tu computadora (Windows 10 y 11).",
  },
  caixa: {
    pt: "🔒 Demonstração: escolha resolução, formato e duração e veja a etiqueta animada com os seus animais na prévia. No programa instalado, o botão \"Gerar as etiquetas\" cria um arquivo por animal, pronto para o seu editor de vídeo, mostra o tempo de cada um e não refaz os que já estão prontos.",
    en: "🔒 Demo: pick resolution, format and duration and see the animated label with your animals in the preview. In the installed program, \"Make the labels\" creates one file per animal, ready for your video editor, shows how long each one took and skips the ones already done.",
    de: "🔒 Demo: Wähle Auflösung, Format und Dauer und sieh das animierte Label mit deinen Tieren in der Vorschau. Im installierten Programm erstellt „Labels erstellen“ eine Datei pro Tier für dein Schnittprogramm, zeigt die Dauer jeder Datei und überspringt die schon fertigen.",
    es: "🔒 Demo: elige resolución, formato y duración y mira la etiqueta animada con tus animales en la vista previa. En el programa instalado, \"Generar las etiquetas\" crea un archivo por animal, listo para tu editor de video, muestra cuánto tardó cada uno y no rehace los que ya están listos.",
  },
  salvo: {
    pt: "Na demonstração, o tema fica salvo só neste navegador.",
    en: "In the demo, the theme is saved only in this browser.",
    de: "In der Demo wird das Thema nur in diesem Browser gespeichert.",
    es: "En la demo, el tema se guarda solo en este navegador.",
  },
  so_instalado: { pt: "só no programa instalado", en: "installed program only", de: "nur im installierten Programm", es: "solo en el programa instalado" },
  inat: {
    pt: "Sem conexão com o iNaturalist. Confira a internet.", en: "No connection to iNaturalist. Check the internet.",
    de: "Keine Verbindung zu iNaturalist. Prüfe die Internetverbindung.", es: "Sin conexión con iNaturalist. Revisa internet.",
  },
  existe: { pt: "Já existe um tema com este nome.", en: "A theme with this name already exists.", de: "Ein Thema mit diesem Namen gibt es schon.", es: "Ya existe un tema con este nombre." },
};
const DEMO_LG = (typeof idiomaInicial === "function" ? idiomaInicial() : "en");
const dt = k => DEMO_TXT[k][DEMO_LG] || DEMO_TXT[k].en;

/* ---------------------------------------------------------------- guardado no navegador */
const demoLe = (k, p) => { try { const v = JSON.parse(localStorage.getItem("wildtag-demo-" + k)); return v === null ? p : v; } catch (e) { return p; } };
const demoGrava = (k, v) => localStorage.setItem("wildtag-demo-" + k, JSON.stringify(v));

function demoErro(msg, status) { const e = new Error(msg); e.status = status; e.dados = {}; return e; }

/* ---------------------------------------------------------------- iNaturalist (igual ao especies.py do programa) */
const LOCALE = { pt: "pt-BR", en: "en", de: "de", es: "es" };
const RANK = { DD: 0, LC: 1, NT: 2, VU: 3, EN: 4, CR: 5, EW: 6 };
async function inat(url) {
  let r;
  try { r = await fetch("https://api.inaturalist.org/v1/" + url); } catch (e) { throw demoErro(dt("inat"), 502); }
  if (!r.ok) throw demoErro(dt("inat"), 502);
  return r.json();
}
function capitaliza(nome, idioma) {
  nome = String(nome || "").split(/\s+/).filter(Boolean).join(" ");
  if (!nome) return "";
  return idioma === "en" ? nome.split(" ").map(w => w.slice(0, 1).toUpperCase() + w.slice(1)).join(" ") : nome.slice(0, 1).toUpperCase() + nome.slice(1);
}
async function buscaInat(q, idioma) {
  q = (q || "").trim();
  if (q.length < 2) return [];
  const p = new URLSearchParams({ q, per_page: 12, locale: LOCALE[idioma] || "en", is_active: "true" });
  const j = await inat("taxa/autocomplete?" + p);
  return (j.results || []).filter(r => ["species", "subspecies", "genus"].includes(r.rank)).map(r => ({
    id: r.id, sci: r.name + (r.rank === "genus" ? " sp." : ""), rank: r.rank, nome: capitaliza(r.preferred_common_name, idioma),
    grupo: r.iconic_taxon_name || "", foto: (r.default_photo || {}).square_url || "" }));
}
let _listaBR = null, _offline = null;
async function jsonLocal(p) { try { return await (await fetch(p)).json(); } catch (e) { return {}; } }
async function detalheInat(id, idioma, br) {
  const chave = `${+id}|${idioma}`, cache = demoLe("especies", {});
  let d = cache[chave];
  if (!d) {
    const t0 = (await inat(`taxa/${+id}?locale=${LOCALE[idioma] || "en"}`)).results[0];
    let iucn = null;
    for (const c of t0.conservation_statuses || []) {
      if ((c.authority || "").toLowerCase().startsWith("iucn red list") && !c.place) {
        const s = (c.status || "").toUpperCase().split(/\s+/)[0];
        if (s in RANK) iucn = s;
      }
    }
    if (t0.rank === "genus") iucn = null;
    d = { id: t0.id, sci: t0.name + (t0.rank === "genus" ? " sp." : ""), nome: capitaliza(t0.preferred_common_name, idioma), iucn_global: iucn, grupo: t0.iconic_taxon_name || "" };
    cache[chave] = d; demoGrava("especies", cache);
  }
  d = { ...d };
  if (!_offline) _offline = (await jsonLocal("dados/iucn_offline.json")).iucn || {};
  const g = d.iucn_global || _offline[d.sci] || null;
  let nac = null;
  if (br && !d.sci.endsWith(" sp.")) {
    if (!_listaBR) _listaBR = (await jsonLocal("dados/lista_nacional_2026.json")).especies || {};
    nac = _listaBR[d.sci.split(/\s+/).join(" ")] || null;
  }
  d.iucn = nac && (!g || RANK[nac] > RANK[g]) ? nac : g;
  return d;
}

/* ---------------------------------------------------------------- temas (no navegador) */
const nomeArquivo = n => String(n || "").normalize("NFC").replace(/[<>:"/\\|?*\x00-\x1f]/g, "").trim().replace(/^[. ]+|[. ]+$/g, "").slice(0, 80) || "Tema";
const listaTemas = () => demoLe("temas", []).sort((a, b) => a.nome.localeCompare(b.nome, undefined, { sensitivity: "base" }));

const demoSalvo = () => dt("salvo");   // montar_demo.py põe esta frase no lugar de "Tema salvo! Agora é só gerar…"

/* ---------------------------------------------------------------- a api() da demo (no lugar do servidor do PC) */
async function api(caminho, corpo) {
  const u = new URL(caminho, location.href), cam = u.pathname.slice(u.pathname.indexOf("/api/")), q = Object.fromEntries(u.searchParams);
  switch (cam) {
    case "/api/estado":
      return { versao: DEMO.versao, prefs: { ...DEMO.prefs, ...demoLe("prefs", {}) }, temas: listaTemas(), pasta: "", rotulos: DEMO.rotulos, resolucoes: DEMO.resolucoes };
    case "/api/prefs":
      if (corpo) demoGrava("prefs", { ...demoLe("prefs", {}), ...corpo });
      return { ok: true };
    case "/api/inat": return buscaInat(q.q, q.idioma || DEMO_LG);
    case "/api/especie": return detalheInat(q.id, q.idioma || DEMO_LG, q.br === "1");
    case "/api/temas": {
      const tema = corpo && corpo.tema;
      if (!tema || !tema.pecas || !tema.ajustes) throw demoErro("Tema inválido", 400);
      const nome = nomeArquivo(tema.nome), temas = demoLe("temas", []), i = temas.findIndex(x => x.nome.toLowerCase() === nome.toLowerCase());
      if (i >= 0 && !corpo.substituir) throw demoErro(dt("existe"), 409);
      const novo = { ...tema, nome, arquivo: nome + ".json", salvo_em: new Date().toISOString().slice(0, 16).replace("T", " ") };
      if (i >= 0) temas[i] = novo; else temas.push(novo);
      demoGrava("temas", temas);
      return { ok: true, arquivo: novo.arquivo, temas: listaTemas() };
    }
    case "/api/temas/apagar":
      demoGrava("temas", demoLe("temas", []).filter(x => x.arquivo !== (corpo || {}).arquivo));
      return { temas: listaTemas() };
    case "/api/job": return { rodando: false, total: 0, feitos: [], erros: [], pulados: [], log: [], log_n: 0 };
    case "/api/prontas": return { pasta: "", animais: [] };
    case "/api/diagnostico": return { ffmpeg: false, node: false, npx: false };
    case "/api/gerar": case "/api/cancelar": case "/api/abrir":
      throw demoErro(dt("gerar"), 403);
  }
  throw demoErro("demo: " + cam, 404);
}

/* ---------------------------------------------------------------- a tela da demo: faixa e o que fica desligado */
const DEMO_BAIXAR = "https://github.com/brazilianwildcats/wildtag-studio-beta";
function demoTela() {
  const faixa = document.createElement("div");
  faixa.className = "demo-faixa";
  faixa.innerHTML = `<span class="demo-selo">DEMO</span><span class="demo-txt"></span><a class="btn prim demo-baixar" href="${DEMO_BAIXAR}" target="_blank" rel="noopener"></a>`;
  faixa.querySelector(".demo-txt").textContent = dt("faixa");
  faixa.querySelector(".demo-baixar").textContent = dt("baixar");
  document.body.prepend(faixa);

  // aba 2: o que só funciona no programa instalado fica apagado, com o motivo à vista
  const caixa = document.createElement("p");
  caixa.className = "demo-caixa"; caixa.textContent = dt("caixa");
  const btG = document.getElementById("bt-gerar");
  if (btG) btG.parentNode.insertBefore(caixa, btG);
  for (const id of ["bt-gerar", "bt-pasta", "refazer"]) {
    const el = document.getElementById(id);
    if (!el) continue;
    el.disabled = true; el.title = dt("gerar"); el.classList.add("demo-off");
    new MutationObserver(() => { if (!el.disabled) el.disabled = true; }).observe(el, { attributes: true, attributeFilter: ["disabled"] });
  }
  // na demo os temas ficam no navegador: não há pasta dos temas para abrir
  const bpt = document.getElementById("bt-pasta-temas");
  if (bpt) bpt.hidden = true;
  const sec = document.querySelector(".gerar-sec");
  if (sec) {
    const etiqueta = document.createElement("small"); etiqueta.className = "demo-so"; etiqueta.textContent = "🔒 " + dt("so_instalado");
    sec.appendChild(etiqueta);
  }
  const ref = document.getElementById("refazer");
  if (ref && ref.closest("label")) ref.closest("label").classList.add("demo-off");
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demoTela); else demoTela();
