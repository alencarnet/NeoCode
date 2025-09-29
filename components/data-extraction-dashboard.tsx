"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { useToast } from "@/hooks/use-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  Download,
  Database,
  Globe,
  MessageCircle,
  Users,
  BarChart3,
  Settings,
  Pause,
  RefreshCw,
  Sheet,
  GraduationCap,
  Building2,
  FileText,
  Search,
  Zap,
  Clock,
  CheckCircle,
  AlertCircle,
  Plus,
  X,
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

interface ExtractionData {
  id: string
  source: string
  type: "university" | "organization" | "government"
  contacts: number
  whatsapp: number
  status: "completed" | "processing" | "pending" | "error"
  lastUpdated: string
  data?: ContactData[]
  error?: string
}

const dataSourceTemplates = {
  university: {
    name: "Universidades e Instituições Educacionais",
    icon: GraduationCap,
    examples: [
      "Sites oficiais das universidades (UFC, IFCE, UFRJ, USP)",
      "Páginas de pró-reitorias e coordenadorias",
      "Departamentos e contatos de acessibilidade",
      "Portais de transparência do MEC",
      "Plataforma Lattes / CNPq",
    ],
    extractableData: ["Nome do coordenador", "Cargo", "E-mail", "Telefone", "Departamento"],
    suggestedUrls: [
      "https://www.usp.br/",
      "https://www.ufc.br/",
      "https://www.transparencia.mec.gov.br/",
      "http://lattes.cnpq.br/",
    ],
  },
  government: {
    name: "Órgãos Públicos e Secretarias",
    icon: Building2,
    examples: [
      "Portais da transparência (municipal, estadual, federal)",
      "Sites oficiais de prefeituras e governos estaduais",
      "Secretarias e departamentos governamentais",
      "Diários Oficiais",
    ],
    extractableData: ["Nome do gestor", "Cargo", "Órgão", "Projetos", "Orçamento"],
    suggestedUrls: ["https://www.transparencia.gov.br/", "https://www.prefeitura.sp.gov.br/", "https://www.gov.br/"],
  },
  lattes: {
    name: "Plataforma Lattes / CNPq",
    icon: FileText,
    examples: [
      "Currículos de gestores e professores",
      "Áreas de atuação e especialização",
      "Cargos e posições acadêmicas",
      "Histórico profissional",
    ],
    extractableData: ["Nome completo", "Instituição", "Área de atuação", "Contatos", "Formação"],
    suggestedUrls: ["http://lattes.cnpq.br/"],
  },
}

