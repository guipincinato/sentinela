import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const requiredConfig = ["apiKey", "authDomain", "projectId", "appId"];
export const firebaseConfigured = requiredConfig.every(key => {
  const value = firebaseConfig[key];
  return typeof value === "string" && value.trim() && !value.startsWith("COLE_") && !value.startsWith("SEU_");
});

let db = null;
if (firebaseConfigured) {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
}

function requireFirestore() {
  if (!firebaseConfigured || !db) {
    throw new Error("O A.R.C.A. ainda não está conectado. Complete o arquivo firebase-config.js com as configurações do seu projeto.");
  }
}

/**
 * Emite um identificador aleatório de 128 bits. O ID é também a credencial
 * de recuperação da ficha: quem o possuir poderá consultar e editar o registro.
 */
export function createCredentialCode() {
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error("Este navegador não oferece geração segura de credenciais. Abra o site em HTTPS ou localhost.");
  }
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  const hex = [...bytes].map(value => value.toString(16).padStart(2, "0")).join("").toUpperCase();
  return `PS-39-${hex.slice(0, 8)}-${hex.slice(8, 16)}-${hex.slice(16, 24)}-${hex.slice(24, 32)}`;
}

export function normaliseCredentialCode(value) {
  return String(value || "").trim().toUpperCase().replace(/\s+/g, "");
}

export function isValidCredentialCode(value) {
  return /^PS-39-[A-F0-9]{8}(?:-[A-F0-9]{8}){3}$/.test(normaliseCredentialCode(value));
}

/** Consulta direta por ID. A coleção não pode ser listada pelo navegador. */
export async function getAgentRecord(code) {
  requireFirestore();
  const credential = normaliseCredentialCode(code);
  if (!isValidCredentialCode(credential)) throw new Error("Formato de ID inválido.");
  const snapshot = await getDoc(doc(db, "agents", credential));
  if (!snapshot.exists()) return null;
  return { id: snapshot.id, ...snapshot.data() };
}

/** Cria ou atualiza apenas o documento cujo caminho corresponde ao próprio ID. */
export async function saveAgentRecord(record) {
  requireFirestore();
  const code = record.code ? normaliseCredentialCode(record.code) : createCredentialCode();
  if (!isValidCredentialCode(code)) throw new Error("O identificador do registro não é válido.");

  const now = new Date().toISOString();
  const payload = {
    code,
    status: record.status === "FINALIZADO" ? "FINALIZADO" : "RASCUNHO",
    data: record.data || {},
    createdAt: record.createdAt || now,
    updatedAt: now
  };

  await setDoc(doc(db, "agents", code), payload);
  return { id: code, ...payload };
}
