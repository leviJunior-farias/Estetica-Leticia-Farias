/* ==========================================================================
   CONFIGURAÇÕES DO NEGÓCIO — altere apenas aqui
   ========================================================================== */
const configuracaoDoNegocio = {
  nomeDoNegocio: "Letícia Farias Estética",
  // Formato internacional, só números: 55 + DDD + número
  numeroWhatsapp: "5511983700128",
  // Mensagem já pronta quando a pessoa clica no botão de WhatsApp
  mensagemInicialDoWhatsapp:
    "Olá! Vi o site da Letícia Farias Estética e gostaria de saber mais sobre os procedimentos e valores. 😊",
  // URL do app da Web do Google Apps Script (veja google-planilha/LEIA-ME.md).
  // Enquanto estiver vazia, os dados do formulário não são enviados a lugar nenhum.
  urlDoRegistroNaPlanilha:
    "https://script.google.com/macros/s/AKfycbxeevz3cxtcE5fKwo5pEabDYkDon6QcQK687CBXPRzL8bvdTPDNTvVNM5TUcpjID7Jo/exec",
  // Lista de serviços (textos, categorias). Para mudar um serviço, edite só este arquivo.
  arquivoDeServicos: "dados/servicos.json",
};

/* ==========================================================================
   LINKS DE WHATSAPP (botão da página de contato)
   ========================================================================== */
function iniciarLinksDeWhatsapp() {
  const { numeroWhatsapp, mensagemInicialDoWhatsapp } = configuracaoDoNegocio;
  const endereco = `https://wa.me/${numeroWhatsapp}?text=${encodeURIComponent(mensagemInicialDoWhatsapp)}`;
  document.querySelectorAll("[data-link-whatsapp]").forEach((link) => {
    link.href = endereco;
  });
}

/* ==========================================================================
   MENU MOBILE E MENU SUSPENSO DE SERVIÇOS
   ========================================================================== */
function alternarMenuMobile(abrir) {
  const botaoMenu = document.getElementById("botao-menu-mobile");
  const listaMenu = document.getElementById("lista-menu-principal");
  const menuAberto = listaMenu.classList.toggle("navbar__lista--aberta", abrir);
  botaoMenu.setAttribute("aria-expanded", String(menuAberto));
}

function iniciarMenuMobile() {
  document.getElementById("botao-menu-mobile").addEventListener("click", () => alternarMenuMobile());
}

function fecharSubmenus() {
  document.querySelectorAll(".navbar__item--aberta").forEach((item) => {
    item.classList.remove("navbar__item--aberta");
  });
  document.getElementById("botao-submenu-servicos").setAttribute("aria-expanded", "false");
  // tira o foco para o menu suspenso (aberto por hover/foco) fechar depois do clique
  if (document.activeElement && document.activeElement.closest(".navbar__submenu")) document.activeElement.blur();
}

function iniciarSubmenu() {
  const botao = document.getElementById("botao-submenu-servicos");
  botao.addEventListener("click", () => {
    const aberto = document.getElementById("item-menu-servicos").classList.toggle("navbar__item--aberta");
    botao.setAttribute("aria-expanded", String(aberto));
  });
}

/* ==========================================================================
   SERVIÇOS — tudo vem de dados/servicos.json
   --------------------------------------------------------------------------
   O JS lê o arquivo e monta: menu suspenso, cartões da página inicial,
   lista da página Serviços e opções do formulário. Ao escolher um serviço,
   só o bloco de detalhes é trocado (sem recarregar nem criar outra página).
   ========================================================================== */
let dadosDosServicos = null;
let listaDeServicos = []; // todos os serviços de todas as categorias, em uma lista só

async function carregarServicos() {
  try {
    const resposta = await fetch(configuracaoDoNegocio.arquivoDeServicos);
    if (!resposta.ok) throw new Error(`Erro ${resposta.status}`);
    dadosDosServicos = await resposta.json();
    listaDeServicos = dadosDosServicos.categorias.flatMap((categoria) => categoria.servicos);
  } catch (erro) {
    console.warn("Não foi possível carregar a lista de serviços.", erro);
    dadosDosServicos = null;
  }
}

function criarElemento(tag, classe, texto) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

