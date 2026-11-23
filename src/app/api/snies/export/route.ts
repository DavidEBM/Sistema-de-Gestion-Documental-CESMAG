import { readFile } from "node:fs/promises";
import path from "node:path";
import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import {
  createEmptySniesRow,
  getSniesSelectOptions,
  SNIES_COLUMN_DEFINITIONS,
  SNIES_SELECT_OPTIONS,
  type SniesColumnDefinition,
  type SniesRow,
  type SniesSelectKey,
} from "@/lib/snies-schema";

const LAST_TEMPLATE_ROW = 206;
const FIRST_DATA_ROW = 7;
const LIST_SHEET_NAME = "Listas";
const SHEET_NAME = "SNIES";
const BRAND_BLUE = "214C91";
const NAVY = "08162E";
const LIGHT_BLUE = "EAF2FC";
const BORDER_BLUE = "C9D8EB";
const WHITE = "FFFFFF";
const INPUT_YELLOW = "FFF8D8";

type ExportBody = {
  fileTitle?: unknown;
  createdAt?: unknown;
  row?: Partial<SniesRow>;
  rows?: Array<Partial<SniesRow>>;
};

function asText(value: unknown) {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function normalizeRow(value: Partial<SniesRow> | undefined): SniesRow {
  const defaults = createEmptySniesRow();
  const source = value ?? {};
  return Object.fromEntries(
    Object.keys(defaults).map((key) => [key, asText(source[key as keyof SniesRow])]),
  ) as SniesRow;
}

function safeFileName(value: string) {
  return value.trim().replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ") || "snies";
}

function toExcelColumn(columnNumber: number) {
  let value = columnNumber;
  let result = "";
  while (value > 0) {
    const remainder = (value - 1) % 26;
    result = String.fromCharCode(65 + remainder) + result;
    value = Math.floor((value - 1) / 26);
  }
  return result;
}

function toNumber(value: string) {
  if (!value.trim()) return null;
  const normalized = value.replace(/\D/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function toDate(value: string) {
  if (!value.trim()) return null;
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toCreatedAt(value: unknown) {
  const parsed = new Date(asText(value));
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function formatCreatedAt(value: Date) {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(value);
}

function valueForCell(column: SniesColumnDefinition, row: SniesRow, rowNumber: number, lastColumn: string) {
  if (column.key === "no") {
    const hasContent = Object.values(row).some((value) => value.trim() !== "");
    return {
      formula: `IF(COUNTA(B${rowNumber}:${lastColumn}${rowNumber})=0,"",ROW()-6)`,
      result: hasContent ? rowNumber - 6 : "",
    };
  }

  const value = row[column.key];
  if (!value) return null;
  if (column.kind === "date") return toDate(value);
  if (column.kind === "number" || column.kind === "currency") return toNumber(value);
  if (column.kind === "url" && /^https?:\/\//i.test(value)) return { text: value, hyperlink: value };
  return value;
}

function setCellBorder(cell: ExcelJS.Cell, color = BORDER_BLUE) {
  cell.border = {
    top: { style: "thin", color: { argb: color } },
    left: { style: "thin", color: { argb: color } },
    bottom: { style: "thin", color: { argb: color } },
    right: { style: "thin", color: { argb: color } },
  };
}

function addValidation(cell: ExcelJS.Cell, formula: string) {
  cell.dataValidation = {
    type: "list",
    allowBlank: true,
    formulae: [formula],
    showErrorMessage: true,
    errorTitle: "Valor no válido",
    error: "Selecciona un valor de la lista definida para este campo.",
  };
}

function addNumericValidation(cell: ExcelJS.Cell, decimal = false) {
  cell.dataValidation = {
    type: decimal ? "decimal" : "whole",
    operator: "greaterThanOrEqual",
    allowBlank: true,
    formulae: [0],
    showErrorMessage: true,
    errorTitle: "Número no válido",
    error: "Ingresa un número igual o mayor que cero.",
  };
}

function addNamedLists(workbook: ExcelJS.Workbook, listSheet: ExcelJS.Worksheet) {
  const listKeys: SniesSelectKey[] = ["year", ...Object.keys(SNIES_SELECT_OPTIONS) as SniesSelectKey[]];
  const names = new Map<SniesSelectKey, string>();

  listKeys.forEach((key, index) => {
    const columnNumber = index + 1;
    const columnLetter = toExcelColumn(columnNumber);
    const values = getSniesSelectOptions(key);
    const rangeName = `SNIES_${key.replace(/([a-z])([A-Z])/g, "$1_$2").toUpperCase()}`;
    listSheet.getCell(1, columnNumber).value = key;
    values.forEach((value, valueIndex) => {
      const cell = listSheet.getCell(valueIndex + 2, columnNumber);
      cell.value = key === "year" ? Number(value) : value;
    });
    workbook.definedNames.add(`'${LIST_SHEET_NAME}'!$${columnLetter}$2:$${columnLetter}$${values.length + 1}`, rangeName);
    names.set(key, rangeName);
  });

  listSheet.state = "veryHidden";
  listSheet.properties.showGridLines = false;
  return names;
}

async function createWorkbook(body: ExportBody) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SIGED - Universidad CESMAG";
  workbook.lastModifiedBy = "SIGED - Universidad CESMAG";
  workbook.created = new Date();
  workbook.modified = new Date();
  workbook.title = "REPORTE INFORMACIÓN ESTADÍSTICA, DE GESTIÓN Y SNIES";
  workbook.subject = "Formato SNIES";
  workbook.calcProperties.fullCalcOnLoad = true;

  const worksheet = workbook.addWorksheet(SHEET_NAME);
  const listSheet = workbook.addWorksheet(LIST_SHEET_NAME);
  const names = addNamedLists(workbook, listSheet);
  const rows = body.rows?.length
    ? body.rows.map(normalizeRow)
    : body.row
      ? [normalizeRow(body.row)]
      : [];
  const finalTemplateRow = Math.max(LAST_TEMPLATE_ROW, FIRST_DATA_ROW + rows.length - 1);
  const lastColumn = toExcelColumn(SNIES_COLUMN_DEFINITIONS.length);

  worksheet.properties.showGridLines = false;
  worksheet.views = [{ state: "frozen", xSplit: 1, ySplit: 6, topLeftCell: "B7", activeCell: "B7" }];
  worksheet.autoFilter = `A6:${lastColumn}${finalTemplateRow}`;
  worksheet.pageSetup = {
    orientation: "landscape",
    paperSize: 9,
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    horizontalDpi: 300,
    verticalDpi: 300,
    margins: { left: 0.25, right: 0.25, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 },
  };

  for (let columnNumber = 1; columnNumber <= SNIES_COLUMN_DEFINITIONS.length; columnNumber += 1) {
    worksheet.getColumn(columnNumber).width = SNIES_COLUMN_DEFINITIONS[columnNumber - 1].width;
  }

  worksheet.mergeCells("A1:D3");
  worksheet.mergeCells("E1:AL3");
  worksheet.mergeCells("AM1:AT1");
  worksheet.mergeCells("AM2:AT2");
  worksheet.mergeCells("AM3:AT3");
  worksheet.getCell("E1").value = "REPORTE INFORMACIÓN ESTADÍSTICA, DE GESTIÓN Y SNIES\nSERVICIOS DE EXTENSIÓN";
  worksheet.getCell("AM1").value = "CÓDIGO: EVG-GS-ID-002";
  worksheet.getCell("AM2").value = "VERSIÓN: 1";
  worksheet.getCell("AM3").value = `FECHA: ${formatCreatedAt(toCreatedAt(body.createdAt))}`;

  for (let rowNumber = 1; rowNumber <= 3; rowNumber += 1) {
    worksheet.getRow(rowNumber).height = rowNumber === 1 ? 32 : 26;
    for (let columnNumber = 1; columnNumber <= SNIES_COLUMN_DEFINITIONS.length; columnNumber += 1) {
      const cell = worksheet.getCell(rowNumber, columnNumber);
      cell.font = { name: "Arial", size: 10, color: { argb: NAVY } };
      cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
      setCellBorder(cell, BORDER_BLUE);
    }
  }
  worksheet.getCell("E1").font = { name: "Arial", size: 18, bold: true, color: { argb: BRAND_BLUE } };
  worksheet.getCell("E1").alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  for (const address of ["AM1", "AM2", "AM3"]) {
    const cell = worksheet.getCell(address);
    cell.font = { name: "Arial", size: 10, bold: true, color: { argb: NAVY } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: LIGHT_BLUE } };
    cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
  }

  const logoPath = path.join(process.cwd(), "src", "public", "logo", "Unicesmag Logo Banner.png");
  const logoBuffer = await readFile(logoPath);
  const logoId = workbook.addImage({ base64: `data:image/png;base64,${logoBuffer.toString("base64")}`, extension: "png" });
  worksheet.addImage(logoId, "A1:D3");

  const headerRow = worksheet.getRow(6);
  headerRow.height = 74;
  SNIES_COLUMN_DEFINITIONS.forEach((column, index) => {
    const cell = headerRow.getCell(index + 1);
    cell.value = column.header;
    cell.font = { name: "Arial", size: 9, bold: true, color: { argb: WHITE } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: BRAND_BLUE } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    setCellBorder(cell, WHITE);
  });

  for (let rowNumber = FIRST_DATA_ROW; rowNumber <= finalTemplateRow; rowNumber += 1) {
    const eventRow = rows[rowNumber - FIRST_DATA_ROW];
    const values = eventRow
      ? SNIES_COLUMN_DEFINITIONS.map((column) => valueForCell(column, eventRow, rowNumber, lastColumn))
      : SNIES_COLUMN_DEFINITIONS.map((column) => column.key === "no"
        ? { formula: `IF(COUNTA(B${rowNumber}:${lastColumn}${rowNumber})=0,"",ROW()-6)`, result: "" }
        : null);
    const dataRow = worksheet.addRow(values);
    dataRow.height = 42;
    dataRow.eachCell({ includeEmpty: true }, (cell, columnNumber) => {
      cell.font = { name: "Arial", size: 9, color: { argb: NAVY } };
      cell.alignment = { vertical: "top", horizontal: columnNumber === 1 ? "center" : "left", wrapText: true };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: eventRow ? WHITE : INPUT_YELLOW } };
      setCellBorder(cell);
    });

    SNIES_COLUMN_DEFINITIONS.forEach((column, index) => {
      const cell = dataRow.getCell(index + 1);
      if (column.kind === "date") cell.numFmt = "dd/mm/yyyy";
      if (column.kind === "currency") cell.numFmt = '"$"#,##0';
      if (column.key === "no") {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: LIGHT_BLUE } };
        cell.font = { name: "Arial", size: 9, bold: true, color: { argb: BRAND_BLUE } };
        return;
      }
      if (column.optionsKey) {
        const rangeName = names.get(column.optionsKey);
        if (rangeName) addValidation(cell, rangeName);
      } else if (column.kind === "number") {
        addNumericValidation(cell);
      } else if (column.kind === "currency") {
        addNumericValidation(cell, true);
      }
    });
  }

  worksheet.getCell("A7").font = { name: "Arial", size: 9, bold: true, color: { argb: BRAND_BLUE } };
  worksheet.getCell("A7").alignment = { vertical: "middle", horizontal: "center" };

  return workbook;
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as ExportBody;
    const workbook = await createWorkbook(body);
    const buffer = await workbook.xlsx.writeBuffer();
    const fileName = `${safeFileName(asText(body.fileTitle))}.xlsx`;

    return new Response(buffer as BodyInit, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${fileName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("No fue posible generar el formato SNIES", error);
    return NextResponse.json({ error: "No fue posible generar el formato SNIES." }, { status: 500 });
  }
}
