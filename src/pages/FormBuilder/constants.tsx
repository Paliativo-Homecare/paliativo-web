import ShortTextIcon from "@mui/icons-material/ShortText";
import TagIcon from "@mui/icons-material/Tag";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import ArrowDropDownCircleIcon from "@mui/icons-material/ArrowDropDownCircle";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import CheckBoxIcon from "@mui/icons-material/CheckBox";
import ViewModuleIcon from "@mui/icons-material/ViewModule";
import TuneIcon from "@mui/icons-material/Tune";
import ViewAgendaIcon from "@mui/icons-material/ViewAgenda";
import { FieldType } from "../../types/form";

export const HELP = {
  quizName: "Nome que aparece no app e nas listagens.",
  isPaginated: "Se ativo, divide o questionário em páginas. As páginas são definidas por quebras de página entre as perguntas, na etapa 'Perguntas'.",
  variableName: "Identificador único (sem espaços/acentos). Usado como chave no app/Firestore.",
  displayText: "Título curto mostrado acima do campo no aplicativo.",
  sensitive: "Marca esta resposta como sensível (pode limitar quem pode ver/exportar).",
  label: "Rótulo detalhado exibido no app (instrução curta).",
  description: "Texto auxiliar/ajuda mostrado abaixo do campo.",
  options: "Lista de valores que o usuário pode escolher.",
  sliderMin: "Limite inferior do slider.",
  sliderMax: "Limite superior do slider (deve ser maior que o mínimo).",
  introPage: "Tela exibida antes do questionário começar, com instruções ou contexto.",
  fontSize: "Tamanho base do texto exibido no aplicativo mobile.",
  readable: "Habilita leitura em voz alta deste campo no aplicativo mobile.",
  icon: "Emoji exibido ao lado do texto no aplicativo.",
  cardSelect: "Opções exibidas como cards clicáveis com imagem e emoji.",
  section: "Tela de transição exibida entre grupos de perguntas, sem campo de resposta.",
  textField: "Resposta livre, digitada pelo paciente.",
  numberField: "Um valor numérico digitado pelo paciente.",
  dateField: "Seleção de uma data pelo paciente.",
  selectField: "Uma opção escolhida em uma lista suspensa.",
  listField: "Uma opção escolhida em uma lista de cartões.",
  checkboxField: "Uma ou mais opções podem ser marcadas.",
  sliderField: "Escolha de um valor dentro de um intervalo numérico.",
  scoreRanges: "O app soma os valores das respostas e mostra a interpretação da faixa em que o escore cair. As duas pontas entram na faixa.",
  optionValue: "Pontos que esta opção soma no escore da escala.",
};

export const COMMON_EMOJIS = [
  "😀","😊","😐","😢","😮","😴","😠","🤔","👍","👎","❤️","⚠️","✅","❌",
  "🏥","💊","🩺","🩹","🌡️","💉","🩻","⭐","🔴","🟡","🟢","🔵",
  "1️⃣","2️⃣","3️⃣","4️⃣","5️⃣","🔟","💯","📋","📝","🕐","🗓️","🏠",
];

export type FieldTypeCatalogEntry = {
  type: FieldType;
  label: string;
  category: string;
  icon: React.ElementType;
  help: string;
};

// Catálogo único usado pela galeria visual (FieldTypeGallery). Cobre os mesmos
// 9 tipos já existentes — nenhum tipo é removido/filtrado aqui. Para adicionar
// um novo tipo no futuro, basta acrescentar uma entrada.
export const FIELD_TYPE_CATALOG: FieldTypeCatalogEntry[] = [
  { type: "text", label: "Texto", category: "Texto & Número", icon: ShortTextIcon, help: HELP.textField },
  { type: "number", label: "Numérico", category: "Texto & Número", icon: TagIcon, help: HELP.numberField },
  { type: "date", label: "Data", category: "Texto & Número", icon: CalendarTodayIcon, help: HELP.dateField },
  { type: "select", label: "Selecionável", category: "Escolha", icon: ArrowDropDownCircleIcon, help: HELP.selectField },
  { type: "list", label: "Seleção por listagem", category: "Escolha", icon: FormatListBulletedIcon, help: HELP.listField },
  { type: "checkbox", label: "Checkbox", category: "Escolha", icon: CheckBoxIcon, help: HELP.checkboxField },
  { type: "card-select", label: "Seleção em Cards", category: "Escolha", icon: ViewModuleIcon, help: HELP.cardSelect },
  { type: "slider", label: "Slider", category: "Escala", icon: TuneIcon, help: HELP.sliderField },
  { type: "section", label: "Seção / Separador", category: "Layout", icon: ViewAgendaIcon, help: HELP.section },
];

export const FIELD_TYPE_CATEGORIES = ["Texto & Número", "Escolha", "Escala", "Layout"];
