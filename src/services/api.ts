import axios, { AxiosHeaders } from "axios";

// const ENV_BASE = 'https://unfulgent-isabell-centonical.ngrok-free.dev/api'
const ENV_BASE = 'https://9cc2-2804-3d90-82a0-6700-4d18-f28c-9387-82ba.ngrok-free.app/api'
// const ENV_BASE = 'http://localhost:4000/api'
const BASE_URL = ENV_BASE.replace(/\/+$/g, "");

const API = axios.create({
  baseURL: BASE_URL,
  timeout: 100000,
});


API.interceptors.request.use(async (config) => {
  try {
    const { auth } = await import("../firebaseConfig");
    const user = auth?.currentUser;

    if (user) {
      const token = await user.getIdToken();


      if (!config.headers) {
        config.headers = new AxiosHeaders();
      }
      if (config.headers instanceof AxiosHeaders) {
        config.headers.set("Authorization", `Bearer ${token}`);
      } else {
        (config.headers as any)["Authorization"] = `Bearer ${token}`;
      }
    }
  } catch {
  }

  if (!config.headers) {
    config.headers = new AxiosHeaders();
  }
  (config.headers as any)["ngrok-skip-browser-warning"] = "true";

  const fullUrl = `${config.baseURL ?? ""}${config.url ?? ""}`;
  // console.log("[API →]", (config.method || "get").toUpperCase(), fullUrl);
  return config;
});

API.interceptors.response.use(
  (r) => r,
  (e) => {
    if (e?.response?.status === 403) {
      console.log(
        "[API 403] url:",
        e.config?.url,
        "hasAuth:",
        !!e.config?.headers?.Authorization
      );
    }
    return Promise.reject(e);
  }
);

export default API;