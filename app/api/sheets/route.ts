import { type NextRequest, NextResponse } from "next/server"

interface ContactData {
  id: string
  name?: string
  email?: string
  phone?: string
  whatsapp?: string
  position?: string
  department?: string
  source: string
  extractionId: string
  verified: boolean
  tags: string[]
  notes?: string
  createdAt: string
  whatsappStatus?: "detected" | "verified" | "invalid" | "pending"
  whatsappConfidence?: number
  icpScore?: number
  prospectingStatus?: "qualified" | "contacted" | "responded" | "converted" | "rejected"
  lastContactDate?: string
}

interface GoogleSheetsConfig {
  spreadsheetId: string
  sheetName: string
  apiKey?: string
}

// Mock Google Sheets API integration
// In a real implementation, you would use the Google Sheets API
async function createGoogleSheet(config: GoogleSheetsConfig, contacts: ContactData[]) {
  try {
    console.log(`[v0] Creating Google Sheet: ${config.sheetName}`)

    // Simulate API call delay
    await new Promise((resolve) => setTimeout(resolve, 2000))

    // In a real implementation, you would:
    // 1. Authenticate with Google Sheets API
    // 2. Create or update the spreadsheet
    // 3. Format the data and write to sheets

    const headers = [
      "ID",
      "Nome",
      "Email",
      "Telefone",
      "WhatsApp",
      "Cargo",
      "Departamento",
      "Fonte",
      "Verificado",
      "Tags",
      "Status WhatsApp",
      "Confiança WhatsApp",
      "Score ICP",
      "Status Prospecção",
      "Última Interação",
      "Notas",
      "Data Criação",
    ]

    const rows = contacts.map((contact) => [
      contact.id,
      contact.name || "",
      contact.email || "",
      contact.phone || "",
      contact.whatsapp || "",
      contact.position || "",
      contact.department || "",
      contact.source,
      contact.verified ? "Sim" : "Não",
      contact.tags.join(", "),
      contact.whatsappStatus || "pending",
      contact.whatsappConfidence?.toString() || "0",
      contact.icpScore?.toString() || "0",
      contact.prospectingStatus || "pending",
      contact.lastContactDate || "",
      contact.notes || "",
      contact.createdAt,
    ])

    console.log(`[v0] Sheet data prepared: ${headers.length} columns, ${rows.length} rows`)

    // Mock successful response
    return {
      success: true,
      spreadsheetId: config.spreadsheetId || `mock_sheet_${Date.now()}`,
      sheetUrl: `https://docs.google.com/spreadsheets/d/${config.spreadsheetId || `mock_sheet_${Date.now()}`}/edit`,
      rowsCreated: rows.length,
      message: "Planilha criada com sucesso",
    }
  } catch (error) {
    console.error("[v0] Google Sheets error:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erro desconhecido ao criar planilha",
    }
  }
}

async function updateGoogleSheet(config: GoogleSheetsConfig, contacts: ContactData[]) {
  try {
    console.log(`[v0] Updating Google Sheet: ${config.spreadsheetId}`)

    // Simulate API call delay
    await new Promise((resolve) => setTimeout(resolve, 1500))

    // In a real implementation, you would:
    // 1. Authenticate with Google Sheets API
    // 2. Clear existing data or append new rows
    // 3. Update the spreadsheet with new contact data

    console.log(`[v0] Updated ${contacts.length} contacts in sheet`)

    return {
      success: true,
      spreadsheetId: config.spreadsheetId,
      sheetUrl: `https://docs.google.com/spreadsheets/d/${config.spreadsheetId}/edit`,
      rowsUpdated: contacts.length,
      message: "Planilha atualizada com sucesso",
    }
  } catch (error) {
    console.error("[v0] Google Sheets update error:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erro ao atualizar planilha",
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const { action, config, contacts } = await request.json()

    if (!action || !config || !contacts) {
      return NextResponse.json({ error: "Parâmetros obrigatórios: action, config, contacts" }, { status: 400 })
    }

    console.log(`[v0] Google Sheets API request: ${action}`)

    let result

    switch (action) {
      case "create":
        result = await createGoogleSheet(config, contacts)
        break
      case "update":
        result = await updateGoogleSheet(config, contacts)
        break
      default:
        return NextResponse.json({ error: 'Ação inválida. Use "create" ou "update"' }, { status: 400 })
    }

    return NextResponse.json(result)
  } catch (error) {
    console.error("[v0] API error:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
