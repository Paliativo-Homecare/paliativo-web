import { FormControl, InputLabel, MenuItem, Select, Typography } from "@mui/material";

type Props = {
  formType: string;
  setFormType: (v: string) => void;
  formTypeError: boolean;
};

const Step1FormType: React.FC<Props> = ({ formType, setFormType, formTypeError }) => (
  <FormControl fullWidth error={formTypeError}>
    <InputLabel>Tipo de Formulário</InputLabel>
    <Select value={formType} label="Tipo de Formulário" onChange={(e) => setFormType(e.target.value)}>
      <MenuItem value="register">Registro de Usuário</MenuItem>
      <MenuItem value="questionnaire">Registro de Questionário</MenuItem>
      <MenuItem value="scale">Escala (app Profissional)</MenuItem>
    </Select>
    {formTypeError && <Typography color="error">Campo obrigatório</Typography>}
  </FormControl>
);

export default Step1FormType;
