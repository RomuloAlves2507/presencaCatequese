"use client";

import { useEffect, useState, useRef } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { CheckCircle2, UserSearch, QrCode, Loader2 } from "lucide-react"; // <-- Adicionamos o Loader2 aqui

export default function PresencaApp() {
  const [themes, setThemes] = useState<string[]>([]);
  const [names, setNames] = useState<string[]>([]);
  const [selectedTheme, setSelectedTheme] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [successName, setSuccessName] = useState("");
  const [fallbackMode, setFallbackMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isProcessing = useRef(false);
  const isScannerInitialized = useRef(false);

  useEffect(() => {
    fetch("/api/data")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data.themes) && Array.isArray(data.names)) {
          setThemes(data.themes);
          setNames(data.names);
          if (data.themes.length > 0) setSelectedTheme(data.themes[0]);
        }
      })
      .catch(err => console.error("Erro na API de dados:", err));
  }, []);

  useEffect(() => {
    if (isScannerInitialized.current) return;
    isScannerInitialized.current = true;

    const startCamera = async () => {
      scannerRef.current = new Html5Qrcode("reader");
      try {
        await scannerRef.current.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => {
            if (!isProcessing.current) {
              registerAttendance(decodedText);
            }
          },
          () => {} 
        );
      } catch (err) {
        console.error("Erro na câmera", err);
      }
    };

    setTimeout(startCamera, 500);

    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const playSuccessSound = () => {
    try {
      // Som curto para avisar que processou com sucesso
      const audio = new Audio('data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YU'); 
      audio.volume = 0.5;
      audio.play().catch(() => {});
    } catch(e) {}
  };

  const registerAttendance = async (name: string) => {
    if (!selectedTheme || isProcessing.current) return;
    
    // Trava ativada! Começa a mostrar a tela de "Loading"
    isProcessing.current = true;
    setStatus("loading");
    
    try {
      const res = await fetch("/api/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, theme: selectedTheme }),
      });

      if (res.ok) {
        const data = await res.json();
        setSuccessName(data.name);
        setStatus("success");
        playSuccessSound();
        setSearchQuery(""); 
        
        setTimeout(() => {
          setStatus("idle");
          isProcessing.current = false; 
        }, 2000);
      } else {
        const errorData = await res.json();
        alert(`⚠️ Falha no Registro!\n\nMotivo: ${errorData.error}\nDado recebido: "${name}"`);
        setStatus("idle");
        setTimeout(() => { isProcessing.current = false; }, 1000);
      }
    } catch (err) {
      alert(`❌ Erro de conexão ao tentar registrar: "${name}"`);
      setStatus("idle");
      setTimeout(() => { isProcessing.current = false; }, 1000);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col items-center p-4 font-sans text-gray-800">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden mt-4">
        
        {/* CABEÇALHO */}
        <div className="bg-emerald-600 p-4 text-white text-center">
          <h1 className="text-xl font-bold mb-2">Registrar Presença</h1>
          <select 
            className="w-full bg-emerald-700 text-white rounded-lg p-3 outline-none border border-emerald-500 font-medium"
            value={selectedTheme}
            onChange={(e) => setSelectedTheme(e.target.value)}
          >
            {themes?.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        {/* ÁREA PRINCIPAL */}
        <div className="p-6 relative min-h-[350px] flex flex-col items-center justify-center">
          
          {/* Pop-up de Sucesso */}
          {status === "success" && (
            <div className="absolute inset-0 bg-emerald-500 z-20 flex flex-col items-center justify-center text-white animate-in fade-in zoom-in duration-200 rounded-xl">
              <CheckCircle2 size={64} className="mb-4" />
              <p className="text-sm font-medium opacity-90">PRESENÇA CONFIRMADA</p>
              <p className="text-2xl font-bold text-center px-4 mt-1">{successName}</p>
            </div>
          )}

          {/* CÂMERA COM OVERLAY DE LOADING */}
          <div className={`w-full relative flex-col items-center ${fallbackMode ? "hidden" : "flex"}`}>
            
            {/* Tela de Loading que aparece em cima do vídeo enquanto a Planilha processa */}
            {status === "loading" && (
              <div className="absolute inset-0 bg-white/90 z-10 flex flex-col items-center justify-center rounded-xl animate-in fade-in">
                <Loader2 size={48} className="text-emerald-600 animate-spin mb-4" />
                <p className="text-emerald-700 font-bold text-lg">Sincronizando...</p>
                <p className="text-sm text-gray-500 mt-2 text-center px-4">Aguardando resposta do Google Sheets</p>
              </div>
            )}

            <div id="reader" className="w-full rounded-xl overflow-hidden border-2 border-dashed border-gray-300 min-h-[250px]"></div>
            <p className="mt-4 text-sm text-gray-500 font-medium">Aponte o QR Code do crachá</p>
          </div>

          {/* MODO MANUAL (FALLBACK) */}
          {fallbackMode && (
            <div className="w-full flex flex-col items-center animate-in slide-in-from-bottom-4">
              <UserSearch size={48} className="text-emerald-600 mb-4" />
              <input
                type="text"
                placeholder="Digite ou selecione o nome..."
                className="w-full p-4 text-lg border-2 border-emerald-500 rounded-xl mb-4 focus:outline-none"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                list="names-list"
              />
              <datalist id="names-list">
                {names?.map(name => <option key={name} value={name} />)}
              </datalist>
              
              <button 
                onClick={() => registerAttendance(searchQuery)}
                disabled={!searchQuery || status === "loading"}
                className="w-full bg-emerald-600 text-white font-bold py-4 rounded-xl active:scale-95 transition-transform disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {status === "loading" ? <><Loader2 className="animate-spin" /> Registrando...</> : "CONFIRMAR PRESENÇA"}
              </button>
            </div>
          )}
        </div>

        {/* RODAPÉ */}
        <div className="p-4 border-t border-gray-100 bg-gray-50">
          <button 
            onClick={() => setFallbackMode(!fallbackMode)}
            className="w-full flex items-center justify-center gap-2 py-3 font-semibold text-gray-600 hover:bg-gray-200 rounded-xl transition-colors"
          >
            {!fallbackMode ? (
              <><UserSearch size={20} /> Problemas na leitura? Digitar Nome</>
            ) : (
              <><QrCode size={20} /> Voltar para o Leitor de QR Code</>
            )}
          </button>
        </div>
      </div>
    </main>
  );
}