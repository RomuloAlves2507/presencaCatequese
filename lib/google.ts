import { google } from 'googleapis';

export async function getSheetsInstance() {
  // Limpa aspas residuais e força a quebra de linha correta
  const privateKey = process.env.GOOGLE_PRIVATE_KEY
    ? process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n').replace(/"/g, '')
    : '';

  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_CLIENT_EMAIL?.replace(/"/g, ''),
      private_key: privateKey,
    },
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  // Aguarda a geração explícita do token de autenticação
  const authClient = await auth.getClient();
  
  return google.sheets({ version: 'v4', auth: authClient as any });
}

export const SPREADSHEET_ID = process.env.SPREADSHEET_ID?.replace(/"/g, '');
export const SHEET_NAME = 'PRESENÇA';