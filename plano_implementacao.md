# Plano de Implementação — Homecare Paliative Web

## Contexto das Demandas

Este plano cobre duas frentes:
- **FormBuilder (Mobile):** melhorias na criação de questionários que afetam a experiência no app mobile
- **Dashboard (Web):** novos gráficos, filtros e visualizações para o profissional de saúde

> Ver `context.md` para arquitetura completa do projeto.

---

## Extensões Necessárias no Modelo de Dados

**Pré-requisito de todas as fases.** O modelo atual de `Field` usa `options: string[]` — precisa evoluir para `FieldOption[]` para suportar ícones, valores numéricos, branching e card-select. O modelo de `Form` precisa de campos novos no nível do questionário.

### Novo tipo `FieldOption` (substitui `string[]`)

```typescript
interface FieldOption {
  label: string;          // texto da opção (obrigatório)
  icon?: string;          // emoji ou código de ícone Unicode
  image?: string;         // URL Firebase Storage (para card-select)
  value?: number;         // mapeamento numérico para análise quantitativa
  nextField?: string;     // branching: variableName da próxima pergunta (override)
}
```

### `Field` estendido

```typescript
interface Field {
  // campos existentes
  variableName: string;
  displayText: string;
  sensitive: boolean;
  type: "text" | "number" | "select" | "date" | "slider"
      | "list" | "checkbox"
      | "card-select"   // NOVO: pergunta com opções em layout de cards
      | "section";      // NOVO: separador de seção com título e descrição
  label: string;
  description: string;
  options?: FieldOption[];  // era string[], agora objeto (retrocompatível)
  min?: number;
  max?: number;

  // NOVOS campos
  icon?: string;                     // emoji/ícone da pergunta em si
  chartType?: "bar" | "line" | "polar"; // tipo de gráfico preferido no dashboard
  colorMap?: Record<string, string>;    // opção → cor hex (ex: {"Sim": "#4caf50"})
  readable?: boolean;                   // habilita TTS no mobile
  conditions?: FieldCondition[];        // lógica condicional de exibição
}
```

### `FieldCondition` (branching)

```typescript
interface FieldCondition {
  sourceField: string;                          // variableName que dispara
  operator: "==" | "!=" | ">=" | "<=" | ">" | "<";
  value: string | number;
  action: "show" | "hide" | "jump";
  targetField?: string;                         // para action = "jump"
}
```

### `Form` estendido

```typescript
interface Form {
  // campos existentes
  formType: "questionnaire" | "register";
  quizName: string;
  isPaginated: boolean;
  separatedByQuestion: boolean;
  questionsPerPage?: number;
  fields: Field[];

  // NOVOS campos
  introPage?: {
    title: string;
    content: string;     // HTML (SunEditor)
    showAlways?: boolean; // se true, gera botão "ℹ" persistente no mobile
  };
  fontSize?: "small" | "medium" | "large" | "xlarge"; // tamanho base de fonte
  metrics?: Metric[];    // alertas clínicos configurados pelo profissional
}
```

### `Metric` (alertas)

```typescript
interface Metric {
  id: string;
  name: string;                                          // nome descritivo
  field: string;                                         // variableName
  operator: ">=" | "<=" | "==" | "!=" | ">" | "<";
  threshold: number | string;
  alertMessage: string;
  alertLevel: "info" | "warning" | "danger";
}
```

> **Retrocompatibilidade:** ao carregar formulários antigos com `options: string[]`, converter automaticamente para `FieldOption[]` com apenas `{ label: string }`.

---

## Fases de Implementação

---

### FASE 1 — Fundação: Tipos e Retrocompatibilidade

**Objetivo:** atualizar o modelo TypeScript e garantir que formulários existentes continuem funcionando.

**Arquivos afetados:**
- `src/types/` — criar/atualizar definições de `Field`, `FieldOption`, `Form`, `Metric`, `FieldCondition`
- `src/pages/FormBuilder.tsx` — atualizar `makeField()`, `handleFieldChange()`, e lógica de carregamento
- `src/components/MobilePreview.tsx` — adaptar render de options para ler `FieldOption.label`
- `src/services/dashboardService.ts` — nenhuma mudança obrigatória, mas preparar para ler novos campos

**Tarefas:**
- [x] Criar `src/types/form.ts` com todas as interfaces novas
- [x] Em `FormBuilder.tsx`: função `normalizeOptions(raw)` que converte `string[] | FieldOption[]` → `FieldOption[]`
- [x] Em `MobilePreview.tsx`: substituir render direto de `option` string por `option.label`
- [x] Garantir que save/load não quebre formulários legados

