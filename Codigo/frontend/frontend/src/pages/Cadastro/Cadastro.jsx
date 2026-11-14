import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { cadastrarCliente } from "../../services/clientes";
import { login } from "../../services/auth";
import { iniciarSessao } from "../../services/sessao";
import { apenasDigitos, cpfValido } from "../../utils/format";
import logoC3T from "../../assets/logo-c3t.png";
import "./Cadastro.css";

const FORM_INICIAL = {
  nome: "",
  documento: "",
  email: "",
  telefone: "",
  interesses: [],
  preferencias: "",
  senha: "",
  confirmarSenha: "",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INTERESSES = [
  "Praia",
  "Montanha",
  "Cidade grande",
  "Natureza",
  "Internacional",
  "Em família",
  "A dois",
  "Aventura",
  "Janela",
  "Corredor",
];

const ETAPAS = [
  {
    rotulo: "Você",
    resumo: "Nome e CPF",
    titulo: "Vamos começar pelo seu nome",
    descricao: "É assim que vamos identificar você nas reservas.",
    campos: ["nome", "documento"],
    foco: "nome",
  },
  {
    rotulo: "Contato",
    resumo: "E-mail e telefone",
    titulo: "Como podemos falar com você?",
    descricao: "Enviamos confirmações e novidades das suas viagens por aqui.",
    campos: ["email", "telefone"],
    foco: "email",
  },
  {
    rotulo: "Viagens",
    resumo: "Seu estilo de viagem",
    titulo: "O que você curte em uma viagem?",
    descricao: "Escolha o que combina com você. Dá para mudar depois.",
    campos: ["preferencias"],
    foco: null,
    opcional: true,
  },
  {
    rotulo: "Acesso",
    resumo: "Senha de entrada",
    titulo: "Crie sua senha",
    descricao: "Você vai entrar com seu e-mail e esta senha.",
    campos: ["senha", "confirmarSenha"],
    foco: "senha",
  },
];

const TYPOS_EMAIL = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.com.br": "gmail.com",
  "hotmial.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "outlok.com": "outlook.com",
  "outlook.con": "outlook.com",
  "yaho.com.br": "yahoo.com.br",
};

/* ---------- Máscaras ---------- */

