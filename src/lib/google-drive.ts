/**
 * Pick files and folders straight from Google Drive, in the browser.
 *
 * Needs three settings in Vercel (Project → Settings → Environment Variables):
 *   VITE_GOOGLE_CLIENT_ID  OAuth client ID (type "Web application") from Google Cloud
 *   VITE_GOOGLE_API_KEY    API key restricted to the Google Picker API
 *   VITE_GOOGLE_APP_ID     The Google Cloud project number
 * The person signs in with Google each time; nothing is stored by the Hub.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    gapi?: any;
    google?: any;
  }
}

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
const API_KEY = import.meta.env.VITE_GOOGLE_API_KEY as string | undefined;
const APP_ID = import.meta.env.VITE_GOOGLE_APP_ID as string | undefined;
const SCOPE = "https://www.googleapis.com/auth/drive.readonly";
const FOLDER = "application/vnd.google-apps.folder";

/** Google's own formats are downloaded as Office files. */
const EXPORTS: Record<string, { mime: string; ext: string }> = {
  "application/vnd.google-apps.document": { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ext: "docx" },
  "application/vnd.google-apps.spreadsheet": { mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ext: "xlsx" },
  "application/vnd.google-apps.presentation": { mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation", ext: "pptx" },
  "application/vnd.google-apps.drawing": { mime: "image/png", ext: "png" },
};

export const driveConfigured = Boolean(CLIENT_ID && API_KEY);

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Couldn't reach Google. Check your connection."));
    document.head.append(s);
  });
}

let token: { value: string; expires: number } | null = null;

async function accessToken(): Promise<string> {
  if (token && token.expires > Date.now() + 60_000) return token.value;
  await loadScript("https://accounts.google.com/gsi/client");
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      callback: (res: { access_token?: string; expires_in?: number; error?: string }) => {
        if (!res.access_token) return reject(new Error(res.error === "access_denied" ? "Google access was not allowed." : "Google sign-in didn't finish."));
        token = { value: res.access_token, expires: Date.now() + (res.expires_in ?? 3000) * 1000 };
        resolve(res.access_token);
      },
      error_callback: () => reject(new Error("Google sign-in was closed.")),
    });
    client.requestAccessToken({ prompt: token ? "" : "consent" });
  });
}

type Picked = { id: string; name: string; mimeType: string; sizeBytes?: number };

async function openPicker(oauth: string): Promise<Picked[]> {
  await loadScript("https://apis.google.com/js/api.js");
  await new Promise<void>((resolve) => window.gapi.load("picker", { callback: () => resolve() }));
  const picker = window.google.picker;
  return new Promise((resolve) => {
    const view = new picker.DocsView(picker.ViewId.DOCS).setIncludeFolders(true).setSelectFolderEnabled(true).setOwnedByMe(false);
    const shared = new picker.DocsView(picker.ViewId.DOCS).setEnableDrives(true).setIncludeFolders(true).setSelectFolderEnabled(true);
    const builder = new picker.PickerBuilder()
      .addView(view)
      .addView(shared)
      .enableFeature(picker.Feature.MULTISELECT_ENABLED)
      .enableFeature(picker.Feature.SUPPORT_DRIVES)
      .setOAuthToken(oauth)
      .setDeveloperKey(API_KEY)
      .setTitle("Choose files or folders to import")
      .setCallback((data: any) => {
        if (data.action === picker.Action.PICKED) resolve((data.docs ?? []).map((d: any) => ({ id: d.id, name: d.name, mimeType: d.mimeType, sizeBytes: d.sizeBytes ? Number(d.sizeBytes) : undefined })));
        else if (data.action === picker.Action.CANCEL) resolve([]);
      });
    if (APP_ID) builder.setAppId(APP_ID);
    builder.build().setVisible(true);
  });
}

async function listChildren(oauth: string, folderId: string) {
  const out: { id: string; name: string; mimeType: string; size?: string }[] = [];
  let page = "";
  do {
    const q = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
    const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=nextPageToken,files(id,name,mimeType,size)&pageSize=1000&supportsAllDrives=true&includeItemsFromAllDrives=true${page ? `&pageToken=${page}` : ""}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${oauth}` } });
    if (!res.ok) throw new Error("Couldn't read a Drive folder.");
    const body = (await res.json()) as { files: typeof out; nextPageToken?: string };
    out.push(...body.files);
    page = body.nextPageToken ?? "";
  } while (page);
  return out;
}

export type DriveFile = { path: string; size: number; load: () => Promise<Blob> };

function fileFor(oauth: string, f: { id: string; name: string; mimeType: string; size?: number }, folder: string): DriveFile {
  const exp = EXPORTS[f.mimeType];
  const name = exp && !f.name.toLowerCase().endsWith(`.${exp.ext}`) ? `${f.name}.${exp.ext}` : f.name;
  return {
    path: folder ? `${folder}/${name}` : name,
    size: f.size ?? 0,
    load: async () => {
      const url = exp
        ? `https://www.googleapis.com/drive/v3/files/${f.id}/export?mimeType=${encodeURIComponent(exp.mime)}`
        : `https://www.googleapis.com/drive/v3/files/${f.id}?alt=media&supportsAllDrives=true`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${await accessToken().catch(() => oauth)}` } });
      if (!res.ok) throw new Error(res.status === 403 ? "Google wouldn't export this file (it may be too large)" : "Couldn't download from Drive");
      return res.blob();
    },
  };
}

/** Let the person choose files and folders in Drive; folders are walked so their files keep their paths. */
export async function pickFromDrive(onProgress?: (found: number) => void): Promise<DriveFile[]> {
  if (!driveConfigured) throw new Error("Google Drive isn't connected yet.");
  const oauth = await accessToken();
  const picked = await openPicker(oauth);
  const files: DriveFile[] = [];
  const walk = async (folderId: string, path: string, depth: number) => {
    if (depth > 8) return;
    for (const child of await listChildren(oauth, folderId)) {
      if (child.mimeType === FOLDER) await walk(child.id, `${path}/${child.name}`, depth + 1);
      else if (!child.mimeType.startsWith("application/vnd.google-apps.") || EXPORTS[child.mimeType]) {
        files.push(fileFor(oauth, { ...child, size: child.size ? Number(child.size) : 0 }, path));
        onProgress?.(files.length);
      }
      if (files.length >= 600) return;
    }
  };
  for (const p of picked) {
    if (p.mimeType === FOLDER) await walk(p.id, p.name, 0);
    else files.push(fileFor(oauth, { ...p, size: p.sizeBytes }, ""));
  }
  return files;
}
