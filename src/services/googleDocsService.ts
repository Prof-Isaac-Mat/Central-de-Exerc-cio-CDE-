import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/documents',
  'https://www.googleapis.com/auth/drive.file',
];

export const CDE_DOC_TITLE = 'Desenvolvimento da CDE';
const LINKED_DOC_STORAGE_KEY = 'central-exercicios-linked-doc-v1';

export interface LinkedCdeDoc {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink: string;
}

export class WorkspaceApiDisabledError extends Error {
  activationUrl?: string;
  apiName: string;

  constructor(apiName: string, activationUrl?: string) {
    super(`A ${apiName} ainda não está ativada no projeto Google Cloud.`);
    this.name = 'WorkspaceApiDisabledError';
    this.apiName = apiName;
    this.activationUrl = activationUrl;
  }
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of WORKSPACE_SCOPES) {
  provider.addScope(scope);
}

let isSigningIn = false;
// Strictly in-memory OAuth access token cache (never localStorage/sessionStorage).
let cachedAccessToken: string | null = null;

export function buildGoogleDocUrl(documentId: string): string {
  return `https://docs.google.com/document/d/${documentId}/edit`;
}

export function saveLinkedDocLocally(doc: LinkedCdeDoc | null): void {
  try {
    if (!doc) {
      localStorage.removeItem(LINKED_DOC_STORAGE_KEY);
    } else {
      const normalized: LinkedCdeDoc = {
        ...doc,
        webViewLink: buildGoogleDocUrl(doc.id),
      };
      localStorage.setItem(LINKED_DOC_STORAGE_KEY, JSON.stringify(normalized));
    }
  } catch {
    // Ignore storage errors gracefully
  }
}

