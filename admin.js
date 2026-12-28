(() => {
  const config = window.STUDIOWS_SUPABASE;
  const loginPanel = document.querySelector("#login-panel");
  const dashboardPanel = document.querySelector("#dashboard-panel");
  const loginForm = document.querySelector("#login-form");
  const loginMessage = document.querySelector("#login-message");
  const editor = document.querySelector("#project-editor");
  const editorMessage = document.querySelector("#editor-message");
  const list = document.querySelector("#managed-list");
  const count = document.querySelector("#managed-count");
  const cancelEdit = document.querySelector("#cancel-edit");
  let client = null;

  if (!config?.url || !config?.publishableKey || !window.supabase?.createClient) {
    loginMessage.textContent = "O Supabase ainda não foi configurado. Preencha supabase-config.js para ativar o login.";
    loginForm.querySelector("button").disabled = true;
    return;
  }

  client = window.supabase.createClient(config.url, config.publishableKey);

  function showLogin(message = "") {
    loginPanel.hidden = false;
    dashboardPanel.hidden = true;
    loginMessage.textContent = message;
  }

  function showDashboard(user) {
    loginPanel.hidden = true;
    dashboardPanel.hidden = false;
    document.querySelector("#signed-user").textContent = user.email || "Administrador autenticado";
  }

  async function requireAdmin(session) {
    if (!session?.user) return false;
    const { data: { user }, error } = await client.auth.getUser();
    if (error || !user || user.app_metadata?.role !== "admin") {
      await client.auth.signOut();
      showLogin("Esta conta não possui permissão de administrador.");
      return false;
    }
    showDashboard(user);
    await loadProjects();
    return true;
  }

  async function loadProjects() {
    list.replaceChildren();
    const { data, error } = await client.from("projects")
      .select("id,name,category,description,type,link,created_at")
      .order("created_at", { ascending: false });
    if (error) {
      editorMessage.textContent = "Erro ao carregar projetos: " + error.message;
      return;
    }
    count.textContent = `${data.length} projeto(s)`;
    if (!data.length) {
      const empty = document.createElement("p");
      empty.className = "admin-description";
      empty.textContent = "Nenhum projeto cadastrado ainda.";
      list.append(empty);
    }
    data.forEach(project => {
      const item = document.createElement("article");
      item.className = "managed-item";
      const info = document.createElement("div");
      const title = document.createElement("h3");
      title.textContent = project.name;
      const detail = document.createElement("p");
      detail.textContent = project.category + " · " + (project.type || "PROJETO");
      info.append(title, detail);
      const actions = document.createElement("div");
      actions.className = "managed-actions";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.textContent = "Editar";
      edit.addEventListener("click", () => fillEditor(project));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "delete-button";
      remove.textContent = "Excluir";
      remove.addEventListener("click", () => deleteProject(project));
      actions.append(edit, remove);
      item.append(info, actions);
      list.append(item);
    });
  }

  function fillEditor(project) {
    editor.elements.id.value = project.id;
    editor.elements.name.value = project.name;
    editor.elements.category.value = project.category;
    editor.elements.description.value = project.description;
    editor.elements.type.value = project.type || "PROJETO";
    editor.elements.link.value = project.link || "";
    document.querySelector("#editor-title").textContent = "Editar projeto";
    cancelEdit.hidden = false;
    editor.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function resetEditor() {
    editor.reset();
    editor.elements.id.value = "";
    editor.elements.type.value = "PROJETO";
    document.querySelector("#editor-title").textContent = "Adicionar projeto";
    cancelEdit.hidden = true;
    editorMessage.textContent = "";
  }

  async function deleteProject(project) {
    if (!window.confirm(`Excluir "${project.name}"? Esta ação não pode ser desfeita.`)) return;
    const { error } = await client.from("projects").delete().eq("id", project.id);
    if (error) {
      editorMessage.textContent = "Não foi possível excluir: " + error.message;
      return;
    }
    await loadProjects();
  }

  loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    loginMessage.textContent = "Verificando acesso...";
    const form = new FormData(loginForm);
    const { data, error } = await client.auth.signInWithPassword({
      email: String(form.get("email")).trim(),
      password: String(form.get("password"))
    });
    if (error) {
      loginMessage.textContent = "Não foi possível entrar. Verifique e-mail e senha.";
      return;
    }
    await requireAdmin(data.session);
  });

  editor.addEventListener("submit", async event => {
    event.preventDefault();
    editorMessage.textContent = "";
    const form = new FormData(editor);
    const project = {
      name: String(form.get("name")).trim(),
      category: String(form.get("category")).trim(),
      description: String(form.get("description")).trim(),
      type: String(form.get("type")).trim() || "PROJETO",
      link: String(form.get("link")).trim()
    };
    if (project.link) {
      try {
        const parsed = new URL(project.link);
        if (!["https:", "http:"].includes(parsed.protocol)) throw new Error();
      } catch {
        editorMessage.textContent = "Informe um link HTTP ou HTTPS válido.";
        return;
      }
    }
    const id = String(form.get("id"));
    const result = id
      ? await client.from("projects").update(project).eq("id", id)
      : await client.from("projects").insert(project);
    if (result.error) {
      editorMessage.textContent = "Não foi possível salvar: " + result.error.message;
      return;
    }
    resetEditor();
    await loadProjects();
  });

  cancelEdit.addEventListener("click", resetEditor);
  document.querySelector("#logout-button").addEventListener("click", async () => {
    await client.auth.signOut();
    showLogin("Sessão encerrada.");
  });

  client.auth.getSession().then(({ data, error }) => {
    if (error || !data.session) return showLogin();
    requireAdmin(data.session);
  });
})();