**Concluída em: 2026-06-06**

**Detalhes da implementação:**
- `src/types/form.ts` criado com: `FieldOption`, `FieldType`, `Field`, `FieldCondition`, `Metric`, `IntroPage`, `Form`
- `normalizeOptions(raw)` em `FormBuilder.tsx` converte `string` legado para `{ label: string }` automaticamente no load
- Save continua gravando `options` como `string[]` no Firestore (backward compat com mobile) — apenas salva `o.label`
- `MobilePreview.tsx` removeu tipos locais e importa `Field` de `../types/form`
- Cast `fields as any` removido no `FormBuilder` — tipos agora compatíveis
- Corrigido bug existente: `parseInt(field.min)` → `Number(field.min)` (min/max agora tipados como `number | null`)
- TypeScript: 0 erros (`tsc --noEmit --skipLibCheck`)

---

### FASE 2 — FormBuilder: Features de Conteúdo ✅ Concluída em: 2026-06-06

#### 2a. Página Inicial do Questionário *(demanda 1 e 1.1)* ✅

**O que faz:** antes do primeiro campo, o mobile exibe uma tela de apresentação do questionário. O profissional pode marcar "mostrar sempre" para que o paciente possa revisitar a explicação a qualquer momento.

**Implementado:**
- Seção colapsável `IntroPageSection` no topo do `FormBuilder` (Card com expand/collapse)
- Campos: título + textarea de conteúdo + toggle "Exibir sempre"
- Preview no `MobilePreview`: tela de intro com botão "Começar"; ícone ℹ na AppBar quando `showAlways: true`
- Dados salvos em `form.introPage` (só salvo se título ou conteúdo preenchidos)

---

#### 2b. Seções para Questionários Paginados *(demanda 4)* ✅

**Implementado:**
- Novo tipo `section` na lista de tipos — card simplificado (sem variableName/label)
- `variableName` auto-gerado no save (`section_timestamp`)
- Preview: bloco com fundo `primary.main`, título e descrição — sem input de resposta
- Validação: apenas `displayText` obrigatório

---

#### 2c. Emojis e Ícones nas Perguntas e Respostas *(demanda 5)* ✅

**Implementado:**
- `EmojiPickerPopover` — componente interno com 38 emojis relevantes (sem dependência externa)
- Botão emoji ao lado do `displayText` de cada campo → salvo em `field.icon`
- Botão emoji em cada opção de select/list/checkbox/card-select → salvo em `option.icon`
- Preview renderiza emoji ao lado do título da pergunta e de cada opção

---

#### 2d. Card-Select *(demanda 7)* ✅

**Implementado:**
- Novo tipo `card-select` — UI especial por opção: texto + emoji + upload de imagem
- Upload via Firebase Storage (`form-options/UUID`) — thumbnail exibida no editor
- Save: `FieldOption[]` completo (preserva icon + image) — diferente de select que salva `string[]`
- Preview: grid 2 colunas com imagem, emoji e texto; borda colorida na seleção

---

#### 2e. Tamanho de Fonte / Acessibilidade *(demanda 3)* ✅

**Implementado:**
- `FontSizeSection` — `ToggleButtonGroup` com P/M/G/XG
- Mapeamento: `small`→13px · `medium`→15px · `large`→18px · `xlarge`→22px
- Aplicado em todo o `MobilePreview` via `baseFontSize` propagado para cada componente
- Salvo em `form.fontSize`

---

#### 2f. Leitura em Voz / TTS *(demanda 2 e 2.1)* ✅

**Implementado:**
- Switch por campo: "Leitura em voz" com ícone `RecordVoiceOver`
- Salvo em `field.readable: true` (omitido se false)
- Preview: sem mudança visual (funcionalidade de mobile)

---

### FASE 3 — FormBuilder: Lógica e Inteligência

#### 3a. Lógica Condicional (Branching Completo) *(demanda 6)* ✅ Concluída em: 2026-06-06

