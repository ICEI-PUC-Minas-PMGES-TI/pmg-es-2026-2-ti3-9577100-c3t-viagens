# C3T Viagens — Plataforma Integrada de Gestão e Reservas de Viagens

## 1. Identificação do trabalho

**Título:** C3T Viagens — Plataforma Integrada de Gestão e Reservas de Viagens

## 2. Integrantes da equipe

### Alunos
- Cauã Thomarco Thomaz Teixeira
- Gabriel dos Santos Silva Coelho
- João Pedro de Oliveira Santos
- Júlia Fonseca Lasmar
- Sofia Figueiredo de Oliveira

### Professores responsáveis
- Ian Guelman
- Rafael Henriques Nogueira Diniz

## 3. Descrição geral do projeto

O projeto **C3T Viagens** tem como objetivo digitalizar e modernizar a operação da agência C3T, substituindo processos manuais — realizados principalmente por meio do WhatsApp — por uma plataforma integrada de gestão.

A solução reúne funcionalidades para apoiar o controle de clientes, atendimentos, orçamentos, vendas, fornecedores, produtos, comissões, financeiro e faturamento. Com a centralização dessas atividades, o sistema busca proporcionar mais organização, padronização, rastreabilidade das informações e eficiência para a equipe.

Além da gestão interna, a plataforma busca melhorar a experiência do cliente final, permitindo que ele pesquise, compare e reserve serviços de viagem de forma autônoma. Dessa maneira, o projeto integra a jornada de trabalho da agência, desde o gerenciamento das operações até a contratação dos serviços, contribuindo para posicionar a C3T como uma agência moderna, confiável e preparada para crescer.

## 4. Tecnologias utilizadas

O sistema está organizado em dois módulos principais e utiliza PostgreSQL para persistência dos dados.

- **Backend:** Java 17, Spring Boot e API REST.
- **Frontend:** React, JavaScript (JSX) e Vite.
- **Banco de dados:** PostgreSQL.
- **Gerenciamento do backend:** Maven Wrapper.
- **Gerenciamento do frontend:** npm.

## 5. Instruções de instalação e utilização

### 5.1. Pré-requisitos

Antes de iniciar, instale e configure:

- **Java JDK 17** ou superior;
- **Node.js 20.19+ ou 22.12+**, com npm;
- **PostgreSQL**, instalado e em execução;
- Um cliente para administrar o PostgreSQL, como pgAdmin (opcional).

### 5.2. Obter o projeto

Clone o repositório e entre na pasta principal:

```bash
git clone <URL_DO_REPOSITORIO>
cd pmg-es-2026-2-ti3-9577100-c3t-viagens-main
```

Se o projeto já estiver baixado, abra um terminal na pasta raiz do repositório — a pasta que contém `Codigo` e o arquivo `run.bat`.

### 5.3. Configurar o banco de dados

Inicie o PostgreSQL e crie um banco de dados vazio com o nome `c3tviagens`:

```sql
CREATE DATABASE c3tviagens;
```

As tabelas são criadas/atualizadas automaticamente pelo Hibernate na inicialização do backend, conforme a configuração `spring.jpa.hibernate.ddl-auto` (padrão: `update`).

### 5.4. Configurar as variáveis de ambiente

O projeto disponibiliza arquivos `.env.example` com os parâmetros necessários. Faça uma cópia de cada arquivo para `.env`, mantendo-o na mesma pasta do arquivo de exemplo. Preencha os valores de acordo com o seu ambiente.

**Backend** — `Codigo/backend/backend/.env`

Copie `Codigo/backend/backend/.env.example` para `Codigo/backend/backend/.env` e configure, no mínimo, as credenciais do PostgreSQL:

```properties
DB_URL=jdbc:postgresql://localhost:5432/c3tviagens
DB_USERNAME=postgres
DB_PASSWORD=sua_senha
```

O arquivo de exemplo também contém as variáveis opcionais de configuração do administrador inicial, CORS e porta do servidor. Por padrão, o administrador inicial utiliza:

```text
E-mail: admin@c3t.com
Senha: admin123!
```

Altere essas credenciais antes de utilizar o sistema em um ambiente compartilhado ou de produção.

**Frontend** — `Codigo/frontend/frontend/.env`

Copie `Codigo/frontend/frontend/.env.example` para `Codigo/frontend/frontend/.env`. Para execução local, o conteúdo padrão é:

```properties
VITE_API_URL=http://localhost:8080
```

> **Importante:** os arquivos `.env` contêm configurações locais e não devem ser enviados ao Git. Utilize os arquivos `.env.example` como modelo e nunca compartilhe senhas reais.

### 5.5. Executar a aplicação

Há duas maneiras de iniciar o sistema.

#### Opção A — Inicialização automática no Windows

Na raiz do repositório, execute:

```bat
run.bat
```

O script abre duas janelas de terminal: uma para o backend e outra para o frontend. Na primeira execução, o frontend instala as dependências com `npm install` antes de iniciar o Vite.

Para encerrar os serviços, pressione `Ctrl + C` nas respectivas janelas.

#### Opção B — Inicialização manual

Abra dois terminais na raiz do repositório.

**Terminal 1 — Backend**

No Windows:

```bat
cd Codigo\backend\backend
mvnw.cmd spring-boot:run
```

No Linux ou macOS:

```bash
cd Codigo/backend/backend
chmod +x mvnw
./mvnw spring-boot:run
```

O backend será iniciado, por padrão, na porta `8080`.

**Terminal 2 — Frontend**

```bash
cd Codigo/frontend/frontend
npm install
npm run dev
```

O Vite exibirá no terminal o endereço local para acessar a aplicação. Por padrão, o endereço é `http://localhost:5173`.

### 5.6. Acessar o sistema

Com os dois módulos em execução, utilize:

- **Aplicação (frontend):** http://localhost:5173
- **API (backend):** http://localhost:8080

O frontend depende do backend e do banco PostgreSQL para executar as operações que utilizam dados da aplicação.

## 6. Solução de problemas

- **Backend não inicia:** confirme se o PostgreSQL está em execução, se o banco `c3tviagens` foi criado e se `DB_URL`, `DB_USERNAME` e `DB_PASSWORD` estão corretos no arquivo `.env` do backend.
- **Frontend não encontra a API:** confira se o backend está ativo na porta `8080` e se `VITE_API_URL` aponta para o endereço correto. Após alterar essa variável, reinicie o servidor de desenvolvimento.
- **Comando `npm` não é reconhecido:** verifique se o Node.js foi instalado corretamente e se está disponível no `PATH` do sistema.
- **Comando `mvnw` não executa no Linux/macOS:** conceda permissão com `chmod +x mvnw` e tente novamente.
- **Porta já está em uso:** encerre o processo que está utilizando a porta ou ajuste a configuração correspondente.

---

**C3T Viagens** — Projeto acadêmico desenvolvido para digitalizar e modernizar os processos de gestão e contratação de serviços de viagem da C3T.
