const projetosIniciais = [
  { nome: "Aquário virtual", categoria: "HTML · CSS · JAVASCRIPT", descricao: "Um ambiente marinho interativo com peixes animados.", tipo: "INTERATIVO", link: "" },
  { nome: "Laboratório digital", categoria: "EXPERIMENTOS", descricao: "Experimentos e ideias para explorar novas possibilidades.", tipo: "EXPERIMENTO", link: "" },
  { nome: "Aprender brincando", categoria: "JOGOS DIDÁTICOS", descricao: "Jogos e experiências para aprender ciência.", tipo: "EDUCAÇÃO", link: "" }
];
const estilos = [
  { visual: "aquarium", icone: "◉" },
  { visual: "lab", icone: "⌘" },
  { visual: "games", icone: "✳" }
];
const grade = document.querySelector(".project-grid");
const contador = document.querySelector(".project-count");

function criarElemento(tag, classe, texto) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

function renderizarProjetos(projetos) {
  grade.replaceChildren();
  projetos.forEach((projeto, indice) => {
    const estilo = estilos[indice % estilos.length];
    const cartao = criarElemento("article", "project-card");
    const visual = criarElemento("div", `project-visual ${estilo.visual}`);
    visual.append(
      criarElemento("span", "", `${String(indice + 1).padStart(2, "0")} / ${projeto.type || projeto.tipo || "PROJETO"}`),
      criarElemento("span", "visual-icon", estilo.icone)
    );
    const informacoes = criarElemento("div", "project-info");
    informacoes.append(
      criarElemento("p", "category", projeto.category || projeto.categoria),
      criarElemento("h3", "", projeto.name || projeto.nome),
      criarElemento("p", "", projeto.description || projeto.descricao)
    );
    const url = projeto.link || "";
    const link = criarElemento("a", "project-link", url ? "Explorar projeto ↗" : "Em breve");
    if (url) {
      try {
        const parsed = new URL(url);
        if (parsed.protocol === "https:" || parsed.protocol === "http:") {
          link.href = parsed.href;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
        } else {
          link.href = "#contato";
        }
      } catch {
        link.href = "#contato";
      }
    } else {
      link.href = "#contato";
    }
    informacoes.append(link);
    cartao.append(visual, informacoes);
    grade.append(cartao);
  });
  if (contador) contador.textContent = `${String(projetos.length).padStart(2, "0")} projetos`;
}

async function carregarProjetos() {
  const config = window.STUDIOWS_SUPABASE;
  if (config?.url && config?.publishableKey && window.supabase?.createClient) {
    try {
      const client = window.supabase.createClient(config.url, config.publishableKey);
      const { data, error } = await client
        .from("projects")
        .select("id,name,category,description,type,link,created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      renderizarProjetos(data || []);
      return;
    } catch (error) {
      console.error("Não foi possível carregar os projetos publicados:", error.message);
    }
  }
  renderizarProjetos(projetosIniciais);
}

carregarProjetos();
