import React, { useContext, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormGroup,
  FormLabel,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import { AuthContext } from "../../context/AuthContext";
import {
  approveProfessional,
  deactivateProfessional,
  fetchMyProfessionalRole,
  watchProfessionals,
  watchSpecialties,
  type SpecialtyOption,
} from "../../services/professionalService";
import {
  ACCESS_MANAGERS,
  approvalDefaults,
  approvalError,
  assignableRoles,
  canManage,
  isResidencyExpired,
  normalizeRole,
  residencyDays,
  ROLE_LABELS,
  roleLabelOf,
  type ApprovalInput,
  type ProfessionalDoc,
  type ProfessionalRole,
  type ProfessionalStatus,
} from "./model";

const TABS: { status: ProfessionalStatus; label: string }[] = [
  { status: "pendente", label: "Pendentes" },
  { status: "ativo", label: "Ativos" },
  { status: "inativo", label: "Inativos" },
];

function formatDay(day: string): string {
  const [y, m, d] = day.split("-");
  return `${d}/${m}/${y}`;
}

function registryOf(p: ProfessionalDoc): string {
  if (p.crm) return `CRM ${p.crm}`;
  if (p.coren) return `COREN ${p.coren}`;
  return "";
}

interface ApprovalDialogProps {
  professional: ProfessionalDoc;
  managerRole: ProfessionalRole;
  specialties: SpecialtyOption[];
  onClose: () => void;
}

/** Aprovar (ou alterar) com perfil, especialidades, permissão de alocar e datas do rodízio. */
export const ApprovalDialog: React.FC<ApprovalDialogProps> = ({
  professional,
  managerRole,
  specialties,
  onClose,
}) => {
  const defaults = useMemo(() => approvalDefaults(professional), [professional]);
  const [role, setRole] = useState<ProfessionalRole>(defaults.role);
  const [canAllocate, setCanAllocate] = useState(defaults.canAllocate);
  const [selected, setSelected] = useState<string[]>(defaults.specialties);
  const [firstDay, setFirstDay] = useState(defaults.residency?.firstDay ?? "");
  const [lastDay, setLastDay] = useState(defaults.residency?.lastDay ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const input: ApprovalInput = {
    role,
    canAllocate,
    specialties: selected,
    residency: role === "residente" ? { firstDay, lastDay } : undefined,
  };
  const invalid = approvalError(managerRole, input);
  const isNew = professional.status !== "ativo";

  const toggle = (id: string) =>
    setSelected((cur) => (cur.includes(id) ? cur.filter((s) => s !== id) : [...cur, id]));

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await approveProfessional(managerRole, professional, input);
      onClose();
    } catch (e: any) {
      setError(e?.message ?? "Não foi possível salvar.");
      setSaving(false);
    }
  };

  // Especialidades gravadas que não estão mais ativas continuam visíveis para poder tirar.
  const options = [
    ...specialties,
    ...selected
      .filter((id) => !specialties.some((s) => s.id === id))
      .map((id) => ({ id, name: `${id} (inativa)` })),
  ];

  return (
    <Dialog open onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>{isNew ? "Aprovar acesso" : "Alterar acesso"}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <Typography variant="body2">
            <strong>{professional.name || "(sem nome)"}</strong> · {professional.email}
            {registryOf(professional) ? ` · ${registryOf(professional)}` : ""}
            <br />
            Pediu: {roleLabelOf(professional.requestedRole) || "—"}
          </Typography>

          <FormControl fullWidth>
            <InputLabel id="perfil-label">Perfil</InputLabel>
            <Select
              labelId="perfil-label"
              label="Perfil"
              value={role}
              onChange={(e) => setRole(e.target.value as ProfessionalRole)}
              inputProps={{ "data-testid": "perfil" }}
            >
              {assignableRoles(managerRole).map((r) => (
                <MenuItem key={r} value={r}>
                  {ROLE_LABELS[r]}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {role === "residente" && (
            <Box>
              <FormLabel>Rodízio (horário de Brasília)</FormLabel>
              <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
                <TextField
                  label="Primeiro dia"
                  type="date"
                  value={firstDay}
                  onChange={(e) => setFirstDay(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  inputProps={{ "data-testid": "primeiro-dia" }}
                  fullWidth
                />
                <TextField
                  label="Último dia"
                  type="date"
                  value={lastDay}
                  onChange={(e) => setLastDay(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  inputProps={{ "data-testid": "ultimo-dia" }}
                  fullWidth
                />
              </Stack>
              <Typography variant="caption" color="text.secondary">
                O acesso acaba à meia-noite depois do último dia.
              </Typography>
            </Box>
          )}

          <FormControlLabel
            control={
              <Switch
                checked={canAllocate}
                onChange={(e) => setCanAllocate(e.target.checked)}
                inputProps={{ "aria-label": "Pode ajustar a alocação" }}
              />
            }
            label="Pode ajustar a alocação da lista diária"
          />

          <Box>
            <FormLabel>Especialidades</FormLabel>
            {options.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                Nenhuma especialidade cadastrada.
              </Typography>
            ) : (
              <FormGroup row>
                {options.map((s) => (
                  <FormControlLabel
                    key={s.id}
                    control={
                      <Checkbox checked={selected.includes(s.id)} onChange={() => toggle(s.id)} />
                    }
                    label={s.name}
                  />
                ))}
              </FormGroup>
            )}
          </Box>

          {(error || (invalid && role === "residente")) && (
            <Alert severity={error ? "error" : "info"}>{error ?? invalid}</Alert>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancelar
        </Button>
        <Button variant="contained" onClick={save} disabled={saving || !!invalid}>
          {saving ? "Salvando..." : isNew ? "Aprovar" : "Salvar"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

const Professionals: React.FC = () => {
  const { user } = useContext(AuthContext);
  const [managerRole, setManagerRole] = useState<ProfessionalRole | null | undefined>(undefined);
  const [tab, setTab] = useState<ProfessionalStatus>("pendente");
  const [items, setItems] = useState<ProfessionalDoc[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [specialties, setSpecialties] = useState<SpecialtyOption[]>([]);
  const [editing, setEditing] = useState<ProfessionalDoc | null>(null);
  const [confirming, setConfirming] = useState<ProfessionalDoc | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const isManager = !!managerRole && ACCESS_MANAGERS.includes(managerRole);

  useEffect(() => {
    if (!user?.uid) return;
    fetchMyProfessionalRole(user.uid)
      .then(setManagerRole)
      .catch(() => setManagerRole(null));
  }, [user?.uid]);

  useEffect(() => {
    if (!isManager) return;
    return watchSpecialties(setSpecialties);
  }, [isManager]);

  useEffect(() => {
    if (!isManager) return;
    setItems(null);
    setListError(null);
    return watchProfessionals(tab, setItems, setListError);
  }, [isManager, tab]);

  const specialtyName = (id: string) => specialties.find((s) => s.id === id)?.name ?? id;

  const deactivate = async () => {
    if (!confirming) return;
    setActionError(null);
    try {
      await deactivateProfessional(confirming.uid);
      setConfirming(null);
    } catch (e: any) {
      setActionError(e?.message ?? "Não foi possível salvar.");
    }
  };

  if (managerRole === undefined) return <CircularProgress />;

  if (!isManager) {
    return (
      <Container>
        <Typography variant="h4" gutterBottom>
          Profissionais do app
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
        Profissionais do app
      </Typography>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        Aprove quem pediu acesso ao app Profissional, definindo o perfil. Residentes precisam das
        datas do rodízio.
      </Typography>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        {TABS.map((t) => (
          <Tab key={t.status} value={t.status} label={t.label} />
        ))}
      </Tabs>

      {actionError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setActionError(null)}>
          {actionError}
        </Alert>
      )}
      {listError && <Alert severity="error">Não foi possível carregar: {listError}</Alert>}
      {!listError && items === null && <CircularProgress />}
      {!listError && items !== null && items.length === 0 && (
        <Typography color="text.secondary">Ninguém nesta lista.</Typography>
      )}

      {!listError && items !== null && items.length > 0 && (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Nome</TableCell>
                <TableCell>Perfil</TableCell>
                <TableCell>Registro</TableCell>
                <TableCell>Especialidades</TableCell>
                <TableCell>Rodízio</TableCell>
                <TableCell align="right">Ações</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((p) => {
                const days = residencyDays(p.residencyPeriod);
                const role = normalizeRole(p.role);
                const manageable = canManage(user.uid, managerRole, p);
                return (
                  <TableRow key={p.uid}>
                    <TableCell>
                      {p.name || "(sem nome)"}
                      <Typography variant="caption" display="block" color="text.secondary">
                        {p.email}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {tab === "pendente"
                        ? `Pediu: ${roleLabelOf(p.requestedRole) || "—"}`
                        : roleLabelOf(p.role) || "—"}
                      {p.canAllocate && tab === "ativo" && (
                        <Typography variant="caption" display="block" color="text.secondary">
                          Ajusta a alocação
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>{registryOf(p) || "—"}</TableCell>
                    <TableCell>
                      {(p.specialties ?? []).map((id) => (
                        <Chip key={id} label={specialtyName(id)} size="small" sx={{ mr: 0.5 }} />
                      ))}
                    </TableCell>
                    <TableCell>
                      {role === "residente" && days
                        ? `${formatDay(days.firstDay)} a ${formatDay(days.lastDay)}`
                        : role === "residente"
                          ? "Sem datas"
                          : "—"}
                      {isResidencyExpired(p) && (
                        <Chip label="Vencido" color="warning" size="small" sx={{ ml: 1 }} />
                      )}
                    </TableCell>
                    <TableCell align="right">
                      {manageable ? (
                        <Stack direction="row" spacing={1} justifyContent="flex-end">
                          <Button size="small" variant="contained" onClick={() => setEditing(p)}>
                            {tab === "ativo" ? "Alterar" : tab === "pendente" ? "Aprovar" : "Reativar"}
                          </Button>
                          {tab !== "inativo" && (
                            <Button size="small" color="error" onClick={() => setConfirming(p)}>
                              {tab === "pendente" ? "Recusar" : "Desativar"}
                            </Button>
                          )}
                        </Stack>
                      ) : (
                        <Typography variant="caption" color="text.secondary">
                          {p.uid === user.uid ? "Você" : "Só a administração"}
                        </Typography>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {editing && managerRole && (
        <ApprovalDialog
          professional={editing}
          managerRole={managerRole}
          specialties={specialties}
          onClose={() => setEditing(null)}
        />
      )}

      <Dialog open={!!confirming} onClose={() => setConfirming(null)}>
        <DialogTitle>
          {confirming?.status === "pendente" ? "Recusar solicitação?" : "Desativar profissional?"}
        </DialogTitle>
        <DialogContent>
          <Typography>
            {confirming?.name || confirming?.email} perde o acesso ao app na hora. Dá para reativar
            depois, na aba Inativos.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirming(null)}>Cancelar</Button>
          <Button color="error" variant="contained" onClick={deactivate}>
            {confirming?.status === "pendente" ? "Recusar" : "Desativar"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Professionals;
