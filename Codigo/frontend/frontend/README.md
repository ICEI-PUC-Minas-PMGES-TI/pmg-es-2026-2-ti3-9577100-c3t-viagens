# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.

## Limitações conhecidas de segurança

Estas limitações vêm do backend e valem para todas as telas, inclusive as de alertas de preço, receitas, lembretes de check-in, cotação e financeiro:

- Todas as rotas `/api/**` do backend são abertas (`permitAll`) e o token de login não é validado. As rotas protegidas do frontend (`RotaProtegida` e `RotaAdminProtegida`) só controlam o que a tela mostra: quem chama a API diretamente acessa os dados sem login.
- O `clienteId` usado nos alertas de preço, nas solicitações e nas viagens vem do `localStorage` do navegador. Enquanto a API for aberta, é possível listar ou cancelar os alertas de outro cliente trocando esse número. A correção é o backend obter o cliente a partir de um token validado (UC16).
- Não publique o sistema com dados reais antes de implementar a autenticação com perfis (UC16).
