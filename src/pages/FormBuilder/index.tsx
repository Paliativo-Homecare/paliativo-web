import { useState, useEffect } from "react";
import { db, storage } from "../../firebaseConfig";
import { Field, FieldType, IntroPage, Metric } from "../../types/form";
import { collection, addDoc, doc, getDoc, setDoc, deleteField } from "firebase/firestore";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { useParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Container,
  Typography,
  Stepper,
  Step,
  StepButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
} from "@mui/material";
import MobilePreview from "../../components/MobilePreview";
import EmojiPickerPopover from "./components/EmojiPickerPopover";
import Step1FormType from "./steps/Step1FormType";
import Step2GeneralSettings from "./steps/Step2GeneralSettings";
import Step3Questions from "./steps/Step3Questions";
import Step4LogicAndAnalysis from "./steps/Step4LogicAndAnalysis";
import Step5Review from "./steps/Step5Review";
import { normalizeOptions } from "./utils";
import { EmojiTarget } from "./types";
import {
  buildScaleForm, scaleBounds, scaleFieldErrors, scoreRangesError, SCALE_FORM_TYPE, ScoreRangeDraft,
} from "./scale";
import { synthesizeLegacyPageBreaks } from "../../utils/pagination";

const STEP_LABELS = ["Tipo", "Configurações Gerais", "Perguntas", "Lógica e Análise", "Revisão"];

