# 🛍️ ModaStore — Sistema de Gestão de Varejo

Sistema web de demonstração para loja de roupas, desenvolvido com **React + Vite + Tailwind CSS**.  
Todos os dados são persistidos via **LocalStorage** — sem necessidade de banco de dados ou backend.

## 🚀 Como Rodar

```bash
# Instalar dependências
npm install

# Iniciar servidor de desenvolvimento
npm run dev
```

Acesse: **http://localhost:5173**

## 🔐 Credenciais de Acesso

| Tipo         | Email            | Senha   |
|:-------------|:-----------------|:--------|
| **Admin**    | admin@loja.com   | 123456  |
| Funcionária  | ana@loja.com     | 123456  |
| Funcionário  | carlos@loja.com  | 123456  |
| Funcionária  | juliana@loja.com | 123456  |

> O funcionário **Roberto** está com status *Inativo* e não consegue fazer login.

## 📁 Estrutura do Projeto

```
src/
├── App.jsx                         # Rotas e configuração principal
├── main.jsx                        # Entry point
├── index.css                       # Estilos globais + Tailwind
├── context/
│   ├── AuthContext.jsx             # Autenticação (login/logout/sessão)
│   └── ThemeContext.jsx            # Modo claro/escuro
├── data/
│   └── initialData.js             # Dados mockados iniciais
├── utils/
│   ├── storage.js                  # Helpers de LocalStorage
│   └── helpers.js                  # Formatação, filtros, som
├── components/
│   ├── Layout/
│   │   ├── AdminLayout.jsx         # Layout do painel admin
│   │   ├── EmployeeLayout.jsx      # Layout do painel funcionário
│   │   └── Sidebar.jsx             # Sidebar responsiva
│   └── UI/
│       ├── Alert.jsx               # Sistema de alertas toast
│       ├── DateFilter.jsx          # Filtros de data
│       ├── Loading.jsx             # Loading spinners
│       └── Modal.jsx               # Modal reutilizável
└── pages/
    ├── LoginPage.jsx               # Tela de login
    ├── Admin/
    │   ├── Dashboard.jsx           # Dashboard administrativo
    │   ├── Employees.jsx           # CRUD de funcionários
    │   ├── Products.jsx            # CRUD de produtos
    │   └── Reports.jsx             # Relatórios detalhados
    ├── Employee/
    │   └── EmployeeDashboard.jsx   # Dashboard do funcionário
    └── Sales/
        └── SalesPage.jsx           # Vendas (usado por admin e funcionário)
```

## ✨ Funcionalidades

### 🔑 Login
- Autenticação via LocalStorage
- Redirecionamento automático por tipo de usuário
- Bloqueio de login para funcionários inativos
- Botões de preenchimento rápido (demo)

### 👨‍💼 Painel Admin
- **Dashboard**: Faturamento, total de vendas, melhor vendedor, alertas de estoque, ranking
- **Funcionários**: CRUD completo com busca, status ativo/inativo, meta mensal
- **Produtos**: CRUD com categorias, alertas de estoque baixo, busca e filtro
- **Vendas**: Cadastro com carrinho, resumo, edição e cancelamento com devolução de estoque
- **Relatórios**: Filtros por período, relatório por funcionário, histórico de vendas

### 👤 Painel Funcionário
- **Dashboard**: Vendas pessoais, progresso de meta mensal
- **Vendas**: Cadastrar, listar, editar e cancelar vendas próprias

### 🎨 Design
- Modo escuro/claro
- Glassmorphism e gradientes
- Animações e micro-interações
- Layout responsivo (mobile + desktop)
- Alertas toast de sucesso/erro
- Som de confirmação ao cadastrar venda

## 🛠️ Tecnologias

- **React 19** — UI framework
- **Vite** — Build tool
- **Tailwind CSS v4** — Estilização
- **React Router v7** — Navegação SPA
- **Lucide React** — Ícones
- **LocalStorage** — Persistência de dados