// Preenche um <select> com as categorias (optgroup) e serviços (option).
// `campoDoValor` diz o que vai no value de cada opção: "id" ou "titulo".
function montarOpcoesDeServicos(campoSelect, campoDoValor) {
  dadosDosServicos.categorias.forEach((categoria) => {
    const grupo = document.createElement("optgroup");
    grupo.label = categoria.nome;
    categoria.servicos.forEach((servico) => {
      const opcao = criarElemento("option", "", servico.titulo);
      opcao.value = servico[campoDoValor];
      grupo.append(opcao);
    });
    campoSelect.append(grupo);
  });
}

function montarMenuSuspensoDeServicos() {
  const container = document.getElementById("submenu-servicos");
  dadosDosServicos.categorias.forEach((categoria) => {
    const grupo = criarElemento("div", "navbar__submenu-grupo");
    grupo.append(criarElemento("p", "navbar__submenu-titulo", categoria.nome));
    const lista = document.createElement("ul");
    categoria.servicos.forEach((servico) => {
      const item = document.createElement("li");
      const link = criarElemento("a", "navbar__submenu-link", servico.titulo);
      link.href = `#/servicos/${servico.id}`;
      item.append(link);
      lista.append(item);
    });
    grupo.append(lista);
    container.append(grupo);
  });
}

function montarCartoesDasCategorias() {
  const container = document.getElementById("grade-categorias");
  dadosDosServicos.categorias.forEach((categoria) => {
    const cartao = criarElemento("article", "cartao");
    const link = criarElemento("a", "cartao__link", "Ver serviços →");
    link.href = "#/servicos";
    cartao.append(
      criarElemento("h3", "cartao__titulo", categoria.nome),
      criarElemento("p", "cartao__texto", categoria.resumo),
      link
    );
    container.append(cartao);
  });
}

// Sorteia `quantidade` itens diferentes da lista (embaralhamento Fisher-Yates)
function sortearItens(lista, quantidade) {
  const embaralhada = [...lista];
  for (let i = embaralhada.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [embaralhada[i], embaralhada[j]] = [embaralhada[j], embaralhada[i]];
  }
  return embaralhada.slice(0, quantidade);
}

// 4 cartões aleatórios (título + frase de destaque), sem repetir o serviço aberto.
// São sorteados de novo a cada troca no seletor.
const QUANTIDADE_DE_SUGESTOES = 4;

function montarServicosSugeridos(identificadorAtual) {
  const secao = document.getElementById("secao-sugestoes");
  const grade = document.getElementById("grade-sugestoes");
  const candidatos = listaDeServicos.filter((servico) => servico.id !== identificadorAtual);
  const sorteados = sortearItens(candidatos, QUANTIDADE_DE_SUGESTOES);

  grade.replaceChildren();
  secao.hidden = sorteados.length === 0;

  sorteados.forEach((servico) => {
    const cartao = criarElemento("a", "cartao cartao--link");
    cartao.href = `#/servicos/${servico.id}`;
    cartao.append(
      criarElemento("h3", "cartao__titulo", servico.titulo),
      criarElemento("p", "cartao__texto", servico.chamada),
      criarElemento("span", "cartao__link", "Saiba mais →")
    );
    grade.append(cartao);
  });
}

// Textos da faixa de título da página Serviços quando nenhum serviço está escolhido
const textosPadraoDaFaixa = { titulo: "", subtitulo: "" };

function mostrarServicoSelecionado(identificador) {
  const detalhe = document.getElementById("detalhe-servico");
  const seletor = document.getElementById("seletor-servico");
  const titulo = document.getElementById("titulo-servicos");
  const subtitulo = document.getElementById("subtitulo-servicos");

  const servico = listaDeServicos.find((item) => item.id === identificador);
  seletor.value = servico ? servico.id : "";
  montarServicosSugeridos(servico ? servico.id : null);
  detalhe.replaceChildren();

  // faixa de título: nome do serviço + frase de destaque
  titulo.textContent = servico ? servico.titulo : textosPadraoDaFaixa.titulo;
  subtitulo.textContent = servico ? servico.chamada : textosPadraoDaFaixa.subtitulo;

  if (!servico) {
    detalhe.append(
      criarElemento(
        "p",
        "servico-detalhe__vazio",
        dadosDosServicos
          ? "Escolha um serviço na lista acima para ver os detalhes."
          : "Não foi possível carregar os serviços agora. Tente novamente em instantes ou fale conosco pelo WhatsApp."
      )
    );
    return;
  }

  detalhe.append(criarElemento("p", "", servico.descricao));

  if (servico.lista && servico.lista.length > 0) {
    const lista = criarElemento("ul", "lista-beneficios");
    servico.lista.forEach((texto) => lista.append(criarElemento("li", "", texto)));
    detalhe.append(lista);
  }

  // "Vamos agendar →" no fim do cartão: leva ao contato com o serviço já escolhido
  const linkAgendar = criarElemento("a", "link-agendar", "Vamos agendar →");
  linkAgendar.href = "#/contato";
  linkAgendar.dataset.preselecionarServico = servico.titulo;
  detalhe.append(linkAgendar);

  // reinicia a animação de entrada
  detalhe.classList.remove("servico-detalhe--entrando");
  void detalhe.offsetWidth;
  detalhe.classList.add("servico-detalhe--entrando");
}

