import { useEffect, useState, type FormEvent } from 'react';
import { BookOpen, Check, Copy, Download, Tablet, X } from 'lucide-react';
import type {
  Book,
  BookFormat,
  BookSectionConfig,
  BookSectionId,
  CoverMotif,
} from '../types/book';

interface AddBookModalProps {
  open: boolean;
  initialTab?: 'form' | 'guide';
  sections: BookSectionConfig[];
  allBooks: Book[];
  onClose: () => void;
  onAddBook: (book: Book) => void;
}

const PALETTE_PRESETS = [
  { bg: '#1F3A33', text: '#F5F2EB', accent: '#B89B5E', motif: 'botanical' as CoverMotif },
  { bg: '#1E2D40', text: '#F4F3EE', accent: '#8FAEC9', motif: 'orbit' as CoverMotif },
  { bg: '#402521', text: '#F5EFEA', accent: '#CF9273', motif: 'arch' as CoverMotif },
  { bg: '#262624', text: '#F3F1EC', accent: '#A8A29E', motif: 'grid' as CoverMotif },
  { bg: '#EFECE5', text: '#1A1A18', accent: '#1D4ED8', motif: 'frame' as CoverMotif },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function AddBookModal({
  open,
  initialTab = 'form',
  sections,
  allBooks,
  onClose,
  onAddBook,
}: AddBookModalProps) {
  const [activeTab, setActiveTab] = useState<'form' | 'guide'>(initialTab);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [section, setSection] = useState<BookSectionId>('2026');
  const [format, setFormat] = useState<BookFormat>('fisico');
  const [genre, setGenre] = useState('Ficção Literária');
  const [coverUrl, setCoverUrl] = useState('');
  const [rating, setRating] = useState('');
  const [pages, setPages] = useState('');
  const [notes, setNotes] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    if (!open) return;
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

  const cleanBooksForExport = allBooks.map(({ isLocal: _isLocal, ...rest }) => rest);
  const jsonOutput = JSON.stringify(
    { sections, books: cleanBooksForExport },
    null,
    2
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedAuthor = author.trim();
    if (!trimmedTitle || !trimmedAuthor) return;

    const idBase = slugify(trimmedTitle) || `livro-${Date.now()}`;
    const uniqueId = allBooks.some((b) => b.id === idBase)
      ? `${idBase}-${Date.now().toString().slice(-4)}`
      : idBase;

    const preset = PALETTE_PRESETS[allBooks.length % PALETTE_PRESETS.length];
    const parsedRating = rating ? Math.min(5, Math.max(0, Number(rating))) : null;
    const parsedPages = pages ? Number(pages) : undefined;

    const newBook: Book = {
      id: uniqueId,
      title: trimmedTitle,
      author: trimmedAuthor,
      section,
      format,
      coverUrl: coverUrl.trim() || undefined,
      coverPalette: preset,
      genre: genre.trim() || 'Geral',
      rating: Number.isFinite(parsedRating) ? parsedRating : null,
      status: section === '2027' ? 'quero-ler' : 'lido',
      dateFinished: section === '2027' ? null : new Date().toISOString().slice(0, 10),
      pages: parsedPages && Number.isFinite(parsedPages) ? parsedPages : undefined,
      notes: notes.trim() || undefined,
      isLocal: true,
    };

    onAddBook(newBook);
    setTitle('');
    setAuthor('');
    setCoverUrl('');
    setRating('');
    setPages('');
    setNotes('');
    onClose();
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(jsonOutput);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API fallback ignored silently
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([jsonOutput], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'books.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/48 p-4 sm:p-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-book-modal-title"
      onClick={onClose}
    >
      <div
        className="relative flex w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E7E5E0] px-6 py-4">
          <h2
            id="add-book-modal-title"
            className="font-serif text-xl font-medium tracking-[-0.015em] text-[#141413]"
          >
            Gerenciar estante
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5C5B57] hover:bg-[#F3F2EE] hover:text-[#141413] transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Clean segmented tabs */}
        <div className="px-6 pt-4">
          <div className="inline-flex items-center gap-1 rounded-lg bg-[#F3F2EE] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('form')}
              className={`rounded-md px-3.5 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'form'
                  ? 'bg-white text-[#141413] shadow-xs'
                  : 'text-[#5C5B57] hover:text-[#141413]'
              }`}
            >
              Adicionar livro
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`rounded-md px-3.5 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'guide'
                  ? 'bg-white text-[#141413] shadow-xs'
                  : 'text-[#5C5B57] hover:text-[#141413]'
              }`}
            >
              Guia de capas e JSON
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-6 py-5">
          {activeTab === 'form' ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-[13px] text-[#5C5B57]">
                O livro aparece na hora e fica salvo neste navegador. Para fixar no código, use a aba{' '}
                <button
                  type="button"
                  onClick={() => setActiveTab('guide')}
                  className="font-medium text-[#1D4ED8] hover:underline"
                >
                  Guia de capas e JSON
                </button>
                .
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="book-title" className="block text-[12.5px] font-medium text-[#141413]">
                    Título
                  </label>
                  <input
                    id="book-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex.: O Avesso da Pele"
                    className="mt-1.5 w-full rounded-lg border border-[#E2E0DA] bg-white px-3 py-2 text-[14px] text-[#141413] placeholder:text-[#9A9891] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                </div>
                <div>
                  <label htmlFor="book-author" className="block text-[12.5px] font-medium text-[#141413]">
                    Autor
                  </label>
                  <input
                    id="book-author"
                    type="text"
                    required
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Ex.: Jeferson Tenório"
                    className="mt-1.5 w-full rounded-lg border border-[#E2E0DA] bg-white px-3 py-2 text-[14px] text-[#141413] placeholder:text-[#9A9891] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="book-section" className="block text-[12.5px] font-medium text-[#141413]">
                    Seção
                  </label>
                  <select
                    id="book-section"
                    value={section}
                    onChange={(e) => setSection(e.target.value as BookSectionId)}
                    className="mt-1.5 w-full rounded-lg border border-[#E2E0DA] bg-white px-3 py-2 text-[14px] text-[#141413] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                  >
                    {sections.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-[12.5px] font-medium text-[#141413]">Formato</span>
                  <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-[#F3F2EE] p-1">
                    <button
                      type="button"
                      onClick={() => setFormat('fisico')}
                      className={`inline-flex items-center justify-center gap-1 rounded-md py-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                        format === 'fisico'
                          ? 'bg-white text-[#141413] shadow-xs'
                          : 'text-[#5C5B57] hover:text-[#141413]'
                      }`}
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      Físico
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormat('digital')}
                      className={`inline-flex items-center justify-center gap-1 rounded-md py-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                        format === 'digital'
                          ? 'bg-white text-[#141413] shadow-xs'
                          : 'text-[#5C5B57] hover:text-[#141413]'
                      }`}
                    >
                      <Tablet className="h-3.5 w-3.5" aria-hidden="true" />
                      Digital
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="book-genre" className="block text-[12.5px] font-medium text-[#141413]">
                    Gênero
                  </label>
                  <input
                    id="book-genre"
                    type="text"
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    placeholder="Romance, Ensaio..."
                    className="mt-1.5 w-full rounded-lg border border-[#E2E0DA] bg-white px-3 py-2 text-[14px] text-[#141413] placeholder:text-[#9A9891] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_110px_110px]">
                <div>
                  <label htmlFor="book-cover" className="block text-[12.5px] font-medium text-[#141413]">
                    URL ou caminho da capa (opcional)
                  </label>
                  <input
                    id="book-cover"
                    type="text"
                    value={coverUrl}
                    onChange={(e) => setCoverUrl(e.target.value)}
                    placeholder="/covers/meu-livro.webp"
                    className="mt-1.5 w-full rounded-lg border border-[#E2E0DA] bg-white px-3 py-2 text-[14px] text-[#141413] placeholder:text-[#9A9891] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                </div>
                <div>
                  <label htmlFor="book-rating" className="block text-[12.5px] font-medium text-[#141413]">
                    Nota (0–5)
                  </label>
                  <input
                    id="book-rating"
                    type="number"
                    min="0"
                    max="5"
                    step="0.5"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    placeholder="5"
                    className="mt-1.5 w-full rounded-lg border border-[#E2E0DA] bg-white px-3 py-2 text-[14px] tabular-nums text-[#141413] placeholder:text-[#9A9891] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                </div>
                <div>
                  <label htmlFor="book-pages" className="block text-[12.5px] font-medium text-[#141413]">
                    Páginas
                  </label>
                  <input
                    id="book-pages"
                    type="number"
                    min="1"
                    value={pages}
                    onChange={(e) => setPages(e.target.value)}
                    placeholder="240"
                    className="mt-1.5 w-full rounded-lg border border-[#E2E0DA] bg-white px-3 py-2 text-[14px] tabular-nums text-[#141413] placeholder:text-[#9A9891] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="book-notes" className="block text-[12.5px] font-medium text-[#141413]">
                  Notas pessoais (opcional)
                </label>
                <textarea
                  id="book-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Impressões rápidas sobre a leitura..."
                  className="mt-1.5 w-full resize-none rounded-lg border border-[#E2E0DA] bg-white px-3 py-2 text-[14px] text-[#141413] placeholder:text-[#9A9891] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-[#E7E5E0] pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg px-4 py-2 text-[13px] font-medium text-[#5C5B57] hover:bg-[#F3F2EE] hover:text-[#141413] transition-colors whitespace-nowrap shrink-0"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#141413] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
                >
                  Salvar livro
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-6">
              <div>
                <h3 className="text-[14px] font-semibold text-[#141413]">
                  Especificação recomendada para capas
                </h3>
                <dl className="mt-3 grid grid-cols-2 gap-4 rounded-lg border border-[#E7E5E0] bg-[#FAFAFA] p-4 text-[13px] sm:grid-cols-4">
                  <div>
                    <dt className="text-[#787670]">Proporção</dt>
                    <dd className="mt-0.5 font-semibold tabular-nums text-[#141413]">
                      3:4 ou 2:3
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#787670]">Resolução</dt>
                    <dd className="mt-0.5 font-semibold tabular-nums text-[#141413]">
                      600 × 800 px
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#787670]">Formato ideal</dt>
                    <dd className="mt-0.5 font-semibold text-[#141413]">
                      WebP (80–85%)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#787670]">Peso por capa</dt>
                    <dd className="mt-0.5 font-semibold tabular-nums text-[#141413]">
                      30 – 80 KB
                    </dd>
                  </div>
                </dl>
                <p className="mt-2.5 text-[12.5px] leading-relaxed text-[#5C5B57]">
                  Para telas Retina, use <strong>900 × 1200 px</strong> (3:4) ou{' '}
                  <strong>800 × 1200 px</strong> (2:3). Se preferir JPG, exporte com qualidade 80%.
                  Salve os arquivos em <code className="font-mono text-[11.5px]">public/covers/</code>{' '}
                  e aponte <code className="font-mono text-[11.5px]">"coverUrl": "/covers/nome-do-livro.webp"</code>.
                </p>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[14px] font-semibold text-[#141413]">
                      Dados em JSON (src/data/books.json)
                    </h3>
                    <p className="text-[12.5px] text-[#5C5B57]">
                      Copie ou baixe o arquivo atualizado com {cleanBooksForExport.length} livros.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyJson}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E0DA] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#141413] hover:bg-[#F5F4F0] transition-colors whitespace-nowrap shrink-0"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {copied ? 'Copiado' : 'Copiar JSON'}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadJson}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#141413] px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Baixar
                    </button>
                  </div>
                </div>

                <pre className="mt-3 max-h-60 overflow-auto rounded-lg border border-[#E7E5E0] bg-[#141413] p-4 font-mono text-[11.5px] leading-relaxed text-[#E7E5E0]">
                  {jsonOutput}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
