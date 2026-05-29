/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Smartphone, 
  Settings, 
  Code, 
  Copy, 
  Check, 
  RotateCcw, 
  Camera, 
  Compass, 
  HelpCircle, 
  X, 
  Sliders, 
  ClipboardCheck, 
  Trash2, 
  Plus, 
  Play,
  FileCode,
  Terminal,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Info
} from "lucide-react";
import { FloatingButtonConfig, ScannedRecord } from "./types";
import { androidCodeFiles } from "./data/androidSource";
import BarcodeScanner from "./components/BarcodeScanner";
import FloatingButtonSim from "./components/FloatingButtonSim";

export default function App() {
  // Configuração padrão do Botão Flutuante
  const [floatingConfig, setFloatingConfig] = useState<FloatingButtonConfig>({
    size: 64,
    opacity: 90,
    color: "emerald",
    isDraggable: true,
  });

  // Estado das views e tabs
  const [activeTab, setActiveTab] = useState<"simulator" | "code" | "tutorial">("simulator");
  const [selectedFileIndex, setSelectedFileIndex] = useState<number>(0);
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);
  const [lastScannedCode, setLastScannedCode] = useState<string | null>(null);
  const [copySuccessMap, setCopySuccessMap] = useState<Record<string, boolean>>({});
  const [generalCopySuccess, setGeneralCopySuccess] = useState<boolean>(false);

  // Estados do Simulador de Celular
  const [focusedField, setFocusedField] = useState<"boleto" | "codigoBarras" | "numeroNf">("boleto");
  const [simForm, setSimForm] = useState({
    boleto: "34191.79001 01043.513184 91020.150008 7 90020000035000",
    codigoBarras: "",
    numeroNf: ""
  });

  // Histórico de Escaneamentos gravado localmente
  const [history, setHistory] = useState<ScannedRecord[]>([]);

  // Referência do frame do telefone para limitar o arraste (drag constraints)
  const phoneScreenRef = useRef<HTMLDivElement | null>(null);

  // Injetar fontes elegantes no cabeçalho se ainda não existirem
  useEffect(() => {
    const link = document.createElement("link");
    link.href = "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap";
    link.rel = "stylesheet";
    document.head.appendChild(link);
    
    // Carrega o histórico do localStorage
    const saved = localStorage.getItem("leitor_barcode_history");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setHistory(parsed.map((item: any) => ({
          ...item,
          timestamp: new Date(item.timestamp)
        })));
      } catch (e) {
        console.error("Erro ao carregar histórico:", e);
      }
    }
  }, []);

  // Salva no localStorage quando o histórico muda
  const saveHistory = (items: ScannedRecord[]) => {
    setHistory(items);
    localStorage.setItem("leitor_barcode_history", JSON.stringify(items));
  };

  // Trata sucesso de escaneamento
  const handleOnScan = (rawValue: string) => {
    setLastScannedCode(rawValue);
    setIsScannerOpen(false);

    // 1. Atualiza o formulário focado no simulador
    setSimForm(prev => ({
      ...prev,
      [focusedField]: rawValue
    }));

    // 2. Copia automaticamente para a Área de Transferência real do computador/celular do usuário
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(rawValue).then(() => {
        setGeneralCopySuccess(true);
        setTimeout(() => setGeneralCopySuccess(false), 2000);
      }).catch(err => console.warn("Clipboard access blocked", err));
    }

    // 3. Adiciona no histórico
    const newRecord: ScannedRecord = {
      id: Math.random().toString(36).substring(7),
      value: rawValue,
      timestamp: new Date(),
      copied: true
    };
    saveHistory([newRecord, ...history]);
  };

  // Copia registro do histórico manualmente
  const handleCopyHistoryItem = (value: string, id: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(value).then(() => {
        setHistory(prev => prev.map(item => item.id === id ? { ...item, copied: true } : item));
        setTimeout(() => {
          setHistory(prev => prev.map(item => item.id === id ? { ...item, copied: false } : item));
        }, 1500);
      });
    }
  };

  // Apaga registro do histórico
  const handleDeleteHistoryItem = (id: string) => {
    const next = history.filter(item => item.id !== id);
    saveHistory(next);
  };

  // Limpa o formulário virtual do simulador
  const handleClearSimulatorForm = () => {
    setSimForm({
      boleto: "",
      codigoBarras: "",
      numeroNf: ""
    });
  };

  // Simula o preenchimento manual de um código aleatório (caso não queira usar câmera)
  const handleSimulateManualBarCode = () => {
    const randCodes = [
      "7891000315507", // EAN Coca-cola
      "7501055300075", // EAN Arbitrário
      "34191.79001 01043.513184 91020.1500aa", // Boleto simulado
      "836200000025 108400790113 429210080802" // Água e Luz
    ];
    const picked = randCodes[Math.floor(Math.random() * randCodes.length)];
    handleOnScan(picked);
  };

  // Copia código fonte do Android para a área de transferência
  const copyCodeToClipboard = (code: string, fileName: string) => {
    navigator.clipboard.writeText(code).then(() => {
      setCopySuccessMap(prev => ({ ...prev, [fileName]: true }));
      setTimeout(() => {
        setCopySuccessMap(prev => ({ ...prev, [fileName]: false }));
      }, 2000);
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500/30 selection:text-emerald-300">
      
      {/* HEADER PRINCIPAL */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40 px-4 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl">
              <Smartphone className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h1 className="font-sans font-bold tracking-tight text-white text-lg sm:text-xl flex items-center gap-2">
                Leitor Flutuante <span className="text-emerald-400 text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">Android Companion</span>
              </h1>
              <p className="text-xs text-slate-400 font-sans mt-0.5">
                Escaneie códigos de barras pelo navegador com simulador de botão flutuante e exportador de APK
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-900/60 p-1 rounded-xl border border-slate-850">
            <button
              onClick={() => setActiveTab("simulator")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === "simulator"
                  ? "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/15"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Simulador & Scanner
            </button>
            <button
              onClick={() => setActiveTab("code")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === "code"
                  ? "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/15"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              Código Fonte APK
            </button>
            <button
              onClick={() => setActiveTab("tutorial")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === "tutorial"
                  ? "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/15"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Tutorial APK
            </button>
          </div>
        </div>
      </header>

      {/* PAINEL INFORMATIVO DE LIMITAÇÃO DO NAVEGADOR VS NATIVO */}
      <div className="bg-gradient-to-r from-emerald-500/5 via-slate-950 to-slate-950 border-b border-slate-900/40 py-3.5 px-4">
        <div className="max-w-7xl mx-auto flex items-start gap-3">
          <Info className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-300 leading-relaxed max-w-5xl">
            <span className="font-semibold text-white">Interface Web Integradora:</span> Por motivos de segurança sandbox do Android, <strong>nenhuma página web</strong> pode flutuar de verdade por cima de outras aplicações nativas no celular. Para suprir perfeitamente sua necessidade, este painel serve como um <strong>assistente completo</strong>: (1) Fornecemos abaixo os códigos Gradle/Kotlin em tempo de produção da sua ideia, para você compilar o APK independente em 2 minutos. (2) O botão flutuante abaixo simula o comportamento no telefone, copiando o código escaneado automaticamente para a área de transferência do seu aparelho real ao ser clicado!
          </div>
        </div>
      </div>

      {/* CORE CONTENT */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 flex flex-col gap-6">
        
        {/* TAB 1: SIMULADOR E SCANNER */}
        {activeTab === "simulator" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* ESQUERDA: CONTROLES E FORMULáRIO */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              
              {/* PAINEL DE CONTROLE DO BOTÃO */}
              <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-slate-800">
                  <Sliders className="w-4.5 h-4.5 text-emerald-400" />
                  <h2 className="font-sans font-bold text-slate-100 text-sm tracking-wide">Configurar Botão Flutuante</h2>
                </div>

                <div className="flex flex-col gap-4">
                  {/* Tamanho */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs text-slate-400 font-medium select-none">Tamanho do Botão (px)</label>
                      <span className="font-mono text-xs text-emerald-400 font-semibold">{floatingConfig.size}px</span>
                    </div>
                    <input 
                      type="range"
                      min={48} 
                      max={80} 
                      value={floatingConfig.size}
                      onChange={(e) => setFloatingConfig(prev => ({ ...prev, size: parseInt(e.target.value) }))}
                      className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                    />
                  </div>

                  {/* Opacidade */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs text-slate-400 font-medium select-none">Opacidade em repouso</label>
                      <span className="font-mono text-xs text-emerald-400 font-semibold">{floatingConfig.opacity}%</span>
                    </div>
                    <input 
                      type="range"
                      min={30} 
                      max={100} 
                      value={floatingConfig.opacity}
                      onChange={(e) => setFloatingConfig(prev => ({ ...prev, opacity: parseInt(e.target.value) }))}
                      className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                    />
                  </div>

                  {/* Cor do Preset */}
                  <div>
                    <label className="text-xs text-slate-400 font-medium block mb-2 select-none">Cor do Botão</label>
                    <div className="flex items-center gap-3">
                      {(["emerald", "indigo", "amber", "rose", "sky"] as const).map((col) => {
                        const bgClass = {
                          emerald: "bg-emerald-500",
                          indigo: "bg-indigo-500",
                          amber: "bg-amber-500",
                          rose: "bg-rose-500",
                          sky: "bg-sky-500",
                        }[col];
                        return (
                          <button
                            key={col}
                            onClick={() => setFloatingConfig(prev => ({ ...prev, color: col }))}
                            className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${bgClass} ${
                              floatingConfig.color === col ? "ring-2 ring-white scale-110" : "opacity-75 hover:opacity-100"
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Ativar arraste */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
                    <div>
                      <span className="text-xs text-slate-200 font-medium block select-none">Habilitar Arrasto (Drag)</span>
                      <span className="text-[10px] text-slate-500">Permite segurar com o dedo/mouse e mover</span>
                    </div>
                    <button
                      onClick={() => setFloatingConfig(prev => ({ ...prev, isDraggable: !prev.isDraggable }))}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        floatingConfig.isDraggable ? "bg-emerald-500" : "bg-slate-800"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          floatingConfig.isDraggable ? "translate-x-4.2" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* FORMULÁRIO DE TESTES DO USUÁRIO */}
              <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <ClipboardCheck className="w-4.5 h-4.5 text-emerald-400" />
                    <h2 className="font-sans font-bold text-slate-100 text-sm tracking-wide">Campos Escolhidos para Autocompletar</h2>
                  </div>
                  <button 
                    onClick={handleClearSimulatorForm}
                    className="text-xs text-slate-400 hover:text-red-400 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Limpar
                  </button>
                </div>

                <p className="text-xs text-slate-400 mb-4 leading-normal select-none">
                  Escolha qual campo abaixo você deseja preencher. Em seguida, clique no botão flutuante verde dentro do telefone simulado à direita para disparar o leitor:
                </p>

                <div className="flex flex-col gap-3">
                  {/* Campo 1 */}
                  <div 
                    onClick={() => setFocusedField("boleto")}
                    className={`cursor-pointer border p-3 rounded-xl transition-all ${
                      focusedField === "boleto" 
                        ? "bg-slate-950 border-emerald-500 shadow-md shadow-emerald-500/5 ring-1 ring-emerald-500/20" 
                        : "bg-slate-900/30 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-slate-300">Numeração do Boleto</span>
                      <span className={`text-[9px] px-2 py-0.5 rounded-full font-mono ${
                        focusedField === "boleto" ? "bg-emerald-500/15 text-emerald-400" : "bg-slate-800 text-slate-500"
                      }`}>
                        {focusedField === "boleto" ? "Ativo para Preencher" : "Clique para Ativar"}
                      </span>
                    </div>
                    <input 
                      type="text"
                      readOnly
                      placeholder="Nenhum código escaneado ainda..."
                      value={simForm.boleto}
                      className="w-full bg-transparent border-0 p-0 text-slate-200 text-xs font-mono font-medium focus:ring-0 focus:outline-none"
                    />
                  </div>

                  {/* Campo 2 */}
                  <div 
                    onClick={() => setFocusedField("codigoBarras")}
                    className={`cursor-pointer border p-3 rounded-xl transition-all ${
                      focusedField === "codigoBarras" 
                        ? "bg-slate-950 border-emerald-500 shadow-md shadow-emerald-500/5 ring-1 ring-emerald-500/20" 
                        : "bg-slate-900/30 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-slate-300">Código de Barras EAN-13</span>
                      <span className={`text-[9px] px-2 py-0.5 rounded-full font-mono ${
                        focusedField === "codigoBarras" ? "bg-emerald-500/15 text-emerald-400" : "bg-slate-800 text-slate-500"
                      }`}>
                        {focusedField === "codigoBarras" ? "Ativo para Preencher" : "Clique para Ativar"}
                      </span>
                    </div>
                    <input 
                      type="text"
                      readOnly
                      placeholder="Escaneie um código de barra de produto..."
                      value={simForm.codigoBarras}
                      className="w-full bg-transparent border-0 p-0 text-slate-200 text-xs font-mono font-medium focus:ring-0 focus:outline-none"
                    />
                  </div>

                  {/* Campo 3 */}
                  <div 
                    onClick={() => setFocusedField("numeroNf")}
                    className={`cursor-pointer border p-3 rounded-xl transition-all ${
                      focusedField === "numeroNf" 
                        ? "bg-slate-950 border-emerald-500 shadow-md shadow-emerald-500/5 ring-1 ring-emerald-500/20" 
                        : "bg-slate-900/30 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-slate-300">Número da Nota Fiscal (NF)</span>
                      <span className={`text-[9px] px-2 py-0.5 rounded-full font-mono ${
                        focusedField === "numeroNf" ? "bg-emerald-500/15 text-emerald-400" : "bg-slate-800 text-slate-500"
                      }`}>
                        {focusedField === "numeroNf" ? "Ativo para Preencher" : "Clique para Ativar"}
                      </span>
                    </div>
                    <input 
                      type="text"
                      readOnly
                      placeholder="Escaneie o código da NF-e..."
                      value={simForm.numeroNf}
                      className="w-full bg-transparent border-0 p-0 text-slate-200 text-xs font-mono font-medium focus:ring-0 focus:outline-none"
                    />
                  </div>
                </div>

                {/* BOTÕES FACILITADORES DE MOCK */}
                <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-800/60">
                  <button
                    onClick={handleSimulateManualBarCode}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 hover:text-white border border-slate-750 text-slate-300 text-[10px] px-3 py-2 rounded-lg font-semibold cursor-pointer transition-colors text-center"
                  >
                    Preencher Código Demo
                  </button>
                  <p className="text-[10px] text-slate-500 leading-normal max-w-[150px]">
                    Simula um escaneamento sem usar a câmera
                  </p>
                </div>
              </div>

            </div>

            {/* DIREITA: SIMULADOR DE SMARTPHONE DO ANDROID */}
            <div className="lg:col-span-7 flex flex-col items-center">
              
              {/* CONTAINER DO CELULAR */}
              <div 
                ref={phoneScreenRef}
                className="relative w-[340px] sm:w-[350px] h-[640px] bg-slate-950 border-8 border-slate-800 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8)] rounded-[44px] flex flex-col overflow-hidden"
              >
                {/* Noitinha da câmera frontal / Alto Falante simulado */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 h-6 w-32 bg-slate-800 rounded-b-2xl z-40 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 bg-slate-900 rounded-full mr-2" />
                  <div className="w-12 h-1 bg-slate-950 rounded-full" />
                </div>

                {/* Barra de Status do Telefone */}
                <div className="h-7 pt-1 px-5 bg-slate-950 flex items-center justify-between text-[10px] text-slate-400 font-medium font-sans z-30 select-none">
                  <span>10:56</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-emerald-400 font-semibold">5G</span>
                    <span className="w-4 h-2.5 border border-slate-500 rounded-sm relative flex items-center p-0.5">
                      <span className="w-2.5 h-full bg-slate-300 rounded-2xs" />
                      <span className="absolute -right-0.5 top-0.5 w-[1px] h-1.5 bg-slate-500 rounded-r-2xs" />
                    </span>
                  </div>
                </div>

                {/* TELA INTERNA DO CELULAR */}
                <div className="flex-1 relative bg-slate-900 flex flex-col overflow-hidden">
                  
                  {/* APP SIMULADO (Simulador de Formulário Governamental) */}
                  <div className="p-4 flex flex-col flex-1 pb-16">
                    {/* Barra de endereço do navegador móvel */}
                    <div className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 mb-4 flex items-center justify-between text-slate-400 text-[10px]">
                      <span className="truncate max-w-[200px]">https://sefaz.gov.br/formulario-nf</span>
                      <Compass className="w-3.5 h-3.5 rotate-45 shrink-0" />
                    </div>

                    <div className="flex-1 flex flex-col">
                      <div className="flex items-center gap-1.5 mb-3 bg-emerald-500/10 border border-emerald-500/20 py-2 px-2.5 rounded-xl">
                        <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="text-[10px] text-slate-200">
                          Toque no botão flutuante para ler seu código de barras!
                        </span>
                      </div>

                      <h3 className="font-sans font-bold text-slate-100 text-xs tracking-tight mb-3">
                        Formulário de Declaração Fiscal
                      </h3>

                      {/* Display dos Campos preenchidos no Simulador */}
                      <div className="flex flex-col gap-3">
                        <div className={`p-2.5 rounded-lg border text-[11px] ${
                          focusedField === "boleto" ? "bg-slate-950 border-emerald-500/50" : "bg-slate-950/40 border-slate-800"
                        }`}>
                          <span className="text-slate-400 block mb-0.5 text-[9px] font-medium">1. CÓDIGO DO BOLETO</span>
                          <span className={`font-mono block truncate ${simForm.boleto ? "text-slate-100" : "text-slate-500"}`}>
                            {simForm.boleto || "Vazio - aguardando leitura"}
                          </span>
                        </div>

                        <div className={`p-2.5 rounded-lg border text-[11px] ${
                          focusedField === "codigoBarras" ? "bg-slate-950 border-emerald-500/50" : "bg-slate-950/40 border-slate-800"
                        }`}>
                          <span className="text-slate-400 block mb-0.5 text-[9px] font-medium">2. CÓDIGO DE BARRAS PRODUTO</span>
                          <span className={`font-mono block truncate ${simForm.codigoBarras ? "text-slate-100" : "text-slate-500"}`}>
                            {simForm.codigoBarras || "Vazio - aguardando leitura"}
                          </span>
                        </div>

                        <div className={`p-2.5 rounded-lg border text-[11px] ${
                          focusedField === "numeroNf" ? "bg-slate-950 border-emerald-500/50" : "bg-slate-950/40 border-slate-800"
                        }`}>
                          <span className="text-slate-400 block mb-0.5 text-[9px] font-medium">3. CHAVE DA NOTA FISCAL</span>
                          <span className={`font-mono block truncate ${simForm.numeroNf ? "text-slate-100" : "text-slate-500"}`}>
                            {simForm.numeroNf || "Vazio - aguardando leitura"}
                          </span>
                        </div>
                      </div>

                      {/* Informações adicionais do sistema de sobreposição */}
                      <div className="mt-auto bg-slate-950/70 border border-slate-850 p-3 rounded-xl">
                        <h4 className="text-[10px] font-bold text-slate-300 mb-1">Como testar:</h4>
                        <ul className="text-[9px] text-slate-400 space-y-1">
                          <li>• Clique em um campo acima (foco ativa na esquerda)</li>
                          <li>• Arraste o botão flutuante para onde desejar</li>
                          <li>• Clique nele (sem arrastar) para disparar a câmera</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* CAMERA BARCODE SCANNER: ABRE DIRECTAMENTE NA TELA DO TELEFONE SIMULADO */}
                  <AnimatePresence>
                    {isScannerOpen && (
                      <motion.div 
                        initial={{ opacity: 0, y: 120 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 120 }}
                        className="absolute inset-0 bg-slate-950 z-40 flex flex-col pt-6"
                      >
                        <BarcodeScanner 
                          onScan={handleOnScan}
                          onClose={() => setIsScannerOpen(false)}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* COMPONENTE INTERATIVO DO BOTÃO FLUTUANTE SIMULADO */}
                  <FloatingButtonSim 
                    config={floatingConfig}
                    onTriggerScan={() => setIsScannerOpen(true)}
                    containerRef={phoneScreenRef}
                  />

                  {/* Notificação sutil de sucesso ao copiar */}
                  <AnimatePresence>
                    {generalCopySuccess && (
                      <motion.div
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 50 }}
                        className="absolute bottom-16 left-4 right-4 bg-emerald-500 text-slate-950 font-bold font-sans text-[10px] text-center py-2 px-3 rounded-lg shadow-lg flex items-center justify-center gap-1.5 z-30 pointer-events-none"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Código copiado e preenchido!
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Botão de navegação do Android na base */}
                <div className="h-10 bg-slate-950 flex items-center justify-center gap-12 text-slate-600 border-t border-slate-900/60 select-none">
                  <div className="w-3 h-3 border-2 border-slate-600 rounded-sm" />
                  <div className="w-3 h-3 rounded-full border-2 border-slate-600" />
                  <div className="w-3 h-2 flex items-center justify-center">
                    <span className="block border-l-2 border-b-2 border-slate-600 w-2 h-2 rotate-45 transform" />
                  </div>
                </div>
              </div>

            </div>

            {/* HISTÓRICO DE ESCANEAMENTOS EMBAIXO */}
            <div className="lg:col-span-12 mt-4">
              <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <ClipboardCheck className="w-5 h-5 text-emerald-400" />
                    <h3 className="font-sans font-bold text-slate-200 text-sm">Histórico de Códigos Escaneados</h3>
                  </div>
                  {history.length > 0 && (
                    <button
                      onClick={() => saveHistory([])}
                      id="clear-history-btn"
                      className="text-xs text-red-400 hover:text-red-300 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Limpar Tudo
                    </button>
                  )}
                </div>

                {history.length === 0 ? (
                  <div className="py-8 text-center bg-slate-950/20 rounded-xl border border-dashed border-slate-850">
                    <p className="text-slate-500 text-xs">Nenhum código de barras escaneado no momento.</p>
                    <p className="text-[10px] text-slate-600 mt-1">Clique no botão flutuante e escaneie um para registrar no histórico.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {history.map((item) => (
                      <div 
                        key={item.id}
                        className="bg-slate-950/40 border border-slate-850 p-3 rounded-xl flex items-center justify-between gap-3 hover:border-slate-750 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="font-mono text-xs text-slate-100 font-medium block truncate select-all">
                            {item.value}
                          </span>
                          <span className="text-[9px] text-slate-500 block mt-1">
                            {item.timestamp.toLocaleTimeString("pt-BR")} - {item.timestamp.toLocaleDateString("pt-BR")}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleCopyHistoryItem(item.value, item.id)}
                            className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                              item.copied 
                                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" 
                                : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                            }`}
                            title="Copiar Código"
                          >
                            {item.copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            onClick={() => handleDeleteHistoryItem(item.id)}
                            className="p-1.5 rounded-lg border bg-slate-900 border-slate-800 text-slate-400 hover:text-red-400 hover:border-red-500/30 cursor-pointer"
                            title="Remover"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

          </div>
        )}

        {/* TAB 2: CÓDIGO FONTE DO APK */}
        {activeTab === "code" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* LINK DE EXPLICAÇÃO À ESQUERDA */}
            <div className="lg:col-span-4 flex flex-col gap-4">
              <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Terminal className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-sans font-bold text-slate-100 text-sm">Arquitetura do APK</h3>
                </div>
                
                <p className="text-xs text-slate-400 leading-relaxed mb-4">
                  O projeto está pronto para compilação nativa no <strong>Android Studio</strong> em Kotlin. Ele utiliza três conceitos fundamentais do ecossistema Android:
                </p>

                <div className="space-y-3">
                  <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-850">
                    <span className="text-xs font-semibold text-white block mb-0.5">1. SYSTEM_ALERT_WINDOW</span>
                    <p className="text-[10px] text-slate-400 leading-normal">
                      Permissão essencial para desenhar o botão sobre os formulários do telefone (outros aplicativos).
                    </p>
                  </div>

                  <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-850">
                    <span className="text-xs font-semibold text-white block mb-0.5">2. WindowManager Service</span>
                    <p className="text-[10px] text-slate-400 leading-normal">
                      Cria uma sobreposição física que pode ser arrastada livremente ao manter pressionada.
                    </p>
                  </div>

                  <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-850">
                    <span className="text-xs font-semibold text-white block mb-0.5">3. Google CameraX & ML Kit</span>
                    <p className="text-[10px] text-slate-400 leading-normal">
                      Um leitor ultra-veloz de códigos de barra 1D (EAN/Code 128) que foca instantaneamente.
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-800">
                  <span className="text-[10px] text-emerald-400 font-semibold block uppercase mb-1">Dica de Produtividade</span>
                  <p className="text-[10px] text-slate-500 leading-relaxed">
                    Copie cada arquivo clicando no botão de cópia rápida no lado direito e cole direto na estrutura do seu projeto no Android Studio.
                  </p>
                </div>
              </div>
            </div>

            {/* CÓDIGO FONTE À DIREITA */}
            <div className="lg:col-span-8 flex flex-col bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
              
              {/* SELETOR DE ARQUIVOS */}
              <div className="bg-slate-950/80 px-4 py-3 border-b border-slate-800 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto scroller-slim max-w-full">
                  {androidCodeFiles.map((file, idx) => (
                    <button
                      key={file.name}
                      onClick={() => setSelectedFileIndex(idx)}
                      className={`text-xs px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors shrink-0 flex items-center gap-1.5 ${
                        selectedFileIndex === idx
                          ? "bg-slate-800 text-white border border-slate-700"
                          : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/50"
                      }`}
                    >
                      <FileCode className="w-3.5 h-3.5 text-emerald-400" />
                      {file.name}
                    </button>
                  ))}
                </div>

                {/* Copiar arquivo completo */}
                <button
                  onClick={() => copyCodeToClipboard(
                    androidCodeFiles[selectedFileIndex].code, 
                    androidCodeFiles[selectedFileIndex].name
                  )}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-lg border flex items-center gap-1.5 cursor-pointer transition-all ${
                    copySuccessMap[androidCodeFiles[selectedFileIndex].name]
                      ? "bg-emerald-500 border-emerald-500 text-slate-950"
                      : "bg-slate-900 border-slate-750 text-slate-350 hover:text-white hover:bg-slate-800"
                  }`}
                >
                  {copySuccessMap[androidCodeFiles[selectedFileIndex].name] ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copiar Código
                    </>
                  )}
                </button>
              </div>

              {/* DETALHE DO ARQUIVO ATUAL */}
              <div className="bg-slate-950/20 px-5 py-4 border-b border-slate-800/60">
                <span className="text-[10px] text-slate-500 font-mono tracking-wide block mb-1">
                  Caminho do arquivo: {androidCodeFiles[selectedFileIndex].path}
                </span>
                <p className="text-xs text-slate-300 leading-normal">
                  {androidCodeFiles[selectedFileIndex].description}
                </p>
              </div>

              {/* EDITOR COM BLOCO DE CÓDIGO */}
              <div className="flex-1 overflow-auto max-h-[420px] font-mono text-[11px] sm:text-xs text-emerald-300 p-5 bg-slate-950/80 leading-relaxed">
                <pre className="whitespace-pre">{androidCodeFiles[selectedFileIndex].code}</pre>
              </div>

            </div>

          </div>
        )}

        {/* TAB 3: TUTORIAL PASSO A PASSO PARA GERAR APK */}
        {activeTab === "tutorial" && (
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 max-w-4xl mx-auto">
            <h2 className="font-sans font-bold text-white text-lg mb-5 flex items-center gap-2 border-b border-slate-800 pb-3">
              <Sparkles className="w-5 h-5 text-emerald-400" />
              Como Criar e Instalar seu APK em 5 Passos
            </h2>

            <div className="flex flex-col gap-6">
              {/* Passo 1 */}
              <div className="flex items-start gap-4">
                <div className="bg-slate-950 w-8 h-8 rounded-full border border-slate-800 flex items-center justify-center font-bold text-emerald-400 grow-0 shrink-0 text-sm">
                  1
                </div>
                <div>
                  <h3 className="font-sans font-bold text-slate-100 text-sm mb-1">Instale o Android Studio (Grátis)</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Baixe e instale a versão oficial do <a href="https://developer.android.com/studio" target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline inline-flex items-center gap-0.5">Android Studio <ExternalLink className="w-3 h-3 inline-block" /></a>. Ele é o ambiente oficial da Google para gerar aplicativos nativos .APK com total segurança.
                  </p>
                </div>
              </div>

              {/* Passo 2 */}
              <div className="flex items-start gap-4">
                <div className="bg-slate-950 w-8 h-8 rounded-full border border-slate-800 flex items-center justify-center font-bold text-emerald-400 grow-0 shrink-0 text-sm">
                  2
                </div>
                <div>
                  <h3 className="font-sans font-bold text-slate-100 text-sm mb-1">Crie um Novo Projeto</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Abra o Android Studio, selecione <strong className="text-white">New Project</strong>, escolha o modelo <strong className="text-white">Empty Views Activity</strong>. Defina o nome do projeto como <code className="bg-slate-950 px-1 py-0.5 rounded text-emerald-300">Leitor Flutuante</code>, selecione a linguagem <strong className="text-white">Kotlin</strong> e a versão mínima do SDK como <code className="bg-slate-950 px-1 py-0.5 rounded text-emerald-300">Min SDK: API 21 (Android 5)</code>.
                  </p>
                </div>
              </div>

              {/* Passo 3 */}
              <div className="flex items-start gap-4">
                <div className="bg-slate-950 w-8 h-8 rounded-full border border-slate-800 flex items-center justify-center font-bold text-emerald-400 grow-0 shrink-0 text-sm">
                  3
                </div>
                <div>
                  <h3 className="font-sans font-bold text-slate-100 text-sm mb-1">Cole os Códigos Fornecidos</h3>
                  <p className="text-xs text-slate-400 leading-relaxed mb-2.5">
                    No painel lateral do Android Studio, localize os arquivos equivalentes na sua estrutura de pastas e cole o respectivo código da aba <strong className="text-emerald-400">Código Fonte APK</strong>:
                  </p>
                  <ul className="text-xs text-slate-400 space-y-2.5 pl-4 list-disc">
                    <li>
                      <strong className="text-slate-200">com.exemplo.leitorflutuante:</strong> Crie as duas classes adicionais em arquivos separados de Kotlin: <code className="bg-slate-950 px-1 py-0.5 text-[11px] rounded text-emerald-400">FloatingButtonService.kt</code> e os outros, organizando as pastas do seu pacote.
                    </li>
                    <li>
                      <strong className="text-slate-200">Adicione Dependências:</strong> Adicione as seguintes bibliotecas no seu arquivo <code className="bg-slate-950 px-1.5 py-0.5 text-[11px] rounded text-emerald-400">build.gradle.kts (Module: app)</code> para ter a câmera ML Kit ultra rápida:
                      <pre className="bg-slate-950 p-2.5 rounded-lg font-mono text-[10px] text-slate-350 mt-1.5 overflow-x-auto leading-normal">
{`dependencies {
    implementation("androidx.camera:camera-core:1.3.1")
    implementation("androidx.camera:camera-camera2:1.3.1")
    implementation("androidx.camera:camera-lifecycle:1.3.1")
    implementation("androidx.camera:camera-view:1.3.1")
    implementation("com.google.mlkit:barcode-scanning:17.2.0")
}`}
                      </pre>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Passo 4 */}
              <div className="flex items-start gap-4">
                <div className="bg-slate-950 w-8 h-8 rounded-full border border-slate-800 flex items-center justify-center font-bold text-emerald-400 grow-0 shrink-0 text-sm">
                  4
                </div>
                <div>
                  <h3 className="font-sans font-bold text-slate-100 text-sm mb-1">Gere seu arquivo APK</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    No menu superior do Android Studio, clique em <strong className="text-white">Build</strong> → <strong className="text-white">Build Bundle(s) / APK(s)</strong> → <strong className="text-white">Build APK(s)</strong>. O Android irá compilar tudo e exibir um balão pop-up no canto inferior direito informando que o APK está pronto. Clique no link <strong className="text-emerald-400">"locate"</strong> para abrir a pasta que contém o arquivo <code className="bg-slate-950 px-1 py-0.5 rounded text-emerald-300">app-debug.apk</code>.
                  </p>
                </div>
              </div>

              {/* Passo 5 */}
              <div className="flex items-start gap-4 py-1.5">
                <div className="bg-slate-950 w-8 h-8 rounded-full border border-slate-800 flex items-center justify-center font-bold text-emerald-400 grow-0 shrink-0 text-sm">
                  5
                </div>
                <div>
                  <h3 className="font-sans font-bold text-slate-100 text-sm mb-1">Transfira e Ative no Telefone</h3>
                  <p className="text-xs text-slate-400 leading-relaxed mb-2">
                    Envie o arquivo <code className="bg-slate-950 px-1 py-0.5 rounded text-emerald-300">app-debug.apk</code> ao seu celular (usando WhatsApp, enviando por e-mail, enviando pelo Telegram ou por cabo USB). No celular, toque no arquivo para instalar e:
                  </p>
                  <ul className="text-xs text-slate-400 space-y-1.5 pl-4 list-decimal">
                    <li>• Se o Android alertar "Instalação Bloqueada por app desconhecido", clique para permitir.</li>
                    <li>• Abra o app instalado pela primeira vez.</li>
                    <li>• Ele abrirá as configurações do seu telefone solicitando permissão de <strong className="text-white">Aparecer sobre os outros aplicativos (Sobreposição)</strong>. Ative o botão do app "Leitor Flutuante".</li>
                    <li>• Volte e ative a permissão de usar a câmera. Pronto! O botão flutuante aparecerá no canto do aparelho! Você pode mudar ele de tela segurando e puxando.</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* NOTA DE CONVENIÊNCIA */}
            <div className="mt-6 pt-5 border-t border-slate-800 flex items-start gap-2.5 bg-emerald-500/5 p-4 rounded-xl border border-emerald-500/10">
              <span className="text-base select-none">💡</span>
              <p className="text-xs text-slate-300 leading-relaxed">
                <strong>Por que usamos a área de transferência compartilhada como padrão?</strong> Em smartphones modernos, quando qualquer texto é copiado para a área de transferência, o seu teclado oficial do Android (como o GBoard do Google ou SwiftKey) mostra instantaneamente o código de barra copiado na barra superior do teclado. Assim, você só precisa focar no formulário e tocar uma vez na sugestão do teclado de barras para colar de imediato! Isso é extremamente prático e funciona em 100% de qualquer aplicativo do telefone sem travar o teclado.
              </p>
            </div>
          </div>
        )}

      </main>

      {/* FOOTER */}
      <footer className="bg-slate-950 border-t border-slate-900 py-6 text-center text-xs text-slate-500 font-sans mt-auto select-none">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <p>© 2026 Leitor Flutuante Android - Desenvolvido em ambiente sandbox.</p>
          <div className="flex gap-4">
            <span className="text-emerald-400 border border-emerald-500/10 px-2 py-0.5 rounded bg-emerald-500/5 font-mono text-[10px]">
              Vite Setup Active
            </span>
            <span className="text-slate-500">Local Time: 10:56</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
