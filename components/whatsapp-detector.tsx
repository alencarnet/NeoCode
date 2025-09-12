"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { useToast } from "@/hooks/use-toast"
import { MessageCircle, CheckCircle, XCircle, Phone, User, Building, ExternalLink, RefreshCw, Zap } from "lucide-react"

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
}

interface WhatsAppDetectorProps {
  contacts: ContactData[]
  onUpdateContact: (id: string, updates: Partial<ContactData>) => void
}

// Enhanced WhatsApp detection patterns
const WHATSAPP_PATTERNS = [
  // Direct WhatsApp mentions
  /(?:whatsapp|wpp|zap)[\s:]*(?:\+55\s?)?(?:$$?[1-9]{2}$$?\s?)?(?:9\s?)?[0-9]{4}[-\s]?[0-9]{4}/gi,
  // WhatsApp links
  /(?:wa\.me|api\.whatsapp\.com)\/(?:\+?55)?([1-9]{2}9?[0-9]{8})/gi,
  // Phone numbers with WhatsApp indicators
  /(?:cel|celular|móvel|mobile)[\s:]*(?:\+55\s?)?(?:$$?[1-9]{2}$$?\s?)?(?:9\s?)?[0-9]{4}[-\s]?[0-9]{4}/gi,
]

const PHONE_PATTERNS = [
  // Brazilian mobile numbers (starting with 9)
  /(?:\+55\s?)?(?:$$?[1-9]{2}$$?\s?)?9[0-9]{4}[-\s]?[0-9]{4}/g,
  // General phone patterns
  /(?:\+55\s?)?(?:$$?[1-9]{2}$$?\s?)?[0-9]{4,5}[-\s]?[0-9]{4}/g,
]

function detectWhatsAppFromText(text: string): { numbers: string[]; confidence: number } {
  const detectedNumbers: string[] = []
  let totalConfidence = 0

  // Check for explicit WhatsApp mentions
  WHATSAPP_PATTERNS.forEach((pattern) => {
    const matches = text.match(pattern)
    if (matches) {
      matches.forEach((match) => {
        const cleanNumber = match.replace(/[^\d]/g, "")
        if (cleanNumber.length >= 10) {
          detectedNumbers.push(cleanNumber)
          totalConfidence += 0.9 // High confidence for explicit mentions
        }
      })
    }
  })

  // Check mobile phone patterns
  PHONE_PATTERNS.forEach((pattern) => {
    const matches = text.match(pattern)
    if (matches) {
      matches.forEach((match) => {
        const cleanNumber = match.replace(/[^\d]/g, "")
        // Brazilian mobile numbers start with 9 and have 11 digits total
        if (cleanNumber.length === 11 && cleanNumber.charAt(2) === "9") {
          if (!detectedNumbers.includes(cleanNumber)) {
            detectedNumbers.push(cleanNumber)
            totalConfidence += 0.7 // Medium confidence for mobile patterns
          }
        }
      })
    }
  })

  const avgConfidence = detectedNumbers.length > 0 ? totalConfidence / detectedNumbers.length : 0

  return {
    numbers: [...new Set(detectedNumbers)], // Remove duplicates
    confidence: Math.min(avgConfidence, 1.0),
  }
}

function formatWhatsAppNumber(number: string): string {
  // Format Brazilian number: +55 (11) 99999-9999
  if (number.length === 11) {
    return `+55 (${number.slice(0, 2)}) ${number.slice(2, 7)}-${number.slice(7)}`
  }
  return number
}

