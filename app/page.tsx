"use client"

import { useState } from "react"
import { LoginPage } from "@/components/login-page"
import { DataExtractionDashboard } from "@/components/data-extraction-dashboard"

export default function Home() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  const handleLogin = (success: boolean) => {
    setIsAuthenticated(success)
  }

  const handleLogout = () => {
    setIsAuthenticated(false)
  }

  if (!isAuthenticated) {
    return <LoginPage onLogin={handleLogin} />
  }

  return (
    <main className="min-h-screen bg-black">
      <header className="bg-gray-900/50 border-b border-purple-500/20 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-white">
                neo<span className="text-purple-400">Code</span>
              </h1>
              <span className="ml-4 text-gray-400 text-sm">Sistema de Prospecção</span>
            </div>
            <button onClick={handleLogout} className="text-gray-400 hover:text-white transition-colors">
              Sair
            </button>
          </div>
        </div>
      </header>

      <DataExtractionDashboard />

      <footer className="bg-gray-900/50 border-t border-purple-500/20 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center">
            <p className="text-gray-400 text-sm">
              © 2024 <span className="text-purple-400 font-medium">NEOCODE</span> - Sistema de Prospecção Inteligente
            </p>
            <p className="text-gray-500 text-xs mt-2">
              Desenvolvido por <span className="text-purple-400">Alencar Neto</span> - CMO & Head de Operações e
              Inovações Tecnológicas
            </p>
          </div>
        </div>
      </footer>
    </main>
  )
}
