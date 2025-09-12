"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { useToast } from "@/hooks/use-toast"
import {
  Sheet,
  ExternalLink,
  Upload,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Settings,
  FileSpreadsheet,
} from "lucide-react"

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

interface GoogleSheetsIntegrationProps {
  contacts: ContactData[]
  onSyncComplete?: (result: any) => void
}

interface SheetConfig {
  id: string
  name: string
  spreadsheetId: string
  sheetUrl: string
  lastSync: string
  contactCount: number
  status: "active" | "error" | "syncing"
}

export function GoogleSheetsIntegration({ contacts, onSyncComplete }: GoogleSheetsIntegrationProps) {
  const [sheetName, setSheetName] = useState("")
  const [spreadsheetId, setSpreadsheetId] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncProgress, setSyncProgress] = useState(0)
  const [selectedContacts, setSelectedContacts] = useState<string[]>([])
  const [filterCriteria, setFilterCriteria] = useState("all")
  const { toast } = useToast()

  // Mock existing sheet configurations
  const [sheetConfigs, setSheetConfigs] = useState<SheetConfig[]>([
    {
      id: "1",
      name: "Contatos Principais",
      spreadsheetId: "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms",
      sheetUrl: "https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit",
      lastSync: "2024-01-15T10:30:00Z",
      contactCount: 245,
      status: "active",
    },
  ])

  // Filter contacts based on criteria
  const getFilteredContacts = () => {
    if (selectedContacts.length > 0) {
      return contacts.filter((c) => selectedContacts.includes(c.id))
    }

    switch (filterCriteria) {
      case "whatsapp":
        return contacts.filter((c) => c.whatsapp || c.whatsappStatus === "verified")
      case "verified":
        return contacts.filter((c) => c.verified)
      case "qualified":
        return contacts.filter((c) => c.prospectingStatus === "qualified")
      case "recent":
        const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        return contacts.filter((c) => new Date(c.createdAt) > oneWeekAgo)
      default:
        return contacts
    }
  }

  const handleCreateSheet = async () => {
    if (!sheetName.trim()) {
      toast({
        title: "Nome Obrigatório",
        description: "Por favor, insira um nome para a planilha.",
        variant: "destructive",
      })
      return
    }

    setIsCreating(true)
    setSyncProgress(0)

    try {
      const filteredContacts = getFilteredContacts()

      // Simulate progress
      const progressInterval = setInterval(() => {
        setSyncProgress((prev) => {
          if (prev >= 90) return prev
          return prev + Math.random() * 15
        })
      }, 300)

      console.log("[v0] Creating Google Sheet with", filteredContacts.length, "contacts")

      const response = await fetch("/api/sheets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "create",
          config: {
            sheetName,
            spreadsheetId: spreadsheetId || undefined,
          },
          contacts: filteredContacts,
        }),
      })

      const result = await response.json()

      clearInterval(progressInterval)
      setSyncProgress(100)

      console.log("[v0] Sheet creation result:", result)

      if (result.success) {
        const newConfig: SheetConfig = {
          id: Date.now().toString(),
          name: sheetName,
          spreadsheetId: result.spreadsheetId,
          sheetUrl: result.sheetUrl,
          lastSync: new Date().toISOString(),
          contactCount: filteredContacts.length,
          status: "active",
        }

        setSheetConfigs((prev) => [newConfig, ...prev])
        setSheetName("")
        setSpreadsheetId("")

        toast({
          title: "Planilha Criada",
          description: `${result.rowsCreated} contatos exportados para Google Sheets com sucesso.`,
        })

        if (onSyncComplete) {
          onSyncComplete(result)
        }
      } else {
        toast({
          title: "Erro ao Criar Planilha",
          description: result.error || "Falha na criação da planilha",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("[v0] Sheet creation error:", error)
      toast({
        title: "Erro na Criação",
        description: "Falha na comunicação com o Google Sheets",
        variant: "destructive",
      })
    } finally {
      setIsCreating(false)
      setTimeout(() => setSyncProgress(0), 1000)
    }
  }

  const handleSyncSheet = async (config: SheetConfig) => {
    setIsSyncing(true)
    setSyncProgress(0)

    try {
      const filteredContacts = getFilteredContacts()

      // Simulate progress
      const progressInterval = setInterval(() => {
        setSyncProgress((prev) => {
          if (prev >= 90) return prev
          return prev + Math.random() * 10
        })
      }, 200)

      console.log("[v0] Syncing sheet:", config.spreadsheetId)

      const response = await fetch("/api/sheets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "update",
          config: {
            spreadsheetId: config.spreadsheetId,
            sheetName: config.name,
          },
          contacts: filteredContacts,
        }),
      })

      const result = await response.json()

      clearInterval(progressInterval)
      setSyncProgress(100)

      if (result.success) {
        // Update config
        setSheetConfigs((prev) =>
          prev.map((c) =>
            c.id === config.id
              ? { ...c, lastSync: new Date().toISOString(), contactCount: filteredContacts.length }
              : c,
          ),
        )

        toast({
          title: "Sincronização Concluída",
          description: `${result.rowsUpdated} contatos sincronizados com sucesso.`,
        })
      } else {
        toast({
          title: "Erro na Sincronização",
          description: result.error || "Falha na sincronização",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("[v0] Sync error:", error)
      toast({
        title: "Erro na Sincronização",
        description: "Falha na comunicação com o Google Sheets",
        variant: "destructive",
      })
    } finally {
      setIsSyncing(false)
      setTimeout(() => setSyncProgress(0), 1000)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return (
          <Badge variant="default" className="bg-green-100 text-green-800">
            <CheckCircle className="w-3 h-3 mr-1" />
            Ativo
          </Badge>
        )
      case "syncing":
        return (
          <Badge variant="secondary">
            <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
            Sincronizando
          </Badge>
        )
      case "error":
        return (
          <Badge variant="destructive">
            <AlertCircle className="w-3 h-3 mr-1" />
            Erro
          </Badge>
        )
      default:
        return <Badge variant="outline">Desconhecido</Badge>
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString("pt-BR")
  }

  const filteredContacts = getFilteredContacts()

  return (
    <div className="space-y-6">
      {/* Create New Sheet */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sheet className="w-5 h-5" />
            Integração com Google Sheets
          </CardTitle>
          <CardDescription>Exporte e sincronize seus contatos com planilhas do Google Sheets</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filter Selection */}
          <div className="space-y-2">
            <Label>Contatos para Exportar</Label>
            <Select value={filterCriteria} onValueChange={setFilterCriteria}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione os contatos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os contatos ({contacts.length})</SelectItem>
                <SelectItem value="whatsapp">
                  Apenas com WhatsApp ({contacts.filter((c) => c.whatsapp || c.whatsappStatus === "verified").length})
                </SelectItem>
                <SelectItem value="verified">
                  Apenas verificados ({contacts.filter((c) => c.verified).length})
                </SelectItem>
                <SelectItem value="qualified">
                  Apenas qualificados ({contacts.filter((c) => c.prospectingStatus === "qualified").length})
                </SelectItem>
                <SelectItem value="recent">
                  Últimos 7 dias (
                  {
                    contacts.filter((c) => new Date(c.createdAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
                      .length
                  }
                  )
                </SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">{filteredContacts.length} contatos serão exportados</p>
          </div>

          {/* Sheet Configuration */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sheetName">Nome da Planilha</Label>
              <Input
                id="sheetName"
                placeholder="Ex: Contatos Prospecção Q1 2024"
                value={sheetName}
                onChange={(e) => setSheetName(e.target.value)}
                disabled={isCreating}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="spreadsheetId">ID da Planilha (opcional)</Label>
              <Input
                id="spreadsheetId"
                placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
                value={spreadsheetId}
                onChange={(e) => setSpreadsheetId(e.target.value)}
                disabled={isCreating}
              />
              <p className="text-xs text-muted-foreground">Deixe vazio para criar nova planilha</p>
            </div>
          </div>

          {/* Progress Bar */}
          {(isCreating || isSyncing) && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>{isCreating ? "Criando planilha..." : "Sincronizando dados..."}</span>
                <span>{Math.round(syncProgress)}%</span>
              </div>
              <Progress value={syncProgress} className="w-full" />
            </div>
          )}

          {/* Action Button */}
          <Button
            onClick={handleCreateSheet}
            disabled={!sheetName.trim() || isCreating || isSyncing}
            className="w-full bg-accent hover:bg-accent/90"
          >
            {isCreating ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Criando Planilha...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Criar Nova Planilha
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Existing Sheets */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5" />
            Planilhas Configuradas
          </CardTitle>
          <CardDescription>Gerencie suas integrações existentes com Google Sheets</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {sheetConfigs.map((config) => (
              <div key={config.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-medium">{config.name}</h3>
                    {getStatusBadge(config.status)}
                  </div>
                  <div className="flex gap-4 text-sm text-muted-foreground">
                    <span>{config.contactCount} contatos</span>
                    <span>Última sync: {formatDate(config.lastSync)}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">ID: {config.spreadsheetId}</div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSyncSheet(config)}
                    disabled={isSyncing || isCreating}
                  >
                    <RefreshCw className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`} />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => window.open(config.sheetUrl, "_blank")}>
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                  <Button variant="outline" size="sm">
                    <Settings className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}

            {sheetConfigs.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <Sheet className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Nenhuma planilha configurada</p>
                <p className="text-sm">Crie sua primeira integração com Google Sheets</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Integration Instructions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Como Configurar
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="text-sm space-y-2">
            <p>
              <strong>1. Criar Nova Planilha:</strong>
            </p>
            <ul className="list-disc list-inside ml-4 space-y-1 text-muted-foreground">
              <li>Deixe o campo "ID da Planilha" vazio</li>
              <li>Uma nova planilha será criada automaticamente</li>
              <li>Você receberá o link para acessar a planilha</li>
            </ul>

            <p>
              <strong>2. Usar Planilha Existente:</strong>
            </p>
            <ul className="list-disc list-inside ml-4 space-y-1 text-muted-foreground">
              <li>Copie o ID da planilha da URL (parte após /d/)</li>
              <li>Cole no campo "ID da Planilha"</li>
              <li>Os dados serão adicionados à planilha existente</li>
            </ul>

            <p>
              <strong>3. Sincronização:</strong>
            </p>
            <ul className="list-disc list-inside ml-4 space-y-1 text-muted-foreground">
              <li>Use o botão de sincronização para atualizar dados</li>
              <li>Novos contatos serão adicionados automaticamente</li>
              <li>Contatos existentes serão atualizados</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
