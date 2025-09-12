import { type NextRequest, NextResponse } from "next/server"

interface ContactData {
  name?: string
  email?: string
  phone?: string
  whatsapp?: string
  position?: string
  department?: string
  source: string
}

interface ScrapingResult {
  success: boolean
  data: ContactData[]
  totalContacts: number
  whatsappCount: number
  error?: string
}

// Regex patterns for data extraction
const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g
const PHONE_REGEX = /(?:\+55\s?)?(?:$$[1-9]{2}$$\s?)?(?:9\s?)?[0-9]{4}[-\s]?[0-9]{4}/g
const WHATSAPP_REGEX = /(?:whatsapp|wpp|zap)[\s:]*(?:\+55\s?)?(?:$$[1-9]{2}$$\s?)?(?:9\s?)?[0-9]{4}[-\s]?[0-9]{4}/gi

// Common selectors for different types of institutions
const SELECTORS = {
  university: [
    'a[href*="mailto:"]',
    ".contact",
    ".professor",
    ".docente",
    ".staff",
    ".funcionario",
    ".servidor",
    ".departamento",
    ".coordenacao",
  ],
  government: [".servidor", ".funcionario", ".contato", ".telefone", ".email", ".departamento", ".secretaria"],
  organization: [".team", ".staff", ".contact", ".about", ".equipe", ".contato"],
}

async function extractContactsFromHTML(html: string, url: string): Promise<ContactData[]> {
  const contacts: ContactData[] = []

  // Extract emails
  const emails = html.match(EMAIL_REGEX) || []

  // Extract phones
  const phones = html.match(PHONE_REGEX) || []

  // Extract WhatsApp numbers
  const whatsappMatches = html.match(WHATSAPP_REGEX) || []
  const whatsappNumbers = whatsappMatches.map((match) => match.replace(/(?:whatsapp|wpp|zap)[\s:]*/gi, "").trim())

  // Create contact objects from emails
  emails.forEach((email, index) => {
    const contact: ContactData = {
      email: email.toLowerCase(),
      source: url,
    }

    // Try to extract name from email
    const emailParts = email.split("@")[0]
    if (emailParts.includes(".")) {
      const nameParts = emailParts.split(".")
      contact.name = nameParts.map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ")
    }

    // Associate phone if available
    if (phones[index]) {
      contact.phone = phones[index]
    }

    contacts.push(contact)
  })

  // Add standalone phone numbers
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
    const existingContact = contacts.find((c) => c.phone === whatsapp)
    if (existingContact) {
      existingContact.whatsapp = whatsapp
    } else {
      contacts.push({
        whatsapp,
        source: url,
      })
    }
  })

  return contacts
}

async function scrapeWebsite(url: string): Promise<ScrapingResult> {
  try {
    console.log(`[v0] Starting scrape for: ${url}`)

    // Validate URL
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      url = "https://" + url
    }

    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
      },
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const html = await response.text()
    console.log(`[v0] HTML content length: ${html.length}`)

    // Extract contacts from HTML
    const contacts = await extractContactsFromHTML(html, url)

    // Count WhatsApp contacts
    const whatsappCount = contacts.filter((c) => c.whatsapp).length

    console.log(`[v0] Extracted ${contacts.length} contacts, ${whatsappCount} with WhatsApp`)

    return {
      success: true,
      data: contacts,
      totalContacts: contacts.length,
      whatsappCount,
    }
  } catch (error) {
    console.error("[v0] Scraping error:", error)
    return {
      success: false,
      data: [],
      totalContacts: 0,
      whatsappCount: 0,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json()

    if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 })
    }

    console.log(`[v0] Received scraping request for: ${url}`)

    const result = await scrapeWebsite(url)

    return NextResponse.json(result)
  } catch (error) {
    console.error("[v0] API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
