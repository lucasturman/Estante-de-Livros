import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  BookOpen,
  Download,
  ImagePlus,
  Link2,
  RotateCcw,
  Star,
  Tablet,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  Book,
  BookFormat,
  BookSectionConfig,
  BookSectionId,
  BookStatus,
  CoverMotif,
} from '../types/book';
import { getCoverCandidates } from '../lib/coverCandidates';
import {
  compressUploadedCover,
  downloadFramedCover,
  getCoverImageStyle,
} from '../lib/imageTools';
import { TypographicCover } from './TypographicCover';

interface BookEditorModalProps {
  open: boolean;
  /** Pass an existing book to edit, or null to create a new one. */
  editingBook: Book | null;
  defaultSection?: BookSectionId;
  sections: BookSectionConfig[];
  existingIds: string[];
  onClose: () => void;
  onSave: (book: Book, isNew: boolean) => void;
  onDelete?: (bookId: string) => void;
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

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function BookEditorModal({
  open,
  editingBook,
  defaultSection = '2026',
  sections,
  existingIds,
  onClose,
  onSave,
  onDelete,
}: BookEditorModalProps) {
  const isEditing = Boolean(editingBook);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [section, setSection] = useState<BookSectionId>(defaultSection);
  const [format, setFormat] = useState<BookFormat>('digital');
  const [status, setStatus] = useState<BookStatus>('lido');
  const [genre, setGenre] = useState('Não Ficção');
  const [rating, setRating] = useState<number | null>(null);
  const [pages, setPages] = useState('');
  const [publisher, setPublisher] = useState('');
  const [dateFinished, setDateFinished] = useState('');
  const [notes, setNotes] = useState('');

  // Cover state & visual framing controls
  const [coverUrl, setCoverUrl] = useState('');
  const [coverScale, setCoverScale] = useState(1);
  const [coverPosX, setCoverPosX] = useState(50);
  const [coverPosY, setCoverPosY] = useState(50);
  const [showUrlField, setShowUrlField] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    initialPosX: number;
    initialPosY: number;
    width: number;
    height: number;
  } | null>(null);

  // Hydrate fields whenever modal opens or target book changes
  useEffect(() => {
    if (!open) return;
    setUploadError(null);
    setConfirmDelete(false);
    setExportNotice(null);
    setShowUrlField(false);

    if (editingBook) {
      setTitle(editingBook.title);
      setAuthor(editingBook.author);
      setSection(editingBook.section);
      setFormat(editingBook.format);
      setStatus(editingBook.status);
      setGenre(editingBook.genre || 'Geral');
      setRating(typeof editingBook.rating === 'number' ? editingBook.rating : null);
      setPages(editingBook.pages ? String(editingBook.pages) : '');
      setPublisher(editingBook.publisher ?? '');
      setDateFinished(editingBook.dateFinished ?? '');
      setNotes(editingBook.notes ?? '');
      setCoverUrl(editingBook.coverUrl ?? '');
      setCoverScale(
        typeof editingBook.coverScale === 'number' ? editingBook.coverScale : 1
      );
      setCoverPosX(
        typeof editingBook.coverPosX === 'number' ? editingBook.coverPosX : 50
      );
      setCoverPosY(
        typeof editingBook.coverPosY === 'number' ? editingBook.coverPosY : 50
      );
    } else {
      setTitle('');
      setAuthor('');
      setSection(defaultSection);
      setFormat('digital');
      setStatus(defaultSection === '2027' ? 'quero-ler' : 'lido');
      setGenre('Não Ficção');
      setRating(null);
      setPages('');
      setPublisher('');
      setDateFinished('');
      setNotes('');
      setCoverUrl('');
      setCoverScale(1);
      setCoverPosX(50);
      setCoverPosY(50);
    }
  }, [open, editingBook, defaultSection]);

  // Close with ESC and lock background scroll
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

  const candidates = useMemo(() => getCoverCandidates(coverUrl), [coverUrl]);
  const [candidateIndex, setCandidateIndex] = useState(0);

  useEffect(() => {
    setCandidateIndex(0);
  }, [coverUrl]);

  const previewSrc = candidates[candidateIndex];
  const hasPreviewImage = Boolean(previewSrc);

  const previewPalette = useMemo(
    () =>
      editingBook?.coverPalette ??
      PALETTE_PRESETS[existingIds.length % PALETTE_PRESETS.length],
    [editingBook?.coverPalette, existingIds.length]
  );

  if (!open) return null;

