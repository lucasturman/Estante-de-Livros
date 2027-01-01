import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Tablet } from 'lucide-react';
import type { Book } from '../types/book';
import { getCoverCandidates } from '../lib/coverCandidates';
import { getCoverImageStyle } from '../lib/imageTools';
import { TypographicCover } from './TypographicCover';

interface BookCardProps {
  book: Book;
  onSelect: (book: Book) => void;
}

export function BookCard({ book, onSelect }: BookCardProps) {
  const candidates = useMemo(
    () => getCoverCandidates(book.coverUrl),
    [book.coverUrl]
  );
  const [candidateIndex, setCandidateIndex] = useState(0);

  useEffect(() => {
    setCandidateIndex(0);
  }, [book.coverUrl]);

  const currentSrc = candidates[candidateIndex];
  const showImage = Boolean(currentSrc);
  const isPhysical = book.format === 'fisico';
  const formatLabel = isPhysical ? 'Físico' : 'Digital';
  const imageStyle = getCoverImageStyle(
    book.coverScale,
    book.coverPosX,
    book.coverPosY
  );

  return (
    <article className="book-card group">
      <button
        type="button"
        onClick={() => onSelect(book)}
        className="w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAFAFA] rounded-lg"
        aria-label={`Abrir detalhes de ${book.title}, de ${book.author} (${formatLabel})`}
      >
        <div className="book-cover-shadow relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-[#EEEDE9] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1">
          {showImage ? (
            <>
              <img
                src={currentSrc}
                alt={`Capa do livro ${book.title}, de ${book.author}`}
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                onError={() => setCandidateIndex((prev) => prev + 1)}
                className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={imageStyle}
              />
              {/* Subtle left spine light crease for realistic book presence */}
              <div
                className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/15 to-transparent"
                aria-hidden="true"
              />
            </>
          ) : (
            <TypographicCover
              title={book.title}
              author={book.author}
              palette={book.coverPalette}
            />
          )}

          {/* Discreet top-right format indicator (Físico / Digital) */}
          <span
            title={`Lido em formato ${formatLabel}`}
            aria-label={`Formato ${formatLabel}`}
            className="absolute top-2.5 right-2.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#141413]/72 text-white backdrop-blur-md ring-1 ring-white/20 transition-transform duration-200 group-hover:scale-105"
          >
            {isPhysical ? (
              <BookOpen className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
            ) : (
              <Tablet className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
            )}
          </span>
        </div>

        {/* Clean unboxed metadata below the cover */}
        <div className="mt-3 space-y-0.5 px-0.5">
          <h3 className="truncate text-[14px] font-semibold tracking-[-0.01em] text-[#141413] group-hover:text-[#1D4ED8] transition-colors">
            {book.title}
          </h3>
          <p className="truncate text-[12.5px] text-[#5C5B57]">
            {book.author}
            <span className="mx-1.5 text-[#A8A6A0]" aria-hidden="true">
              ·
            </span>
            <span>{formatLabel}</span>
          </p>
        </div>
      </button>
    </article>
  );
}
