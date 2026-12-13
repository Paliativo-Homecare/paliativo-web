# Contexto do Projeto — Homecare Paliative Web

## Visão Geral

Sistema web administrativo para profissionais de saúde paliativa. Permite criar e gerenciar questionários, publicar posts/notícias e visualizar dados coletados por pacientes no aplicativo mobile. O **web admin popula dados** que o **mobile consome** — ambos compartilham o mesmo projeto Firebase.

---

## Stack Tecnológica

| Camada | Tecnologia |
|---|---|
| Framework | React 19 + TypeScript |
| UI | Material UI (MUI v6.4+) + Emotion |
| Roteamento | React Router v7 |
| Formulários | React Hook Form + Yup |
| Editor Rich Text | SunEditor React (posts), Lexical (parcial) |
| Gráficos | Chart.js 4 + react-chartjs-2 5 |
| Banco de dados | Firebase Firestore |
| Autenticação | Firebase Auth |
| Armazenamento | Firebase Storage |
| API backend | Axios → `http://localhost:4000/api` (ngrok em produção) |
| Criptografia | CryptoJS — AES-256-CBC com PBKDF2 |
| Build | react-scripts (CRA) |

---

## Estrutura de Diretórios

```
src/
├── pages/              # 11 páginas
├── components/         # MobilePreview.tsx (componente de preview do app)
├── services/           # Serviços de dados
├── context/            # AuthContext (usuário autenticado)
├── layouts/            # MainLayout (drawer + menu lateral)
├── types/              # Definições TypeScript
├── utils/              # crypto.ts (encriptação AES)
├── firebaseConfig.ts   # Inicialização do Firebase
├── App.tsx             # Rotas da aplicação
└── index.tsx           # Entry point React
```

---

## Páginas e Rotas

| Página | Rota | Descrição |
|---|---|---|
| Home | `/` | Página inicial (stub) |
| Login | `/login` | Autenticação email/senha — única rota pública |
| Register | `/register` | Cadastro de usuário (stub) |
| Profile | `/profile` | Perfil do usuário autenticado (stub) |
| **FormBuilder** | `/form-builder` | Criação de questionários e formulários |
| **FormBuilder** | `/form-builder/:id` | Edição de formulário existente |
| ViewForms | `/view-forms` | Listagem de todos os formulários |
| FormPosts | `/form-posts` | Criação de posts/notícias (SunEditor) |
| ManagePosts | `/manage-posts` | Edição e gerenciamento de posts |
| **ChartDashboard** | `/charts` | Dashboard de visualização de respostas |
| UserList | `/users` | Listagem de pacientes/usuários |
| UserDetail | `/user/:id` | Perfil e histórico de respostas de um usuário |

Todas as rotas exceto `/login` são protegidas por `PrivateRoute` (redireciona para login se não autenticado).

---

## Modelo de Dados — Firestore

### Coleção `forms`

Armazena os formulários criados pelo profissional de saúde.

Tipos definidos em `src/types/form.ts`.

```typescript
Form {
  id?: string;
  formType: "questionnaire" | "register" | "scale"; // "scale": app Profissional, ver src/pages/FormBuilder/scale.ts
  quizName?: string;
  isPaginated?: boolean;
  separatedByQuestion?: boolean;
  questionsPerPage?: number | null;
  fields?: Field[];
  formattedFields?: Field[];   // legado — preferir fields
  introPage?: IntroPage;       // fase 2a
  fontSize?: "small" | "medium" | "large" | "xlarge";  // fase 2e
  metrics?: Metric[];          // fase 3b
}

Field {
  id?: string;
  variableName: string;
  displayText: string;
  sensitive: boolean;
  type: FieldType | "";        // "text"|"number"|"select"|"date"|"slider"|"list"|"checkbox"|"card-select"|"section"
  label: string;
  description: string;
  options?: FieldOption[];     // era string[] — agora objeto (retrocompatível)
  min?: number | null;
  max?: number | null;
  icon?: string;               // fase 2c
  chartType?: "bar" | "line" | "polar";   // fase 3c
  colorMap?: Record<string, string>;      // fase 3c
  readable?: boolean;                     // fase 2f
  conditions?: FieldCondition[];          // futuro
  branchMap?: Record<string, string>;     // fase 3a — label → variableName | "__end__" | "__next__"
}

FieldOption {
  label: string;
  icon?: string;       // fase 2c
  image?: string;      // fase 2d (card-select)
  value?: number;      // fase 4b (mapeamento numérico)
  nextField?: string;  // fase 3a (branching)
}
```