function montarConteudoDeServicos() {
  const seletor = document.getElementById("seletor-servico");
  textosPadraoDaFaixa.titulo = document.getElementById("titulo-servicos").textContent;
  textosPadraoDaFaixa.subtitulo = document.getElementById("subtitulo-servicos").textContent;

  seletor.addEventListener("change", () => {
    window.location.hash = seletor.value ? `#/servicos/${seletor.value}` : "#/servicos";
  });

  if (!dadosDosServicos) {
    document.getElementById("botao-submenu-servicos").hidden = true;
    return;
  }

  montarMenuSuspensoDeServicos();
  montarCartoesDasCategorias();
  montarOpcoesDeServicos(seletor, "id");
  montarOpcoesDeServicos(document.getElementById("campo-servico"), "titulo");
}

// Link "Vamos agendar": já deixa o serviço escolhido no formulário de contato
function iniciarPreselecaoDeServicoNoFormulario() {
  document.addEventListener("click", (evento) => {
    const link = evento.target.closest("[data-preselecionar-servico]");
    if (link) document.getElementById("campo-servico").value = link.dataset.preselecionarServico;
  });
}

/* ==========================================================================
   NAVEGAÇÃO SEM RECARREGAR A PÁGINA (SPA)
   --------------------------------------------------------------------------
   Todas as "páginas" estão no index.html (.pagina). Os links usam #/nome
   (e #/servicos/id-do-servico para abrir um serviço). O JS só mostra a página
   escolhida e esconde as outras; a navbar fica fixa e nada é recarregado.
   ========================================================================== */
const PAGINA_PADRAO = "inicio";
const DURACAO_TRANSICAO_EM_MS = 180;

