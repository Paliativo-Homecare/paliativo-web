import React, { useEffect, useMemo, useState } from "react";
import {
  Container, Typography, Table, TableHead, TableRow, TableCell, TableBody,
  IconButton, CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, Stack
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import RefreshIcon from "@mui/icons-material/Refresh";
import { db } from "../firebaseConfig";
import {
  collection, getDocs, query, orderBy, updateDoc, doc, Timestamp
} from "firebase/firestore";

import SunEditor from "suneditor-react";
import "suneditor/dist/css/suneditor.min.css";
import type { SunEditorOptions, FormatTagName } from "suneditor/src/options";

async function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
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
  const isPngOrGif = /png$/i.test(file.type) || /gif$/i.test(file.type);
  const render = (w: number, h: number, mime: string, quality?: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d"); if (!ctx) return base;
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL(mime, quality);
  };
  if (isPngOrGif) {
    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round((img.height * w) / img.width));
    return { dataUrl: render(w, h, "image/png"), width: w, height: h };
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
    if (sz < size) { best = cand; size = sz; } else break;
  }
  while (size > targetBytes && w > 600) {
    w = Math.round(w * 0.9);
    h = Math.max(1, Math.round((img.height * w) / img.width));
    q = startQuality;
    let cand = render(w, h, "image/jpeg", q);
    let sz = new Blob([cand]).size;
    while (sz > targetBytes && q > minQuality) {
      q = Math.max(minQuality, q - 0.1);
      cand = render(w, h, "image/jpeg", q); sz = new Blob([cand]).size;
    }
    if (sz < size) { best = cand; size = sz; } else break;
  }
  const dim = await loadImage(best);
  return { dataUrl: best, width: dim.width, height: dim.height };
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

type Post = {
  id: string;
  title: string;
  summary?: string;
  content: string;
  createdAt?: Date | Timestamp;
};

const ManagePosts: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState<Post[]>([]);
  const [editing, setEditing] = useState<Post | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSummary, setEditSummary] = useState("");
  const [editContent, setEditContent] = useState("");

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, "posts"), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      const list: Post[] = snap.docs.map((d) => {
        const data = d.data() as any;
        return {
          id: d.id,
          title: data.title ?? "",
          summary: data.summary ?? "",
          content: data.content ?? "",
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : data.createdAt
        };
      });
      setPosts(list);
    } catch (e) {
      console.error("Erro ao carregar posts:", e);
      alert("Não foi possível carregar as notícias.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const formatTags: FormatTagName[] = ["p", "h1", "h2", "h3", "h4", "h5", "h6"];
  const sunOptions = useMemo<SunEditorOptions>(() => ({
    height: "300px",
    buttonList: [
      ["undo", "redo"],
      ["formatBlock", "fontSize", "fontColor", "hiliteColor"],
      ["bold", "italic", "underline", "strike"],
      ["align", "list", "lineHeight"],
      ["link", "image", "video", "table"],
      ["removeFormat", "fullScreen", "preview"]
    ],
    fontSize: [10, 12, 14, 16, 18, 20, 22],
    formats: formatTags,
    pasteTagsWhitelist:
      "img|iframe|p|h1|h2|h3|h4|h5|h6|strong|em|u|s|span|a|ul|ol|li|table|thead|tbody|tr|td|th|blockquote|br|div"
  }), []);

  const handleImageBefore = (
    files: File[],
    _info: object,
    uploadHandler: (result: any) => void
  ) => {
    const file = files[0];
    compressToTargetDataURL(file)
      .then(({ dataUrl }) => uploadHandler({ result: [{ url: dataUrl, name: file.name }] }))
      .catch(() => uploadHandler({ errorMessage: "Falha ao processar imagem" }));
    return false;
  };


  const openEdit = (post: Post) => {
    setEditing(post);
    setEditTitle(post.title);
    setEditSummary(post.summary ?? "");
    setEditContent(post.content);
  };
  const closeEdit = () => {
    setEditing(null);
    setEditTitle("");
    setEditSummary("");
    setEditContent("");
  };

  const saveEdit = async () => {
    if (!editing) return;
    if (!editTitle || !editContent) {
      alert("Preencha ao menos título e conteúdo.");
      return;
    }
    const normalizedHtml = ensureResponsiveImages(editContent);
    try {
      await updateDoc(doc(db, "posts", editing.id), {
        title: editTitle,
        summary: editSummary,
        content: normalizedHtml,
        updatedAt: new Date()
      });
      setPosts((prev) =>
        prev.map((p) =>
          p.id === editing.id
            ? { ...p, title: editTitle, summary: editSummary, content: normalizedHtml }
            : p
        )
      );
      closeEdit();
      alert("Notícia atualizada!");
    } catch (e) {
      console.error("Erro ao atualizar:", e);
      alert("Não foi possível salvar as alterações.");
    }
  };

  return (
    <Container sx={{ py: 3 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h4">Notícias</Typography>
        <Button startIcon={<RefreshIcon />} onClick={fetchPosts} disabled={loading}>
          Recarregar
        </Button>
      </Stack>

      {loading ? (
        <Stack alignItems="center" sx={{ py: 6 }}>
          <CircularProgress />
        </Stack>
      ) : (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell style={{ width: 280 }}>Título</TableCell>
              <TableCell>Resumo</TableCell>
              <TableCell style={{ width: 160 }}>Criada em</TableCell>
              <TableCell align="right" style={{ width: 80 }}>Ações</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {posts.map((p) => (
              <TableRow key={p.id} hover>
                <TableCell>{p.title}</TableCell>
                <TableCell>
                  {(p.summary ?? "").slice(0, 140)}
                  {(p.summary ?? "").length > 140 ? "…" : ""}
                </TableCell>
                <TableCell>
                  {p.createdAt instanceof Date
                    ? p.createdAt.toLocaleString()
                    : p.createdAt?.toDate
                    ? (p.createdAt as Timestamp).toDate().toLocaleString()
                    : "—"}
                </TableCell>
                <TableCell align="right">
                  <IconButton aria-label="Editar" onClick={() => openEdit(p)} size="small">
                    <EditIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
            {posts.length === 0 && !loading && (
              <TableRow>
                <TableCell colSpan={4} align="center">
                  Nenhuma notícia cadastrada.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      )}

      {/* Dialog de edição */}
      <Dialog open={!!editing} onClose={closeEdit} maxWidth="lg" fullWidth>
        <DialogTitle>Editar notícia</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Título"
              fullWidth
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
            <TextField
              label="Resumo"
              fullWidth
              multiline
              maxRows={4}
              value={editSummary}
              onChange={(e) => setEditSummary(e.target.value)}
            />
            <SunEditor
              setContents={editContent}
              onChange={(html: string) => setEditContent(html)}
              setOptions={sunOptions}
              onImageUploadBefore={handleImageBefore}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeEdit}>Cancelar</Button>
          <Button onClick={saveEdit} variant="contained">Salvar</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default ManagePosts;