export function DataExtractionDashboard() {
  const [extractionUrl, setExtractionUrl] = useState("")
  const [selectedSourceType, setSelectedSourceType] = useState<string>("")
  const [searchTerms, setSearchTerms] = useState("")
  const [isExtracting, setIsExtracting] = useState(false)
  const [extractionProgress, setExtractionProgress] = useState(0)
  const [realTimeLog, setRealTimeLog] = useState<string[]>([])
  const [extractedContacts, setExtractedContacts] = useState<ContactData[]>([])
  const [searchFilter, setSearchFilter] = useState("")
  const [batchUrls, setBatchUrls] = useState<string[]>([])
  const [currentBatchUrl, setCurrentBatchUrl] = useState("")
  const [streamingStatus, setStreamingStatus] = useState<"idle" | "connecting" | "streaming" | "completed" | "error">(
    "idle",
  )
  const [realTimeStats, setRealTimeStats] = useState({
    processedUrls: 0,
    totalUrls: 0,
    currentUrl: "",
    contactsFound: 0,
    whatsappFound: 0,
    avgProcessingTime: 0,
  })
  const [advancedSettings, setAdvancedSettings] = useState({
    timeout: 30,
    maxRetries: 3,
    delayBetweenRequests: 2,
    enableDeepScan: false,
    extractImages: false,
  })

  const eventSourceRef = useRef<EventSource | null>(null)
  const { toast } = useToast()

  const handleStartAdvancedExtraction = async () => {
    if (!extractionUrl && batchUrls.length === 0) {
      toast({
        title: "URL Obrigatória",
        description: "Insira pelo menos uma URL para extrair dados.",
        variant: "destructive",
      })
      return
    }

    if (!selectedSourceType) {
      toast({
        title: "Tipo de Fonte Obrigatório",
        description: "Selecione o tipo de fonte para otimizar a extração.",
        variant: "destructive",
      })
      return
    }

    const urlsToProcess = extractionUrl ? [extractionUrl, ...batchUrls] : batchUrls

    setIsExtracting(true)
    setStreamingStatus("connecting")
    setExtractionProgress(0)
    setRealTimeLog([])
    setRealTimeStats({
      processedUrls: 0,
      totalUrls: urlsToProcess.length,
      currentUrl: "",
      contactsFound: 0,
      whatsappFound: 0,
      avgProcessingTime: 0,
    })

    try {
      eventSourceRef.current = new EventSource("/api/scrape/stream")

      eventSourceRef.current.onopen = () => {
        setStreamingStatus("streaming")
        setRealTimeLog((prev) => [...prev, "🔗 Conexão estabelecida com o servidor"])
      }

      eventSourceRef.current.onmessage = (event) => {
        const data = JSON.parse(event.data)

        switch (data.type) {
          case "progress":
            setExtractionProgress(data.progress)
            setRealTimeStats((prev) => ({
              ...prev,
              currentUrl: data.currentUrl,
              processedUrls: Math.floor((data.progress / 100) * prev.totalUrls),
            }))
            setRealTimeLog((prev) => [...prev, `⚡ ${data.status}`])
            break

          case "url_complete":
            setRealTimeStats((prev) => ({
              ...prev,
              contactsFound: prev.contactsFound + data.contacts,
              whatsappFound: prev.whatsappFound + data.whatsapp,
            }))
            setRealTimeLog((prev) => [...prev, `✅ ${data.url}: ${data.contacts} contatos, ${data.whatsapp} WhatsApp`])
            break

          case "complete":
            setStreamingStatus("completed")
            setExtractionProgress(100)
            setRealTimeLog((prev) => [
              ...prev,
              `🎉 Extração concluída! Total: ${data.totalContacts} contatos, ${data.totalWhatsapp} WhatsApp`,
            ])
            toast({
              title: "Extração Concluída",
              description: `${data.totalContacts} contatos extraídos com sucesso!`,
            })
            break

          case "error":
            setStreamingStatus("error")
            setRealTimeLog((prev) => [...prev, `❌ Erro: ${data.error}`])
            toast({
              title: "Erro na Extração",
              description: data.error,
              variant: "destructive",
            })
            break
        }
      }

      eventSourceRef.current.onerror = () => {
        setStreamingStatus("error")
        setRealTimeLog((prev) => [...prev, "❌ Erro de conexão com o servidor"])
      }

      const response = await fetch("/api/scrape/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          urls: urlsToProcess,
          sourceType: selectedSourceType,
          searchTerms: searchTerms
            .split(",")
            .map((term) => term.trim())
            .filter(Boolean),
          settings: advancedSettings,
        }),
      })
    } catch (error) {
      setStreamingStatus("error")
      setRealTimeLog((prev) => [...prev, `❌ Erro de conexão: ${error}`])
      toast({
        title: "Erro de Conexão",
        description: "Falha ao conectar com o servidor",
        variant: "destructive",
      })
    } finally {
      setTimeout(() => {
        setIsExtracting(false)
        setStreamingStatus("idle")
        if (eventSourceRef.current) {
          eventSourceRef.current.close()
        }
      }, 2000)
    }
  }

  const addBatchUrl = () => {
    if (currentBatchUrl && !batchUrls.includes(currentBatchUrl)) {
      setBatchUrls((prev) => [...prev, currentBatchUrl])
      setCurrentBatchUrl("")
    }
  }

  const removeBatchUrl = (index: number) => {
    setBatchUrls((prev) => prev.filter((_, i) => i !== index))
  }

  const downloadData = (item: any) => {
    const csvContent = `Nome,Email,Telefone,WhatsApp,Cargo,Departamento,Fonte,Data\n${item.name || ""},${item.email || ""},${item.phone || ""},${item.whatsapp || ""},${item.position || ""},${item.department || ""},${item.source},${item.createdAt}`

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)
    link.setAttribute("href", url)
    link.setAttribute(
      "download",
      `contatos_${item.source.replace(/[^a-zA-Z0-9]/g, "_")}_${new Date().toISOString().split("T")[0]}.csv`,
    )
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    toast({
      title: "Download concluído",
      description: "Dados exportados com sucesso!",
    })
  }

  const refreshData = async (item: any) => {
    setIsExtracting(true)
    setExtractionProgress(0)

    try {
      const response = await fetch("/api/scrape", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: item.source,
          searchTerms: searchTerms,
          sourceType: item.sourceType || "general",
        }),
      })

      if (!response.ok) {
        throw new Error("Falha na atualização")
      }

      const result = await response.json()

      // Update the extracted data with new results
      const updatedData = extractedContacts.map((dataItem) =>
        dataItem.source === item.source ? { ...dataItem, ...result, createdAt: new Date().toLocaleString() } : dataItem,
      )

      setExtractedContacts(updatedData)

      toast({
        title: "Dados atualizados",
        description: `${result.contacts?.length || 0} contatos encontrados`,
      })
    } catch (error) {
      toast({
        title: "Erro na atualização",
        description: "Não foi possível atualizar os dados",
        variant: "destructive",
      })
    } finally {
      setIsExtracting(false)
      setExtractionProgress(0)
    }
  }

  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
      }
    }
  }, [])

  const filteredContacts = extractedContacts.filter((contact) => {
    if (!searchFilter) return true
    const searchLower = searchFilter.toLowerCase()
    return (
      contact.name?.toLowerCase().includes(searchLower) ||
      contact.email?.toLowerCase().includes(searchLower) ||
      contact.phone?.includes(searchFilter) ||
      contact.position?.toLowerCase().includes(searchLower) ||
      contact.source.toLowerCase().includes(searchLower)
    )
  })

  const totalContacts = extractedContacts.length
  const totalWhatsApp = extractedContacts.filter(
    (c) => c.whatsapp || c.whatsappStatus === "detected" || c.whatsappStatus === "verified",
  ).length
  const completedExtractions = extractedContacts.filter((contact) => contact.verified).length

  return (
    <div className="min-h-screen bg-black p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-gray-900/50 border border-purple-500/20 rounded-lg shadow-sm p-6 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white">Sistema de Prospecção Inteligente</h1>
              <p className="text-gray-400 mt-2">Extraia e catalogue dados de contato de universidades e organizações</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="flex items-center gap-2 bg-gray-800/50 border-purple-500/30 text-white hover:bg-purple-600/20"
            >
              <Settings className="w-4 h-4" />
              Configurações
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          <Card className="bg-gray-900/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-400">Total de Contatos</CardTitle>
              <Users className="h-4 w-4 text-purple-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {(totalContacts + realTimeStats.contactsFound).toLocaleString()}
              </div>
              <p className="text-xs text-green-400">+{realTimeStats.contactsFound} em tempo real</p>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-400">WhatsApp Detectados</CardTitle>
              <MessageCircle className="h-4 w-4 text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{totalWhatsApp + realTimeStats.whatsappFound}</div>
              <p className="text-xs text-gray-500">
                {totalContacts > 0
                  ? Math.round(
                      ((totalWhatsApp + realTimeStats.whatsappFound) / (totalContacts + realTimeStats.contactsFound)) *
                        100,
                    )
                  : 0}
                % do total
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-400">URLs Processadas</CardTitle>
              <Globe className="h-4 w-4 text-purple-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {realTimeStats.processedUrls}/{realTimeStats.totalUrls}
              </div>
              <p className="text-xs text-gray-500">
                {streamingStatus === "streaming" ? "Processando..." : "Aguardando"}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-400">Status do Sistema</CardTitle>
              <Zap className="h-4 w-4 text-purple-400" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                {streamingStatus === "streaming" && <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />}
                {streamingStatus === "completed" && <CheckCircle className="w-4 h-4 text-green-400" />}
                {streamingStatus === "error" && <AlertCircle className="w-4 h-4 text-red-400" />}
                {streamingStatus === "idle" && <Clock className="w-4 h-4 text-gray-400" />}
                <span className="text-sm text-white capitalize">{streamingStatus}</span>
              </div>
              <p className="text-xs text-gray-500">
                {realTimeStats.currentUrl ? `Processando: ${realTimeStats.currentUrl.split("/")[2]}` : "Sistema pronto"}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-400">Taxa de Sucesso</CardTitle>
              <BarChart3 className="h-4 w-4 text-purple-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">
                {realTimeStats.totalUrls > 0
                  ? Math.round((realTimeStats.processedUrls / realTimeStats.totalUrls) * 100)
                  : 94}
                %
              </div>
              <p className="text-xs text-gray-500">Dados extraídos com sucesso</p>
            </CardContent>
          </Card>
        </div>

        <div className="bg-gray-900/50 border border-purple-500/20 rounded-lg shadow-sm backdrop-blur-sm">
          <Tabs defaultValue="extraction" className="w-full">
            <div className="border-b border-purple-500/20 px-6">
              <TabsList className="grid w-full grid-cols-5 bg-transparent h-auto p-0">
                <TabsTrigger
                  value="extraction"
                  className="data-[state=active]:bg-purple-600/20 data-[state=active]:text-purple-300 data-[state=active]:border-b-2 data-[state=active]:border-purple-400 rounded-none border-b-2 border-transparent py-4 text-gray-400 hover:text-white"
                >
                  Extração
                </TabsTrigger>
                <TabsTrigger
                  value="catalog"
                  className="data-[state=active]:bg-purple-600/20 data-[state=active]:text-purple-300 data-[state=active]:border-b-2 data-[state=active]:border-purple-400 rounded-none border-b-2 border-transparent py-4 text-gray-400 hover:text-white"
                >
                  Catálogo
                </TabsTrigger>
                <TabsTrigger
                  value="whatsapp"
                  className="data-[state=active]:bg-purple-600/20 data-[state=active]:text-purple-300 data-[state=active]:border-b-2 data-[state=active]:border-purple-400 rounded-none border-b-2 border-transparent py-4 text-gray-400 hover:text-white"
                >
                  WhatsApp
                </TabsTrigger>
                <TabsTrigger
                  value="prospecting"
                  className="data-[state=active]:bg-purple-600/20 data-[state=active]:text-purple-300 data-[state=active]:border-b-2 data-[state=active]:border-purple-400 rounded-none border-b-2 border-transparent py-4 text-gray-400 hover:text-white"
                >
                  Prospecção
                </TabsTrigger>
                <TabsTrigger
                  value="sheets"
                  className="data-[state=active]:bg-purple-600/20 data-[state=active]:text-purple-300 data-[state=active]:border-b-2 data-[state=active]:border-purple-400 rounded-none border-b-2 border-transparent py-4 text-gray-400 hover:text-white"
                >
                  <Sheet className="w-4 h-4 mr-1" />
                  Sheets
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="p-6">
              <TabsContent value="extraction" className="mt-0 space-y-6">
                <Card className="bg-gray-800/50 border-purple-500/20">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-white">
                      <Search className="w-5 h-5 text-purple-400" />
                      Fontes de Dados Especializadas
                    </CardTitle>
                    <CardDescription className="text-gray-400">
                      Selecione o tipo de fonte para otimizar a extração de dados
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {Object.entries(dataSourceTemplates).map(([key, template]) => {
                        const IconComponent = template.icon
                        return (
                          <Card
                            key={key}
                            className={`cursor-pointer transition-all border-2 ${
                              selectedSourceType === key
                                ? "border-purple-400 bg-purple-600/20"
                                : "border-purple-500/20 bg-gray-700/30 hover:border-purple-400/50"
                            }`}
                            onClick={() => setSelectedSourceType(key)}
                          >
                            <CardHeader className="pb-3">
                              <CardTitle className="flex items-center gap-2 text-sm text-white">
                                <IconComponent className="w-4 h-4 text-purple-400" />
                                {template.name}
                              </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-0">
                              <div className="space-y-2">
                                <p className="text-xs text-gray-400">Dados extraíveis:</p>
                                <div className="flex flex-wrap gap-1">
                                  {template.extractableData.slice(0, 3).map((data, idx) => (
                                    <Badge
                                      key={idx}
                                      variant="outline"
                                      className="text-xs bg-purple-600/10 text-purple-300 border-purple-500/30"
                                    >
                                      {data}
                                    </Badge>
                                  ))}
                                  {template.extractableData.length > 3 && (
                                    <Badge
                                      variant="outline"
                                      className="text-xs bg-gray-600/20 text-gray-400 border-gray-500/30"
                                    >
                                      +{template.extractableData.length - 3}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        )
                      })}
                    </div>

                    {selectedSourceType && (
                      <div className="mt-6 p-4 border border-purple-500/20 rounded-lg bg-gray-700/20">
                        <h4 className="text-sm font-medium text-white mb-3">
                          Exemplos de{" "}
                          {dataSourceTemplates[selectedSourceType as keyof typeof dataSourceTemplates]?.name}:
                        </h4>
                        <ul className="space-y-1 text-sm text-gray-400">
                          {dataSourceTemplates[selectedSourceType as keyof typeof dataSourceTemplates]?.examples.map(
                            (example, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="text-purple-400 mt-1">•</span>
                                {example}
                              </li>
                            ),
                          )}
                        </ul>

                        <div className="mt-4">
                          <p className="text-sm text-gray-400 mb-2">URLs sugeridas:</p>
                          <div className="flex flex-wrap gap-2">
                            {dataSourceTemplates[
                              selectedSourceType as keyof typeof dataSourceTemplates
                            ]?.suggestedUrls.map((url, idx) => (
                              <Button
                                key={idx}
                                variant="outline"
                                size="sm"
                                onClick={() => setExtractionUrl(url)}
                                className="text-xs bg-gray-700/50 border-purple-500/30 text-purple-300 hover:bg-purple-600/20"
                              >
                                {url.replace("https://", "").replace("http://", "").split("/")[0]}
                              </Button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card className="bg-gray-800/50 border-purple-500/20">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-white">
                      <Zap className="w-5 h-5 text-purple-400" />
                      Extração Avançada em Tempo Real
                    </CardTitle>
                    <CardDescription className="text-gray-400">
                      Sistema aprimorado com processamento em lote, streaming em tempo real e configurações avançadas
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="url" className="text-gray-300">
                          URL Principal
                        </Label>
                        <Input
                          id="url"
                          placeholder="https://www.universidade.edu.br"
                          value={extractionUrl}
                          onChange={(e) => setExtractionUrl(e.target.value)}
                          disabled={isExtracting}
                          className="mt-1 bg-gray-700/50 border-purple-500/30 text-white placeholder:text-gray-500 focus:border-purple-400"
                        />
                      </div>
                      <div>
                        <Label className="text-gray-300">Tipo de Fonte</Label>
                        <Select
                          value={selectedSourceType}
                          onValueChange={setSelectedSourceType}
                          disabled={isExtracting}
                        >
                          <SelectTrigger className="mt-1 bg-gray-700/50 border-purple-500/30 text-white focus:border-purple-400">
                            <SelectValue placeholder="Selecione o tipo" />
                          </SelectTrigger>
                          <SelectContent className="bg-gray-800 border-purple-500/30">
                            {Object.entries(dataSourceTemplates).map(([key, template]) => (
                              <SelectItem key={key} value={key} className="text-white hover:bg-purple-600/20">
                                {template.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <Label className="text-gray-300">URLs Adicionais (Processamento em Lote)</Label>
                      <div className="flex gap-2 mt-1">
                        <Input
                          placeholder="https://exemplo.com"
                          value={currentBatchUrl}
                          onChange={(e) => setCurrentBatchUrl(e.target.value)}
                          disabled={isExtracting}
                          className="bg-gray-700/50 border-purple-500/30 text-white placeholder:text-gray-500 focus:border-purple-400"
                          onKeyPress={(e) => e.key === "Enter" && addBatchUrl()}
                        />
                        <Button
                          onClick={addBatchUrl}
                          disabled={!currentBatchUrl || isExtracting}
                          variant="outline"
                          className="bg-gray-700/50 border-purple-500/30 text-white hover:bg-purple-600/20"
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>

                      {batchUrls.length > 0 && (
                        <div className="mt-3 space-y-2">
                          <p className="text-sm text-gray-400">URLs na fila ({batchUrls.length}):</p>
                          <div className="space-y-1 max-h-32 overflow-y-auto">
                            {batchUrls.map((url, index) => (
                              <div
                                key={index}
                                className="flex items-center justify-between bg-gray-700/30 p-2 rounded border border-purple-500/20"
                              >
                                <span className="text-sm text-gray-300 truncate">{url}</span>
                                <Button
                                  onClick={() => removeBatchUrl(index)}
                                  disabled={isExtracting}
                                  variant="ghost"
                                  size="sm"
                                  className="text-red-400 hover:text-red-300 hover:bg-red-600/20"
                                >
                                  <X className="w-3 h-3" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="searchTerms" className="text-gray-300">
                        Termos de Busca Inteligente
                      </Label>
                      <Textarea
                        id="searchTerms"
                        placeholder="coordenador, diretor, professor, secretário, reitor, pró-reitor, chefe de departamento"
                        value={searchTerms}
                        onChange={(e) => setSearchTerms(e.target.value)}
                        disabled={isExtracting}
                        className="mt-1 bg-gray-700/50 border-purple-500/30 text-white placeholder:text-gray-500 focus:border-purple-400 min-h-[80px]"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Use termos específicos separados por vírgula para melhorar a precisão da extração
                      </p>
                    </div>

                    <div className="border border-purple-500/20 rounded-lg p-4 bg-gray-700/20">
                      <h4 className="text-sm font-medium text-white mb-3">Configurações Avançadas</h4>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <Label className="text-xs text-gray-400">Timeout (seg)</Label>
                          <Input
                            type="number"
                            value={advancedSettings.timeout}
                            onChange={(e) =>
                              setAdvancedSettings((prev) => ({
                                ...prev,
                                timeout: Number.parseInt(e.target.value) || 30,
                              }))
                            }
                            className="mt-1 bg-gray-600/50 border-purple-500/20 text-white text-sm"
                            min="10"
                            max="120"
                          />
                        </div>
                        <div>
                          <Label className="text-xs text-gray-400">Max Tentativas</Label>
                          <Input
                            type="number"
                            value={advancedSettings.maxRetries}
                            onChange={(e) =>
                              setAdvancedSettings((prev) => ({
                                ...prev,
                                maxRetries: Number.parseInt(e.target.value) || 3,
                              }))
                            }
                            className="mt-1 bg-gray-600/50 border-purple-500/20 text-white text-sm"
                            min="1"
                            max="10"
                          />
                        </div>
                        <div>
                          <Label className="text-xs text-gray-400">Delay (seg)</Label>
                          <Input
                            type="number"
                            value={advancedSettings.delayBetweenRequests}
                            onChange={(e) =>
                              setAdvancedSettings((prev) => ({
                                ...prev,
                                delayBetweenRequests: Number.parseInt(e.target.value) || 2,
                              }))
                            }
                            className="mt-1 bg-gray-600/50 border-purple-500/20 text-white text-sm"
                            min="1"
                            max="10"
                          />
                        </div>
                        <div className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            id="deepScan"
                            checked={advancedSettings.enableDeepScan}
                            onChange={(e) =>
                              setAdvancedSettings((prev) => ({ ...prev, enableDeepScan: e.target.checked }))
                            }
                            className="rounded border-purple-500/30"
                          />
                          <Label htmlFor="deepScan" className="text-xs text-gray-400">
                            Scan Profundo
                          </Label>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <Button
                        onClick={handleStartAdvancedExtraction}
                        disabled={(!extractionUrl && batchUrls.length === 0) || !selectedSourceType || isExtracting}
                        className="bg-purple-600 hover:bg-purple-700 text-white"
                      >
                        {isExtracting ? (
                          <>
                            <Pause className="w-4 h-4 mr-2" />
                            Extraindo em Tempo Real...
                          </>
                        ) : (
                          <>
                            <Zap className="w-4 h-4 mr-2" />
                            Iniciar Extração Avançada
                          </>
                        )}
                      </Button>
                    </div>

                    {isExtracting && (
                      <div className="space-y-4 border-t border-purple-500/20 pt-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm text-gray-400">
                              <span>Progresso Geral</span>
                              <span>{Math.round(extractionProgress)}%</span>
                            </div>
                            <Progress value={extractionProgress} className="w-full" />
                          </div>

                          <div className="text-center">
                            <div className="text-2xl font-bold text-purple-400">{realTimeStats.contactsFound}</div>
                            <div className="text-xs text-gray-400">Contatos Encontrados</div>
                          </div>

                          <div className="text-center">
                            <div className="text-2xl font-bold text-green-400">{realTimeStats.whatsappFound}</div>
                            <div className="text-xs text-gray-400">WhatsApp Detectados</div>
                          </div>
                        </div>

                        <div className="bg-gray-900/50 border border-purple-500/20 rounded-lg p-4 max-h-48 overflow-y-auto">
                          <h4 className="text-sm font-medium text-white mb-2 flex items-center gap-2">
                            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                            Log em Tempo Real:
                          </h4>
                          <div className="space-y-1">
                            {realTimeLog.map((log, index) => (
                              <p key={index} className="text-xs text-gray-400 font-mono">
                                <span className="text-gray-500">[{new Date().toLocaleTimeString()}]</span> {log}
                              </p>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card className="bg-gray-800/50 border-purple-500/20">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-white">
                        <Database className="w-5 h-5 text-purple-400" />
                        Extrações Recentes
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-2 bg-gray-700/50 border-purple-500/30 text-white hover:bg-purple-600/20"
                      >
                        <Download className="w-4 h-4" />
                        Exportar Tudo
                      </Button>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {extractedContacts.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-4 border border-purple-500/20 rounded-lg bg-gray-700/30"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-medium text-white">{item.source}</h3>
                              <Badge
                                variant={
                                  item.department === "university"
                                    ? "default"
                                    : item.department === "government"
                                      ? "secondary"
                                      : "outline"
                                }
                                className="bg-purple-600/20 text-purple-300 border-purple-500/30"
                              >
                                {item.department === "university"
                                  ? "Universidade"
                                  : item.department === "government"
                                    ? "Governo"
                                    : "Organização"}
                              </Badge>
                              <Badge
                                variant={
                                  item.verified
                                    ? "default"
                                    : item.whatsappStatus === "error"
                                      ? "destructive"
                                      : "secondary"
                                }
                                className={`flex items-center gap-1 ${
                                  item.verified
                                    ? "bg-green-600/20 text-green-300 border-green-500/30"
                                    : item.whatsappStatus === "error"
                                      ? "bg-red-600/20 text-red-300 border-red-500/30"
                                      : "bg-yellow-600/20 text-yellow-300 border-yellow-500/30"
                                }`}
                              >
                                {item.verified
                                  ? "Completo"
                                  : item.whatsappStatus === "processing"
                                    ? "Processando"
                                    : item.whatsappStatus === "error"
                                      ? "Erro"
                                      : "Pendente"}
                              </Badge>
                            </div>
                            <div className="flex gap-4 text-sm text-gray-400">
                              <span>{item.whatsapp} WhatsApp</span>
                              <span>Atualizado {item.createdAt}</span>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => downloadData(item)}
                              className="bg-gray-700/50 border-purple-500/30 text-white hover:bg-purple-600/20"
                            >
                              <Download className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => refreshData(item)}
                              className="bg-gray-700/50 border-purple-500/30 text-white hover:bg-purple-600/20"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="catalog" className="mt-0">
                <Card className="bg-gray-800/50 border-purple-500/20">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="text-white">Catálogo de Contatos Extraídos</span>
                      <div className="flex items-center gap-2">
                        <div className="relative">
                          <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                          <Input
                            placeholder="Buscar contatos..."
                            value={searchFilter}
                            onChange={(e) => setSearchFilter(e.target.value)}
                            className="pl-10 bg-gray-700/50 border-purple-500/30 text-white placeholder:text-gray-500 focus:border-purple-400"
                          />
                        </div>
                        <Badge variant="outline" className="bg-purple-600/20 text-purple-300 border-purple-500/30">
                          {filteredContacts.length} contatos
                        </Badge>
                      </div>
                    </CardTitle>
                    <CardDescription className="text-gray-400">
                      Visualize e gerencie todos os contatos extraídos em tempo real
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {filteredContacts.length === 0 ? (
                        <div className="text-center py-8">
                          <Database className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                          <p className="text-gray-400">
                            {extractedContacts.length === 0
                              ? "Nenhum contato extraído ainda. Use a aba Extração para começar."
                              : "Nenhum contato encontrado com os filtros aplicados."}
                          </p>
                        </div>
                      ) : (
                        filteredContacts.map((contact) => (
                          <div key={contact.id} className="p-4 border border-purple-500/20 rounded-lg bg-gray-700/30">
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <h3 className="font-medium text-white">{contact.name || "Nome não identificado"}</h3>
                                <p className="text-sm text-gray-400">{contact.position || "Cargo não identificado"}</p>
                                <div className="mt-2 space-y-1">
                                  {contact.email && <p className="text-sm text-gray-300">📧 {contact.email}</p>}
                                  {contact.phone && <p className="text-sm text-gray-300">📞 {contact.phone}</p>}
                                  {contact.whatsapp && (
                                    <p className="text-sm text-green-400">💬 WhatsApp: {contact.whatsapp}</p>
                                  )}
                                </div>
                              </div>
                              <div className="flex flex-col gap-2">
                                <Badge
                                  variant="outline"
                                  className="bg-purple-600/20 text-purple-300 border-purple-500/30"
                                >
                                  {contact.source}
                                </Badge>
                                {contact.whatsappStatus && (
                                  <Badge
                                    variant="outline"
                                    className="bg-green-600/20 text-green-300 border-green-500/30"
                                  >
                                    WhatsApp {contact.whatsappStatus}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="whatsapp" className="mt-0">
                <Card className="bg-gray-800/50 border-purple-500/20">
                  <CardHeader>
                    <CardTitle className="text-white">Detecção de WhatsApp</CardTitle>
                    <CardDescription className="text-gray-400">
                      Sistema inteligente para detectar números de WhatsApp
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-400">
                      Funcionalidade de detecção de WhatsApp em desenvolvimento. Use a aba Catálogo para visualizar os
                      contatos com WhatsApp já detectados.
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="prospecting" className="mt-0">
                <Card className="bg-gray-800/50 border-purple-500/20">
                  <CardHeader>
                    <CardTitle className="text-white">Prospecção ICP</CardTitle>
                    <CardDescription className="text-gray-400">
                      Sistema de qualificação de leads baseado no perfil ideal de cliente
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-400">
                      Funcionalidade de prospecção ICP em desenvolvimento. Configure critérios para qualificar
                      automaticamente seus leads.
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="sheets" className="mt-0">
                <Card className="bg-gray-800/50 border-purple-500/20">
                  <CardHeader>
                    <CardTitle className="text-white">Integração Google Sheets</CardTitle>
                    <CardDescription className="text-gray-400">
                      Exporte e sincronize dados com planilhas do Google
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-400">
                      Funcionalidade de integração com Google Sheets em desenvolvimento. Em breve você poderá exportar
                      seus contatos diretamente para planilhas.
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
