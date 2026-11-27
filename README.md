# Sistema de Gestão de Impressão 3D

Aplicação web full-stack para gerenciamento de serviços de impressão 3D, permitindo acompanhar métricas no dashboard, calcular orçamentos, controlar estoque de filamentos (com alertas de estoque mínimo), gerenciar pedidos, cadastrar clientes e ajustar parâmetros de custo.

## Funcionalidades

- **Dashboard**: visão geral de faturamento (recebido, pendente e orçamentos), consumo de filamentos e alertas de estoque mínimo.
- **Pedidos e Orçamentos**: criação, edição, detalhamento, controle de status de produção e pagamento, suporte a múltiplas peças e itens extras, com baixa/devolução automática de estoque.
- **Calculadora de Orçamento**: cálculo parametrizado de custos e preço de venda com base em material, peso e tempo de impressão.
- **Estoque de Filamentos**: cadastro, edição, exclusão, detalhamento e monitoramento de estoque mínimo com filtros e alertas de reposição.
- **Clientes**: cadastro, edição, visualização de detalhes e busca.
- **Configurações**: parametrização de custos utilizados nos cálculos de orçamento.

## Stack Tecnológica

- **Frontend** (`frontend/`): React 19, Vite 8, Tailwind CSS 4, React Router, Recharts, Axios (`oxlint` para lint).
- **Backend** (`backend/`): Node.js 20, Express 5, Mongoose 9 (MongoDB), CORS, dotenv.
- **Containerização**: Docker e Docker Compose com containers separados para backend (porta `5000`) e frontend (porta `5173`).

## Estrutura do Projeto

```text
.
├── backend/
│   ├── config/             # Conexão com o MongoDB
│   ├── controllers/        # Regras de negócio da API
│   ├── models/             # Schemas Mongoose
│   ├── routes/             # Rotas Express (/api/*)
│   ├── utils/              # Utilitários (ex.: avaliação de estoque)
│   ├── Dockerfile          # Imagem Docker do backend (porta 5000)
│   ├── .dockerignore
│   ├── package.json
│   └── server.js           # Ponto de entrada da API
├── frontend/
│   ├── src/
│   │   ├── components/     # Componentes reutilizáveis e modais
│   │   ├── context/        # Contexto de alertas de estoque
│   │   ├── layout/         # Layout principal com sidebar
│   │   ├── pages/          # Páginas (dashboard, pedidos, filamentos, clientes, etc.)
│   │   └── services/       # Cliente Axios (aponta para porta 5000 da API)
│   ├── tests/              # Testes automatizados (node --test)
│   ├── Dockerfile          # Imagem Docker do frontend (porta 5173)
│   ├── .dockerignore
│   ├── package.json
│   └── vite.config.js
├── docker-compose.yml      # Orquestração dos containers backend e frontend
└── .gitignore
```

## Configuração de Variáveis de Ambiente (`.env`)

O backend utiliza variáveis de ambiente carregadas a partir de `backend/.env` (arquivo ignorado pelo Git no `.gitignore` para não expor credenciais).

Crie o arquivo `backend/.env` usando o exemplo abaixo:

```env
# String de conexão do MongoDB (Atlas ou instância local)
MONGODB_URI=mongodb+srv://<usuario>:<senha>@<cluster>.mongodb.net/<nome_do_banco>?retryWrites=true&w=majority

# Porta em que o servidor Express irá escutar (padrão: 5000)
PORT=5000
```

> **Importante:** no `docker-compose.yml`, o serviço `backend` lê `./backend/.env` e define `PORT=5000` e `NODE_ENV=production`. Certifique-se de preencher uma `MONGODB_URI` válida e acessível a partir do container antes de subir os serviços.

## Como Rodar com Docker

### Pré-requisitos

- [Docker](https://docs.docker.com/get-docker/) e Docker Compose (`docker compose`) instalados.
- Arquivo `backend/.env` criado e configurado conforme o exemplo acima.

### Subindo os containers

1. Na raiz do projeto, execute o build e inicie os containers em segundo plano:

```bash
docker compose up -d --build
```

2. Verifique se os dois serviços (`backend` e `frontend`) estão em execução:

```bash
docker compose ps
```

3. Acesse a aplicação no navegador:
   - **Frontend**: [http://localhost:5173](http://localhost:5173)
   - **Backend (API)**: [http://localhost:5000](http://localhost:5000)

> O frontend se comunica com o backend usando o mesmo hostname do navegador na porta `5000` (`http://<host>:5000/api`), conforme configurado em `frontend/src/services/api.js`.

### Comandos úteis do Docker Compose

- **Ver logs em tempo real:**
  ```bash
  docker compose logs -f
  ```
- **Ver logs de apenas um serviço:**
  ```bash
  docker compose logs -f backend
  docker compose logs -f frontend
  ```
- **Parar e remover os containers:**
  ```bash
  docker compose down
  ```
- **Reconstruir e reiniciar após alterações no código:**
  ```bash
  docker compose up -d --build
  ```

## Como Rodar Localmente (sem Docker)

Caso prefira executar diretamente com Node.js (v20+):

1. **Backend** (porta `5000`):
   ```bash
   cd backend
   npm install
   npm run dev
   ```

2. **Frontend** (porta `5173`, em outro terminal):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

### Testes e Verificações (Frontend)

```bash
cd frontend
node --test tests/*.test.mjs
npm run lint
npm run build
```