export function WhatsAppDetector({ contacts, onUpdateContact }: WhatsAppDetectorProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [selectedContacts, setSelectedContacts] = useState<string[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [processingProgress, setProcessingProgress] = useState(0)
  const { toast } = useToast()

  // Filter contacts to show only those with potential WhatsApp
  const whatsappContacts = useMemo(() => {
    return contacts.filter((contact) => {
      // Show contacts that have WhatsApp detected or phone numbers that could be WhatsApp
      return (
        contact.whatsapp ||
        (contact.phone && contact.phone.replace(/[^\d]/g, "").length >= 10) ||
        contact.whatsappStatus
      )
    })
  }, [contacts])

  // Apply search and status filters
  const filteredContacts = useMemo(() => {
    return whatsappContacts.filter((contact) => {
      // Search filter
      const searchMatch =
        !searchTerm ||
        contact.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        contact.phone?.includes(searchTerm) ||
        contact.whatsapp?.includes(searchTerm) ||
        contact.source.toLowerCase().includes(searchTerm.toLowerCase())

      // Status filter
      const statusMatch =
        filterStatus === "all" ||
        (filterStatus === "detected" && contact.whatsappStatus === "detected") ||
        (filterStatus === "verified" && contact.whatsappStatus === "verified") ||
        (filterStatus === "pending" && (!contact.whatsappStatus || contact.whatsappStatus === "pending")) ||
        (filterStatus === "invalid" && contact.whatsappStatus === "invalid")

      return searchMatch && statusMatch
    })
  }, [whatsappContacts, searchTerm, filterStatus])

  const handleBulkDetection = async () => {
    setIsProcessing(true)
    setProcessingProgress(0)

    const contactsToProcess =
      selectedContacts.length > 0 ? contacts.filter((c) => selectedContacts.includes(c.id)) : whatsappContacts

    let processed = 0

    for (const contact of contactsToProcess) {
      // Simulate processing time
      await new Promise((resolve) => setTimeout(resolve, 100))

      let whatsappNumber = contact.whatsapp
      let confidence = 0
      let status: "detected" | "verified" | "invalid" | "pending" = "pending"

      // If no WhatsApp but has phone, try to detect
      if (!whatsappNumber && contact.phone) {
        const phoneText = `${contact.phone} ${contact.name || ""} ${contact.position || ""}`
        const detection = detectWhatsAppFromText(phoneText)

        if (detection.numbers.length > 0) {
          whatsappNumber = formatWhatsAppNumber(detection.numbers[0])
          confidence = detection.confidence
          status = confidence > 0.8 ? "detected" : "pending"
        }
      } else if (whatsappNumber) {
        // Already has WhatsApp, mark as detected with high confidence
        confidence = 0.95
        status = "detected"
      }

      // Update contact with WhatsApp detection results
      onUpdateContact(contact.id, {
        whatsapp: whatsappNumber,
        whatsappStatus: status,
        whatsappConfidence: confidence,
        tags: whatsappNumber && !contact.tags.includes("whatsapp") ? [...contact.tags, "whatsapp"] : contact.tags,
      })

      processed++
      setProcessingProgress((processed / contactsToProcess.length) * 100)
    }

    setIsProcessing(false)
    setSelectedContacts([])

    toast({
      title: "Detecção Concluída",
      description: `${processed} contatos processados para detecção de WhatsApp.`,
    })
  }

  const handleVerifyWhatsApp = (contactId: string, isValid: boolean) => {
    onUpdateContact(contactId, {
      whatsappStatus: isValid ? "verified" : "invalid",
      whatsappConfidence: isValid ? 1.0 : 0.0,
    })

    toast({
      title: isValid ? "WhatsApp Verificado" : "WhatsApp Marcado como Inválido",
      description: "Status do contato atualizado.",
    })
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedContacts(filteredContacts.map((c) => c.id))
    } else {
      setSelectedContacts([])
    }
  }

  const handleSelectContact = (contactId: string, checked: boolean) => {
    if (checked) {
      setSelectedContacts((prev) => [...prev, contactId])
    } else {
      setSelectedContacts((prev) => prev.filter((id) => id !== contactId))
    }
  }

  const getStatusBadge = (contact: ContactData) => {
    const status = contact.whatsappStatus || "pending"
    const confidence = contact.whatsappConfidence || 0

    switch (status) {
      case "verified":
        return (
          <Badge variant="default" className="bg-green-100 text-green-800">
            <CheckCircle className="w-3 h-3 mr-1" />
            Verificado
          </Badge>
        )
      case "detected":
        return (
          <Badge variant="secondary" className="bg-blue-100 text-blue-800">
            <Zap className="w-3 h-3 mr-1" />
            Detectado ({Math.round(confidence * 100)}%)
          </Badge>
        )
      case "invalid":
        return (
          <Badge variant="destructive">
            <XCircle className="w-3 h-3 mr-1" />
            Inválido
          </Badge>
        )
      default:
        return <Badge variant="outline">Pendente</Badge>
    }
  }

  const stats = {
    total: whatsappContacts.length,
    detected: whatsappContacts.filter((c) => c.whatsappStatus === "detected").length,
    verified: whatsappContacts.filter((c) => c.whatsappStatus === "verified").length,
    pending: whatsappContacts.filter((c) => !c.whatsappStatus || c.whatsappStatus === "pending").length,
  }

  return (
    <div className="space-y-4">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total WhatsApp</CardTitle>
            <MessageCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{stats.total}</div>
            <p className="text-xs text-muted-foreground">Contatos com potencial WhatsApp</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Detectados</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.detected}</div>
            <p className="text-xs text-muted-foreground">Automaticamente detectados</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Verificados</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.verified}</div>
            <p className="text-xs text-muted-foreground">Manualmente verificados</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pendentes</CardTitle>
            <RefreshCw className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.pending}</div>
            <p className="text-xs text-muted-foreground">Aguardando processamento</p>
          </CardContent>
        </Card>
      </div>

      {/* Detection Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5" />
              Detecção de WhatsApp
            </span>
            <div className="flex gap-2">
              <Button onClick={handleBulkDetection} disabled={isProcessing} className="bg-accent hover:bg-accent/90">
                {isProcessing ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Processando...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 mr-2" />
                    {selectedContacts.length > 0
                      ? `Detectar Selecionados (${selectedContacts.length})`
                      : "Detectar Todos"}
                  </>
                )}
              </Button>
            </div>
          </CardTitle>
          <CardDescription>Sistema inteligente para detectar números de WhatsApp em contatos extraídos</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isProcessing && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Processando detecção de WhatsApp...</span>
                <span>{Math.round(processingProgress)}%</span>
              </div>
              <Progress value={processingProgress} className="w-full" />
            </div>
          )}

          {/* Search and Filters */}
          <div className="flex gap-4">
            <div className="flex-1">
              <Label htmlFor="search">Buscar contatos</Label>
              <Input
                id="search"
                placeholder="Nome, telefone, WhatsApp..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="w-48">
              <Label htmlFor="status-filter">Status</Label>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos os status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os status</SelectItem>
                  <SelectItem value="pending">Pendentes</SelectItem>
                  <SelectItem value="detected">Detectados</SelectItem>
                  <SelectItem value="verified">Verificados</SelectItem>
                  <SelectItem value="invalid">Inválidos</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* WhatsApp Contacts Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                  <Checkbox
                    checked={selectedContacts.length === filteredContacts.length && filteredContacts.length > 0}
                    onCheckedChange={handleSelectAll}
                  />
                </TableHead>
                <TableHead>
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Nome
                  </div>
                </TableHead>
                <TableHead>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    Telefone
                  </div>
                </TableHead>
                <TableHead>
                  <div className="flex items-center gap-2">
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp
                  </div>
                </TableHead>
                <TableHead>
                  <div className="flex items-center gap-2">
                    <Building className="w-4 h-4" />
                    Cargo
                  </div>
                </TableHead>
                <TableHead>Fonte</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-32">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredContacts.map((contact) => (
                <TableRow key={contact.id}>
                  <TableCell>
                    <Checkbox
                      checked={selectedContacts.includes(contact.id)}
                      onCheckedChange={(checked) => handleSelectContact(contact.id, checked as boolean)}
                    />
                  </TableCell>
                  <TableCell className="font-medium">{contact.name || "Nome não disponível"}</TableCell>
                  <TableCell>
                    {contact.phone ? (
                      <a href={`tel:${contact.phone}`} className="text-accent hover:underline">
                        {contact.phone}
                      </a>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {contact.whatsapp ? (
                      <div className="flex items-center gap-2">
                        <a
                          href={`https://wa.me/${contact.whatsapp.replace(/[^\d]/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-green-600 hover:underline flex items-center gap-1"
                        >
                          {contact.whatsapp}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">{contact.position || "-"}</div>
                      {contact.department && <div className="text-sm text-muted-foreground">{contact.department}</div>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-32 truncate" title={contact.source}>
                      {contact.source}
                    </div>
                  </TableCell>
                  <TableCell>{getStatusBadge(contact)}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {contact.whatsapp && contact.whatsappStatus !== "verified" && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleVerifyWhatsApp(contact.id, true)}
                            title="Marcar como válido"
                          >
                            <CheckCircle className="w-4 h-4 text-green-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleVerifyWhatsApp(contact.id, false)}
                            title="Marcar como inválido"
                          >
                            <XCircle className="w-4 h-4 text-red-600" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {filteredContacts.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nenhum contato WhatsApp encontrado</p>
              <p className="text-sm">Execute a detecção automática ou ajuste os filtros</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
