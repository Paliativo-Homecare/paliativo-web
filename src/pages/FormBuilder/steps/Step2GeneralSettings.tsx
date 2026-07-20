import { Alert, Box, FormControlLabel, Switch, TextField } from "@mui/material";
import FieldHelpHeader from "../components/FieldHelpHeader";
import IntroPageSection from "../components/IntroPageSection";
import FontSizeSection from "../components/FontSizeSection";
import PaginationSection from "../components/PaginationSection";
import { HELP } from "../constants";

type Props = {
  formType: string;
  quizName: string;
  setQuizName: (v: string) => void;
  introExpanded: boolean;
  setIntroExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  introTitle: string;
  setIntroTitle: (v: string) => void;
  introContent: string;
  setIntroContent: (v: string) => void;
  introShowAlways: boolean;
  setIntroShowAlways: (v: boolean) => void;
  fontSize: "small" | "medium" | "large" | "xlarge";
  setFontSize: React.Dispatch<React.SetStateAction<"small" | "medium" | "large" | "xlarge">>;
  mandatory: boolean;
  setMandatory: (v: boolean) => void;
  isPaginated: boolean;
  setIsPaginated: (v: boolean) => void;
};

const Step2GeneralSettings: React.FC<Props> = (props) => {
  if (props.formType !== "questionnaire") {
    return (
      <Alert severity="info" variant="outlined">
        Registros de usuário não têm configurações gerais adicionais — avance para a próxima etapa.
      </Alert>
    );
  }

  return (
    <Box>
      <FieldHelpHeader title="Nome do Questionário" help={HELP.quizName} sx={{ mt: 0 }} />
      <TextField
        fullWidth
        label="Nome do Questionário"
        value={props.quizName}
        onChange={(e) => props.setQuizName(e.target.value)}
        sx={{ mb: 2, mt: 1 }}
      />

      <FormControlLabel
        control={
          <Switch
            checked={props.mandatory}
            onChange={(e) => props.setMandatory(e.target.checked)}
          />
        }
        label="Preenchimento obrigatório por todo usuário"
        sx={{ mb: 2, display: "block" }}
      />

      <IntroPageSection
        introExpanded={props.introExpanded}
        setIntroExpanded={props.setIntroExpanded}
        introTitle={props.introTitle}
        setIntroTitle={props.setIntroTitle}
        introContent={props.introContent}
        setIntroContent={props.setIntroContent}
        introShowAlways={props.introShowAlways}
        setIntroShowAlways={props.setIntroShowAlways}
      />

      <FontSizeSection fontSize={props.fontSize} setFontSize={props.setFontSize} />

      <PaginationSection
        isPaginated={props.isPaginated}
        setIsPaginated={props.setIsPaginated}
      />
    </Box>
  );
};

export default Step2GeneralSettings;
