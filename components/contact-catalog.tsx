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
import {
  Search,
  Download,
  Filter,
  SortAsc,
  SortDesc,
  Mail,
  Phone,
  MessageCircle,
  User,
  Building,
  Trash2,
  Edit,
  Eye,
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
}

interface ContactCatalogProps {
  contacts: ContactData[]
  onUpdateContact: (id: string, updates: Partial<ContactData>) => void
  onDeleteContact: (id: string) => void
  onBulkAction: (action: string, contactIds: string[]) => void
}

export function ContactCatalog({ contacts, onUpdateContact, onDeleteContact, onBulkAction }: ContactCatalogProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [filterSource, setFilterSource] = useState("all")
  const [filterType, setFilterType] = useState("all")
  const [sortField, setSortField] = useState<keyof ContactData>("createdAt")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc")
  const [selectedContacts, setSelectedContacts] = useState<string[]>([])
  const [showFilters, setShowFilters] = useState(false)

  // Get unique sources for filter
  const uniqueSources = useMemo(() => {
    const sources = [...new Set(contacts.map((c) => c.source))]
    return sources.sort()
  }, [contacts])

  // Filter and sort contacts
  const filteredContacts = useMemo(() => {
    const filtered = contacts.filter((contact) => {
      // Search filter
      const searchMatch =
        !searchTerm ||
        contact.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        contact.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        contact.phone?.includes(searchTerm) ||
        contact.position?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        contact.department?.toLowerCase().includes(searchTerm.toLowerCase())

      // Source filter
      const sourceMatch = filterSource === "all" || contact.source === filterSource

      // Type filter
      const typeMatch =
        filterType === "all" ||
        (filterType === "email" && contact.email) ||
        (filterType === "phone" && contact.phone) ||
        (filterType === "whatsapp" && contact.whatsapp) ||
        (filterType === "verified" && contact.verified)

      return searchMatch && sourceMatch && typeMatch
    })

    // Sort contacts
    filtered.sort((a, b) => {
      const aValue = a[sortField] || ""
      const bValue = b[sortField] || ""

      if (sortDirection === "asc") {
        return aValue.toString().localeCompare(bValue.toString())
      } else {
        return bValue.toString().localeCompare(aValue.toString())
      }
    })

    return filtered
  }, [contacts, searchTerm, filterSource, filterType, sortField, sortDirection])

  const handleSort = (field: keyof ContactData) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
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

  const handleBulkExport = () => {
    const selectedContactsData = contacts.filter((c) => selectedContacts.includes(c.id))

    const csvContent = [
      ["Nome", "Email", "Telefone", "WhatsApp", "Cargo", "Departamento", "Fonte", "Verificado", "Tags", "Notas"].join(
        ",",
      ),
      ...selectedContactsData.map((contact) =>
        [
          contact.name || "",
          contact.email || "",
          contact.phone || "",
          contact.whatsapp || "",
          contact.position || "",
          contact.department || "",
          contact.source,
          contact.verified ? "Sim" : "Não",
          contact.tags.join("; "),
          contact.notes || "",
        ]
          .map((field) => `"${field}"`)
          .join(","),
      ),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)
    link.setAttribute("href", url)
    link.setAttribute("download", `contatos_selecionados_${new Date().toISOString().split("T")[0]}.csv`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const SortIcon = ({ field }: { field: keyof ContactData }) => {
    if (sortField !== field) return null
    return sortDirection === "asc" ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />
  }

  return (
    <div className="space-y-4">
      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Search className="w-5 h-5" />
              Catálogo de Contatos
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)}>
                <Filter className="w-4 h-4 mr-2" />
                Filtros
              </Button>
              {selectedContacts.length > 0 && (
                <Button variant="outline" size="sm" onClick={handleBulkExport}>
                  <Download className="w-4 h-4 mr-2" />
                  Exportar ({selectedContacts.length})
                </Button>
              )}
            </div>
          </CardTitle>
          <CardDescription>
            {filteredContacts.length} de {contacts.length} contatos
            {selectedContacts.length > 0 && ` • ${selectedContacts.length} selecionados`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search Bar */}
          <div className="flex gap-4">
            <div className="flex-1">
              <Label htmlFor="search">Buscar contatos</Label>
              <Input
                id="search"
                placeholder="Nome, email, telefone, cargo..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          {/* Filters */}
          {showFilters && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-muted rounded-lg">
              <div>
                <Label htmlFor="source-filter">Fonte</Label>
                <Select value={filterSource} onValueChange={setFilterSource}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todas as fontes" />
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

              <div>
                <Label htmlFor="type-filter">Tipo de Contato</Label>
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todos os tipos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os tipos</SelectItem>
                    <SelectItem value="email">Com Email</SelectItem>
                    <SelectItem value="phone">Com Telefone</SelectItem>
                    <SelectItem value="whatsapp">Com WhatsApp</SelectItem>
                    <SelectItem value="verified">Verificados</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchTerm("")
                    setFilterSource("all")
                    setFilterType("all")
                  }}
                >
                  Limpar Filtros
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Contacts Table */}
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
                <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort("name")}>
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Nome
                    <SortIcon field="name" />
                  </div>
                </TableHead>
                <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort("email")}>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    Email
                    <SortIcon field="email" />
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
                <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort("position")}>
                  <div className="flex items-center gap-2">
                    <Building className="w-4 h-4" />
                    Cargo
                    <SortIcon field="position" />
                  </div>
                </TableHead>
                <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort("source")}>
                  <div className="flex items-center gap-2">
                    Fonte
                    <SortIcon field="source" />
                  </div>
                </TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24">Ações</TableHead>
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
                    {contact.email ? (
                      <a href={`mailto:${contact.email}`} className="text-accent hover:underline">
                        {contact.email}
                      </a>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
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
                        <Badge variant="secondary" className="bg-green-100 text-green-800">
                          <MessageCircle className="w-3 h-3 mr-1" />
                          {contact.whatsapp}
                        </Badge>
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
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      {contact.verified && (
                        <Badge variant="default" className="text-xs">
                          Verificado
                        </Badge>
                      )}
                      {contact.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm">
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm">
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => onDeleteContact(contact.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {filteredContacts.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <Search className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nenhum contato encontrado</p>
              <p className="text-sm">Tente ajustar os filtros de busca</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
