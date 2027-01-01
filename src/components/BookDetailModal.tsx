import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Star,
  Tablet,
  Trash2,
  X,
} from 'lucide-react';
import type { Book } from '../types/book';
import { getCoverCandidates } from '../lib/coverCandidates';
import { getCoverImageStyle } from '../lib/imageTools';
import { TypographicCover } from './TypographicCover';

interface BookDetailModalProps {
  book: Book | null;
  sectionLabel: string;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onEdit?: (book: Book) => void;
  onDelete?: (bookId: string) => void;
}

const STATUS_LABELS: Record<Book['status'], string> = {
  lido: 'Concluído',
  lendo: 'Lendo agora',
  'quero-ler': 'Planejado',
};

function formatDatePtBr(dateStr: string | null | undefined): string | null {
  if (!dateStr) return null;
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function RatingDisplay({ rating }: { rating: number }) {
  const rounded = Math.round(rating * 2) / 2;
  return (
    <div className="flex items-center gap-1.5" aria-label={`Avaliação: ${rounded} de 5`}>
      <div className="flex items-center gap-0.5 text-[#141413]">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= Math.floor(rounded);
          const half = !filled && star - 0.5 === rounded;
          return (
            <Star
              key={star}
              className={`h-3.5 w-3.5 ${
                filled
                  ? 'fill-[#141413] text-[#141413]'
                  : half
                    ? 'fill-[#141413]/45 text-[#141413]'
                    : 'text-[#D4D2CC]'
              }`}
              strokeWidth={1.6}
              aria-hidden="true"
            />
          );
        })}
      </div>
      <span className="text-[13px] font-medium tabular-nums text-[#5C5B57]">
        {rounded.toFixed(1).replace('.', ',')}
      </span>
    </div>
  );
}