export function loadLinkedDocLocally(): LinkedCdeDoc | null {
  try {
    const raw = localStorage.getItem(LINKED_DOC_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LinkedCdeDoc;
    if (parsed && typeof parsed.id === 'string' && parsed.id.length > 0) {
      return {
        ...parsed,
        webViewLink: buildGoogleDocUrl(parsed.id),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function extractGoogleDocId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const urlMatch = trimmed.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
  if (urlMatch?.[1]) return urlMatch[1];
  if (/^[a-zA-Z0-9_-]{15,}$/.test(trimmed)) return trimmed;
  return null;
}

export function initWorkspaceAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
}

export async function signInWithGoogleWorkspace(): Promise<{
  user: User;
  accessToken: string;
}> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Não foi possível obter a autorização de acesso ao Google Docs.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getCachedWorkspaceToken(): string | null {
  return cachedAccessToken;
}

export async function signOutWorkspace(): Promise<void> {
  await auth.signOut();
  cachedAccessToken = null;
}

async function parseWorkspaceResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('AUTH_EXPIRED');
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    if (res.status === 403 && /has not been used in project|is disabled/i.test(text)) {
      const urlMatch = text.match(/https:\/\/console\.developers\.google\.com\/[^\s"\\]+/);
      const apiName = /Google Docs API/i.test(text)
        ? 'Google Docs API'
        : /Google Drive API/i.test(text)
          ? 'Google Drive API'
          : 'API do Google Workspace';
      throw new WorkspaceApiDisabledError(apiName, urlMatch?.[0]);
    }
    throw new Error(
      `Falha na comunicação com o Google Docs (${res.status}). ${text.slice(0, 140)}`
    );
  }
  return (await res.json()) as T;
}

/** Verifies a Google Doc by ID using ONLY the Google Docs API (no Drive API required). */
export async function verifyDocById(
  accessToken: string,
  documentId: string
): Promise<LinkedCdeDoc> {
  const existing = loadLinkedDocLocally();
  const res = await fetch(
    `https://docs.googleapis.com/v1/documents/${encodeURIComponent(documentId)}?fields=documentId,title`,
    {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  const doc = await parseWorkspaceResponse<{ documentId: string; title?: string }>(res);
  const linked: LinkedCdeDoc = {
    id: doc.documentId,
    name: doc.title || CDE_DOC_TITLE,
    modifiedTime: existing?.id === doc.documentId ? existing.modifiedTime : undefined,
    webViewLink: buildGoogleDocUrl(doc.documentId),
  };
  saveLinkedDocLocally(linked);
  return linked;
}

/**
 * Finds the linked CDE doc cleanly:
 * 1) Checks the locally stored documentId via Google Docs API (works even if Drive API is disabled).
 * 2) Best-effort lookup via Drive API; if Drive API returns 403 (disabled), silently returns null so
 *    the user can create or link via pure Google Docs API without errors.
 */
export async function findCdeDocument(accessToken: string): Promise<LinkedCdeDoc | null> {
  const saved = loadLinkedDocLocally();
  if (saved) {
    try {
      return await verifyDocById(accessToken, saved.id);
    } catch (err) {
      if (err instanceof Error && err.message === 'AUTH_EXPIRED') throw err;
      if (err instanceof WorkspaceApiDisabledError) throw err;
      // If saved doc was deleted or inaccessible, clear local pointer and fall through
      saveLinkedDocLocally(null);
    }
  }

  try {
    const query = encodeURIComponent(
      `name = '${CDE_DOC_TITLE}' and mimeType = 'application/vnd.google-apps.document' and trashed = false`
    );
    const fields = encodeURIComponent('files(id,name,modifiedTime,webViewLink)');
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&orderBy=modifiedTime desc&pageSize=1`,
      {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    if (res.status === 401) {
      cachedAccessToken = null;
      throw new Error('AUTH_EXPIRED');
    }
    if (!res.ok) {
      // Gracefully ignore Drive API 403/disabled — pure Docs API creation still works!
      return null;
    }

    const data = (await res.json()) as {
      files?: { id: string; name: string; modifiedTime?: string; webViewLink?: string }[];
    };
    const file = data.files?.[0];
    if (!file) return null;

    const linked: LinkedCdeDoc = {
      id: file.id,
      name: file.name,
      modifiedTime: file.modifiedTime,
      webViewLink: buildGoogleDocUrl(file.id),
    };
    saveLinkedDocLocally(linked);
    return linked;
  } catch (err) {
    if (err instanceof Error && err.message === 'AUTH_EXPIRED') throw err;
    return null;
  }
}

export async function createCdeDocument(
  accessToken: string,
  initialBodyText: string
): Promise<LinkedCdeDoc> {
  const createRes = await fetch('https://docs.googleapis.com/v1/documents', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title: CDE_DOC_TITLE }),
  });

  const created = await parseWorkspaceResponse<{ documentId: string; title: string }>(createRes);

  const updateRes = await fetch(
    `https://docs.googleapis.com/v1/documents/${created.documentId}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [
          {
            insertText: {
              location: { index: 1 },
              text: initialBodyText,
            },
          },
        ],
      }),
    }
  );
  await parseWorkspaceResponse(updateRes);

  const linked: LinkedCdeDoc = {
    id: created.documentId,
    name: created.title || CDE_DOC_TITLE,
    modifiedTime: new Date().toISOString(),
    webViewLink: buildGoogleDocUrl(created.documentId),
  };
  saveLinkedDocLocally(linked);
  return linked;
}

async function getDocumentEndIndex(accessToken: string, documentId: string): Promise<number> {
  const res = await fetch(`https://docs.googleapis.com/v1/documents/${documentId}`, {
    cache: 'no-store',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const doc = await parseWorkspaceResponse<{
    body?: { content?: { endIndex?: number }[] };
  }>(res);
  const content = doc.body?.content || [];
  const last = content[content.length - 1];
  return Math.max(1, (last?.endIndex || 2) - 1);
}

export async function appendEntryToCdeDocument(
  accessToken: string,
  documentId: string,
  entryText: string
): Promise<void> {
  const endIndex = await getDocumentEndIndex(accessToken, documentId);
  const res = await fetch(
    `https://docs.googleapis.com/v1/documents/${documentId}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [
          {
            insertText: {
              location: { index: endIndex },
              text: `\n\n${entryText}`,
            },
          },
        ],
      }),
    }
  );
  await parseWorkspaceResponse(res);
}

export async function replaceFullCdeDocument(
  accessToken: string,
  documentId: string,
  fullText: string
): Promise<void> {
  const endIndex = await getDocumentEndIndex(accessToken, documentId);
  const requests: Record<string, unknown>[] = [];
  if (endIndex > 1) {
    requests.push({
      deleteContentRange: {
        range: {
          startIndex: 1,
          endIndex,
        },
      },
    });
  }
  requests.push({
    insertText: {
      location: { index: 1 },
      text: fullText,
    },
  });

  const res = await fetch(
    `https://docs.googleapis.com/v1/documents/${documentId}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ requests }),
    }
  );
  await parseWorkspaceResponse(res);
}
