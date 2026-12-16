import React, { useContext, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import { AuthContext } from "../../context/AuthContext";
import { fetchMyProfessionalRole } from "../../services/professionalService";
import {
  createSector,
  moveSectorInList,
  saveProfessionalSettings,
  setSectorActive,
  updateSector,
  watchProfessionalSettings,
  watchSectors,
} from "../../services/appSettingsService";
import {
  canEditConfig,
  canEditSectors,
  formatForOfficialRecord,
  PREVIEW_SECTIONS,
  SECTOR_KIND_LABELS,
  SECTOR_KINDS,
  SECTOR_LIMITS,
  OFFICIAL_RECORD_NAME_MAX,
  sectorError,
  settingsError,
  type ProfessionalConfigSettings,
  type Sector,
  type SectorInput,
} from "./model";

const EMPTY_SECTOR: SectorInput = { name: "", kind: "andar", building: "", extension: "", active: true };

interface SectorDialogProps {
  sector: Sector | null;
  sectors: Sector[];
  onClose: () => void;
}

function SectorDialog({ sector, sectors, onClose }: SectorDialogProps) {
  const [input, setInput] = useState<SectorInput>(
    sector
      ? { name: sector.name, kind: sector.kind, building: sector.building, extension: sector.extension, active: sector.active }
      : EMPTY_SECTOR,
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const problem = sectorError(input, sectors, sector?.id);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    try {
      if (sector) await updateSector(sector, input, sectors);
      else await createSector(input, sectors);
      onClose();
    } catch (e: any) {
      setError(e?.message ?? "Não foi possível salvar.");
      setSaving(false);
    }
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{sector ? "Editar setor" : "Novo setor"}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="Nome"
            value={input.name}
            onChange={(e) => setInput({ ...input, name: e.target.value })}
            inputProps={{ maxLength: SECTOR_LIMITS.name, "aria-label": "Nome do setor" }}
            helperText="Ex.: 5º andar, UTI 2"
            autoFocus
          />
          <FormControl>
            <InputLabel id="sector-kind">Tipo</InputLabel>
            <Select
              labelId="sector-kind"
              label="Tipo"
              value={input.kind}
              onChange={(e) => setInput({ ...input, kind: e.target.value as SectorInput["kind"] })}
            >
              {SECTOR_KINDS.map((k) => (
                <MenuItem key={k} value={k}>
                  {SECTOR_KIND_LABELS[k]}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="Unidade do hospital (opcional)"
            value={input.building}
            onChange={(e) => setInput({ ...input, building: e.target.value })}
            inputProps={{ maxLength: SECTOR_LIMITS.building, "aria-label": "Unidade do hospital" }}
          />
          <TextField
            label="Ramal (opcional)"
            value={input.extension}
            onChange={(e) => setInput({ ...input, extension: e.target.value })}
            inputProps={{ maxLength: SECTOR_LIMITS.extension, "aria-label": "Ramal" }}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="contained" onClick={save} disabled={saving}>
          Salvar setor
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function SectorsSection({ editable }: { editable: boolean }) {
  const [sectors, setSectors] = useState<Sector[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Sector | "novo" | null>(null);

  useEffect(() => watchSectors(setSectors, setListError), []);

  const run = async (action: () => Promise<void>) => {
    setActionError(null);
    try {
      await action();
    } catch (e: any) {
      setActionError(e?.message ?? "Não foi possível salvar.");
    }
  };

  return (
    <Paper sx={{ p: 2, mb: 3 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
        <Typography variant="h6">Setores e ramais</Typography>
        {editable && (
          <Button variant="contained" onClick={() => setEditing("novo")}>
            Novo setor
          </Button>
        )}
      </Stack>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        Os setores aparecem no cadastro da internação e agrupam a lista diária, com o ramal. A
        ordem daqui é a ordem do app. Setor não se apaga: desative para tirá-lo de novas internações
        (as antigas continuam com ele). Setores do tipo Torre formam o filtro "Torre" (antigos
        Proativos).
      </Typography>
      {actionError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setActionError(null)}>
          {actionError}
        </Alert>
      )}
      {listError && <Alert severity="error">Não foi possível carregar os setores: {listError}</Alert>}
      {!listError && sectors === null && <CircularProgress />}
      {!listError && sectors !== null && sectors.length === 0 && (
        <Typography color="text.secondary">Nenhum setor cadastrado.</Typography>
      )}
      {!listError && sectors !== null && sectors.length > 0 && (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Ordem</TableCell>
                <TableCell>Nome</TableCell>
                <TableCell>Tipo</TableCell>
                <TableCell>Unidade</TableCell>
                <TableCell>Ramal</TableCell>
                <TableCell>Situação</TableCell>
                {editable && <TableCell align="right">Ações</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {sectors.map((s, i) => (
                <TableRow key={s.id} data-sector={s.id}>
                  <TableCell>
                    {editable ? (
                      <>
                        <IconButton
                          size="small"
                          aria-label={`Subir ${s.name}`}
                          disabled={i === 0}
                          onClick={() => run(() => moveSectorInList(sectors, s.id, -1))}
                        >
                          <ArrowUpwardIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          aria-label={`Descer ${s.name}`}
                          disabled={i === sectors.length - 1}
                          onClick={() => run(() => moveSectorInList(sectors, s.id, 1))}
                        >
                          <ArrowDownwardIcon fontSize="small" />
                        </IconButton>
                      </>
                    ) : (
                      i + 1
                    )}
                  </TableCell>
                  <TableCell>{s.name}</TableCell>
                  <TableCell>{SECTOR_KIND_LABELS[s.kind] ?? s.kind}</TableCell>
                  <TableCell>{s.building || "—"}</TableCell>
                  <TableCell>{s.extension || "—"}</TableCell>
                  <TableCell>
                    <Chip size="small" label={s.active ? "Ativo" : "Inativo"} color={s.active ? "success" : "default"} />
                  </TableCell>
                  {editable && (
                    <TableCell align="right">
                      <Button size="small" onClick={() => setEditing(s)}>
                        Editar
                      </Button>
                      <Button size="small" onClick={() => run(() => setSectorActive(s, !s.active))}>
                        {s.active ? "Desativar" : "Reativar"}
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {editing && sectors && (
        <SectorDialog sector={editing === "novo" ? null : editing} sectors={sectors} onClose={() => setEditing(null)} />
      )}
    </Paper>
  );
}

function ConfigSection({ editable }: { editable: boolean }) {
  const [saved, setSaved] = useState<ProfessionalConfigSettings | null>(null);
  const [draft, setDraft] = useState<ProfessionalConfigSettings | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(
    () =>
      watchProfessionalSettings((s) => {
        setSaved(s);
        setDraft((current) => current ?? s);
      }, setLoadError),
    [],
  );

  const preview = useMemo(
    () => (draft ? formatForOfficialRecord(PREVIEW_SECTIONS, draft.officialRecord) : ""),
    [draft],
  );

  if (loadError) return <Alert severity="error">Não foi possível carregar a configuração: {loadError}</Alert>;
  if (!draft || !saved) return <CircularProgress />;

  const changed = JSON.stringify(draft) !== JSON.stringify(saved);
  const record = draft.officialRecord;
  const setRecord = (patch: Partial<typeof record>) =>
    setDraft({ ...draft, officialRecord: { ...record, ...patch } });

  const save = async () => {
    const problem = settingsError(draft);
    if (problem) {
      setMessage({ type: "error", text: problem });
      return;
    }
    setSaving(true);
    try {
      await saveProfessionalSettings(draft);
      setMessage({ type: "success", text: "Salvo. O app passa a usar na próxima vez que abrir a tela." });
    } catch (e: any) {
      setMessage({ type: "error", text: e?.message ?? "Não foi possível salvar." });
    }
    setSaving(false);
  };

  return (
    <Paper sx={{ p: 2, mb: 3 }}>
      <Typography variant="h6" gutterBottom>
        Internação e registro oficial
      </Typography>
      {!editable && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Só a administração altera esta parte (regras do app). Você pode ver os valores atuais.
        </Alert>
      )}
      {message && (
        <Alert severity={message.type} sx={{ mb: 2 }} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}
      <Stack spacing={2}>
        <FormControlLabel
          control={
            <Switch
              checked={draft.bedFieldEnabled}
              disabled={!editable}
              onChange={(e) => setDraft({ ...draft, bedFieldEnabled: e.target.checked })}
              inputProps={{ "aria-label": "Mostrar o campo leito" }}
            />
          }
          label="Mostrar o campo leito na internação (desligado, o leito some do cadastro e das listas)"
        />
        <Typography variant="subtitle1">Registro oficial do hospital</Typography>
        <Typography variant="body2" color="text.secondary">
          A evolução do app é uma cópia de trabalho; o botão "Copiar para o registro oficial" usa o
          nome e o formato abaixo.
        </Typography>
        <TextField
          label="Nome do sistema"
          value={record.name}
          disabled={!editable}
          onChange={(e) => setRecord({ name: e.target.value })}
          inputProps={{ maxLength: OFFICIAL_RECORD_NAME_MAX, "aria-label": "Nome do registro oficial" }}
          helperText={`O botão fica "Copiar para o ${record.name.trim() || "…"}"`}
        />
        <FormControlLabel
          control={
            <Switch
              checked={record.upperCaseHeadings}
              disabled={!editable}
              onChange={(e) => setRecord({ upperCaseHeadings: e.target.checked })}
              inputProps={{ "aria-label": "Títulos em maiúsculas" }}
            />
          }
          label="Títulos das seções em maiúsculas"
        />
        <FormControlLabel
          control={
            <Switch
              checked={record.blankLineBetweenSections}
              disabled={!editable}
              onChange={(e) => setRecord({ blankLineBetweenSections: e.target.checked })}
              inputProps={{ "aria-label": "Linha em branco entre seções" }}
            />
          }
          label="Linha em branco entre as seções"
        />
        <Box>
          <Typography variant="caption" color="text.secondary">
            Prévia com texto de exemplo
          </Typography>
          <Box
            component="pre"
            data-testid="official-record-preview"
            sx={{ p: 1.5, bgcolor: "action.hover", borderRadius: 1, whiteSpace: "pre-wrap", fontFamily: "monospace", m: 0 }}
          >
            {preview}
          </Box>
        </Box>
        {editable && (
          <Stack direction="row" spacing={1}>
            <Button variant="contained" onClick={save} disabled={!changed || saving}>
              Salvar configuração
            </Button>
            <Button onClick={() => setDraft(saved)} disabled={!changed || saving}>
              Desfazer
            </Button>
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}

/**
 * Configurações do app Profissional (c-pal-web-config, parte 1). As próximas partes (motivos de
 * prioridade, limites de alerta, lista diária, horários dos remédios e o que hoje só muda no
 * Firestore à mão ou na tela Configurações do app) entram nesta mesma página.
 */
export default function AppSettings() {
  const { user } = useContext(AuthContext);
  const [role, setRole] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    if (!user?.uid) {
      setRole(null);
      return;
    }
    fetchMyProfessionalRole(user.uid)
      .then(setRole)
      .catch(() => setRole(null));
  }, [user?.uid]);

  if (role === undefined) return <CircularProgress />;

  if (!canEditSectors(role)) {
    return (
      <Container>
        <Typography variant="h4" gutterBottom>
          Configurações do Profissional
        </Typography>
        <Alert severity="warning">
          Esta página é da coordenação e da administração do app Profissional. Entre com uma conta
          aprovada no app com um desses perfis.
        </Alert>
      </Container>
    );
  }

  return (
    <Container>
      <Typography variant="h4" gutterBottom>
        Configurações do Profissional
      </Typography>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        O que muda aqui aparece no app Profissional sem nova versão.
      </Typography>
      <SectorsSection editable={canEditSectors(role)} />
      <ConfigSection editable={canEditConfig(role)} />
    </Container>
  );
}
