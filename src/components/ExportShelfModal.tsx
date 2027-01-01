import { useEffect, useState } from 'react';
import { Check, Copy, Download, RotateCcw, X } from 'lucide-react';
import type { Book, BookSectionConfig } from '../types/book';

interface ExportShelfModalProps {
  open: boolean;
  sections: BookSectionConfig[];
  books: Book[];
  hasChanges: boolean;
  onClose: () => void;
  onResetAll: () => void;
}

export function ExportShelfModal({
  open,
  sections,
  books,
  hasChanges,
  onClose,
  onResetAll,
}: ExportShelfModalProps) {
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) return;
    setConfirmReset(false);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const cleanBooks = books.map(({ isLocal: _local, ...rest }) => {
    // Keep uploaded base64 out of JSON hint if user downloaded WebP to public/capas/
    if (rest.coverUrl && rest.coverUrl.startsWith('data:')) {
      return { ...rest, coverUrl: `/capas/${rest.id}.webp` };
    }
    return rest;
  });

  const uploadedBooksCount = books.filter((b) =>
    Boolean(b.coverUrl?.startsWith('data:'))
  ).length;

  const jsonOutput = JSON.stringify({ sections, books: cleanBooks }, null, 2);

  const handleDownloadJson = () => {
    const blob = new Blob([jsonOutput], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'books.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(jsonOutput);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/52 p-4 sm:p-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-shelf-title"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E7E5E0] px-6 py-4">
          <h2
            id="export-shelf-title"
            className="font-serif text-xl font-medium tracking-[-0.015em] text-[#141413]"
          >
            Salvar alterações para todos
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5C5B57] hover:bg-[#F3F2EE] hover:text-[#141413]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-6 py-5 text-[13.5px] leading-relaxed text-[#3E3D39]">
          <p>
            Tudo que você adiciona, edita ou exclui fica salvo <strong>na hora neste navegador</strong>.
            Para que qualquer outra pessoa veja as novidades no link publicado:
          </p>

          <ol className="list-decimal space-y-2.5 pl-5">
            <li>
              <strong>Baixe o arquivo <code className="font-mono text-[12px]">books.json</code></strong>{' '}
              abaixo e substitua <code className="font-mono text-[12px]">src/data/books.json</code> na aba Code.
            </li>
            <li>
              {uploadedBooksCount > 0 ? (
                <>
                  Você enviou <strong>{uploadedBooksCount}</strong>{' '}
                  {uploadedBooksCount === 1 ? 'nova capa' : 'novas capas'}. Dentro de{' '}
                  <strong>Editar livro → Baixar capa ajustada (.webp)</strong>, salve cada imagem em{' '}
                  <code className="font-mono text-[12px]">public/capas/</code>.
                </>
              ) : (
                <>
                  Se tiver trocado alguma capa, use{' '}
                  <strong>Baixar capa ajustada (.webp)</strong> ao editar o livro e suba em{' '}
                  <code className="font-mono text-[12px]">public/capas/</code>.
                </>
              )}
            </li>
            <li>Clique em <strong>Publicar</strong> para atualizar o site.</li>
          </ol>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#141413] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Baixar books.json ({books.length} livros)
            </button>
            <button
              type="button"
              onClick={() => void handleCopyJson()}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E2E0DA] bg-white px-4 text-[13px] font-medium text-[#141413] hover:bg-[#F5F4F0] transition-colors whitespace-nowrap"
            >
              {copied ? (
                <Check className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              {copied ? 'Copiado' : 'Copiar JSON'}
            </button>
          </div>

          <div className="border-t border-[#E7E5E0] pt-4 text-[12.5px] text-[#5C5B57]">
            <p className="font-medium text-[#141413]">Dica de tamanho de capa</p>
            <p className="mt-1 tabular-nums">
              Proporção <strong>2:3</strong> · <strong>600 × 900 px</strong> (ou 800 × 1200 px) ·{' '}
              <strong>WebP</strong> ou <strong>JPG</strong> (30–80 KB).
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#E7E5E0] bg-[#FAFAFA] px-6 py-3.5">
          {hasChanges ? (
            confirmReset ? (
              <div className="flex items-center gap-2">
                <span className="text-[12.5px] font-medium text-[#991B1B]">
                  Descartar edições locais?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    onClose();
                  }}
                  className="rounded-md bg-[#991B1B] px-2.5 py-1 text-[12px] font-medium text-white hover:bg-[#7F1D1D]"
                >
                  Restaurar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-md px-2 py-1 text-[12px] font-medium text-[#5C5B57] hover:bg-[#EFECE6]"
                >
                  Não
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#5C5B57] hover:text-[#991B1B] transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Restaurar original
              </button>
            )
          ) : (
            <span className="text-[12.5px] text-[#787670]">Nenhuma alteração local pendente.</span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-1.5 text-[13px] font-medium text-[#141413] hover:bg-[#EFECE6] transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