**Implementado:**
- `Field.branchMap?: Record<string, string>` adicionado em `src/types/form.ts` — mapeia `optionLabel → variableName | "__end__" | "__next__"`
- Card colapsável "Lógica de Branching" em cada campo com opções (select/list/checkbox/card-select)
- Por opção: Select "→ Próxima (padrão) | [campos do questionário] | ⏹ Finalizar questionário"
- Chip contador de regras ativas visível mesmo colapsado
- Save: `branchMap` incluído no save; omitido se vazio
- Load: `branchMap` restaurado corretamente
- **MobilePreview — simulação de branching:**
  - `hasBranching` detectado automaticamente (qualquer campo com branchMap)
  - Quando ativo: ignora paginação, mostra 1 campo por vez com histórico de navegação
  - Chips de preview mostram todas as rotas configuradas para o campo atual
  - Botão "Anterior" volta na história; "Próximo" segue branchMap[resposta] ou `__next__`
  - Tela de conclusão quando `__end__` ou fim da lista

---

#### 3b. Métricas e Alertas Clínicos *(demanda 8)* ✅ Concluída em: 2026-06-06

**Implementado:**
- `MetricsSection` colapsável no FormBuilder (nível do questionário, após FontSize)
- Interface de regras: Campo | Operador (>=, <=, ==, !=, >, <) | Limiar numérico | Nível (info/warning/danger) | Mensagem
- Chip contador de regras ativas visível mesmo colapsado
- Regras salvas em `form.metrics[]` (tipo `Metric` já existente em `src/types/form.ts`)
- Load/save preservam métricas; reset ao salvar
- **ChartDashboard:**
  - `triggeredAlerts` useMemo: avalia todas as sessões do usuário contra as métricas do `formDef`
  - Exibido como stack de `<Alert severity>` colapsável antes dos gráficos
  - Severity: `info` → azul, `warning` → amarelo, `danger` → vermelho (`error`)
  - Cada alerta mostra: sessão, mensagem, campo/operador/limiar e valor real registrado

---

#### 3c. Tipo de Gráfico e Cores por Campo *(demanda 9)* ✅ Concluída em: 2026-06-06

**O que faz:** ao cadastrar um campo, o profissional define qual gráfico usar no dashboard (barra, linha ou polar) e qual cor usar para cada variável/opção.

**Implementado:**
- Card colapsável "Visualização (Dashboard)" em cada campo normal do FormBuilder
- Seletor de tipo de gráfico: Automático / Barras / Linha / Área Polar
- Para campos com opções (select/list/checkbox/card-select): `<input type="color">` por opção → salvo em `field.colorMap`
- Para campos sem opções (number/slider/text): color picker único → salvo em `colorMap["default"]`
- Load/save: `chartType` e `colorMap` preservados; campos vazios removidos no save
- Solução zero-dependência: `<input type="color">` nativo (sem react-color)

---

### FASE 4 — Dashboard: Novos Gráficos e Filtros

#### 4a. Gráfico Polar Area — Todos os Pacientes PPS *(site demanda 1)* ✅ Concluída em: 2026-06-06

**Implementado:**
- Seção "Distribuição PPS — Todos os Pacientes" no final do dashboard
- Seletor de campo PPS (populado com campos numéricos da definição do formulário)
- Inputs de filtro: PPS mínimo % e PPS máximo %
- Botão "Buscar" chama `fetchGeneralQuestionnaireData` para obter dados de todos os pacientes
- Agrega o ÚLTIMO PPS de cada `userId`, aplica filtro de range, conta por faixa
- Faixas: 10–30 crítico (vermelho), 40–60 comprometido (laranja), 70–100 funcional (verde)
- Renderiza `<PolarArea>` do react-chartjs-2; mostra `EmptyGraphCard` se sem dados

---

#### 4b. Mapa de Valores por Opção *(site demanda 5)* ✅ Concluída em: 2026-06-06

**Implementado:**
- Função `resolveOrdinal(formDef, fieldKey, value)` em `ChartDashboard.tsx`
- Ordem de prioridade: 1) `field.valueMap[value]`, 2) `FieldOption.value` na definição, 3) `ORDINAL_FIELD_MAPS` hardcoded
- `useMemo` de lineData/barData agora recebe `formDef` como dependência e usa `resolveOrdinal` em vez de `lookupOrdinal`
- `fetchFormById` adicionado a `questionnaireService.ts` e carregado automaticamente ao selecionar questionário

---

#### 4c. Filtro por Sintoma no ESAS *(site demanda 2)* ✅ Concluída em: 2026-06-06

**Implementado:**
- `isESAS` detectado pelo nome do questionário (contém "ESAS" ou "EDMONTON")
- Card de checkboxes "Filtrar sintomas ESAS" renderizado acima do gráfico de linha quando `isESAS && hasFetched && lineData`
- `selectedSymptoms: string[]` — estado local com os sintomas selecionados
- `filteredLineData` useMemo: passa todos os datasets quando sem seleção, ou filtra por `ds.label ∈ selectedSymptoms`
- Reset de seleção ao mudar de questionário

