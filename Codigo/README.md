# Nome do Projeto

Este repositório contém todo o código-fonte do projeto, organizado em dois módulos principais: o backend (Java Spring Boot) e o frontend (React com JSX).

## Estrutura de Diretórios

```
.
├── backend/                     # Aplicação Java Spring Boot (API REST)
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/
│   │   │   │   └── com/empresa/projeto/
│   │   │   │       ├── config/          # Configurações (segurança, CORS, beans, etc.)
│   │   │   │       ├── controller/      # Controllers REST (endpoints da API)
│   │   │   │       ├── dto/             # Data Transfer Objects
│   │   │   │       ├── model/           # Entidades JPA / modelos de domínio
│   │   │   │       ├── repository/      # Interfaces Spring Data JPA
│   │   │   │       ├── service/         # Regras de negócio
│   │   │   │       ├── exception/       # Tratamento de exceções customizadas
│   │   │   │       └── ProjetoApplication.java
│   │   │   └── resources/
│   │   │       ├── application.properties      # Configurações da aplicação
│   │   │       ├── static/
│   │   │       └── templates/
│   │   └── test/
│   │       └── java/                    # Testes unitários e de integração
│   └── pom.xml                          # Gerenciamento de dependências Maven
│
├── frontend/                    # Aplicação React (JSX)
│   ├── public/                  # Arquivos estáticos (index.html, favicon, etc.)
│   ├── src/
│   │   ├── assets/              # Imagens, ícones, fontes
│   │   ├── components/          # Componentes reutilizáveis
│   │   ├── pages/               # Páginas/telas da aplicação
│   │   ├── hooks/                # Custom hooks
│   │   ├── services/             # Chamadas à API (axios/fetch)
│   │   ├── context/               # Context API / gerenciamento de estado global
│   │   ├── routes/                # Definição de rotas
│   │   ├── styles/                # Estilos globais
│   │   ├── App.jsx
│   │   └── index.jsx
│   ├── package.json
│   └── vite.config.js / webpack.config.js
│
├── docs/                         # Documentação adicional do projeto (se houver)
├── docker-compose.yml            # (opcional) orquestração dos serviços
└── README.md                     # Este arquivo
```

## Descrição dos Módulos

### Backend (`/backend`)
API REST desenvolvida em **Java Spring Boot**, seguindo a arquitetura em camadas:
- **controller**: recebe as requisições HTTP e delega para a camada de serviço.
- **service**: contém a lógica de negócio da aplicação.
- **repository**: acesso a dados via Spring Data JPA.
- **model**: entidades persistidas no banco de dados.
- **dto**: objetos usados para troca de dados entre camadas/API, evitando expor as entidades diretamente.
- **config**: configurações gerais (segurança, CORS, beans do Spring, etc.).

### Frontend (`/frontend`)
Aplicação **React** utilizando componentes em **JSX**:
- **components**: componentes visuais reutilizáveis (botões, inputs, cards, etc.).
- **pages**: telas completas da aplicação, geralmente compostas por vários componentes.
- **services**: centraliza as chamadas HTTP para a API do backend.
- **hooks**: lógica reutilizável encapsulada em hooks customizados.
- **context**: gerenciamento de estado compartilhado entre componentes.
- **routes**: configuração das rotas da aplicação (ex: React Router).

## Como Executar

### Backend
```bash
cd backend
./mvnw spring-boot:run
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Observações
- Ajuste as URLs de comunicação entre frontend e backend no arquivo de configuração de serviços (`frontend/src/services`).
- Variáveis sensíveis (senhas, chaves de API) devem ser mantidas fora do controle de versão, usando arquivos `.env` ou `application-local.yml` ignorados pelo `.gitignore`.