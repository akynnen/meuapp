import { useRef, useState } from "react";
import { motion, useMotionValue } from "motion/react";
import { ScanBarcode, GripVertical } from "lucide-react";
import { FloatingButtonConfig } from "../types";

interface FloatingButtonSimProps {
  config: FloatingButtonConfig;
  onTriggerScan: () => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

export default function FloatingButtonSim({ config, onTriggerScan, containerRef }: FloatingButtonSimProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [showTooltip, setShowTooltip] = useState(true);

  // Manipula o fim do arrasto para redefinir o estado visual
  const handleDragStart = () => {
    setIsDragging(true);
    setShowTooltip(false);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  // O "onTap" do Framer Motion sabe de forma inteligente se o gesto do usuário foi
  // um clique estático (abrir scanner) ou um movimento de arraste continuo
  const handleTap = () => {
    if (!isDragging) {
      onTriggerScan();
    }
  };

  // Mapeia opções de cores
  const colorMap: Record<string, string> = {
    emerald: "bg-emerald-500 hover:bg-emerald-600 focus:ring-emerald-400 text-white shadow-emerald-500/30",
    indigo: "bg-indigo-500 hover:bg-indigo-600 focus:ring-indigo-400 text-white shadow-indigo-500/30",
    amber: "bg-amber-500 hover:bg-amber-600 focus:ring-amber-400 text-slate-950 shadow-amber-500/30",
    rose: "bg-rose-500 hover:bg-rose-600 focus:ring-rose-400 text-white shadow-rose-500/30",
    sky: "bg-sky-500 hover:bg-sky-600 focus:ring-sky-400 text-white shadow-sky-500/30",
  };

  const chosenColorClass = colorMap[config.color] || colorMap.emerald;

  return (
    <div className="absolute inset-0 pointer-events-none z-30">
      {/* Balão de Dica Inicial */}
      {showTooltip && (
        <motion.div 
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          className="absolute top-12 left-1/2 -translate-x-1/2 bg-slate-950/90 text-slate-200 text-[10px] px-2 py-1 rounded-md border border-slate-800 pointer-events-auto flex items-center gap-1 shadow-lg text-center font-sans tracking-wide"
        >
          <span>🖱️ Arraste o botão ou clique nele</span>
          <button 
            onClick={() => setShowTooltip(false)}
            className="ml-1 hover:text-white font-bold opacity-80 cursor-pointer"
          >
            ×
          </button>
        </motion.div>
      )}

      {/* Botão Flutuante Interativo baseando-se no viewport do simulador */}
      <motion.div
        drag={config.isDraggable}
        dragConstraints={containerRef}
        dragElastic={0.05}
        dragMomentum={false}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onTap={handleTap}
        initial={{ x: 180, y: 320 }} // Posição padrão dentro do phone frame
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        style={{
          width: `${config.size}px`,
          height: `${config.size}px`,
          opacity: config.opacity / 100,
        }}
        className={`pointer-events-auto absolute cursor-grab active:cursor-grabbing flex items-center justify-center rounded-full shadow-lg border border-white/20 select-none ${chosenColorClass} ${
          isDragging ? "shadow-2xl ring-4 ring-white/30" : ""
        } transition-shadow duration-150`}
        id="floating-overlay-button"
      >
        {/* Pegador de arrasto sutil para dar contexto visual de utilidade */}
        <div className="absolute top-[3px] opacity-45">
          <GripVertical className="w-3 h-2 text-current" />
        </div>

        {/* Ícone representando escaneamento */}
        <ScanBarcode 
          className="w-1/2 h-1/2" 
          style={{ strokeWidth: 2.2 }}
        />

        {/* Efeitos de pulsação suave em stand-by se não estiver sendo arrastado */}
        {!isDragging && (
          <span className="absolute inset-x-0 inset-y-0 rounded-full animate-ping bg-white/25 -z-10 opacity-70" />
        )}
      </motion.div>
    </div>
  );
}