const FormBuilder = () => {

  const makeField = (): Field & { id: string } => ({
    id: crypto.randomUUID(),
    variableName: "",
    displayText: "",
    sensitive: false,
    type: "",
    label: "",
    description: "",
    options: [{ id: crypto.randomUUID(), label: "" }],
    min: null,
    max: null,
    icon: "",
    readable: false,
  });

  // ── estado principal ──
  const [activeStep, setActiveStep] = useState(0);
  const [formType, setFormType] = useState("");
  const [fields, setFields] = useState<(Field & { id: string })[]>([]);
  const [errors, setErrors] = useState<{ [key: number]: any }>({});
  const [formTypeError, setFormTypeError] = useState(false);
  const [quizName, setQuizName] = useState("");
  const [mandatory, setMandatory] = useState(false);
  const [isPaginated, setIsPaginated] = useState(false);

  // escala (app Profissional)
  const [scoreRanges, setScoreRanges] = useState<ScoreRangeDraft[]>([]);
  const [savedFormType, setSavedFormType] = useState(""); // tipo gravado do formulário em edição
  const isScale = formType === SCALE_FORM_TYPE;

  // intro page
  const [introTitle, setIntroTitle] = useState("");
  const [introContent, setIntroContent] = useState("");
  const [introShowAlways, setIntroShowAlways] = useState(false);
  const [introExpanded, setIntroExpanded] = useState(false);

  // font size
  const [fontSize, setFontSize] = useState<"small" | "medium" | "large" | "xlarge">("medium");

  // emoji picker
  const [emojiAnchor, setEmojiAnchor] = useState<HTMLElement | null>(null);
  const [emojiTarget, setEmojiTarget] = useState<EmojiTarget | null>(null);

  // metrics
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [metricsExpanded, setMetricsExpanded] = useState(false);

  // diálogos
  const [showModal, setShowModal] = useState(false);
  const [modalMessage, setModalMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [successDialog, setSuccessDialog] = useState(false);

  const { id: formId } = useParams();

  // ── carregamento (edição) ──
  useEffect(() => {
    const load = async () => {
      if (!formId) return;
      setLoading(true);
      try {
        const ref = doc(db, "forms", formId);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data: any = snap.data();

          setFormType(data.formType || "");
          setSavedFormType(data.formType || "");
          setScoreRanges(
            (Array.isArray(data.scoreRanges) ? data.scoreRanges : []).map((r: any) => ({
              id: crypto.randomUUID(),
              min: typeof r.min === "number" ? r.min : null,
              max: typeof r.max === "number" ? r.max : null,
              label: r.label || "",
            }))
          );
          if (data.formType === "questionnaire") {
            setQuizName(data.quizName || "");
            setMandatory(!!data.mandatory);
            setIsPaginated(!!data.isPaginated);

            if (data.introPage) {
              setIntroTitle(data.introPage.title || "");
              setIntroContent(data.introPage.content || "");
              setIntroShowAlways(!!data.introPage.showAlways);
              if (data.introPage.title || data.introPage.content) setIntroExpanded(true);
            }
            if (data.fontSize) setFontSize(data.fontSize);
          } else {
            setQuizName(data.formType === SCALE_FORM_TYPE ? data.quizName || "" : "");
            setMandatory(false);
            setIsPaginated(false);
          }

          const rawFields: any[] = data.fields || data.formattedFields || [];
          const withIds = rawFields.map((f) => ({
            id: crypto.randomUUID(),
            variableName: f.variableName || "",
            displayText: f.displayText || "",
            sensitive: !!f.sensitive,
            type: f.type || "",
            label: f.label || "",
            description: f.description || "",
            options: Array.isArray(f.options) ? normalizeOptions(f.options) : [{ id: crypto.randomUUID(), label: "" }],
            min: f.min ?? null,
            max: f.max ?? null,
            icon: f.icon || "",
            readable: !!f.readable,
            chartType: f.chartType || undefined,
            colorMap: f.colorMap || undefined,
            branchMap: f.branchMap || undefined,
            freeTextOptions: f.freeTextOptions || undefined,
            pageBreakBefore: !!f.pageBreakBefore,
            sectionTitleSize: f.sectionTitleSize || undefined,
            sectionTextSize: f.sectionTextSize || undefined,
            sectionTextBold: !!f.sectionTextBold,
            sectionTextItalic: !!f.sectionTextItalic,
            sectionTextColor: f.sectionTextColor || undefined,
          }));

          setFields(
            synthesizeLegacyPageBreaks(withIds, {
              separatedByQuestion: !!data.separatedByQuestion,
              questionsPerPage: typeof data.questionsPerPage === "number" ? data.questionsPerPage : null,
            })
          );
          if (Array.isArray(data.metrics)) setMetrics(data.metrics);
          setErrors({});
        }
      } catch (e) {
        console.error("Erro ao carregar formulário:", e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [formId]);

  useEffect(() => {
    if (formType) setFormTypeError(false);
  }, [formType]);

  // ── handlers de campo ──

  const handleFieldChange = (index: number, key: string, value: any) => {
    setFields((prev) => {
      const next = [...prev];
      const curr = { ...next[index] };

      if (key === "type") {
        const nextType = value as any;
        if (curr.type === nextType) return next;
        curr.type = nextType;
        curr.label = "";
        curr.description = "";
        curr.min = null;
        curr.max = null;
        curr.options = [{ id: crypto.randomUUID(), label: "" }];
        next[index] = curr;
        return next;
      }

      (curr as any)[key] = value;
      next[index] = curr;
      return next;
    });

    setErrors((prev) => {
      const prevIdx = prev?.[index] ?? {};
      const nextIdx = { ...prevIdx, [key]: false };
      if (key === "type") {
        delete nextIdx.label;
        delete nextIdx.description;
        delete nextIdx.min;
        delete nextIdx.max;
        delete nextIdx.options;
      }
      return { ...prev, [index]: nextIdx };
    });
  };

  const addField = (type: FieldType) => {
    const newIndex = fields.length;
    setFields((prev) => [...prev, { ...makeField(), type }]);
    setErrors((prev) => ({ ...prev, [newIndex]: {} }));
  };

  const removeField = (index: number) => {
    setFields((prev) => prev.filter((_, i) => i !== index));
    setErrors((prev) => {
      const next: { [k: number]: any } = {};
      Object.keys(prev).forEach((k) => {
        const i = Number(k);
        if (i === index) return;
        next[i > index ? i - 1 : i] = prev[i];
      });
      return next;
    });
  };

  // ── reordenar (2d) ──

  const moveField = (index: number, direction: -1 | 1) => {
    setFields((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setErrors((prev) => {
      const target = index + direction;
      const next = { ...prev };
      const a = prev[index];
      const b = prev[target];
      if (b !== undefined) next[index] = b; else delete next[index];
      if (a !== undefined) next[target] = a; else delete next[target];
      return next;
    });
  };

  const moveFieldUp = (index: number) => moveField(index, -1);
  const moveFieldDown = (index: number) => moveField(index, 1);

  // ── handlers de opções ──

  const handleOptionChange = (fieldIndex: number, optionIndex: number, value: string) => {
    setFields((prev) => {
      const next = [...prev];
      const field = { ...next[fieldIndex] };
      const opts = [...(field.options ?? [])];
      const oldLabel = opts[optionIndex]?.label;
      opts[optionIndex] = { ...opts[optionIndex], label: value };
      field.options = opts;
      if (oldLabel && oldLabel !== value && field.freeTextOptions?.includes(oldLabel)) {
        field.freeTextOptions = field.freeTextOptions.map((l) => (l === oldLabel ? value : l));
      }
      next[fieldIndex] = field;
      return next;
    });
  };

  const handleOptionValueChange = (fieldIndex: number, optionIndex: number, value: number | undefined) => {
    setFields((prev) => {
      const next = [...prev];
      const opts = [...(next[fieldIndex].options ?? [])];
      opts[optionIndex] = { ...opts[optionIndex], value };
      next[fieldIndex] = { ...next[fieldIndex], options: opts };
      return next;
    });
  };

  const toggleOptionFreeText = (fieldIndex: number, optionLabel: string) => {
    setFields((prev) => {
      const next = [...prev];
      const field = { ...next[fieldIndex] };
      const set = new Set(field.freeTextOptions ?? []);
      if (set.has(optionLabel)) set.delete(optionLabel);
      else set.add(optionLabel);
      field.freeTextOptions = set.size ? Array.from(set) : undefined;
      next[fieldIndex] = field;
      return next;
    });
  };

  const addOption = (index: number) => {
    setFields((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], options: [...(next[index].options ?? []), { id: crypto.randomUUID(), label: "" }] };
      return next;
    });
  };

  const removeOption = (fieldIndex: number, optionIndex: number) => {
    setFields((prev) => {
      const next = [...prev];
      const opts = (next[fieldIndex].options ?? []).filter((_, i) => i !== optionIndex);
      if (opts.length === 0) return next;
      next[fieldIndex] = { ...next[fieldIndex], options: opts };
      return next;
    });
  };

  // ── emoji picker ──

  const openEmojiPicker = (anchor: HTMLElement, target: EmojiTarget) => {
    setEmojiAnchor(anchor);
    setEmojiTarget(target);
  };

  const handleEmojiSelect = (emoji: string) => {
    if (!emojiTarget) return;
    if (emojiTarget.type === "field") {
      handleFieldChange(emojiTarget.fieldIdx, "icon", emoji);
    } else {
      setFields((prev) => {
        const next = [...prev];
        const field = { ...next[emojiTarget.fieldIdx] };
        const opts = [...(field.options ?? [])];
        opts[emojiTarget.optIdx] = { ...opts[emojiTarget.optIdx], icon: emoji };
        field.options = opts;
        next[emojiTarget.fieldIdx] = field;
        return next;
      });
    }
    setEmojiAnchor(null);
    setEmojiTarget(null);
  };

  // ── upload de imagem (card-select) ──

  const handleOptionImageUpload = async (fieldIndex: number, optionIndex: number, file: File) => {
    try {
      const path = `form-options/${crypto.randomUUID()}`;
      const sRef = storageRef(storage, path);
      await uploadBytes(sRef, file);
      const url = await getDownloadURL(sRef);
      setFields((prev) => {
        const next = [...prev];
        const field = { ...next[fieldIndex] };
        const opts = [...(field.options ?? [])];
        opts[optionIndex] = { ...opts[optionIndex], image: url };
        field.options = opts;
        next[fieldIndex] = field;
        return next;
      });
    } catch (err) {
      console.error("Erro no upload da imagem:", err);
    }
  };

  // ── viz (cor/gráfico) ──

  const handleOptionColorChange = (fieldIdx: number, label: string, color: string) => {
    setFields((prev) => {
      const next = [...prev];
      const field = { ...next[fieldIdx] };
      field.colorMap = { ...(field.colorMap ?? {}), [label]: color };
      next[fieldIdx] = field;
      return next;
    });
  };

  // ── branching ──

  const handleBranchMapChange = (fieldIdx: number, optionLabel: string, targetVar: string) => {
    setFields((prev) => {
      const next = [...prev];
      const field = { ...next[fieldIdx] };
      const map = { ...(field.branchMap ?? {}) };
      if (targetVar === "__next__") {
        delete map[optionLabel];
      } else {
        map[optionLabel] = targetVar;
      }
      field.branchMap = Object.keys(map).length ? map : undefined;
      next[fieldIdx] = field;
      return next;
    });
  };

  // ── metrics ──

  const addMetric = () => {
    setMetrics((prev) => [
      ...prev,
      { id: crypto.randomUUID(), name: "", field: "", operator: ">=" as const, threshold: 0, alertMessage: "", alertLevel: "warning" as const },
    ]);
  };

  const removeMetric = (idx: number) => setMetrics((prev) => prev.filter((_, i) => i !== idx));

  const updateMetric = (idx: number, key: string, value: any) =>
    setMetrics((prev) => { const next = [...prev]; next[idx] = { ...next[idx], [key]: value }; return next; });

  // ── validação ──

  const validateFields = () => {
    let valid = true;
    const newErrors: { [key: number]: any } = {};

    if (!formType) {
      setFormTypeError(true);
      setModalMessage("Selecione o tipo do formulário.");
      setShowModal(true);
      setActiveStep(0);
      return false;
    }
    setFormTypeError(false);

    if (formType === "questionnaire" && !quizName.trim()) {
      setModalMessage("O nome do questionário é obrigatório.");
      setShowModal(true);
      setActiveStep(1);
      return false;
    }

    if (isScale) {
      const problem = quizName.trim() ? scoreRangesError(scoreRanges) : "O nome da escala é obrigatório.";
      if (problem) {
        setModalMessage(problem);
        setShowModal(true);
        setActiveStep(1);
        return false;
      }
    }

    if (isScale ? !fields.some((f) => f.type !== "section") : fields.length === 0) {
      setModalMessage(
        isScale
          ? "Adicione pelo menos uma pergunta à escala."
          : formType === "questionnaire"
          ? "Adicione pelo menos uma pergunta ao questionário."
          : "Adicione pelo menos um campo ao formulário."
      );
      setShowModal(true);
      setActiveStep(2);
      return false;
    }

    fields.forEach((field, index) => {
      newErrors[index] = {};

      if (field.type === "section") {
        if (!field.displayText) {
          newErrors[index].displayText = true;
          valid = false;
        }
        return;
      }

      if (!field.variableName) { newErrors[index].variableName = true; valid = false; }
      if (!field.displayText)  { newErrors[index].displayText = true;  valid = false; }
      if (!field.type)         { newErrors[index].type = true;         valid = false; }
      if (!field.label)        { newErrors[index].label = true;        valid = false; }
      if (!field.description)  { newErrors[index].description = true;  valid = false; }

      if (["select", "list", "checkbox", "card-select"].includes(field.type as string)) {
        if (!field.options?.length || field.options.some((o) => o.label.trim() === "")) {
          newErrors[index].options = true;
          valid = false;
        }
      }

      if (field.type === "slider") {
        if (field.min == null) { newErrors[index].min = "O valor mínimo é obrigatório."; valid = false; }
        if (field.max == null) { newErrors[index].max = "O valor máximo é obrigatório."; valid = false; }
        if (field.min != null && field.max != null && Number(field.min) >= Number(field.max)) {
          newErrors[index].min = "O valor mínimo deve ser menor que o máximo.";
          newErrors[index].max = "O valor máximo deve ser maior que o mínimo.";
          valid = false;
        }
      }
    });

    if (isScale) {
      Object.entries(scaleFieldErrors(fields)).forEach(([i, fieldErrors]) => {
        newErrors[Number(i)] = { ...newErrors[Number(i)], ...fieldErrors };
        valid = false;
      });
    }

    setErrors(newErrors);

    if (!valid) {
      setModalMessage(
        isScale
          ? "Revise as perguntas destacadas antes de salvar. Escalas só aceitam perguntas Selecionável, Seleção em Cards, Slider e Seção, e cada opção precisa de um valor."
          : "Existem campos obrigatórios não preenchidos nas perguntas. Revise as perguntas destacadas antes de salvar."
      );
      setShowModal(true);
      setActiveStep(2);
      return false;
    }

    return true;
  };

  // ── save ──

  const saveForm = async () => {
    if (!validateFields()) {
      return;
    }
    setLoading(true);
    try {
      const formattedFields = fields.map((f) => {
        const { id, ...field } = f;
        const out: any = { ...field };

        if (!out.icon) delete out.icon;
        if (!out.readable) delete out.readable;
        if (!out.chartType) delete out.chartType;
        if (!out.colorMap || !Object.keys(out.colorMap ?? {}).length) delete out.colorMap;
        if (!out.branchMap || !Object.keys(out.branchMap ?? {}).length) delete out.branchMap;
        if (!out.pageBreakBefore) delete out.pageBreakBefore;

        if (field.type === "section") {
          out.variableName = field.variableName || `section_${Date.now()}`;
          delete out.options;
          delete out.min;
          delete out.max;
          delete out.label;
          if (!out.sectionTitleSize) delete out.sectionTitleSize;
          if (!out.sectionTextSize) delete out.sectionTextSize;
          if (!out.sectionTextBold) delete out.sectionTextBold;
          if (!out.sectionTextItalic) delete out.sectionTextItalic;
          if (!out.sectionTextColor) delete out.sectionTextColor;
          delete out.freeTextOptions;
          return out;
        }
        delete out.sectionTitleSize;
        delete out.sectionTextSize;
        delete out.sectionTextBold;
        delete out.sectionTextItalic;
        delete out.sectionTextColor;

        if (["select", "list", "checkbox"].includes(field.type as string)) {
          out.options = (field.options ?? []).map((o) => o.label.trim()).filter(Boolean);
        } else if (field.type === "card-select") {
          out.options = (field.options ?? [])
            .filter((o) => o.label.trim())
            .map(({ id, ...rest }) => rest);
        } else {
          delete out.options;
        }

        if (["select", "list", "checkbox", "card-select"].includes(field.type as string)) {
          const validLabels = new Set(
            field.type === "card-select" ? (out.options as any[]).map((o) => o.label) : (out.options as string[])
          );
          const cleaned = (field.freeTextOptions ?? []).filter((l) => validLabels.has(l));
          if (cleaned.length) out.freeTextOptions = cleaned;
          else delete out.freeTextOptions;
        } else {
          delete out.freeTextOptions;
        }

        if (field.type === "slider") {
          out.min = field.min == null ? null : Number(field.min);
          out.max = field.max == null ? null : Number(field.max);
        } else {
          delete out.min;
          delete out.max;
        }

        return out;
      });

      const introPage: IntroPage | undefined =
        introTitle.trim() || introContent.trim()
          ? { title: introTitle.trim(), content: introContent.trim(), showAlways: introShowAlways }
          : undefined;

      const formData: any = isScale ? buildScaleForm(quizName, fields, scoreRanges) : {
        formType,
        formattedFields,
        ...(formType === "questionnaire" && {
          quizName,
          mandatory,
          isPaginated,
          fontSize,
          ...(introPage ? { introPage } : {}),
          ...(metrics.length ? { metrics } : {}),
        }),
      };

      if (formId) {
        // Ao trocar de/para escala, apaga o que só vale no outro tipo: o merge manteria os dois
        // formatos, e a leitura prefere `fields` a `formattedFields`.
        if (isScale && savedFormType !== SCALE_FORM_TYPE) {
          ["formattedFields", "mandatory", "isPaginated", "introPage", "metrics"].forEach((k) => { formData[k] = deleteField(); });
        } else if (!isScale && savedFormType === SCALE_FORM_TYPE) {
          ["fields", "audience", "scoreRanges"].forEach((k) => { formData[k] = deleteField(); });
        }
        await setDoc(doc(db, "forms", formId), formData, { merge: true });
      } else {
        await addDoc(collection(db, "forms"), formData);
      }
      setLoading(false);
      setSuccessDialog(true);
      setSavedFormType(formType);
      setScoreRanges([]);
      setFormType("");
      setFields([]);
      setErrors({});
      setMetrics([]);
      setIntroTitle("");
      setIntroContent("");
      setIntroShowAlways(false);
      setFontSize("medium");
      setMandatory(false);
      setActiveStep(0);
    } catch (error) {
      console.error("Erro ao salvar o formulário:", error);
      setLoading(false);
    }
  };

  // ─── render ───────────────────────────────────────────────────────────────

  const showPreview = activeStep >= 2;

  return (
    <Container maxWidth={false} sx={{ maxWidth: 1400 }}>
      <Typography variant="h4" gutterBottom>Criador de Formulários</Typography>

      <Stepper activeStep={activeStep} nonLinear sx={{ mb: 3 }}>
        {STEP_LABELS.map((label, i) => (
          <Step key={label}>
            <StepButton onClick={() => setActiveStep(i)} optional={i === 3 ? <Typography variant="caption">Opcional</Typography> : undefined}>
              {label}
            </StepButton>
          </Step>
        ))}
      </Stepper>

      <Box sx={{ display: "grid", gridTemplateColumns: showPreview ? "1fr 400px" : "1fr", gap: 2 }}>
        {/* ── COLUNA ESQUERDA ── */}
        <Box>
          {activeStep === 0 && (
            <Step1FormType formType={formType} setFormType={setFormType} formTypeError={formTypeError} />
          )}

          {activeStep === 1 && (
            <Step2GeneralSettings
              formType={formType}
              quizName={quizName}
              setQuizName={setQuizName}
              introExpanded={introExpanded}
              setIntroExpanded={setIntroExpanded}
              introTitle={introTitle}
              setIntroTitle={setIntroTitle}
              introContent={introContent}
              setIntroContent={setIntroContent}
              introShowAlways={introShowAlways}
              setIntroShowAlways={setIntroShowAlways}
              fontSize={fontSize}
              setFontSize={setFontSize}
              mandatory={mandatory}
              setMandatory={setMandatory}
              isPaginated={isPaginated}
              setIsPaginated={setIsPaginated}
              scoreRanges={scoreRanges}
              setScoreRanges={setScoreRanges}
              scoreBounds={scaleBounds(fields)}
            />
          )}

          {activeStep === 2 && (
            <Step3Questions
              fields={fields}
              errors={errors}
              handleFieldChange={handleFieldChange}
              addField={addField}
              removeField={removeField}
              moveFieldUp={moveFieldUp}
              moveFieldDown={moveFieldDown}
              handleOptionChange={handleOptionChange}
              addOption={addOption}
              removeOption={removeOption}
              openEmojiPicker={openEmojiPicker}
              handleOptionImageUpload={handleOptionImageUpload}
              toggleOptionFreeText={toggleOptionFreeText}
              isPaginated={isPaginated && !isScale}
              isScale={isScale}
              handleOptionValueChange={handleOptionValueChange}
            />
          )}

          {activeStep === 3 && isScale && (
            <Alert severity="info" variant="outlined">
              Escalas não usam lógica condicional nem alertas — avance para a revisão.
            </Alert>
          )}

          {activeStep === 3 && !isScale && (
            <Step4LogicAndAnalysis
              fields={fields}
              handleFieldChange={handleFieldChange}
              handleBranchMapChange={handleBranchMapChange}
              handleOptionColorChange={handleOptionColorChange}
              metrics={metrics}
              metricsExpanded={metricsExpanded}
              setMetricsExpanded={setMetricsExpanded}
              addMetric={addMetric}
              removeMetric={removeMetric}
              updateMetric={updateMetric}
            />
          )}

          {activeStep === 4 && (
            <Step5Review
              formType={formType}
              quizName={quizName}
              fields={fields}
              metrics={metrics}
              scoreRanges={scoreRanges}
              onSave={saveForm}
            />
          )}

          {/* navegação entre etapas */}
          <Box sx={{ display: "flex", justifyContent: "space-between", mt: 3 }}>
            <Button disabled={activeStep === 0} onClick={() => setActiveStep((s) => s - 1)}>
              ← Voltar
            </Button>
            {activeStep < STEP_LABELS.length - 1 && (
              <Button variant="contained" onClick={() => setActiveStep((s) => s + 1)}>
                Próximo →
              </Button>
            )}
          </Box>
        </Box>

        {/* ── COLUNA DIREITA: preview ── */}
        {showPreview && (
          <Box>
            <MobilePreview
              title={quizName || (isScale ? "Escala" : "Questionário")}
              fields={fields}
              isPaginated={isPaginated && !isScale}
              introPage={
                !isScale && (introTitle.trim() || introContent.trim())
                  ? { title: introTitle, content: introContent, showAlways: introShowAlways }
                  : undefined
              }
              fontSize={fontSize}
            />
          </Box>
        )}
      </Box>

      {/* emoji picker global */}
      <EmojiPickerPopover
        anchorEl={emojiAnchor}
        onClose={() => { setEmojiAnchor(null); setEmojiTarget(null); }}
        onSelect={handleEmojiSelect}
      />

      {/* Dialogs */}
      <Dialog open={showModal} onClose={() => setShowModal(false)}>
        <DialogTitle>Aviso</DialogTitle>
        <DialogContent>{modalMessage}</DialogContent>
        <DialogActions><Button onClick={() => setShowModal(false)}>OK</Button></DialogActions>
      </Dialog>

      <Dialog open={loading}>
        <DialogContent sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <CircularProgress size={24} />
          <Typography>Salvando formulário...</Typography>
        </DialogContent>
      </Dialog>

      <Dialog open={successDialog} onClose={() => setSuccessDialog(false)}>
        <DialogTitle>Sucesso!</DialogTitle>
        <DialogContent><Typography>O formulário foi salvo com sucesso!</Typography></DialogContent>
        <DialogActions><Button onClick={() => setSuccessDialog(false)}>Fechar</Button></DialogActions>
      </Dialog>
    </Container>
  );
};

export default FormBuilder;