function mascaraCpf(valor) {
  return apenasDigitos(valor)
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

function mascaraTelefone(valor) {
  const d = apenasDigitos(valor).slice(0, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10)
    return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/* ---------- Regras ---------- */

function montarPreferencias(form) {
  return [...form.interesses, form.preferencias.trim()]
    .filter(Boolean)
    .join(", ");
}

function validar(form) {
  const erros = {};

  if (!form.nome.trim()) {
    erros.nome = "Informe o nome completo.";
  } else if (form.nome.trim().length > 150) {
    erros.nome = "O nome deve ter no máximo 150 caracteres.";
  }

  if (form.documento.trim() && !cpfValido(form.documento)) {
    erros.documento = "Esse CPF não parece válido. Confira os números.";
  }

  if (!form.email.trim()) {
    erros.email = "Informe o e-mail.";
  } else if (!EMAIL_REGEX.test(form.email.trim())) {
    erros.email = "Informe um e-mail válido, como voce@email.com.";
  }

  if (form.telefone.trim()) {
    const digitos = apenasDigitos(form.telefone).length;
    if (digitos < 10 || digitos > 11) {
      erros.telefone = "Informe um telefone válido com DDD.";
    }
  }

  if (montarPreferencias(form).length > 500) {
    erros.preferencias = "Texto muito longo. Resuma suas preferências.";
  }

  if (!form.senha) {
    erros.senha = "Informe uma senha.";
  } else if (form.senha.length < 6) {
    erros.senha = "A senha deve ter no mínimo 6 caracteres.";
  }

  if (!form.confirmarSenha) {
    erros.confirmarSenha = "Repita a senha para confirmar.";
  } else if (form.confirmarSenha !== form.senha) {
    erros.confirmarSenha = "As senhas não coincidem.";
  }

  return erros;
}

function forcaSenha(senha) {
  if (!senha) return { nivel: 0, rotulo: "" };
  let pontos = 0;
  if (senha.length >= 6) pontos++;
  if (senha.length >= 10) pontos++;
  if (/[a-z]/.test(senha) && /[A-Z]/.test(senha)) pontos++;
  if (/\d/.test(senha)) pontos++;
  if (/[^A-Za-z0-9]/.test(senha)) pontos++;
  if (senha.length < 6) return { nivel: 1, rotulo: "Muito curta" };
  if (pontos <= 2) return { nivel: 2, rotulo: "Razoável" };
  if (pontos === 3) return { nivel: 3, rotulo: "Boa" };
  return { nivel: 4, rotulo: "Forte" };
}

function sugestaoEmail(email) {
  const [usuario, dominio] = email.trim().toLowerCase().split("@");
  if (!usuario || !dominio) return null;
  const correto = TYPOS_EMAIL[dominio];
  return correto ? `${usuario}@${correto}` : null;
}

function iniciais(nome) {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "";
  const primeira = partes[0][0];
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : "";
  return (primeira + ultima).toUpperCase();
}

const pausa = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* ---------- Ícones ---------- */

const PATHS = {
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" />
    </>
  ),
  id: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <circle cx="9" cy="11" r="2" />
      <path d="M6 16c.4-1.6 1.6-2.4 3-2.4s2.6.8 3 2.4M15 10h3M15 13.5h3" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7.5 8 6 8-6" />
    </>
  ),
  phone: (
    <>
      <rect x="7" y="3" width="10" height="18" rx="2.5" />
      <path d="M11 18h2" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  check: <path d="M4.5 12.5 9.5 17.5 19.5 6.5" />,
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5M12 16.2v.1" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeoff: (
    <>
      <path d="M4 4l16 16M10.2 6a9.6 9.6 0 0 1 1.8-.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3 3.8M6.6 7.6A15.7 15.7 0 0 0 2.5 12S6 18.5 12 18.5c1.5 0 2.8-.4 4-1M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </>
  ),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  back: <path d="M19 12H5M11 6l-6 6 6 6" />,
};

function Icone({ nome, tamanho = 20 }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[nome]}
    </svg>
  );
}


/* ---------- Passaporte ao vivo (decorativo) ---------- */

const semAcento = (texto) => texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function linhaMrz(texto, tamanho = 34) {
  const limpo = semAcento(texto)
    .toUpperCase()
    .replace(/[^A-Z0-9<]/g, "<");
  return limpo.slice(0, tamanho).padEnd(tamanho, "<");
}

function linhasMrz(form) {
  const partes = semAcento(form.nome.trim()).toUpperCase().split(/\s+/).filter(Boolean);
  const nome = partes[0] ?? "";
  const sobrenome = partes.length > 1 ? partes[partes.length - 1] : "";
  return [
    linhaMrz(`P<BRA${sobrenome}<<${nome}`),
    linhaMrz(`C3T<${apenasDigitos(form.documento)}<BRA<`),
  ];
}

// Um carimbo por etapa concluída; posição e inclinação fixas, como carimbos "batidos à mão".
const CARIMBOS = [
  { rotulo: "Identificado", sub: "Etapa 1", forma: "redondo", direita: "6%", base: "30%", giro: -14 },
  { rotulo: "Contato", sub: "Etapa 2", forma: "retangulo", direita: "17%", base: "24%", giro: 7 },
  { rotulo: "Perfil", sub: "Etapa 3", forma: "retangulo", direita: "9%", base: "10%", giro: -6 },
  { rotulo: "Acesso", sub: "Etapa 4", forma: "redondo", direita: "38%", base: "38%", giro: 11 },
];