> **Retrocompatibilidade em três camadas:**
> 1. Firestore: formulários antigos usam chave `formattedFields` — `FormBuilder.tsx` lê `data.fields || data.formattedFields`
> 2. Opções: `options: string[]` legado é normalizado para `FieldOption[]` via `normalizeOptions()` no load
> 3. Save: `options` é gravado como `string[]` no Firestore (apenas `o.label`) para compatibilidade com o app mobile atual

### Coleção `users`

Usuários registrados (pacientes). Contém subdocumentos de respostas.

### Coleção `posts`

Posts/notícias criados pelo profissional. Campos: título, sumário, conteúdo HTML, imagem comprimida.

### Respostas (via API backend)

```typescript
QuestionnaireResponseDTO {
  questionnaireId: string;       // formato: baseId_timestamp
  responseId: string;
  userId: string;
  createdAt: string;             // ISO
  nonSensitiveResponses: Record<string, any>;
  sensitiveResponses: SensitiveAssetDTO[];
}

SensitiveAssetDTO {
  encryptedPayload: string;      // Base64(IV || ciphertext AES-256-CBC)
  timestamp: string;
}
```

---

## Serviços (`src/services/`)

### `api.ts`
- Instância Axios com interceptor que injeta o Bearer token Firebase em toda requisição
- URL base: `http://localhost:4000/api` (override via proxy ngrok no `package.json`)

### `questionnaireService.ts`
- `fetchQuestionnaireList()` — lista questionários da coleção `forms` onde `formType === "questionnaire"`
- `fetchFormById(formId)` — busca a definição completa de um formulário pelo ID (usado pelo dashboard para ler `colorMap`, `chartType`, `valueMap`)
- `fetchGeneralQuestionnaireData(questionnaireName)` — respostas de todos os usuários por nome do questionário (usado pelo gráfico polar PPS)
- `fetchUserQuestionnaireData()` — respostas de um usuário específico

### `dashboardService.ts`
- `fetchDashboardUserQuestionnaires()` — questionários de um usuário
- `fetchDashboardQuestionnaireResponses()` — respostas filtradas por questionário, usuário, intervalo de datas
- Decripta `sensitiveResponses` com CryptoJS usando o `userId` como material da chave
- Retorna `DashboardRow[]` com respostas mescladas (sensíveis + não sensíveis)

### `responsesService.ts`
- Consulta Firestore diretamente
- Filtra por prefixo do questionário, userId, intervalo de datas
- Retorna `ResponseRow[]` ordenado

### `userService.ts`
- `fetchUsers()` — todos os usuários da coleção `users`
- `fetchUserDetails()` — documento do usuário + subcoleção de respostas

---

## Criptografia (`src/utils/crypto.ts`)

- **Algoritmo:** AES-256-CBC
- **Derivação de chave:** PBKDF2 (SHA-256, 20.000 iterações, salt estático)
- **Material da chave:** `userId + salt`
- **IV:** aleatório por encriptação, prefixado ao payload em Base64
- **Cache:** chave derivada é cacheada para evitar recalcular a cada operação
- O mobile (React Native) usa a **mesma lógica de crypto.ts**
- Dados sensíveis são decriptados apenas em memória — nunca persistidos sem encriptação

---

## FormBuilder — Seções de Configuração por Campo

Cada campo normal no FormBuilder tem três seções colapsáveis avançadas (além dos campos principais):

1. **Lógica de Branching** (3a) — apenas para campos com opções (select/list/checkbox/card-select)
   - Por opção: define para qual campo ir quando selecionada (`branchMap`)
   - Valores possíveis: `__next__` (padrão), `variableName` de outro campo, `__end__` (finalizar)
   
2. **Visualização (Dashboard)** (3c)
   - Tipo de gráfico preferido: Automático / Barras / Linha / Área Polar
   - Color picker por opção (campos com opções) ou cor única (campos numéricos)
   - Salvo em `field.chartType` e `field.colorMap`

E duas seções de nível do questionário:
- **Métricas e Alertas** (3b) — regras `campo operador limiar → mensagem nível` salvas em `form.metrics[]`
- **Página Inicial** (2a) — intro page com toggle showAlways

---

## Componente `MobilePreview`

Renderiza um preview em formato de celular do formulário em tempo real durante a criação no `FormBuilder`. Props:

| Prop | Tipo | Descrição |
|---|---|---|
| `title` | `string` | Nome exibido na AppBar |
| `fields` | `Field[]` | Campos do formulário |
| `isPaginated` | `boolean` | Ativa paginação |
| `separatedByQuestion` | `boolean` | 1 campo por página |
| `questionsPerPage` | `number \| null` | Qtd por página |
| `introPage` | `IntroPageProp?` | Tela de apresentação (fase 2a) |
| `fontSize` | `"small"\|"medium"\|"large"\|"xlarge"` | Tamanho base de fonte (fase 2e) |

**Tipos de campo suportados:**
- `text`, `number`, `date`, `slider` — inputs padrão
- `select`, `list`, `checkbox` — opções com emoji (fase 2c)
- `card-select` — grid 2 colunas com imagem + emoji (fase 2d)
- `section` — bloco de transição com fundo colorido, sem input (fase 2b)

**Intro page (fase 2a):** quando `introPage` tem conteúdo, mostra tela separada antes das perguntas com botão "Começar". Se `showAlways: true`, exibe ícone ℹ na AppBar para revisitar.

**Font size (fase 2e):** `baseFontSize` propagado para todos os textos via `calc()` para escalar proporcionalmente.

**Branching (fase 3a):** quando qualquer campo tem `branchMap` configurado, o preview entra em modo de branching automaticamente — ignora paginação, mostra 1 campo por vez, navega seguindo `branchMap[resposta]`. Chips mostram todas as rotas do campo atual. Tela de conclusão quando `__end__` ou fim da lista.

---

## Dashboard de Gráficos (`ChartDashboard.tsx`)

Filtros disponíveis: questionário, usuário, intervalo de datas.

Ao selecionar um questionário, a definição do formulário é carregada via `fetchFormById` para ler `colorMap`, `chartType` e mapeamentos de valor.

**Gráfico de Barras** — dados categóricos:
- Frequência de respostas por categoria
- Detecta automaticamente campos não numéricos
- Cores por opção vindas de `field.colorMap` (definidas no FormBuilder) — fallback para azul padrão

**Gráfico de Linhas** — dados numéricos e ordinais:
- Evolução de valores ao longo do tempo (por sessão de resposta)
- Cores das linhas vindas de `field.colorMap["default"]` do FormBuilder
- Mapeamento ordinal via `resolveOrdinal()`: verifica `field.valueMap`, `FieldOption.value` e fallback para `ORDINAL_FIELD_MAPS` hardcoded (PPS)

**Filtro ESAS (4c):**
- Detecta questionários ESAS/Edmonton pelo nome
- Exibe checkboxes por sintoma para filtrar datasets do gráfico de linhas

**Gráfico Polar PPS (4a/4d):**
- Seção separada "Distribuição PPS — Todos os Pacientes"
- Seletor de campo PPS (campos numéricos da definição do formulário)
- Filtro de range: PPS mínimo % e PPS máximo %
- Botão "Buscar" usa `fetchGeneralQuestionnaireData` para dados de todos os usuários
- Agrega último PPS de cada `userId`, distribui em 3 faixas: crítico/laranja/verde

---

## Fluxo de Dados Web ↔ Mobile

```
[Web Admin - FormBuilder]
  → Salva definição do formulário no Firestore (coleção forms)
       ↓
[Mobile App - React Native/Expo]
  → Lê formulários do Firestore
  → Exibe campos dinamicamente por tipo
  → Coleta respostas; criptografa campos sensitive
  → Envia para backend API (localhost:4000/api)
       ↓
[Backend Node.js]
  → Armazena respostas com encriptação intacta
       ↓
[Web Admin - ChartDashboard]
  → Busca respostas via API
  → Decripta usando userId
  → Exibe gráficos
```

---

## Autenticação

- Firebase Auth (email/senha)
- `AuthContext` guarda o usuário e expõe `logout()`
- Estado persistido em `localStorage` + Firebase Auth state
- `PrivateRoute` redireciona para `/login` se sem usuário

---

## Observações de Negócio

- Contexto: **cuidados paliativos** — dados clínicos sensíveis de pacientes
- Criptografia campo-a-campo garante privacidade de dados sensíveis
- A lógica de questionários segue escalas clínicas conhecidas (PPS, ESAS)
- O profissional de saúde cria os questionários no web admin
- O paciente responde pelo mobile app
- O profissional visualiza e analisa os dados pelo web admin (dashboard)
