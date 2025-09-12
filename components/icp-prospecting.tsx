"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { useToast } from "@/hooks/use-toast"
import {
  Target,
  Users,
  MessageCircle,
  Mail,
  Phone,
  Filter,
  Play,
  Settings,
  BarChart3,
  TrendingUp,
  CheckCircle,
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

interface ICPCriteria {
  positions: string[]
  departments: string[]
  sources: string[]
  tags: string[]
  hasWhatsApp: boolean
  hasEmail: boolean
  hasPhone: boolean
  verified: boolean
  minIcpScore: number
}

interface ProspectingCampaign {
  id: string
  name: string
  description: string
  criteria: ICPCriteria
  status: "draft" | "active" | "paused" | "completed"
  createdAt: string
  totalContacts: number
  qualifiedContacts: number
  contactedContacts: number
  responseRate: number
  conversionRate: number
}

interface ICPProspectingProps {
  contacts: ContactData[]
  onUpdateContact: (id: string, updates: Partial<ContactData>) => void
}

export function ICPProspecting({ contacts, onUpdateContact }: ICPProspectingProps) {
  const [activeTab, setActiveTab] = useState("criteria")
  const [icpCriteria, setIcpCriteria] = useState<ICPCriteria>({
    positions: [],
    departments: [],
    sources: [],
    tags: [],
    hasWhatsApp: false,
    hasEmail: false,
    hasPhone: false,
    verified: false,
    minIcpScore: 0,
  })

  const [campaigns, setCampaigns] = useState<ProspectingCampaign[]>([
    {
      id: "1",
      name: "Professores Universitários",
      description: "Campanha focada em professores de universidades públicas",
      criteria: {
        positions: ["professor", "docente"],
        departments: ["engenharia", "computação", "matemática"],
        sources: [],
        tags: ["professor"],
        hasWhatsApp: true,
        hasEmail: true,
        hasPhone: false,
        verified: false,
        minIcpScore: 70,
      },
      status: "active",
      createdAt: "2024-01-15T10:00:00Z",
      totalContacts: 45,
      qualifiedContacts: 32,
      contactedContacts: 28,
      responseRate: 0.35,
      conversionRate: 0.12,
    },
  ])

  const [newCampaignName, setNewCampaignName] = useState("")
  const [newCampaignDescription, setNewCampaignDescription] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [processingProgress, setProcessingProgress] = useState(0)
  const { toast } = useToast()

  // Calculate ICP score for a contact
  const calculateICPScore = (contact: ContactData, criteria: ICPCriteria): number => {
    let score = 0
    let maxScore = 0

    // Position match (30 points)
    maxScore += 30
    if (criteria.positions.length > 0) {
      const positionMatch = criteria.positions.some((pos) =>
        contact.position?.toLowerCase().includes(pos.toLowerCase()),
      )
      if (positionMatch) score += 30
    } else {
      score += 15 // Partial score if no position criteria
    }

    // Department match (25 points)
    maxScore += 25
    if (criteria.departments.length > 0) {
      const departmentMatch = criteria.departments.some((dept) =>
        contact.department?.toLowerCase().includes(dept.toLowerCase()),
      )
      if (departmentMatch) score += 25
    } else {
      score += 12 // Partial score if no department criteria
    }

    // Source match (15 points)
    maxScore += 15
    if (criteria.sources.length > 0) {
      const sourceMatch = criteria.sources.some((source) => contact.source.toLowerCase().includes(source.toLowerCase()))
      if (sourceMatch) score += 15
    } else {
      score += 7 // Partial score if no source criteria
    }

    // Tags match (10 points)
    maxScore += 10
    if (criteria.tags.length > 0) {
      const tagMatch = criteria.tags.some((tag) =>
        contact.tags.some((contactTag) => contactTag.toLowerCase().includes(tag.toLowerCase())),
      )
      if (tagMatch) score += 10
    } else {
      score += 5 // Partial score if no tag criteria
    }

    // Contact methods (20 points total)
    maxScore += 20
    if (criteria.hasWhatsApp && contact.whatsapp) score += 8
    if (criteria.hasEmail && contact.email) score += 7
    if (criteria.hasPhone && contact.phone) score += 5

    // Verification status (bonus)
    if (criteria.verified && contact.verified) score += 10
    if (contact.verified) maxScore += 10

    return Math.round((score / maxScore) * 100)
  }

  // Filter contacts based on ICP criteria
  const qualifiedContacts = useMemo(() => {
    return contacts
      .map((contact) => {
        const icpScore = calculateICPScore(contact, icpCriteria)
        return {
          ...contact,
          icpScore,
        }
      })
      .filter((contact) => contact.icpScore >= icpCriteria.minIcpScore)
      .sort((a, b) => (b.icpScore || 0) - (a.icpScore || 0))
  }, [contacts, icpCriteria])

  // Get unique values for filter options
  const uniquePositions = [...new Set(contacts.map((c) => c.position).filter(Boolean))].sort()
  const uniqueDepartments = [...new Set(contacts.map((c) => c.department).filter(Boolean))].sort()
  const uniqueSources = [...new Set(contacts.map((c) => c.source))].sort()
  const uniqueTags = [...new Set(contacts.flatMap((c) => c.tags))].sort()

  const handleCreateCampaign = () => {
    if (!newCampaignName.trim()) {
      toast({
        title: "Nome Obrigatório",
        description: "Por favor, insira um nome para a campanha.",
        variant: "destructive",
      })
      return
    }

    const newCampaign: ProspectingCampaign = {
      id: Date.now().toString(),
      name: newCampaignName,
      description: newCampaignDescription,
      criteria: { ...icpCriteria },
      status: "draft",
      createdAt: new Date().toISOString(),
      totalContacts: qualifiedContacts.length,
      qualifiedContacts: qualifiedContacts.length,
      contactedContacts: 0,
      responseRate: 0,
      conversionRate: 0,
    }

    setCampaigns((prev) => [newCampaign, ...prev])
    setNewCampaignName("")
    setNewCampaignDescription("")

    toast({
      title: "Campanha Criada",
      description: `Campanha "${newCampaignName}" criada com ${qualifiedContacts.length} contatos qualificados.`,
    })
  }

  const handleStartCampaign = async (campaignId: string) => {
    setIsProcessing(true)
    setProcessingProgress(0)

    const campaign = campaigns.find((c) => c.id === campaignId)
    if (!campaign) return

    // Simulate campaign processing
    const targetContacts = contacts.filter((contact) => {
      const score = calculateICPScore(contact, campaign.criteria)
      return score >= campaign.criteria.minIcpScore
    })

    let processed = 0
    for (const contact of targetContacts) {
      await new Promise((resolve) => setTimeout(resolve, 200))

      // Update contact with prospecting status
      onUpdateContact(contact.id, {
        prospectingStatus: "qualified",
        lastContactDate: new Date().toISOString(),
        icpScore: calculateICPScore(contact, campaign.criteria),
      })

      processed++
      setProcessingProgress((processed / targetContacts.length) * 100)
    }

    // Update campaign status
    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === campaignId ? { ...c, status: "active" as const, contactedContacts: targetContacts.length } : c,
      ),
    )

    setIsProcessing(false)
    toast({
      title: "Campanha Iniciada",
      description: `${targetContacts.length} contatos foram processados e marcados como qualificados.`,
    })
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return (
          <Badge variant="default" className="bg-green-100 text-green-800">
            Ativa
          </Badge>
        )
      case "paused":
        return <Badge variant="secondary">Pausada</Badge>
      case "completed":
        return <Badge variant="outline">Concluída</Badge>
      default:
        return <Badge variant="outline">Rascunho</Badge>
    }
  }

  const getProspectingStatusBadge = (status?: string) => {
    switch (status) {
      case "qualified":
        return <Badge variant="secondary">Qualificado</Badge>
      case "contacted":
        return <Badge variant="default">Contatado</Badge>
      case "responded":
        return <Badge className="bg-blue-100 text-blue-800">Respondeu</Badge>
      case "converted":
        return <Badge className="bg-green-100 text-green-800">Convertido</Badge>
      case "rejected":
        return <Badge variant="destructive">Rejeitado</Badge>
      default:
        return <Badge variant="outline">Pendente</Badge>
    }
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Contatos Qualificados</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{qualifiedContacts.length}</div>
            <p className="text-xs text-muted-foreground">
              {contacts.length > 0 ? Math.round((qualifiedContacts.length / contacts.length) * 100) : 0}% do total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Campanhas Ativas</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {campaigns.filter((c) => c.status === "active").length}
            </div>
            <p className="text-xs text-muted-foreground">{campaigns.length} campanhas totais</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Resposta</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {campaigns.length > 0
                ? Math.round((campaigns.reduce((acc, c) => acc + c.responseRate, 0) / campaigns.length) * 100)
                : 0}
              %
            </div>
            <p className="text-xs text-muted-foreground">Média das campanhas</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Conversão</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {campaigns.length > 0
                ? Math.round((campaigns.reduce((acc, c) => acc + c.conversionRate, 0) / campaigns.length) * 100)
                : 0}
              %
            </div>
            <p className="text-xs text-muted-foreground">Média das campanhas</p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="criteria">Critérios ICP</TabsTrigger>
          <TabsTrigger value="campaigns">Campanhas</TabsTrigger>
          <TabsTrigger value="qualified">Contatos Qualificados</TabsTrigger>
        </TabsList>

        <TabsContent value="criteria" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                Definir Perfil de Cliente Ideal (ICP)
              </CardTitle>
              <CardDescription>
                Configure os critérios para identificar e qualificar seus prospects ideais
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Position Criteria */}
              <div className="space-y-2">
                <Label>Cargos/Posições (separados por vírgula)</Label>
                <Input
                  placeholder="professor, coordenador, diretor, gerente"
                  value={icpCriteria.positions.join(", ")}
                  onChange={(e) =>
                    setIcpCriteria((prev) => ({
                      ...prev,
                      positions: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    }))
                  }
                />
                <p className="text-sm text-muted-foreground">Sugestões: {uniquePositions.slice(0, 5).join(", ")}</p>
              </div>

              {/* Department Criteria */}
              <div className="space-y-2">
                <Label>Departamentos/Áreas (separados por vírgula)</Label>
                <Input
                  placeholder="engenharia, computação, matemática, ti"
                  value={icpCriteria.departments.join(", ")}
                  onChange={(e) =>
                    setIcpCriteria((prev) => ({
                      ...prev,
                      departments: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    }))
                  }
                />
                <p className="text-sm text-muted-foreground">Sugestões: {uniqueDepartments.slice(0, 5).join(", ")}</p>
              </div>

              {/* Source Criteria */}
              <div className="space-y-2">
                <Label>Fontes Preferenciais</Label>
                <Select
                  value={icpCriteria.sources[0] || "all"}
                  onValueChange={(value) =>
                    setIcpCriteria((prev) => ({
                      ...prev,
                      sources: value === "all" ? [] : [value],
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma fonte preferencial" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as fontes</SelectItem>
                    {uniqueSources.map((source) => (
                      <SelectItem key={source} value={source}>
                        {source}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Contact Method Requirements */}
              <div className="space-y-3">
                <Label>Métodos de Contato Obrigatórios</Label>
                <div className="flex flex-wrap gap-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="hasWhatsApp"
                      checked={icpCriteria.hasWhatsApp}
                      onCheckedChange={(checked) =>
                        setIcpCriteria((prev) => ({
                          ...prev,
                          hasWhatsApp: checked as boolean,
                        }))
                      }
                    />
                    <Label htmlFor="hasWhatsApp" className="flex items-center gap-2">
                      <MessageCircle className="w-4 h-4" />
                      WhatsApp
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="hasEmail"
                      checked={icpCriteria.hasEmail}
                      onCheckedChange={(checked) =>
                        setIcpCriteria((prev) => ({
                          ...prev,
                          hasEmail: checked as boolean,
                        }))
                      }
                    />
                    <Label htmlFor="hasEmail" className="flex items-center gap-2">
                      <Mail className="w-4 h-4" />
                      Email
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="hasPhone"
                      checked={icpCriteria.hasPhone}
                      onCheckedChange={(checked) =>
                        setIcpCriteria((prev) => ({
                          ...prev,
                          hasPhone: checked as boolean,
                        }))
                      }
                    />
                    <Label htmlFor="hasPhone" className="flex items-center gap-2">
                      <Phone className="w-4 h-4" />
                      Telefone
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="verified"
                      checked={icpCriteria.verified}
                      onCheckedChange={(checked) =>
                        setIcpCriteria((prev) => ({
                          ...prev,
                          verified: checked as boolean,
                        }))
                      }
                    />
                    <Label htmlFor="verified" className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4" />
                      Apenas Verificados
                    </Label>
                  </div>
                </div>
              </div>

              {/* Minimum ICP Score */}
              <div className="space-y-2">
                <Label>Score ICP Mínimo: {icpCriteria.minIcpScore}%</Label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={icpCriteria.minIcpScore}
                  onChange={(e) =>
                    setIcpCriteria((prev) => ({
                      ...prev,
                      minIcpScore: Number.parseInt(e.target.value),
                    }))
                  }
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
                <p className="text-sm text-muted-foreground">
                  Contatos com score abaixo de {icpCriteria.minIcpScore}% serão filtrados
                </p>
              </div>

              {/* Preview Results */}
              <div className="p-4 bg-muted rounded-lg">
                <h4 className="font-medium mb-2">Preview dos Resultados</h4>
                <p className="text-sm text-muted-foreground">
                  Com os critérios atuais, <strong>{qualifiedContacts.length}</strong> contatos de{" "}
                  <strong>{contacts.length}</strong> serão qualificados (
                  {contacts.length > 0 ? Math.round((qualifiedContacts.length / contacts.length) * 100) : 0}%)
                </p>
              </div>

              {/* Create Campaign */}
              <div className="space-y-4 pt-4 border-t">
                <div className="space-y-2">
                  <Label htmlFor="campaignName">Nome da Campanha</Label>
                  <Input
                    id="campaignName"
                    placeholder="Ex: Professores de Engenharia Q1 2024"
                    value={newCampaignName}
                    onChange={(e) => setNewCampaignName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="campaignDescription">Descrição (opcional)</Label>
                  <Textarea
                    id="campaignDescription"
                    placeholder="Descreva o objetivo desta campanha..."
                    value={newCampaignDescription}
                    onChange={(e) => setNewCampaignDescription(e.target.value)}
                  />
                </div>
                <Button
                  onClick={handleCreateCampaign}
                  className="w-full bg-accent hover:bg-accent/90"
                  disabled={!newCampaignName.trim()}
                >
                  <Target className="w-4 h-4 mr-2" />
                  Criar Campanha de Prospecção
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="campaigns" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Campanhas de Prospecção
              </CardTitle>
              <CardDescription>Gerencie suas campanhas ativas e acompanhe o desempenho</CardDescription>
            </CardHeader>
            <CardContent>
              {isProcessing && (
                <div className="mb-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Processando campanha...</span>
                    <span>{Math.round(processingProgress)}%</span>
                  </div>
                  <Progress value={processingProgress} className="w-full" />
                </div>
              )}

              <div className="space-y-4">
                {campaigns.map((campaign) => (
                  <div key={campaign.id} className="p-4 border rounded-lg">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium">{campaign.name}</h3>
                          {getStatusBadge(campaign.status)}
                        </div>
                        <p className="text-sm text-muted-foreground">{campaign.description}</p>
                      </div>
                      <div className="flex gap-2">
                        {campaign.status === "draft" && (
                          <Button size="sm" onClick={() => handleStartCampaign(campaign.id)} disabled={isProcessing}>
                            <Play className="w-4 h-4 mr-1" />
                            Iniciar
                          </Button>
                        )}
                        <Button variant="outline" size="sm">
                          <Settings className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Total:</span>
                        <div className="font-medium">{campaign.totalContacts}</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Qualificados:</span>
                        <div className="font-medium">{campaign.qualifiedContacts}</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Taxa Resposta:</span>
                        <div className="font-medium">{Math.round(campaign.responseRate * 100)}%</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Conversão:</span>
                        <div className="font-medium">{Math.round(campaign.conversionRate * 100)}%</div>
                      </div>
                    </div>
                  </div>
                ))}

                {campaigns.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Target className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Nenhuma campanha criada ainda</p>
                    <p className="text-sm">Configure os critérios ICP e crie sua primeira campanha</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="qualified" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Contatos Qualificados ({qualifiedContacts.length})
              </CardTitle>
              <CardDescription>Lista de contatos que atendem aos critérios do seu ICP</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {qualifiedContacts.slice(0, 10).map((contact) => (
                  <div key={contact.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium">{contact.name || "Nome não disponível"}</h3>
                        <Badge variant="outline">Score: {contact.icpScore}%</Badge>
                        {getProspectingStatusBadge(contact.prospectingStatus)}
                      </div>
                      <div className="flex gap-4 text-sm text-muted-foreground">
                        <span>{contact.position || "Cargo não informado"}</span>
                        <span>{contact.department || "Departamento não informado"}</span>
                        <span>{contact.source}</span>
                      </div>
                      <div className="flex gap-2 mt-2">
                        {contact.email && (
                          <Badge variant="outline" className="text-xs">
                            <Mail className="w-3 h-3 mr-1" />
                            Email
                          </Badge>
                        )}
                        {contact.whatsapp && (
                          <Badge variant="outline" className="text-xs">
                            <MessageCircle className="w-3 h-3 mr-1" />
                            WhatsApp
                          </Badge>
                        )}
                        {contact.phone && (
                          <Badge variant="outline" className="text-xs">
                            <Phone className="w-3 h-3 mr-1" />
                            Telefone
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm">
                        <MessageCircle className="w-4 h-4" />
                      </Button>
                      <Button variant="outline" size="sm">
                        <Mail className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}

                {qualifiedContacts.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Filter className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Nenhum contato qualificado encontrado</p>
                    <p className="text-sm">Ajuste os critérios ICP para incluir mais contatos</p>
                  </div>
                )}

                {qualifiedContacts.length > 10 && (
                  <div className="text-center pt-4">
                    <Button variant="outline">Ver Todos os {qualifiedContacts.length} Contatos</Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
