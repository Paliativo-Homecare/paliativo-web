import { useMemo, useState } from "react";
import { Button, TextField, Container, Typography } from "@mui/material";
import { db } from "../firebaseConfig";
import { collection, addDoc } from "firebase/firestore";
import type { SunEditorOptions, FormatTagName } from "suneditor/src/options";
import SunEditor from "suneditor-react";
import "suneditor/dist/css/suneditor.min.css";

const MAX_SUMMARY_LENGTH = 150;
const FIRESTORE_SOFT_LIMIT = 900_000; // ~0.9MB de margem para o limite do Firestore

async function readFileAsDataURL(file: File): Promise<string> {
  const fr = new FileReader();
  return new Promise((resolve, reject) => {
    fr.onerror = reject;
    fr.onload = () => resolve(String(fr.result));
    fr.readAsDataURL(file);
  });
}
async function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
async function compressToTargetDataURL(
  file: File,
  {
    targetBytes = 180_000,
    maxWidth = 1280,
    startQuality = 0.82,
    minQuality = 0.4
  } = {}
) {
  const base = await readFileAsDataURL(file);
  const img = await loadImage(base);
  const isPng = /png$/i.test(file.type) || /gif$/i.test(file.type);

  const render = (w: number, h: number, mime: string, quality?: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return base;
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL(mime, quality);
  };

  if (isPng) {
    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round((img.height * w) / img.width));
    const dataUrl = render(w, h, "image/png");
    return { dataUrl, width: w, height: h };
  }

  let w = Math.min(img.width, maxWidth);
  let h = Math.max(1, Math.round((img.height * w) / img.width));
  let q = startQuality;
  let best = render(w, h, "image/jpeg", q);
  let size = new Blob([best]).size;

  while (size > targetBytes && q > minQuality) {
    q = Math.max(minQuality, q - 0.1);
    const cand = render(w, h, "image/jpeg", q);
    const sz = new Blob([cand]).size;
    if (sz < size) {
      best = cand;
      size = sz;
    } else break;
  }
  while (size > targetBytes && w > 600) {
    w = Math.round(w * 0.9);
    h = Math.max(1, Math.round((img.height * w) / img.width));
    q = startQuality;
    let cand = render(w, h, "image/jpeg", q);
    let sz = new Blob([cand]).size;
    while (sz > targetBytes && q > minQuality) {
      q = Math.max(minQuality, q - 0.1);
      cand = render(w, h, "image/jpeg", q);
      sz = new Blob([cand]).size;
    }
    if (sz < size) {
      best = cand;
      size = sz;
    } else break;
  }
  const dimImg = await loadImage(best);
  return { dataUrl: best, width: dimImg.width, height: dimImg.height };
}

function ensureResponsiveImages(html: string) {
  return html.replace(/<img\b([^>]*?)>/gi, (match, attrs) => {
    const styleMatch = attrs.match(/\bstyle\s*=\s*"([^"]*)"/i);
    if (styleMatch) {
      const styleRaw = styleMatch[1];
      const styleClean = styleRaw
        .replace(/max-width\s*:\s*[^;]+;?/gi, "")
        .replace(/width\s*:\s*[^;]+;?/gi, "")
        .replace(/height\s*:\s*[^;]+;?/gi, "")
        .trim();
      const newStyle = `${styleClean}${styleClean ? ";" : ""}max-width:100%;height:auto`;
      return match.replace(styleMatch[0], `style="${newStyle}"`);
    }
    const withSpace = attrs.trim().length ? ` ${attrs.trim()}` : "";
    return `<img${withSpace} style="max-width:100%;height:auto">`;
  });
}

const CreatePost = () => {
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);


  
  const formatTags: FormatTagName[] = ['p','h1','h2','h3','h4','h5','h6'];

  const sunOptions = useMemo<SunEditorOptions>(() => ({
    height: "300px",
    buttonList: [
      ["undo", "redo"],
      ["formatBlock", "fontSize", "fontColor", "hiliteColor"],
      ["bold", "italic", "underline", "strike"],
      ["align", "list", "lineHeight"],
      ["link", "image","video", "table"],
      ["removeFormat", "fullScreen", "preview"]
    ],
    fontSize: [10, 12, 14, 16, 18, 20, 22],
    formats: formatTags,
    pasteTagsWhitelist:
      "img|p|h1|h2|h3|h4|h5|h6|strong|em|u|s|span|a|ul|ol|li|table|thead|tbody|tr|td|th|blockquote|br|div"
  }), []);

  const handleImageBefore = (
      files: File[],
      _info: object,
      uploadHandler: (result: any) => void
    ) => {
      const file = files[0];

      compressToTargetDataURL(file)
        .then(({ dataUrl }) => {
          uploadHandler({
            result: [{ url: dataUrl, name: file.name }]
          });
        })
        .catch(() => {
          uploadHandler({ errorMessage: "Falha ao processar imagem" });
        });

      return false;
    };

  const handlePostSubmit = async () => {
    if (!title || !content) {
      alert("Preencha todos os campos!");
      return;
    }

    const normalizedHtml = ensureResponsiveImages(content);
    const approxBytes = new Blob([normalizedHtml]).size;
    if (approxBytes > FIRESTORE_SOFT_LIMIT) {
      alert(
        `Seu conteúdo ficou grande demais (${(approxBytes / 1024).toFixed(1)} KB).\n` +
          `Tente diminuir a quantidade de imagens ou usar imagens menores.`
      );
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, "posts"), {
        title,
        summary,
        content: normalizedHtml,
        createdAt: new Date()
      });
      alert("Post criado com sucesso!");
      setTitle("");
      setSummary("");
      setContent("");
    } catch (error) {
      console.error("Erro ao criar post:", error);
      alert("Erro ao criar post.");
    }
    setLoading(false);
  };

  return (
    <Container>
      <Typography variant="h4" gutterBottom>
        Criar Notícias
      </Typography>

      <TextField
        fullWidth
        label="Título"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        sx={{ mb: 2 }}
      />

      <TextField
        fullWidth
        label={`Resumo da Notícia (Máx. ${MAX_SUMMARY_LENGTH} caracteres)`}
        value={summary}
        multiline
        maxRows={4}
        onChange={(e) => setSummary(e.target.value.slice(0, MAX_SUMMARY_LENGTH))}
        helperText={`${summary.length}/${MAX_SUMMARY_LENGTH} caracteres`}
        sx={{ mb: 2 }}
      />

      <SunEditor
        setContents={content}
        onChange={(html: string) => setContent(html)} 
        setOptions={sunOptions}
        onImageUploadBefore={handleImageBefore}
      />

      <Button
        variant="contained"
        color="primary"
        onClick={handlePostSubmit}
        disabled={loading}
        sx={{ mt: 3 }}
      >
        {loading ? "Salvando..." : "Criar Notícia"}
      </Button>
    </Container>
  );
};

export default CreatePost;
