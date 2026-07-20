import { NextResponse } from 'next/server';
import { getSheetsInstance, SPREADSHEET_ID, SHEET_NAME } from '@/lib/google';

export async function GET() {
  try {
    const sheets = await getSheetsInstance();
    
    // Busca os Temas (Linha 2, a partir da coluna B)
    const themesResponse = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: `${SHEET_NAME}!B2:Z2`,
    });
    
    // Busca os Nomes (Coluna A, a partir da linha 3)
    const namesResponse = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: `${SHEET_NAME}!A3:A`,
    });

    const themes = themesResponse.data.values?.[0]?.filter(Boolean) || [];
    const names = namesResponse.data.values?.map(row => row[0]).filter(Boolean) || [];

    return NextResponse.json({ themes, names });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Erro ao buscar dados' }, { status: 500 });
  }
}