---

#### 4d. Busca de PPS por Porcentagem *(site demanda 3)* ✅ Concluída em: 2026-06-06

**Implementado:**
- Inputs "PPS mínimo %" e "PPS máximo %" no painel do gráfico polar (4a)
- `ppsMin` e `ppsMax` aplicados como filtro no useMemo `polarData` antes de agrupar por faixa
- Integrado diretamente com o gráfico polar — sem mudança necessária em `UserList.tsx`

---

#### 4e. Cores do Gráfico Vindas do FormBuilder *(site demanda 6)* ✅ Concluída em: 2026-06-06

**Implementado:**
- Funções helper `getFieldColor(formDef, fieldKey)` e `getOptionColors(formDef, fieldKey, options)` em `ChartDashboard.tsx`
- `formDef` carregado via `fetchFormById` ao selecionar questionário (useEffect)
- Gráfico de linhas: `borderColor`/`backgroundColor`/`pointBackgroundColor` por variável numérica/ordinal
- Gráfico de barras: `backgroundColor` por array de opções usando `colorMap` do campo correspondente
- Fallback: cor padrão `rgba(25,118,210,0.7)` quando `colorMap` não definido

---

## Ordem de Execução Recomendada

| Prioridade | Item | Justificativa | Esforço |
|---|---|---|---|
| 1 | **Fase 1** — Modelo de dados | Desbloqueia tudo; sem isso qualquer campo novo quebra ao salvar | Baixo |
| 2 | **2a** — Intro page | Alta visibilidade, baixo risco, usa SunEditor já presente | Baixo |
| 3 | **2e** — Tamanho de fonte | Simples, alto impacto de acessibilidade | Baixo |
| 4 | **2f** — Flags TTS | Apenas toggle, sem lógica complexa | Muito baixo |
| 5 | **2b** — Seções paginadas | Novo tipo de campo simples, sem dependências externas | Baixo |
| 6 | **2c** — Emojis e ícones | Médio esforço; requer refatorar input de opções para FieldOption | Médio |
| 7 | **3c** — Tipo de gráfico + cores | Conecta diretamente à Fase 4; desbloqueia 4e | Médio |
| 8 | **4a** — Polar PPS | Novo gráfico de alto valor clínico | Médio |
| 9 | **4b** — Mapa de valores | Complementa 3c; melhora análise quantitativa | Baixo |
| 10 | **4c** — Filtro ESAS | Filtro pontual, baixo risco | Baixo |
| 11 | **4d** — Busca PPS % | Filtro pontual | Baixo |
| 12 | **4e** — Cores do gráfico | Depende de 3c estar implementado | Baixo |
| 13 | **2d** — Card-select | Novo tipo visual complexo; requer upload de imagem | Alto |
| 14 | **3b** — Métricas e alertas | Lógica de negócio complexa | Alto |
| 15 | **3a** — Branching condicional | Maior complexidade do projeto; risco de regressão no MobilePreview | Muito alto |

---

## Dependências Externas a Instalar

```bash
# Emoji picker (2c)
npm install emoji-picker-react

# Color picker (3c) — opção leve integrada ao MUI
# Alternativa: usar <input type="color"> nativo (zero dependência)
npm install react-color @types/react-color
```

---

## Riscos e Pontos de Atenção

1. **Retrocompatibilidade de `options`:** formulários existentes salvam `options: string[]`. A conversão para `FieldOption[]` deve ser transparente — nunca sobrescrever dados sem migração.

2. **Branching (3a):** risco de criar loops infinitos no fluxo (pergunta A → B → A). Validar na hora de salvar e exibir aviso.

3. **Card-select com imagens:** uploads para Firebase Storage precisam de regras de segurança adequadas. Definir limite de tamanho por imagem (ex: 500KB).

4. **Performance do dashboard:** buscar definições de formulário para ler cores (4e) adiciona uma query ao Firestore. Usar cache local com `useMemo` ou `useState` para evitar re-fetches.

5. **Mobile:** todas as mudanças de modelo impactam o app React Native em `e:\paliativo-homecare\mobile`. O app precisa ser atualizado para renderizar os novos tipos de campo (`section`, `card-select`) e respeitar as novas propriedades (`fontSize`, `readable`, `introPage`, branching via `nextField`).
