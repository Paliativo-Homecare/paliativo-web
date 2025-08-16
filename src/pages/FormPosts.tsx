import React, { useState } from "react";
import { Button, TextField, Container, Typography } from "@mui/material";
import { db, storage } from "../firebaseConfig";
import { collection, addDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { CKEditor } from "@ckeditor/ckeditor5-react";
import ClassicEditor from "@ckeditor/ckeditor5-build-classic";

const MAX_SUMMARY_LENGTH = 150;

const CreatePost = () => {
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState(""); // Campo de resumo
  const [content, setContent] = useState(""); // Armazena o HTML do editor
  const [loading, setLoading] = useState(false);

  

  const handleUploadImage = async (file: File) => {
    // const storageRef = ref(storage, `postImages/${file.name}`);
    // await uploadBytes(storageRef, file);
    // return await getDownloadURL(storageRef);
  };

  const handleUploadAdapter = (loader: any) => {
 
    return {
      upload: () =>
        new Promise(async (resolve, reject) => {
          try {
            const file = await loader.file;
            const url = await handleUploadImage(file);
            resolve({ default: url });
          } catch (error) {
            reject(error);
          }
        }),
    };
  };

  const editorConfig = {
    extraPlugins: [
        function (editor: any) {
          editor.plugins.get("FileRepository").createUploadAdapter = (loader: any) => {
            return handleUploadAdapter(loader);
          };
        },
      ],
  };

  const handlePostSubmit = async () => {
    if (!title || !content) {
      alert("Preencha todos os campos!");
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, "posts"), {
        title,
        summary,
        content,
        createdAt: new Date(),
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
        label="Resumo da Notícia (Máx. 150 caracteres)"
        value={summary}
        multiline
        maxRows={4}
        onChange={(e) => setSummary(e.target.value.slice(0, MAX_SUMMARY_LENGTH))}
        helperText={`${summary.length}/${MAX_SUMMARY_LENGTH} caracteres`}
        sx={{ mb: 2 }}
      />
      <CKEditor
        editor={ClassicEditor}
        data={content}
        config={editorConfig}
        onChange={(event, editor) => {
          const data = editor.getData();
          console.log('data -->', data);
          
          setContent(data);
        }}
      />
      <Button variant="contained" color="primary" onClick={handlePostSubmit} disabled={loading} sx={{ mt: 3 }}>
        {loading ? "Salvando..." : "Criar Notícia"}
      </Button>
    </Container>
  );
};

export default CreatePost;
