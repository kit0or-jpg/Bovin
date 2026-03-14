// This service handles interactions with the Google Drive API

// IMPORTANT: Replace with your actual Google Cloud Project credentials
// For this demo to work, you need to create a project in Google Cloud Console,
// enable Google Drive API, and create an OAuth 2.0 Client ID for Web Application.
const CLIENT_ID = 'YOUR_GOOGLE_CLIENT_ID'; // <--- USER MUST REPLACE THIS
const API_KEY = 'YOUR_API_KEY'; // <--- USER MUST REPLACE THIS (Optional for some flows, but good for discovery)
const DISCOVERY_DOC = 'https://www.googleapis.com/discovery/v1/apis/drive/v3/rest';
const SCOPES = 'https://www.googleapis.com/auth/drive.file';
const BACKUP_FILE_NAME = 'bovinetrack_backup.json';

let tokenClient: any;
let gapiInited = false;
let gisInited = false;

declare global {
  interface Window {
    gapi: any;
    google: any;
  }
}

export const initGoogleDrive = (onInitCallback: (available: boolean) => void) => {
  const gapiLoaded = () => {
    window.gapi.load('client', async () => {
      await window.gapi.client.init({
        // apiKey: API_KEY, // Optional
        discoveryDocs: [DISCOVERY_DOC],
      });
      gapiInited = true;
      if (gisInited) onInitCallback(true);
    });
  };

  const gisLoaded = () => {
    tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPES,
      callback: '', // defined later
    });
    gisInited = true;
    if (gapiInited) onInitCallback(true);
  };

  // Check if scripts are loaded
  if (window.gapi) gapiLoaded();
  if (window.google) gisLoaded();
};

export const handleAuthClick = async (): Promise<boolean> => {
  return new Promise((resolve) => {
    if (!tokenClient) {
        console.error("Token client not initialized. Check Client ID.");
        resolve(false);
        return;
    }
    
    tokenClient.callback = async (resp: any) => {
      if (resp.error) {
        throw resp;
      }
      resolve(true);
    };

    if (window.gapi.client.getToken() === null) {
      // Prompt the user to select a Google Account and ask for consent to share their data
      // when establishing a new session.
      tokenClient.requestAccessToken({prompt: 'consent'});
    } else {
      // Skip display of account chooser and consent dialog for an existing session.
      tokenClient.requestAccessToken({prompt: ''});
    }
  });
};

export const handleSignoutClick = () => {
  const token = window.gapi.client.getToken();
  if (token !== null) {
    window.google.accounts.oauth2.revoke(token.access_token);
    window.gapi.client.setToken('');
  }
};

// Find the backup file on Drive
const findBackupFile = async (): Promise<string | null> => {
  try {
    const response = await window.gapi.client.drive.files.list({
      q: `name = '${BACKUP_FILE_NAME}' and trashed = false`,
      fields: 'files(id, name)',
    });
    const files = response.result.files;
    if (files && files.length > 0) {
      return files[0].id;
    }
    return null;
  } catch (err) {
    console.error("Error searching file", err);
    return null;
  }
};

// Save Data (Create or Update)
export const saveToDrive = async (data: any): Promise<boolean> => {
  if (!window.gapi?.client?.drive) return false;

  const fileContent = JSON.stringify(data);
  const fileId = await findBackupFile();
  
  const file = new Blob([fileContent], { type: 'application/json' });
  const metadata = {
    name: BACKUP_FILE_NAME,
    mimeType: 'application/json',
  };

  const accessToken = window.gapi.client.getToken().access_token;
  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', file);

  try {
    if (fileId) {
      // Update
      await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=multipart`, {
        method: 'PATCH',
        headers: new Headers({ 'Authorization': 'Bearer ' + accessToken }),
        body: form,
      });
    } else {
      // Create
      await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: new Headers({ 'Authorization': 'Bearer ' + accessToken }),
        body: form,
      });
    }
    return true;
  } catch (err) {
    console.error("Error saving to Drive", err);
    return false;
  }
};

// Load Data
export const loadFromDrive = async (): Promise<any | null> => {
  const fileId = await findBackupFile();
  if (!fileId) return null;

  try {
    const response = await window.gapi.client.drive.files.get({
      fileId: fileId,
      alt: 'media',
    });
    return response.result;
  } catch (err) {
    console.error("Error loading from Drive", err);
    return null;
  }
};