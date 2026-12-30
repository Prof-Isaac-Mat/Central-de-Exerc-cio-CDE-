import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-amber-400 text-slate-900 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        Instalar Aplicativo
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
        Instalar App
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white border border-slate-200 p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h2
                id="install-guide-title"
                className="text-lg font-bold text-slate-900"
              >
                Instalar no celular, tablet ou computador
              </h2>
              <button
                type="button"
                aria-label="Fechar janela"
                onClick={() => setShowGuide(false)}
                className="p-1 text-slate-500 hover:text-slate-900 rounded-md"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-slate-600 list-decimal list-inside leading-relaxed">
                <li>
                  Toque no botão <strong className="text-slate-900">Compartilhar</strong> na barra
                  do Safari.
                </li>
                <li>
                  Role as opções e selecione{' '}
                  <strong className="text-slate-900">Adicionar à Tela de Início</strong>.
                </li>
                <li>
                  Toque em <strong className="text-slate-900">Adicionar</strong> para usar como
                  aplicativo, inclusive offline.
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm text-slate-600 list-decimal list-inside leading-relaxed">
                <li>
                  Abra a <strong className="text-slate-900">Central de Exercícios</strong> em uma
                  aba direta do Chrome, Edge ou Safari.
                </li>
                <li>
                  No computador, clique no ícone de{' '}
                  <strong className="text-slate-900">Instalar</strong> na barra de endereço; no
                  celular Android, abra o menu (<strong className="text-slate-900">⋮</strong>) e
                  toque em <strong className="text-slate-900">Instalar aplicativo</strong>.
                </li>
                <li>
                  Depois de instalado, o ícone fica na tela inicial e os exercícios funcionam mesmo
                  sem internet.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full py-2.5 text-sm font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] transition-colors"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
}
