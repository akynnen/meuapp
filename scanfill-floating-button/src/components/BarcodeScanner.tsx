import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, X, RefreshCw, AlertCircle, CheckCircle, Volume2, ShieldAlert } from "lucide-react";

interface BarcodeScannerProps {
  onScan: (code: string) => void;
  onClose: () => void;
}

export default function BarcodeScanner({ onScan, onClose }: BarcodeScannerProps) {
  const [scannerState, setScannerState] = useState<"initializing" | "ready" | "scanning" | "error">("initializing");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [cameras, setCameras] = useState<Array<{ id: string; label: string }>>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>("");
  const [flashEnabled, setFlashEnabled] = useState<boolean>(false);
  
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerId = "webmaster-scanner-container";

  // Função para tocar um bipe profissional de escaneamento usando a Web Audio API
  const playScanBeep = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const audioCtx = new AudioContextClass();
      
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.type = "sine";
      oscillator.frequency.value = 1100; // Frequência aguda e agradável de bipe de caixa de mercado
      gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.12);

      oscillator.start(audioCtx.currentTime);
      oscillator.stop(audioCtx.currentTime + 0.12);
    } catch (err) {
      console.warn("Navegador bloqueou ou não suporta áudio automático", err);
    }
  };

  // Carrega as câmeras disponíveis
  useEffect(() => {
    let active = true;

    async function initCameras() {
      try {
        setScannerState("initializing");
        
        // Solicita permissão prévia listando dispositivos
        const devices = await Html5Qrcode.getCameras();
        
        if (!active) return;

        if (devices && devices.length > 0) {
          const formatted = devices.map(d => ({
            id: d.id,
            label: d.label || `Câmera ${devices.indexOf(d) + 1}`
          }));
          
          setCameras(formatted);
          
          // Prefere a câmera traseira (geralmente contém 'back', 'traseira', 'environment')
          const backCam = formatted.find(c => 
            c.label.toLowerCase().includes("back") || 
            c.label.toLowerCase().includes("traseir") || 
            c.label.toLowerCase().includes("environment") || 
            c.label.toLowerCase().includes("reverso")
          );

          const defaultCamId = backCam ? backCam.id : formatted[0].id;
          setSelectedCameraId(defaultCamId);
          setScannerState("ready");
        } else {
          throw new Error("Nenhuma câmera encontrada no seu dispositivo.");
        }
      } catch (err: any) {
        if (!active) return;
        console.error("Erro ao obter câmeras:", err);
        setScannerState("error");
        setErrorMessage(
          err.message || "Por favor, conceda permissão de câmera ao navegador para escanear."
        );
      }
    }

    initCameras();

    return () => {
      active = false;
    };
  }, []);

  // Inicia ou altera câmera ativa
  useEffect(() => {
    if (scannerState !== "ready" && scannerState !== "scanning") return;
    if (!selectedCameraId) return;

    let isSubscribed = true;
    
    // Instancia o scanner se necessário
    if (!scannerRef.current) {
      try {
        scannerRef.current = new Html5Qrcode(containerId);
      } catch (e: any) {
        console.error("Falha ao criar instância Html5Qrcode:", e);
        setScannerState("error");
        setErrorMessage("Erro ao preparar o motor de leitura.");
        return;
      }
    }

    const html5QrCode = scannerRef.current;

    async function startScanning() {
      try {
        setScannerState("scanning");
        
        // Se já estiver escaneando, para primeiro
        if (html5QrCode.isScanning) {
          await html5QrCode.stop();
        }

        if (!isSubscribed) return;

        // Configurações otimizadas para leitura rápida de códigos de barra (formato retangular estreito)
        await html5QrCode.start(
          selectedCameraId,
          {
            fps: 15,
            qrbox: (width, height) => {
              // Caixa retangular de leitura otimizada para códigos de barra de boletos e produtos
              const scanWidth = Math.min(width * 0.85, 320);
              const scanHeight = Math.min(height * 0.45, 140);
              return { width: scanWidth, height: scanHeight };
            },
            aspectRatio: 1.0,
          },
          (decodedText) => {
            // Sucesso no escaneamento
            playScanBeep();
            onScan(decodedText);
          },
          () => {
            // Falhas de frames individuais são desprezadas para salvar performance
          }
        );
      } catch (err: any) {
        console.error("Erro ao rodar câmera no elemento:", err);
        if (isSubscribed) {
          // Se o dispositivo estiver travado, tenta reiniciar
          setScannerState("error");
          setErrorMessage("Esta câmera está sendo usada por outro app ou o navegador bloqueou o acesso.");
        }
      }
    }

    startScanning();

    return () => {
      isSubscribed = false;
      if (html5QrCode && html5QrCode.isScanning) {
        html5QrCode.stop().catch(err => {
          console.warn("Erro ao desalocar câmera no Cleanup:", err);
        });
      }
    };
  }, [selectedCameraId]);

  // Alterna o Flash (se suportado pela câmera traseira)
  const toggleFlash = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      try {
        const nextFlash = !flashEnabled;
        await scannerRef.current.applyVideoConstraints({
          // @ts-ignore
          advanced: [{ torch: nextFlash }]
        });
        setFlashEnabled(nextFlash);
      } catch (err) {
        console.warn("Flash não suportado nesta câmera ou navegador.", err);
      }
    }
  };

  return (
    <div className="flex flex-col bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl w-full max-w-md mx-auto">
      {/* Header do Scanner */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-950 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Camera className="w-5 h-5 text-emerald-400 animate-pulse" />
          <span className="font-sans font-medium text-slate-100 text-sm">Leitor Ativo (Câmera)</span>
        </div>
        <button 
          onClick={onClose}
          id="close-scanner-btn"
          className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Viewport do Scanner */}
      <div className="relative bg-black flex flex-col items-center justify-center min-h-[260px] aspect-square overflow-hidden">
        {/* Container Real do Vídeo gerenciado pela biblioteca */}
        <div id={containerId} className="w-full h-full object-cover [&_video]:object-cover" />

        {/* HUD e Mira de Foco visual quando está escaneando */}
        {scannerState === "scanning" && (
          <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center p-6">
            {/* Máscara de escurecimento lateral */}
            <div className="absolute inset-0 bg-black/45" />

            {/* Recorte simulando a caixa de leitura para o usuário alinhar o código */}
            <div className="relative w-[300px] h-[130px] border-2 border-dashed border-emerald-400 bg-transparent rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)] z-10 overflow-hidden">
              {/* Linha Vermelha de Laser Pulsante */}
              <div className="absolute left-0 right-0 h-0.5 bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)] animate-[bounce_2s_infinite] opacity-80" />
              
              {/* Cantoneiras Brilhantes */}
              <div className="absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-emerald-400" />
              <div className="absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-emerald-400" />
              <div className="absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-emerald-400" />
              <div className="absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-emerald-400" />
            </div>

            <p className="absolute bottom-4 left-0 right-0 text-center text-xs font-mono text-slate-300 bg-slate-950/80 max-w-[240px] mx-auto py-1 px-3 rounded-full border border-slate-800 z-10">
              Centralize o código de barras na caixa
            </p>
          </div>
        )}

        {/* Estados de Interface (Carregando / Permissão / Erro) */}
        {scannerState === "initializing" && (
          <div className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center p-6 text-center">
            <RefreshCw className="w-10 h-10 text-emerald-500 animate-spin mb-3" />
            <p className="text-slate-200 font-medium text-sm">Acessando câmeras do telefone...</p>
            <p className="text-xs text-slate-400 mt-1">Isso pode levar de 1 a 2 segundos.</p>
          </div>
        )}

        {scannerState === "error" && (
          <div className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center p-6 text-center">
            <ShieldAlert className="w-12 h-12 text-amber-500 mb-3 animate-fade-in" />
            <p className="text-slate-200 font-semibold text-sm">Dispositivo Indisponível</p>
            <p className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 py-2 px-3 rounded-lg mt-2 max-w-[280px]">
              {errorMessage}
            </p>
            <button 
              onClick={() => setSelectedCameraId(selectedCameraId)} // Tenta ligar novamente
              id="retry-camera-btn"
              className="mt-4 border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors"
            >
              Tentar Novamente
            </button>
          </div>
        )}
      </div>

      {/* Controles de Câmera na base */}
      {cameras.length > 0 && (
        <div className="bg-slate-950 px-4 py-3 border-t border-slate-800 flex flex-col gap-2">
          <div className="flex items-center gap-2 justify-between">
            <span className="text-xs text-slate-400">Selecionar Câmera:</span>
            {/* Seletor se o telefone tiver múltiplas câmeras */}
            <select
              value={selectedCameraId}
              onChange={(e) => setSelectedCameraId(e.target.value)}
              id="camera-select"
              className="bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-lg px-2.5 py-1 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
            >
              {cameras.map((cam) => (
                <option key={cam.id} value={cam.id}>
                  {cam.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2 justify-center mt-1">
            <button
              onClick={toggleFlash}
              id="toggle-flash-btn"
              className={`text-xs px-3 py-1.5 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                flashEnabled
                  ? "bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20"
                  : "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              {flashEnabled ? "Lanterna Ligada (Desligar)" : "Ligar Lanterna"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