function lerRotaDaUrl() {
  const [identificador, item] = window.location.hash.replace(/^#\/?/, "").split("/");
  const existe = document.getElementById(`pagina-${identificador}`);
  return { pagina: existe ? identificador : PAGINA_PADRAO, item: existe ? item : undefined };
}

function marcarLinkAtivoNoMenu(identificador) {
  document.querySelectorAll(".navbar__link").forEach((link) => {
    if (link.getAttribute("href") === `#/${identificador}`) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

let paginaVisivel = null;

function mostrarPagina(identificador, item) {
  fecharSubmenus();
  alternarMenuMobile(false);
  if (identificador === "servicos") mostrarServicoSelecionado(item);

  if (identificador === paginaVisivel) {
    // ao trocar de serviço (ex.: clicando num cartão sugerido), volta ao topo para mostrar o novo serviço
    window.scrollTo({ top: 0, behavior: identificador === "servicos" ? "smooth" : "instant" });
    return;
  }

  const conteudo = document.getElementById("conteudo-principal");
  const paginaNova = document.getElementById(`pagina-${identificador}`);
  const paginaAntiga = paginaVisivel ? document.getElementById(`pagina-${paginaVisivel}`) : null;
  paginaVisivel = identificador;

  const trocar = () => {
    if (paginaAntiga) paginaAntiga.hidden = true;
    paginaNova.hidden = false;
    document.title =
      identificador === PAGINA_PADRAO
        ? configuracaoDoNegocio.nomeDoNegocio
        : `${paginaNova.dataset.titulo} | ${configuracaoDoNegocio.nomeDoNegocio}`;
    window.scrollTo({ top: 0, behavior: "instant" });
    conteudo.classList.remove("conteudo-principal--trocando");
  };

  marcarLinkAtivoNoMenu(identificador);

  if (!paginaAntiga) {
    trocar();
    return;
  }
  conteudo.classList.add("conteudo-principal--trocando");
  setTimeout(trocar, DURACAO_TRANSICAO_EM_MS);
}

function iniciarNavegacaoSemRecarregar() {
  const abrirRotaAtual = () => {
    const { pagina, item } = lerRotaDaUrl();
    mostrarPagina(pagina, item);
  };
  window.addEventListener("hashchange", abrirRotaAtual);
  abrirRotaAtual();
}

/* ==========================================================================
   FORMULÁRIO DE CONTATO
   ========================================================================== */
function apenasDigitos(texto) {
  return texto.replace(/\D/g, "");
}

// Formata enquanto digita: (11) 98765-4321 ou (11) 3456-7890
function formatarCelular(texto) {
  const digitos = apenasDigitos(texto).slice(0, 11);
  if (digitos.length <= 2) return digitos ? `(${digitos}` : "";
  const ddd = digitos.slice(0, 2);
  const resto = digitos.slice(2);
  const separador = digitos.length > 10 ? 5 : 4;
  if (resto.length <= separador) return `(${ddd}) ${resto}`;
  return `(${ddd}) ${resto.slice(0, separador)}-${resto.slice(separador)}`;
}

function emailEhValido(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function registrarContatoNaPlanilha(dados) {
  const urlDaPlanilha = configuracaoDoNegocio.urlDoRegistroNaPlanilha;
  if (!urlDaPlanilha) return;

  // "text/plain" evita a checagem prévia (CORS) que o Google Apps Script não aceita.
  fetch(urlDaPlanilha, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(dados),
    keepalive: true,
  }).catch((erro) => console.warn("Não foi possível registrar o contato na planilha.", erro));
}

function iniciarFormularioDeContato() {
  const formulario = document.getElementById("formulario-contato");
  if (!formulario) return;

  const mensagemDeErro = document.getElementById("mensagem-erro-formulario");
  const mensagemDeSucesso = document.getElementById("mensagem-sucesso-formulario");

  formulario.celular.addEventListener("input", () => {
    formulario.celular.value = formatarCelular(formulario.celular.value);
  });

  function mostrarErro(texto) {
    mensagemDeSucesso.hidden = true;
    mensagemDeErro.textContent = texto;
    mensagemDeErro.hidden = false;
  }

  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();

    const dados = {
      nome: formulario.nome.value.trim(),
      celular: formulario.celular.value.trim(),
      celularEhWhatsapp: formulario.celularWhatsapp.checked,
      email: formulario.email.value.trim(),
      endereco: formulario.endereco.value.trim(),
      servico: formulario.servico.value,
      temAlergia: formulario.alergia.checked,
      observacoes: formulario.observacoes.value.trim(),
      campoArmadilha: formulario.website.value, // humanos não veem este campo; robôs preenchem
    };

    if (!dados.nome || !dados.endereco || !dados.servico) {
      return mostrarErro("Preencha nome, celular, endereço e escolha um serviço.");
    }
    const quantidadeDeDigitos = apenasDigitos(dados.celular).length;
    if (quantidadeDeDigitos < 10 || quantidadeDeDigitos > 11) {
      return mostrarErro("Informe o celular com DDD, por exemplo (11) 98765-4321.");
    }
    if (dados.email && !emailEhValido(dados.email)) {
      return mostrarErro("O e-mail informado parece incompleto. Confira ou deixe em branco.");
    }

    mensagemDeErro.hidden = true;
    registrarContatoNaPlanilha(dados);
    mensagemDeSucesso.textContent = "Dados enviados! Entraremos em contato em breve.";
    mensagemDeSucesso.hidden = false;
    formulario.reset();
  });
}

/* ==========================================================================
   INICIALIZAÇÃO
   ========================================================================== */
document.addEventListener("DOMContentLoaded", async () => {
  iniciarLinksDeWhatsapp();
  iniciarMenuMobile();
  iniciarSubmenu();
  iniciarFormularioDeContato();
  iniciarPreselecaoDeServicoNoFormulario();
  await carregarServicos();
  montarConteudoDeServicos();
  iniciarNavegacaoSemRecarregar();
});