  const processFile = async (file: File) => {
    setUploadError(null);
    setIsCompressing(true);
    try {
      const dataUrl = await compressUploadedCover(file);
      setCoverUrl(dataUrl);
      setCoverScale(1);
      setCoverPosX(50);
      setCoverPosY(50);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Erro ao processar a imagem.'
      );
    } finally {
      setIsCompressing(false);
    }
  };

  const handleDropFile = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!hasPreviewImage) return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      initialPosX: coverPosX,
      initialPosY: coverPosY,
      width: rect.width,
      height: rect.height,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;
    const sensitivity = 100 / Math.max(1, state.width);
    const sensitivityY = 100 / Math.max(1, state.height);
    setCoverPosX(Math.round(clamp(state.initialPosX - dx * sensitivity, 0, 100)));
    setCoverPosY(Math.round(clamp(state.initialPosY - dy * sensitivityY, 0, 100)));
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current?.pointerId === e.pointerId) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragStateRef.current = null;
    }
  };

  const handleResetFraming = () => {
    setCoverScale(1);
    setCoverPosX(50);
    setCoverPosY(50);
  };

  const handleDownloadCurrentCover = async () => {
    if (!previewSrc) return;
    setExportNotice(null);
    try {
      const slug = editingBook?.id ?? (slugify(title) || 'capa-livro');
      await downloadFramedCover(previewSrc, slug, coverScale, coverPosX, coverPosY);
      setExportNotice(`Capa salva como ${slug}.webp`);
      window.setTimeout(() => setExportNotice(null), 3000);
    } catch {
      setUploadError('Não foi possível baixar esta capa (link externo bloqueado pelo site de origem).');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedAuthor = author.trim();
    if (!trimmedTitle || !trimmedAuthor) return;

    let id = editingBook?.id;
    if (!id) {
      const base = slugify(trimmedTitle) || `livro-${Date.now()}`;
      id = existingIds.includes(base) ? `${base}-${Date.now().toString().slice(-4)}` : base;
    }

    const parsedPages = pages.trim() ? Number(pages) : undefined;

    const savedBook: Book = {
      ...(editingBook ?? {}),
      id,
      title: trimmedTitle,
      author: trimmedAuthor,
      section,
      format,
      status,
      genre: genre.trim() || 'Geral',
      rating,
      pages: parsedPages && Number.isFinite(parsedPages) && parsedPages > 0 ? parsedPages : undefined,
      publisher: publisher.trim() || undefined,
      dateFinished: dateFinished.trim() || null,
      notes: notes.trim() || undefined,
      coverUrl: coverUrl.trim() || undefined,
      coverScale: Number(coverScale.toFixed(2)),
      coverPosX,
      coverPosY,
      coverPalette: previewPalette,
      isLocal: true,
    };

    onSave(savedBook, !isEditing);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/52 p-3 sm:p-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-editor-title"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E7E5E0] px-5 py-4 sm:px-6">
          <h2
            id="book-editor-title"
            className="font-serif text-[22px] font-medium tracking-[-0.015em] text-[#141413]"
          >
            {isEditing ? 'Editar livro' : 'Adicionar livro'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#5C5B57] hover:bg-[#F3F2EE] hover:text-[#141413] transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-[310px_1fr]">
            {/* Left column: Visual Cover Upload & Live 2:3 Framing Studio */}
            <div className="flex flex-col gap-4 border-b border-[#E7E5E0] bg-[#F7F6F2] p-5 sm:p-6 md:border-r md:border-b-0">
              <div className="flex flex-col items-center">
                {/* Real-time 2:3 Preview matching BookCard 1:1 */}
                <div
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={handleDropFile}
                  className={`book-cover-shadow relative aspect-[2/3] w-44 sm:w-48 overflow-hidden rounded-lg bg-[#E9E7E1] select-none touch-none ${
                    hasPreviewImage ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                  } ${isDraggingFile ? 'ring-2 ring-[#1D4ED8] ring-offset-2' : ''}`}
                  onClick={() => {
                    if (!hasPreviewImage) fileInputRef.current?.click();
                  }}
                  title={
                    hasPreviewImage
                      ? 'Arraste para ajustar o enquadramento da capa'
                      : 'Clique ou arraste uma imagem para enviar a capa'
                  }
                >
                  {hasPreviewImage ? (
                    <img
                      src={previewSrc}
                      alt={`Prévia da capa de ${title || 'novo livro'}`}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      onError={() => setCandidateIndex((prev) => prev + 1)}
                      className="h-full w-full object-cover pointer-events-none"
                      style={getCoverImageStyle(coverScale, coverPosX, coverPosY)}
                    />
                  ) : (
                    <TypographicCover
                      title={title.trim() || 'Título do livro'}
                      author={author.trim() || 'Autor'}
                      palette={previewPalette}
                    />
                  )}

                  {/* Real-time format icon preview */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-2.5 right-2.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#141413]/72 text-white backdrop-blur-md ring-1 ring-white/20"
                  >
                    {format === 'fisico' ? (
                      <BookOpen className="h-3.5 w-3.5" strokeWidth={1.9} />
                    ) : (
                      <Tablet className="h-3.5 w-3.5" strokeWidth={1.9} />
                    )}
                  </span>

                  {isDraggingFile && (
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#1D4ED8]/80 text-white text-center px-3">
                      <Upload className="h-6 w-6 mb-1.5" aria-hidden="true" />
                      <span className="text-[12.5px] font-medium">Solte a imagem aqui</span>
                    </div>
                  )}
                </div>

                {hasPreviewImage && (
                  <p className="mt-2.5 text-[11.5px] text-[#5C5B57] text-center">
                    Arraste a capa para posicionar ou use os controles abaixo.
                  </p>
                )}
              </div>

              {/* Hidden File Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void processFile(file);
                  e.target.value = '';
                }}
              />

              {/* Clear Upload Action Button */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isCompressing}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#141413] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  {isCompressing
                    ? 'Otimizando imagem…'
                    : hasPreviewImage
                      ? 'Trocar imagem da capa'
                      : 'Enviar imagem da capa'}
                </button>

                <div className="flex items-center justify-between text-[12px]">
                  <button
                    type="button"
                    onClick={() => setShowUrlField((v) => !v)}
                    className="inline-flex items-center gap-1 text-[#5C5B57] hover:text-[#141413]"
                  >
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {showUrlField ? 'Ocultar link' : 'Usar link / caminho'}
                  </button>

                  {coverUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setCoverUrl('');
                        handleResetFraming();
                      }}
                      className="text-[#991B1B] hover:underline"
                    >
                      Remover imagem
                    </button>
                  )}
                </div>

                {showUrlField && (
                  <input
                    type="text"
                    value={coverUrl.startsWith('data:') ? '' : coverUrl}
                    onChange={(e) => {
                      setCoverUrl(e.target.value);
                      setUploadError(null);
                    }}
                    placeholder="/capas/meu-livro.jpg ou https://..."
                    aria-label="URL ou caminho da imagem de capa"
                    className="w-full rounded-lg border border-[#DAD7CF] bg-white px-3 py-2 text-[12.5px] text-[#141413] placeholder:text-[#9A9891] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                )}

                {uploadError && (
                  <p className="text-[12px] text-[#991B1B] leading-snug">{uploadError}</p>
                )}
              </div>

              {/* Framing sliders (shown whenever an image is loaded) */}
              {hasPreviewImage && (
                <div className="space-y-3 border-t border-[#E4E1D9] pt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[12.5px] font-medium text-[#141413]">
                      Ajustar enquadramento
                    </span>
                    <button
                      type="button"
                      onClick={handleResetFraming}
                      className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#5C5B57] hover:text-[#141413]"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      Centralizar
                    </button>
                  </div>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-[12px] text-[#5C5B57]">
                      <span>Zoom</span>
                      <span className="tabular-nums font-medium text-[#141413]">
                        {Math.round(coverScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="2.2"
                      step="0.02"
                      value={coverScale}
                      onChange={(e) => setCoverScale(Number(e.target.value))}
                      className="w-full accent-[#1D4ED8]"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11.5px] text-[#5C5B57]">
                        <span>Horizontal</span>
                        <span className="tabular-nums">{coverPosX}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={coverPosX}
                        onChange={(e) => setCoverPosX(Number(e.target.value))}
                        className="w-full accent-[#1D4ED8]"
                      />
                    </label>
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11.5px] text-[#5C5B57]">
                        <span>Vertical</span>
                        <span className="tabular-nums">{coverPosY}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={coverPosY}
                        onChange={(e) => setCoverPosY(Number(e.target.value))}
                        className="w-full accent-[#1D4ED8]"
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleDownloadCurrentCover()}
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-[#DAD7CF] bg-white px-3 text-[12px] font-medium text-[#141413] hover:bg-[#EFECE6] transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Baixar capa ajustada (.webp)
                  </button>

                  {exportNotice && (
                    <p className="text-[11.5px] text-[#1D4ED8] text-center">{exportNotice}</p>
                  )}
                </div>
              )}
            </div>

            {/* Right column: Book Metadata Fields */}
            <div className="space-y-4 p-5 sm:p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="editor-title" className="block text-[12.5px] font-medium text-[#141413]">
                    Título *
                  </label>
                  <input
                    id="editor-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex.: O Avesso da Pele"
                    className="mt-1.5 w-full rounded-lg border border-[#E2E0DA] bg-white px-3 py-2 text-[14px] text-[#141413] placeholder:text-[#9A9891] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                </div>
                <div>
                  <label htmlFor="editor-author" className="block text-[12.5px] font-medium text-[#141413]">
                    Autor *
                  </label>
                  <input
                    id="editor-author"
                    type="text"
                    required
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Ex.: Jeferson Tenório"
                    className="mt-1.5 w-full rounded-lg border border-[#E2E0DA] bg-white px-3 py-2 text-[14px] text-[#141413] placeholder:text-[#9A9891] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="editor-section" className="block text-[12.5px] font-medium text-[#141413]">
                    Seção
                  </label>
                  <select
                    id="editor-section"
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
                      className={`inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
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
                      className={`inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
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
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="editor-genre" className="block text-[12.5px] font-medium text-[#141413]">
                    Gênero
                  </label>
                  <input
                    id="editor-genre"
                    type="text"
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    placeholder="Romance, Ensaio, Não Ficção..."
                    className="mt-1.5 w-full rounded-lg border border-[#E2E0DA] bg-white px-3 py-2 text-[14px] text-[#141413] placeholder:text-[#9A9891] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                </div>
                <div>
                  <label htmlFor="editor-status" className="block text-[12.5px] font-medium text-[#141413]">
                    Status
                  </label>
                  <select
                    id="editor-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as BookStatus)}
                    className="mt-1.5 w-full rounded-lg border border-[#E2E0DA] bg-white px-3 py-2 text-[14px] text-[#141413] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                  >
                    <option value="lido">Concluído</option>
                    <option value="lendo">Lendo agora</option>
                    <option value="quero-ler">Planejado</option>
                  </select>
                </div>
              </div>

              {/* Accessible Star Rating Picker */}
              <div>
                <span className="block text-[12.5px] font-medium text-[#141413]">
                  Avaliação (opcional)
                </span>
                <div className="mt-1.5 flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((value) => {
                    const active = rating !== null && value <= rating;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setRating(rating === value ? null : value)}
                        aria-label={`Avaliar com ${value} ${value === 1 ? 'estrela' : 'estrelas'}`}
                        aria-pressed={active}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E0DA] bg-white hover:bg-[#F5F4F0] transition-colors"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            active
                              ? 'fill-[#141413] text-[#141413]'
                              : 'text-[#B5B2A8]'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                  {rating !== null && (
                    <button
                      type="button"
                      onClick={() => setRating(null)}
                      className="ml-2 text-[12px] text-[#5C5B57] hover:text-[#141413]"
                    >
                      Limpar
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="editor-pages" className="block text-[12.5px] font-medium text-[#141413]">
                    Páginas
                  </label>
                  <input
                    id="editor-pages"
                    type="number"
                    min="1"
                    value={pages}
                    onChange={(e) => setPages(e.target.value)}
                    placeholder="240"
                    className="mt-1.5 w-full rounded-lg border border-[#E2E0DA] bg-white px-3 py-2 text-[14px] tabular-nums text-[#141413] placeholder:text-[#9A9891] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                </div>
                <div>
                  <label htmlFor="editor-publisher" className="block text-[12.5px] font-medium text-[#141413]">
                    Editora
                  </label>
                  <input
                    id="editor-publisher"
                    type="text"
                    value={publisher}
                    onChange={(e) => setPublisher(e.target.value)}
                    placeholder="Ex.: Todavia"
                    className="mt-1.5 w-full rounded-lg border border-[#E2E0DA] bg-white px-3 py-2 text-[14px] text-[#141413] placeholder:text-[#9A9891] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                </div>
                <div>
                  <label htmlFor="editor-date" className="block text-[12.5px] font-medium text-[#141413]">
                    Concluído em
                  </label>
                  <input
                    id="editor-date"
                    type="date"
                    value={dateFinished}
                    onChange={(e) => setDateFinished(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#E2E0DA] bg-white px-3 py-2 text-[13.5px] tabular-nums text-[#141413] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="editor-notes" className="block text-[12.5px] font-medium text-[#141413]">
                  Notas pessoais (opcional)
                </label>
                <textarea
                  id="editor-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="O que mais gostou, citações ou lembretes sobre a leitura..."
                  className="mt-1.5 w-full resize-none rounded-lg border border-[#E2E0DA] bg-white px-3 py-2 text-[14px] text-[#141413] placeholder:text-[#9A9891] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
              </div>
            </div>
          </div>

          {/* Sticky Footer with safe inline Delete confirmation */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7E5E0] bg-white px-5 py-4 sm:px-6">
            <div>
              {isEditing && editingBook && onDelete && (
                confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <span className="text-[12.5px] text-[#991B1B] font-medium">
                      Excluir este livro?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(editingBook.id);
                        onClose();
                      }}
                      className="rounded-md bg-[#991B1B] px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#7F1D1D] transition-colors whitespace-nowrap"
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-md px-2.5 py-1.5 text-[12.5px] font-medium text-[#5C5B57] hover:bg-[#F3F2EE] transition-colors whitespace-nowrap"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-[#991B1B] hover:bg-[#FEF2F2] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Excluir livro
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-2.5 ml-auto">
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
                {isEditing ? 'Salvar alterações' : 'Adicionar livro'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