function Passaporte({ form, etapa, concluido }) {
  const [mrz1, mrz2] = linhasMrz(form);
  const interesses = form.interesses.slice(0, 4);
  const extras = form.interesses.length - interesses.length;
  const campo = (valor, vazio) => (valor.trim() ? { texto: valor.trim(), vazio: false } : { texto: vazio, vazio: true });
  const dados = [
    ["Nome", campo(form.nome, "Seu nome aqui")],
    ["CPF", campo(form.documento, "000.000.000-00")],
    ["E-mail", campo(form.email, "voce@email.com")],
    ["Telefone", campo(form.telefone, "(00) 00000-0000")],
  ];

  return (
    <div className="cad-passport-wrap" aria-hidden="true">
      <div className={`cad-passport${concluido ? " is-done" : ""}`}>
        <div className="cad-pp__head">
          <span>Passaporte de viagens</span>
          <span>C3T · BRA</span>
        </div>

        <div className="cad-pp__body">
          <div className={`cad-pp__photo${form.nome.trim() ? " is-filled" : ""}`}>
            <span key={iniciais(form.nome)}>{iniciais(form.nome) || "?"}</span>
          </div>
          <dl className="cad-pp__data">
            {dados.map(([rotulo, { texto, vazio }]) => (
              <div key={rotulo}>
                <dt>{rotulo}</dt>
                <dd className={vazio ? "is-empty" : undefined}>{texto}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="cad-pp__interests">
          {interesses.map((i) => (
            <span key={i}>{i}</span>
          ))}
          {extras > 0 && <span>+{extras}</span>}
          {form.interesses.length === 0 && <em>Destinos de interesse</em>}
        </div>

        <div className="cad-pp__mrz">
          <span>{mrz1}</span>
          <span>{mrz2}</span>
        </div>

        {CARIMBOS.map((c, i) => (
          <span
            key={c.rotulo}
            className={`cad-stamp cad-stamp--${c.forma}${i < etapa || concluido ? " is-on" : ""}`}
            style={{ right: c.direita, bottom: c.base, "--giro": `${c.giro}deg` }}
          >
            <b>{c.rotulo}</b>
            <small>{c.sub}</small>
          </span>
        ))}

        {concluido && <span className="cad-stamp-final">Bem-vindo a bordo</span>}
      </div>
    </div>
  );
}

const Aviao = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
    <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" />
  </svg>
);

/* ---------- Componentes ---------- */

function Entrada({
  id,
  rotulo,
  icone,
  opcional,
  erro,
  valido,
  dica,
  sufixo,
  multilinha,
  ...props
}) {
  const mensagemId = `msg-${id}`;
  const Controle = multilinha ? "textarea" : "input";
  return (
    <div
      className={`cad-field${erro ? " is-error" : ""}${valido ? " is-valid" : ""}${multilinha ? " is-multiline" : ""}`}
    >
      <div className="cad-field__top">
        <label htmlFor={id}>{rotulo}</label>
        {opcional && <span className="cad-field__tag">Opcional</span>}
      </div>
      <div className="cad-field__control">
        {icone && (
          <span className="cad-field__icon">
            <Icone nome={icone} />
          </span>
        )}
        <Controle
          id={id}
          aria-invalid={Boolean(erro)}
          aria-describedby={erro || dica ? mensagemId : undefined}
          {...props}
        />
        {sufixo}
        {!sufixo && (erro || valido) && (
          <span className="cad-field__status" aria-hidden="true">
            <Icone nome={erro ? "alert" : "check"} tamanho={18} />
          </span>
        )}
      </div>
      {(erro || dica) && (
        <p
          className="cad-field__msg"
          id={mensagemId}
          role={erro ? "alert" : undefined}
        >
          {erro || dica}
        </p>
      )}
    </div>
  );
}

function Cadastro() {
  const [form, setForm] = useState(FORM_INICIAL);
  const [tocados, setTocados] = useState({});
  const [errosServidor, setErrosServidor] = useState({});
  const [etapa, setEtapa] = useState(0);
  const [direcao, setDirecao] = useState("avancar");
  const [enviando, setEnviando] = useState(false);
  const [concluido, setConcluido] = useState(false);
  const [erroEnvio, setErroEnvio] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const navigate = useNavigate();
  const tituloRef = useRef(null);
  const focoPendente = useRef(null);
  const primeiraRenderizacao = useRef(true);
  const asideRef = useRef(null);

  const etapaAtual = ETAPAS[etapa];
  const ultimaEtapa = etapa === ETAPAS.length - 1;
  const errosBrutos = useMemo(() => validar(form), [form]);
  const forca = forcaSenha(form.senha);
  const sugestao = sugestaoEmail(form.email);
  const semPreferencias = !form.interesses.length && !form.preferencias.trim();

  const erroDe = (campo) =>
    errosServidor[campo] || (tocados[campo] ? errosBrutos[campo] : undefined);

  const validoDe = (campo) => {
    if (errosServidor[campo] || errosBrutos[campo]) return false;
    if (!String(form[campo] ?? "").trim()) return false;
    return Boolean(tocados[campo]) || campo === "confirmarSenha";
  };

  // Foco ao trocar de etapa: primeiro campo, ou o título quando não há campo.
  useEffect(() => {
    if (primeiraRenderizacao.current) {
      primeiraRenderizacao.current = false;
      return;
    }
    const alvo = focoPendente.current || etapaAtual.foco;
    focoPendente.current = null;
    const quadro = requestAnimationFrame(() => {
      const el = alvo ? document.getElementById(alvo) : tituloRef.current;
      (el || tituloRef.current)?.focus({ preventScroll: false });
    });
    return () => cancelAnimationFrame(quadro);
  }, [etapa, etapaAtual.foco]);

  const alterarCampo = (campo, mascara) => (event) => {
    const valor = mascara ? mascara(event.target.value) : event.target.value;
    setForm((atual) => ({ ...atual, [campo]: valor }));
    setErrosServidor((atual) =>
      atual[campo] ? { ...atual, [campo]: undefined } : atual,
    );
    setErroEnvio("");
  };

  const marcarTocado = (campo) => () =>
    setTocados((atual) => (atual[campo] ? atual : { ...atual, [campo]: true }));

  const alternarInteresse = (item) =>
    setForm((atual) => ({
      ...atual,
      interesses: atual.interesses.includes(item)
        ? atual.interesses.filter((i) => i !== item)
        : [...atual.interesses, item],
    }));

  const irPara = (indice) => {
    if (indice >= etapa || enviando) return;
    setDirecao("voltar");
    setErroEnvio("");
    setEtapa(indice);
  };

  const avancar = () => {
    const campos = etapaAtual.campos;
    setTocados((atual) => {
      const novo = { ...atual };
      campos.forEach((c) => (novo[c] = true));
      return novo;
    });
    const primeiroComErro = campos.find((c) => errosBrutos[c]);
    if (primeiroComErro) {
      document.getElementById(primeiroComErro)?.focus();
      return;
    }
    setDirecao("avancar");
    setErroEnvio("");
    setEtapa((atual) => atual + 1);
  };

  const enviar = async (event) => {
    event.preventDefault();
    if (enviando) return;
    setErroEnvio("");

    if (!ultimaEtapa) {
      avancar();
      return;
    }

    const etapaComErro = ETAPAS.findIndex((e) =>
      e.campos.some((c) => errosBrutos[c]),
    );
    if (etapaComErro !== -1) {
      const todos = {};
      ETAPAS.forEach((e) => e.campos.forEach((c) => (todos[c] = true)));
      setTocados(todos);
      if (etapaComErro !== etapa) {
        const campoErro = ETAPAS[etapaComErro].campos.find(
          (c) => errosBrutos[c],
        );
        focoPendente.current = campoErro;
        setDirecao("voltar");
        setEtapa(etapaComErro);
      } else {
        const campoErro = etapaAtual.campos.find((c) => errosBrutos[c]);
        document.getElementById(campoErro)?.focus();
      }
      return;
    }

    setEnviando(true);
    try {
      await cadastrarCliente({
        nome: form.nome.trim(),
        email: form.email.trim(),
        senha: form.senha,
        telefone: form.telefone.trim() || null,
        documento: apenasDigitos(form.documento) || null,
        preferencias: montarPreferencias(form) || null,
      });

      setConcluido(true);

      // Autentica automaticamente e leva o cliente direto para a área dele.
      const [resultado] = await Promise.allSettled([
        login(form.email.trim(), form.senha),
        pausa(2300),
      ]);
      if (resultado.status === "fulfilled") {
        iniciarSessao(resultado.value);
        navigate("/area", { state: { boasVindas: true }, replace: true });
      } else {
        navigate("/login", {
          state: { cadastroConcluido: true },
          replace: true,
        });
      }
    } catch (erro) {
      setEnviando(false);
      if (erro.campo) {
        const indice = ETAPAS.findIndex((e) => e.campos.includes(erro.campo));
        setErrosServidor({ [erro.campo]: erro.message });
        setTocados((atual) => ({ ...atual, [erro.campo]: true }));
        if (indice !== -1 && indice !== etapa) {
          focoPendente.current = erro.campo;
          setDirecao("voltar");
          setEtapa(indice);
        }
      } else {
        setErroEnvio(
          erro.message || "Não foi possível criar sua conta. Tente novamente.",
        );
      }
    }
  };

  /* ---------- Conteúdo das etapas ---------- */

  const conteudoEtapa = () => {
    if (etapa === 0) {
      return (
        <>
          <Entrada
            id="nome"
            rotulo="Nome completo"
            icone="user"
            erro={erroDe("nome")}
            valido={validoDe("nome")}
            type="text"
            autoComplete="name"
            maxLength={150}
            placeholder="Como está no seu documento"
            value={form.nome}
            onChange={alterarCampo("nome")}
            onBlur={marcarTocado("nome")}
          />
          <Entrada
            id="documento"
            rotulo="CPF"
            icone="id"
            opcional
            erro={erroDe("documento")}
            valido={validoDe("documento")}
            dica="Se preferir, você informa depois."
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={14}
            placeholder="000.000.000-00"
            value={form.documento}
            onChange={alterarCampo("documento", mascaraCpf)}
            onBlur={marcarTocado("documento")}
          />
        </>
      );
    }

    if (etapa === 1) {
      return (
        <>
          <div>
            <Entrada
              id="email"
              rotulo="E-mail"
              icone="mail"
              erro={erroDe("email")}
              valido={validoDe("email")}
              type="email"
              autoComplete="email"
              maxLength={150}
              placeholder="voce@email.com"
              value={form.email}
              onChange={alterarCampo("email")}
              onBlur={marcarTocado("email")}
            />
            {sugestao && (
              <button
                type="button"
                className="cad-sugestao"
                onClick={() => {
                  setForm((atual) => ({ ...atual, email: sugestao }));
                  document.getElementById("email")?.focus();
                }}
              >
                Você quis dizer <strong>{sugestao}</strong>?
              </button>
            )}
          </div>
          <Entrada
            id="telefone"
            rotulo="Telefone / WhatsApp"
            icone="phone"
            opcional
            erro={erroDe("telefone")}
            valido={validoDe("telefone")}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={15}
            placeholder="(11) 90000-0000"
            value={form.telefone}
            onChange={alterarCampo("telefone", mascaraTelefone)}
            onBlur={marcarTocado("telefone")}
          />
        </>
      );
    }

    if (etapa === 2) {
      return (
        <>
          <div
            className="cad-chips"
            role="group"
            aria-label="Preferências de viagem"
          >
            {INTERESSES.map((item) => {
              const ativo = form.interesses.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  className={`cad-chip${ativo ? " is-active" : ""}`}
                  aria-pressed={ativo}
                  onClick={() => alternarInteresse(item)}
                >
                  {ativo && <Icone nome="check" tamanho={14} />}
                  {item}
                </button>
              );
            })}
          </div>
          <Entrada
            id="preferencias"
            rotulo="Algo mais que devemos saber?"
            opcional
            multilinha
            erro={erroDe("preferencias")}
            dica="Ex.: viajo com um pet, prefiro voos pela manhã."
            rows={3}
            maxLength={300}
            placeholder="Escreva com suas palavras"
            value={form.preferencias}
            onChange={alterarCampo("preferencias")}
            onBlur={marcarTocado("preferencias")}
          />
        </>
      );
    }

    return (
      <>
        <div className="cad-resumo">
          <span className="cad-resumo__avatar" aria-hidden="true">
            {iniciais(form.nome)}
          </span>
          <div className="cad-resumo__texto">
            <strong>{form.nome.trim()}</strong>
            <span>{form.email.trim()}</span>
          </div>
          <button
            type="button"
            className="cad-resumo__editar"
            onClick={() => irPara(0)}
            disabled={enviando}
          >
            Revisar
          </button>
        </div>

        <div>
          <Entrada
            id="senha"
            rotulo="Senha"
            icone="lock"
            erro={erroDe("senha")}
            valido={validoDe("senha")}
            type={verSenha ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Mínimo de 6 caracteres"
            value={form.senha}
            onChange={alterarCampo("senha")}
            onBlur={marcarTocado("senha")}
            sufixo={
              <button
                type="button"
                className="cad-field__toggle"
                onClick={() => setVerSenha((v) => !v)}
                aria-label={verSenha ? "Ocultar senha" : "Mostrar senha"}
                aria-pressed={verSenha}
              >
                <Icone nome={verSenha ? "eyeoff" : "eye"} />
              </button>
            }
          />
          <div
            className={`cad-forca cad-forca--${forca.nivel}`}
            aria-live="polite"
          >
            <div className="cad-forca__barras" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </div>
            <span className="cad-forca__rotulo">
              {forca.rotulo || "Use letras, números e símbolos para fortalecer."}
            </span>
          </div>
        </div>

        <Entrada
          id="confirmarSenha"
          rotulo="Confirmar senha"
          icone="lock"
          erro={erroDe("confirmarSenha")}
          valido={validoDe("confirmarSenha")}
          type={verSenha ? "text" : "password"}
          autoComplete="new-password"
          placeholder="Repita a senha"
          value={form.confirmarSenha}
          onChange={alterarCampo("confirmarSenha")}
          onBlur={marcarTocado("confirmarSenha")}
        />
      </>
    );
  };

  // Inclinação 3D do passaporte conforme o mouse (sem re-render; desligada com movimento reduzido).
  const inclinar = (event) => {
    const el = asideRef.current;
    if (!el || event.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const caixa = el.getBoundingClientRect();
    el.style.setProperty("--mx", ((event.clientX - caixa.left) / caixa.width - 0.5).toFixed(3));
    el.style.setProperty("--my", ((event.clientY - caixa.top) / caixa.height - 0.5).toFixed(3));
  };

  const rotuloBotao = () => {
    if (ultimaEtapa) return enviando ? "Criando sua conta…" : "Criar minha conta";
    if (etapaAtual.opcional && semPreferencias) return "Pular por enquanto";
    return "Continuar";
  };

  /* ---------- Render ---------- */

  const total = ETAPAS.length;

  return (
    <main className="cad">
      {/* Painel lateral: passaporte ao vivo + rota das etapas */}
      <aside
        className="cad__aside"
        ref={asideRef}
        onPointerMove={inclinar}
        aria-label="Seu passaporte C3T"
      >
        <div className="cad__glow" aria-hidden="true" />
        <div className="cad__aside-inner">
          <Link to="/" className="cad__brand">
            <img src={logoC3T} alt="" width="40" height="44" className="brand-logo" />
            C3T <span>Viagens</span>
          </Link>

          <div className="cad__pitch">
            <h2>
              Sua próxima viagem
              <br />
              começa <em>por aqui.</em>
            </h2>
            <p>
              Reservas, preferências e histórico organizados em um só lugar.
              São {total} passos rápidos e cada um rende um carimbo.
            </p>
          </div>

          <Passaporte form={form} etapa={etapa} concluido={concluido} />

          {/* Rota das etapas: o avião acompanha a etapa atual */}
          <ol
            className="cad-route"
            aria-label="Etapas do cadastro"
            style={{ "--n": total, "--i": concluido ? total - 1 : etapa }}
          >
            <span className="cad-route__track" aria-hidden="true" />
            <span className="cad-route__done" aria-hidden="true" />
            <span className="cad-route__plane" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22">
                <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" />
              </svg>
            </span>
            {ETAPAS.map((item, i) => {
              const estado =
                i < etapa || concluido ? "concluida" : i === etapa ? "atual" : "pendente";
              const interno = (
                <>
                  <span className="cad-route__node" aria-hidden="true">
                    {estado === "concluida" ? <Icone nome="check" tamanho={14} /> : i + 1}
                  </span>
                  <span className="cad-route__label">
                    <strong>{item.rotulo}</strong>
                    <small>{item.resumo}</small>
                  </span>
                </>
              );
              return (
                <li
                  key={item.rotulo}
                  className={`cad-route__step cad-route__step--${estado}`}
                  aria-current={estado === "atual" ? "step" : undefined}
                >
                  {estado === "concluida" && !concluido ? (
                    <button
                      type="button"
                      onClick={() => irPara(i)}
                      aria-label={`Voltar para a etapa ${i + 1}: ${item.rotulo}`}
                    >
                      {interno}
                    </button>
                  ) : (
                    <div>{interno}</div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </aside>

      {/* Área principal */}
      <section className="cad__main">
        <div className="cad-blob cad-blob--a" aria-hidden="true" />
        <div className="cad-blob cad-blob--b" aria-hidden="true" />

        <div className="cad__content">
          <Link to="/" className="cad__home">
            <span className="cad__home-dot" aria-hidden="true" />
            Voltar para a home
          </Link>

          <div className="cad-card">
            <span className="cad-card__bar" aria-hidden="true" />

            <div className="cad-card__strip" aria-hidden="true">
              <span>Emissão de passaporte</span>
              <span>
                {concluido ? "Concluído" : `Etapa ${etapa + 1} de ${total}`}
              </span>
            </div>
            <div className="cad__progress" aria-hidden="true">
              {ETAPAS.map((item, i) => (
                <span key={item.rotulo} className={i <= etapa || concluido ? "is-on" : ""} />
              ))}
            </div>

            {concluido ? (
              <div className="cad-sucesso" role="status">
                <span className="cad-sucesso__selo">
                  <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
                    <circle cx="24" cy="24" r="22" />
                    <path d="M14 25l7 7 13-15" />
                  </svg>
                </span>
                <h1>Tudo certo, {form.nome.trim().split(/\s+/)[0]}!</h1>
                <p>
                  Seu passaporte foi emitido e sua conta está criada. Estamos
                  preparando a sua área, só um instante.
                </p>
                <span className="cad-sucesso__barra" aria-hidden="true" />
              </div>
            ) : (
              <>
                <p className="cad__sr" role="status" aria-live="polite">
                  Etapa {etapa + 1} de {total}: {etapaAtual.titulo}
                </p>

                <form className="cad__form" onSubmit={enviar} noValidate>
                  <div className={`cad__panel cad__panel--${direcao}`} key={etapa}>
                    <header className="cad__head">
                      <span className="cad__eyebrow">
                        {etapaAtual.rotulo}
                        {etapaAtual.opcional && " · Opcional"}
                      </span>
                      <h1 ref={tituloRef} tabIndex={-1}>
                        {etapaAtual.titulo}
                      </h1>
                      <p>{etapaAtual.descricao}</p>
                    </header>

                    <div className="cad__fields">{conteudoEtapa()}</div>
                  </div>

                  {erroEnvio && (
                    <div className="cad__alert" role="alert">
                      <Icone nome="alert" tamanho={18} />
                      <span>{erroEnvio}</span>
                    </div>
                  )}

                  <div className="cad__actions">
                    {etapa > 0 && (
                      <button
                        type="button"
                        className="cad__back-btn"
                        onClick={() => irPara(etapa - 1)}
                        disabled={enviando}
                        aria-label="Voltar para a etapa anterior"
                      >
                        Voltar
                      </button>
                    )}
                    <button
                      type="submit"
                      className={`cad-submit${enviando ? " is-loading" : ""}`}
                      disabled={enviando}
                    >
                      <span className="cad-submit__label">{rotuloBotao()}</span>
                      <span className="cad-submit__badge" aria-hidden="true">
                        <span className="cad-submit__plane">
                          <Aviao />
                          <Aviao />
                        </span>
                      </span>
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>

          {!concluido && (
            <p className="cad__switch">
              Já tem uma conta? <Link to="/login">Entrar</Link>
            </p>
          )}
        </div>
      </section>
    </main>
  );
}

export default Cadastro;