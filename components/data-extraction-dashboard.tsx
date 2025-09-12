"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { useToast } from "@/hooks/use-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Download,
  Database,
  Globe,
  MessageCircle,
  Users,
  BarChart3,
  Settings,
  Play,
  Pause,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Sheet,
  GraduationCap,
  Building2,
  FileText,
  Search,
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
  const [isExtracting, setIsExtracting] = useState(false)
  const [extractionProgress, setExtractionProgress] = useState(0)
  const { toast } = useToast()

  const [allContacts] = useState<ContactData[]>([
    {
      id: "1",
      name: "Dr. João Silva",
      email: "joao.silva@usp.br",
      phone: "(11) 3091-1234",
      whatsapp: "(11) 99999-1234",
      position: "Professor Titular",
      department: "Engenharia de Computação",
      source: "Universidade de São Paulo",
      extractionId: "1",
      verified: true,
      tags: ["professor", "engenharia", "whatsapp"],
      createdAt: "2024-01-15T10:30:00Z",
      whatsappStatus: "verified",
      whatsappConfidence: 1.0,
      icpScore: 95,
      prospectingStatus: "qualified",
    },
    {
      id: "2",
      name: "Maria Santos",
      email: "maria.santos@prefeitura.sp.gov.br",
      phone: "(11) 99113-5678",
      position: "Coordenadora",
      department: "Secretaria de Educação",
      source: "Prefeitura Municipal",
      extractionId: "2",
      verified: false,
      tags: ["governo", "educacao"],
      createdAt: "2024-01-14T14:20:00Z",
      whatsappStatus: "detected",
      whatsappConfidence: 0.85,
      icpScore: 72,
    },
  ])

  const [extractedData] = useState<ExtractionData[]>([
    {
      id: "1",
      source: "Universidade de São Paulo",
      type: "university",
      contacts: 245,
      whatsapp: 89,
      status: "completed",
      lastUpdated: "2 horas atrás",
    },
    {
      id: "2",
      source: "Prefeitura Municipal",
      type: "government",
      contacts: 156,
      whatsapp: 34,
      status: "processing",
      lastUpdated: "30 min atrás",
    },
  ])

  const handleStartExtraction = async () => {
    if (!extractionUrl) {
      toast({
        title: "URL Obrigatória",
        description: "Por favor, insira uma URL para extrair dados.",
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

    setIsExtracting(true)
    setExtractionProgress(0)

    const progressInterval = setInterval(() => {
      setExtractionProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressInterval)
          setIsExtracting(false)
          toast({
            title: "Extração Concluída",
            description: `Dados extraídos com sucesso de ${dataSourceTemplates[selectedSourceType as keyof typeof dataSourceTemplates]?.name}!`,
          })
          setExtractionUrl("")
          setSelectedSourceType("")
          return 100
        }
        return prev + Math.random() * 10
      })
    }, 500)
  }

  const handleDownloadData = (extraction: ExtractionData) => {
    const csvContent = [
      ["Nome", "Email", "Telefone", "WhatsApp", "Cargo", "Fonte"].join(","),
      ...allContacts.map((contact) =>
        [
          contact.name || "",
          contact.email || "",
          contact.phone || "",
          contact.whatsapp || "",
          contact.position || "",
          contact.source,
        ]
          .map((field) => `"${field}"`)
          .join(","),
      ),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)
    link.setAttribute("href", url)
    link.setAttribute("download", `contatos_${extraction.source.replace(/[^a-zA-Z0-9]/g, "_")}.csv`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const totalContacts = allContacts.length
  const totalWhatsApp = allContacts.filter(
    (c) => c.whatsapp || c.whatsappStatus === "detected" || c.whatsappStatus === "verified",
  ).length
  const completedExtractions = extractedData.filter((item) => item.status === "completed").length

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

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="bg-gray-900/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-400">Total de Contatos</CardTitle>
              <Users className="h-4 w-4 text-purple-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{totalContacts.toLocaleString()}</div>
              <p className="text-xs text-green-400">+12% desde o último mês</p>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-400">WhatsApp Detectados</CardTitle>
              <MessageCircle className="h-4 w-4 text-green-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{totalWhatsApp}</div>
              <p className="text-xs text-gray-500">
                {totalContacts > 0 ? Math.round((totalWhatsApp / totalContacts) * 100) : 0}% do total
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-400">Extrações Completas</CardTitle>
              <Database className="h-4 w-4 text-purple-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{completedExtractions}</div>
              <p className="text-xs text-gray-500">{extractedData.length - completedExtractions} em processamento</p>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-400">Taxa de Sucesso</CardTitle>
              <BarChart3 className="h-4 w-4 text-purple-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">94%</div>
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
                      <Globe className="w-5 h-5 text-purple-400" />
                      Nova Extração de Dados
                    </CardTitle>
                    <CardDescription className="text-gray-400">
                      Insira a URL da instituição e selecione o tipo de fonte para iniciar a extração otimizada
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2">
                        <Label htmlFor="url" className="text-gray-300">
                          URL da Instituição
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

                    <div className="flex justify-end">
                      <Button
                        onClick={handleStartExtraction}
                        disabled={!extractionUrl || !selectedSourceType || isExtracting}
                        className="bg-purple-600 hover:bg-purple-700 text-white"
                      >
                        {isExtracting ? (
                          <>
                            <Pause className="w-4 h-4 mr-2" />
                            Extraindo...
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 mr-2" />
                            Iniciar Extração Especializada
                          </>
                        )}
                      </Button>
                    </div>

                    {isExtracting && (
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm text-gray-400">
                          <span>
                            Progresso da Extração -{" "}
                            {dataSourceTemplates[selectedSourceType as keyof typeof dataSourceTemplates]?.name}
                          </span>
                          <span>{Math.round(extractionProgress)}%</span>
                        </div>
                        <Progress value={extractionProgress} className="w-full" />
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
                      {extractedData.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-4 border border-purple-500/20 rounded-lg bg-gray-700/30"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-medium text-white">{item.source}</h3>
                              <Badge
                                variant={
                                  item.type === "university"
                                    ? "default"
                                    : item.type === "government"
                                      ? "secondary"
                                      : "outline"
                                }
                                className="bg-purple-600/20 text-purple-300 border-purple-500/30"
                              >
                                {item.type === "university"
                                  ? "Universidade"
                                  : item.type === "government"
                                    ? "Governo"
                                    : "Organização"}
                              </Badge>
                              <Badge
                                variant={
                                  item.status === "completed"
                                    ? "default"
                                    : item.status === "error"
                                      ? "destructive"
                                      : "secondary"
                                }
                                className={`flex items-center gap-1 ${
                                  item.status === "completed"
                                    ? "bg-green-600/20 text-green-300 border-green-500/30"
                                    : item.status === "error"
                                      ? "bg-red-600/20 text-red-300 border-red-500/30"
                                      : "bg-yellow-600/20 text-yellow-300 border-yellow-500/30"
                                }`}
                              >
                                {item.status === "completed" && <CheckCircle className="w-3 h-3" />}
                                {item.status === "error" && <AlertCircle className="w-3 h-3" />}
                                {item.status === "completed"
                                  ? "Completo"
                                  : item.status === "processing"
                                    ? "Processando"
                                    : item.status === "error"
                                      ? "Erro"
                                      : "Pendente"}
                              </Badge>
                            </div>
                            <div className="flex gap-4 text-sm text-gray-400">
                              <span>{item.contacts} contatos</span>
                              <span>{item.whatsapp} WhatsApp</span>
                              <span>Atualizado {item.lastUpdated}</span>
                              {item.error && <span className="text-red-400">• {item.error}</span>}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDownloadData(item)}
                              className="bg-gray-700/50 border-purple-500/30 text-white hover:bg-purple-600/20"
                            >
                              <Download className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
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
                    <CardTitle className="text-white">Catálogo de Contatos</CardTitle>
                    <CardDescription className="text-gray-400">
                      Visualize e gerencie todos os contatos extraídos
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {allContacts.map((contact) => (
                        <div key={contact.id} className="p-4 border border-purple-500/20 rounded-lg bg-gray-700/30">
                          <div className="flex justify-between items-start">
                            <div>
                              <h3 className="font-medium text-white">{contact.name}</h3>
                              <p className="text-sm text-gray-400">{contact.position}</p>
                              <p className="text-sm text-gray-500">{contact.email}</p>
                              {contact.whatsapp && (
                                <p className="text-sm text-green-400">WhatsApp: {contact.whatsapp}</p>
                              )}
                            </div>
                            <Badge variant="outline" className="bg-purple-600/20 text-purple-300 border-purple-500/30">
                              {contact.source}
                            </Badge>
                          </div>
                        </div>
                      ))}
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
