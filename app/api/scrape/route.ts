import { type NextRequest, NextResponse } from "next/server"

interface ContactData {
  name?: string
  email?: string
  phone?: string
  whatsapp?: string
  position?: string
  department?: string
  source: string
  id?: string
  extractionId?: string
  verified?: boolean
  tags?: string[]
  createdAt?: string
  whatsappStatus?: string
  whatsappConfidence?: number
}

interface ScrapingResult {
  success: boolean
  data: ContactData[]
  totalContacts: number
  whatsappCount: number
  error?: string
  progress?: number
  status?: string
}

const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g
const PHONE_REGEX = /(?:\+55\s?)?$$[1-9]{2}$$\s?(?:9\s?)?[0-9]{4}[-\s]?[0-9]{4}/g
const WHATSAPP_REGEX = /(?:whatsapp|wpp|zap)[\s:]*(?:\+55\s?)?$$[1-9]{2}$$\s?(?:9\s?)?[0-9]{4}[-\s]?[0-9]{4}/gi

const ENHANCED_SELECTORS = {
  university: {
    contacts: [".contact", ".contato", ".professor", ".docente", ".staff", ".funcionario", ".servidor"],
    departments: [".departamento", ".coordenacao", ".diretoria", ".reitoria", ".pro-reitoria"],
    people: [".equipe", ".corpo-docente", ".pesquisador", ".coordenador"],
    info: [".telefone", ".email", ".endereco", ".ramal"],
  },
  government: {
    contacts: [".servidor", ".funcionario", ".contato", ".responsavel"],
    departments: [".secretaria", ".gabinete", ".diretoria", ".coordenacao"],
    people: [".gestor", ".diretor", ".secretario", ".coordenador"],
    info: [".telefone", ".email", ".cargo", ".funcao"],
  },
  lattes: {
    contacts: [".nome", ".pesquisador", ".autor"],
    departments: [".instituicao", ".vinculo", ".afiliacao"],
    people: [".curriculo", ".perfil", ".dados-pessoais"],
    info: [".email", ".telefone", ".endereco", ".formacao"],
  },
}

const ENHANCED_NAME_PATTERNS = [
  /(?:prof\.?|dr\.?|dra\.?|coordenador|coordenadora|diretor|diretora|reitor|reitora|secretário|secretária)\s+([A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][a-záàâãéêíóôõúç]+(?:\s+[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][a-záàâãéêíóôõúç]+)*)/gi,
  /([A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][a-záàâãéêíóôõúç]+(?:\s+[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][a-záàâãéêíóôõúç]+)*)\s*[-–]\s*(?:prof\.?|dr\.?|coordenador|diretor|reitor|secretário)/gi,
  /nome:\s*([A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][a-záàâãéêíóôõúç]+(?:\s+[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][a-záàâãéêíóôõúç]+)*)/gi,
]

const ENHANCED_POSITION_PATTERNS = [
  /(?:cargo|função|posição):\s*([^,\n]+)/gi,
  /(professor|coordenador|diretor|reitor|secretário|gestor|responsável|chefe|supervisor)[^,\n]*/gi,
  /(?:dr\.?|dra\.?|prof\.?)\s*([^,\n]+)/gi,
]

class RequestQueue {
  private queue: Array<() => Promise<any>> = []
  private processing = false
  private readonly maxConcurrent = 3
  private readonly delayBetweenRequests = 2000 // 2 seconds

  async add<T>(request: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push(async () => {
        try {
          const result = await request()
          resolve(result)
        } catch (error) {
          reject(error)
        }
      })
      this.process()
    })
  }

  private async process() {
    if (this.processing || this.queue.length === 0) return

    this.processing = true

    while (this.queue.length > 0) {
      const batch = this.queue.splice(0, this.maxConcurrent)
      await Promise.all(batch.map((request) => request()))

      if (this.queue.length > 0) {
        await new Promise((resolve) => setTimeout(resolve, this.delayBetweenRequests))
      }
    }

    this.processing = false
  }
}

const requestQueue = new RequestQueue()