export function BookDetailModal({
  book,
  sectionLabel,
  onClose,
  onPrev,
  onNext,
  onEdit,
  onDelete,
}: BookDetailModalProps) {
  const candidates = useMemo(
    () => getCoverCandidates(book?.coverUrl),
    [book?.coverUrl]
  );
  const [candidateIndex, setCandidateIndex] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setCandidateIndex(0);
    setConfirmDelete(false);
  }, [book?.id, book?.coverUrl]);

  useEffect(() => {
    if (!book) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && onPrev) onPrev();
      if (e.key === 'ArrowRight' && onNext) onNext();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [book, onClose, onPrev, onNext]);

  if (!book) return null;

  const isPhysical = book.format === 'fisico';
  const currentSrc = candidates[candidateIndex];
  const showImage = Boolean(currentSrc);
  const imageStyle = getCoverImageStyle(
    book.coverScale,
    book.coverPosX,
    book.coverPosY
  );
  const finishedDate = formatDatePtBr(book.dateFinished);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/48 p-4 sm:p-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-detail-title"
      onClick={onClose}
    >
      <div
        className="relative grid w-full max-w-3xl grid-cols-1 overflow-hidden rounded-xl bg-white shadow-2xl md:grid-cols-[290px_1fr] max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top-right close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar detalhes do livro"
          className="absolute top-3.5 right-3.5 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#141413] hover:bg-[#F1F0EC] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Left: Cover Artwork */}
        <div className="flex items-center justify-center bg-[#F4F3EF] p-6 sm:p-8">
          <div className="book-cover-shadow relative aspect-[2/3] w-44 sm:w-52 md:w-full overflow-hidden rounded-lg bg-[#E7E5E0]">
            {showImage ? (
              <img
                src={currentSrc}
                alt={`Capa de ${book.title}`}
                referrerPolicy="no-referrer"
                onError={() => setCandidateIndex((prev) => prev + 1)}
                className="h-full w-full object-cover"
                style={imageStyle}
              />
            ) : (
              <TypographicCover
                title={book.title}
                author={book.author}
                palette={book.coverPalette}
              />
            )}
          </div>
        </div>

        {/* Right: Clean Metadata */}
        <div className="flex flex-col justify-between overflow-y-auto p-6 sm:p-8">
          <div className="space-y-5">
            <div className="pr-8">
              <p className="text-[12.5px] text-[#5C5B57] flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>{sectionLabel}</span>
                <span aria-hidden="true" className="text-[#C7C4BC]">
                  ·
                </span>
                <span>{STATUS_LABELS[book.status]}</span>
                <span aria-hidden="true" className="text-[#C7C4BC]">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-[#141413]">
                  {isPhysical ? (
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Tablet className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {isPhysical ? 'Físico' : 'Digital'}
                </span>
              </p>

              <h2
                id="book-detail-title"
                className="mt-2 font-serif text-2xl sm:text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-[#141413]"
                style={{ textWrap: 'balance' }}
              >
                {book.title}
              </h2>
              <p className="mt-1.5 text-[15px] text-[#5C5B57]">{book.author}</p>
            </div>

            {typeof book.rating === 'number' && book.rating > 0 && (
              <RatingDisplay rating={book.rating} />
            )}

            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-[#E7E5E0] pt-5 text-[13px]">
              <div>
                <dt className="text-[#787670]">Gênero</dt>
                <dd className="mt-0.5 font-medium text-[#141413]">{book.genre}</dd>
              </div>
              {book.pages ? (
                <div>
                  <dt className="text-[#787670]">Páginas</dt>
                  <dd className="mt-0.5 font-medium tabular-nums text-[#141413]">
                    {book.pages}
                  </dd>
                </div>
              ) : null}
              {book.publisher ? (
                <div>
                  <dt className="text-[#787670]">Editora</dt>
                  <dd className="mt-0.5 font-medium text-[#141413]">{book.publisher}</dd>
                </div>
              ) : null}
              {finishedDate ? (
                <div>
                  <dt className="text-[#787670]">Concluído em</dt>
                  <dd className="mt-0.5 font-medium tabular-nums text-[#141413]">
                    {finishedDate}
                  </dd>
                </div>
              ) : null}
            </dl>

            {book.notes && (
              <div className="border-t border-[#E7E5E0] pt-5">
                <p className="text-[12px] text-[#787670]">Notas pessoais</p>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#33322F]">
                  {book.notes}
                </p>
              </div>
            )}

            {book.tags && book.tags.length > 0 && (
              <p className="text-[12.5px] text-[#5C5B57]">
                {book.tags.join(' · ')}
              </p>
            )}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E5E0] pt-4">
            <div className="flex items-center gap-2">
              {onPrev && (
                <button
                  type="button"
                  onClick={onPrev}
                  className="inline-flex h-9 items-center gap-1 rounded-md border border-[#E7E5E0] px-2.5 text-[12.5px] font-medium text-[#141413] hover:bg-[#F5F4F0] transition-colors whitespace-nowrap shrink-0"
                  aria-label="Livro anterior"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Anterior
                </button>
              )}
              {onNext && (
                <button
                  type="button"
                  onClick={onNext}
                  className="inline-flex h-9 items-center gap-1 rounded-md border border-[#E7E5E0] px-2.5 text-[12.5px] font-medium text-[#141413] hover:bg-[#F5F4F0] transition-colors whitespace-nowrap shrink-0"
                  aria-label="Próximo livro"
                >
                  Próximo
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {confirmDelete ? (
                <>
                  <span className="text-[12px] font-medium text-[#991B1B]">
                    Excluir?
                  </span>
                  <button
                    type="button"
                    onClick={() => onDelete?.(book.id)}
                    className="h-9 rounded-md bg-[#991B1B] px-3 text-[12.5px] font-medium text-white hover:bg-[#7F1D1D] transition-colors whitespace-nowrap"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="h-9 rounded-md px-2.5 text-[12.5px] font-medium text-[#5C5B57] hover:bg-[#F3F2EE] transition-colors whitespace-nowrap"
                  >
                    Cancelar
                  </button>
                </>
              ) : (
                <>
                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      aria-label="Excluir livro"
                      className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-medium text-[#991B1B] hover:bg-[#FEF2F2] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Excluir
                    </button>
                  )}
                  {onEdit && (
                    <button
                      type="button"
                      onClick={() => onEdit(book)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#141413] px-3.5 text-[12.5px] font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Editar
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
