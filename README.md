# C3Tviagens

O objetivo do projeto é **digitalizar e modernizar a operação da C3T**, substituindo processos manuais realizados principalmente via WhatsApp por uma plataforma integrada de gestão. O sistema permitirá controlar clientes, atendimentos, orçamentos, vendas, fornecedores, produtos, comissões, financeiro e faturamento, proporcionando maior organização, padronização, controle das informações e eficiência para a equipe.

Além disso, o projeto busca **melhorar a experiência do cliente final**, oferecendo uma plataforma moderna na qual ele poderá pesquisar, comparar e reservar serviços de viagem de forma autônoma. Dessa forma, a solução pretende integrar toda a jornada do gerenciamento interno à contratação dos serviços e fortalecendo a imagem da C3T como uma agência moderna, confiável e preparada para crescer.

## Alunos integrantes da equipe

* Cauã Thomarco Thomaz Teixeira
* Gabriel dos Santos Silva Coelho
* João Pedro de Oliveira Santos
* Júlia Fonseca Lasmar
* Sofia Figueiredo de Oliveira

## Professores responsáveis

* Ian Guelman
* Rafael Henriques Nogueira Diniz

## Instruções de utilização

O sistema é composto por dois módulos: o **backend** (Java + Spring Boot, API REST) e o **frontend** (React + Vite), com banco de dados **PostgreSQL**.

### Pré-requisitos

* **JDK 17** ou superior
* **Node.js 18+** (com npm)
* **PostgreSQL** instalado e em execução

### 1. Banco de dados

Crie um banco vazio no PostgreSQL:

```sql
CREATE DATABASE c3tviagens;
```

As tabelas são criadas automaticamente na primeira execução do backend (`spring.jpa.hibernate.ddl-auto=update`).

### 2. Variáveis de ambiente

Copie os arquivos de exemplo (`.env.example`) para `.env` na mesma pasta e preencha com os seus dados. Os arquivos `.env` **não** devem ser commitados.

Backend — `Codigo/backend/backend/.env`:

```properties
DB_URL=jdbc:postgresql://localhost:5432/c3tviagens
DB_USERNAME=postgres
DB_PASSWORD=sua_senha
```

Frontend — `Codigo/frontend/frontend/.env`:

```properties
VITE_API_URL=http://localhost:8080
```

### 3. Executando a aplicação

**Opção A — script automático (Windows):** na raiz do repositório, execute o `run.bat`. Ele sobe o backend e o frontend, cada um em sua própria janela de terminal.

```bash
run.bat
```

**Opção B — manualmente, em dois terminais:**

Backend:

```bash
cd Codigo/backend/backend
./mvnw spring-boot:run        # no Windows: mvnw.cmd spring-boot:run
```

Frontend:

```bash
cd Codigo/frontend/frontend
npm install
npm run dev
```

### 4. Acesso

* **Frontend:** http://localhost:5173
* **Backend (API):** http://localhost:8080

> Caso o backend não inicie, verifique se o PostgreSQL está em execução e se as credenciais do arquivo `.env` estão corretas.