async function extractContactsFromHTML(
  html: string,
  url: string,
  sourceType: string,
  searchTerms: string[] = [],
): Promise<ContactData[]> {
  const contacts: ContactData[] = []

  // Filter content by search terms if provided
  let filteredHtml = html
  if (searchTerms.length > 0) {
    const searchRegex = new RegExp(searchTerms.join("|"), "gi")
    const htmlLines = html.split("\n")
    filteredHtml = htmlLines.filter((line) => searchRegex.test(line)).join("\n")
  }

  const emails = [...new Set(filteredHtml.match(EMAIL_REGEX) || [])]
  const phones = [...new Set(filteredHtml.match(PHONE_REGEX) || [])]
  const whatsappMatches = filteredHtml.match(WHATSAPP_REGEX) || []
  const whatsappNumbers = [
    ...new Set(whatsappMatches.map((match) => match.replace(/(?:whatsapp|wpp|zap)[\s:]*/gi, "").trim())),
  ]

  // Enhanced name extraction
  const nameMatches: string[] = []
  ENHANCED_NAME_PATTERNS.forEach((pattern) => {
    const matches = filteredHtml.match(pattern) || []
    nameMatches.push(...matches.map((match) => match.replace(/^(prof\.?|dr\.?|dra\.?)[\s-]*/i, "").trim()))
  })

  // Enhanced position extraction
  const positionMatches: string[] = []
  ENHANCED_POSITION_PATTERNS.forEach((pattern) => {
    const matches = filteredHtml.match(pattern) || []
    positionMatches.push(...matches.map((match) => match.trim()))
  })

  // Create contacts from emails with enhanced matching
  emails.forEach((email, index) => {
    const contact: ContactData = {
      email: email.toLowerCase(),
      source: url,
    }

    // Enhanced name extraction from email
    const emailParts = email.split("@")[0]
    if (emailParts.includes(".")) {
      const nameParts = emailParts.split(".")
      contact.name = nameParts.map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ")
    }

    // Match with extracted names (improved algorithm)
    const contextWindow = 200 // characters around email
    const emailIndex = html.indexOf(email)
    if (emailIndex !== -1) {
      const context = html.substring(
        Math.max(0, emailIndex - contextWindow),
        Math.min(html.length, emailIndex + contextWindow),
      )

      for (const namePattern of ENHANCED_NAME_PATTERNS) {
        const nameMatch = context.match(namePattern)
        if (nameMatch && nameMatch[1]) {
          contact.name = nameMatch[1].trim()
          break
        }
      }

      for (const positionPattern of ENHANCED_POSITION_PATTERNS) {
        const positionMatch = context.match(positionPattern)
        if (positionMatch && positionMatch[1]) {
          contact.position = positionMatch[1].trim()
          break
        }
      }
    }

    // Associate phone if available
    if (phones[index]) {
      contact.phone = phones[index]
    }

    // Determine department based on source type and context
    if (sourceType === "university") {
      const deptMatch = html.match(/(?:departamento|faculdade|instituto)[\s:]*([^,\n]+)/gi)
      if (deptMatch && deptMatch[0]) {
        contact.department = deptMatch[0].replace(/(?:departamento|faculdade|instituto)[\s:]*/gi, "").trim()
      }
    }

    contacts.push(contact)
  })

  // Add standalone phones
  phones.forEach((phone) => {
    if (!contacts.some((c) => c.phone === phone)) {
      contacts.push({
        phone,
        source: url,
      })
    }
  })

  // Add WhatsApp numbers
  whatsappNumbers.forEach((whatsapp) => {
    const existingContact = contacts.find((c) => c.phone === whatsapp || c.email)
    if (existingContact) {
      existingContact.whatsapp = whatsapp
      existingContact.whatsappStatus = "detected"
      existingContact.whatsappConfidence = 0.9
    } else {
      contacts.push({
        whatsapp,
        source: url,
        whatsappStatus: "detected",
        whatsappConfidence: 0.85,
      })
    }
  })

  return contacts
}

async function scrapeWebsite(
  url: string,
  sourceType = "organization",
  searchTerms: string[] = [],
): Promise<ScrapingResult> {
  return requestQueue.add(async () => {
    try {
      console.log(`[v0] Starting scrape for: ${url}`)

      let normalizedUrl = url.trim()
      if (!normalizedUrl.startsWith("http://") && !normalizedUrl.startsWith("https://")) {
        normalizedUrl = "https://" + normalizedUrl
      }

      const headers = {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
        "Accept-Encoding": "gzip, deflate, br",
        DNT: "1",
        Connection: "keep-alive",
        "Upgrade-Insecure-Requests": "1",
        "Sec-Fetch-Dest": "document",
        "Sec-Fetch-Mode": "navigate",
        "Sec-Fetch-Site": "none",
        "Cache-Control": "max-age=0",
      }

      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 15000) // Reduced timeout to 15s

      console.log(`[v0] Fetching: ${normalizedUrl}`)

      const response = await fetch(normalizedUrl, {
        headers,
        signal: controller.signal,
        redirect: "follow", // Follow redirects
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const html = await response.text()
      console.log(`[v0] Received HTML content: ${html.length} characters`)

      if (html.length < 100) {
        throw new Error("Received content too short, might be blocked or invalid")
      }

      const contacts = await extractContactsFromHTML(html, normalizedUrl, sourceType, searchTerms)

      // Enhanced contact processing
      const processedContacts = contacts.map((contact) => ({
        ...contact,
        id: Math.random().toString(36).substr(2, 9),
        extractionId: Math.random().toString(36).substr(2, 9),
        verified: false,
        tags: [sourceType, ...(searchTerms.length > 0 ? ["filtered"] : [])],
        createdAt: new Date().toISOString(),
        whatsappStatus: contact.whatsapp ? "detected" : "not_found",
        whatsappConfidence: contact.whatsapp ? contact.whatsappConfidence || 0.85 : 0,
      }))

      const whatsappCount = processedContacts.filter((c) => c.whatsapp).length

      console.log(`[v0] Extraction complete: ${processedContacts.length} contacts, ${whatsappCount} with WhatsApp`)

      return {
        success: true,
        data: processedContacts,
        totalContacts: processedContacts.length,
        whatsappCount,
        status: "completed",
      }
    } catch (error) {
      console.error(`[v0] Scraping error for ${url}:`, error)
      return {
        success: false,
        data: [],
        totalContacts: 0,
        whatsappCount: 0,
        error: error instanceof Error ? error.message : "Unknown error occurred",
        status: "failed",
      }
    }
  })
}

export async function POST(request: NextRequest) {
  try {
    const { url, sourceType, searchTerms } = await request.json()

    if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 })
    }

    console.log(`[v0] Received scraping request for: ${url} (type: ${sourceType})`)

    if (searchTerms && searchTerms.length > 0) {
      console.log(`[v0] Using search terms: ${searchTerms.join(", ")}`)
    }

    const result = await scrapeWebsite(url, sourceType, searchTerms || [])

    return NextResponse.json(result)
  } catch (error) {
    console.error("[v0] API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
