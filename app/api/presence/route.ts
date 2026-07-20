import { NextResponse } from 'next/server';
import { getSheetsInstance, SPREADSHEET_ID, SHEET_NAME } from '@/lib/google';

function getColLetter(index: number) {
  let temp, letter = '';
  let col = index + 2; // Começa na coluna B (índice 2)
  while (col > 0) {
    temp = (col - 1) % 26;
    letter = String.fromCharCode(temp + 65) + letter;
    col = (col - temp - 1) / 26;
  }
  return letter;
}

export async function POST(req: Request) {
  try {
    const { name, theme } = await req.json();
    const sheets = await getSheetsInstance();

    const themesRes = await sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: `${SHEET_NAME}!B2:Z2` });
    const namesRes = await sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: `${SHEET_NAME}!A3:A` });

    const themes = themesRes.data.values?.[0] || [];
    const names = namesRes.data.values?.map(r => r[0]) || [];

    // Limpa os textos (tira espaços no final e ignora maiúsculas/minúsculas)
    const cleanSearchName = name.trim().toLowerCase();
    const cleanSearchTheme = theme.trim().toLowerCase();

    const colIndex = themes.findIndex(t => t?.trim().toLowerCase() === cleanSearchTheme);
    const rowIndex = names.findIndex(n => n?.trim().toLowerCase() === cleanSearchName);

    if (colIndex === -1) return NextResponse.json({ error: 'Tema do encontro não encontrado na planilha.' }, { status: 400 });
    if (rowIndex === -1) return NextResponse.json({ error: 'Nome do catequizando não encontrado na coluna A.' }, { status: 400 });

    const cellRange = `${SHEET_NAME}!${getColLetter(colIndex)}${rowIndex + 3}`; // rowIndex + 3 porque começa na A3

    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: cellRange,
      valueInputOption: 'USER_ENTERED',
      requestBody: { values: [['PRESENTE']] },
    });

    // Retorna o nome original da planilha para ficar bonito na tela (com as maiúsculas certas)
    return NextResponse.json({ success: true, name: names[rowIndex] });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Erro interno no servidor ao registrar.' }, { status: 500 });
  }
}