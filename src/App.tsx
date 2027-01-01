import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Plus, Search, X } from 'lucide-react';
import rawCatalog from './data/books.json';
import type {
  Book,
  BookFormat,
  BookSectionId,
  BooksCatalog,
} from './types/book';
import {
  EMPTY_OVERRIDES,
  hasOverrides,
  loadShelfOverrides,
  mergeCatalogWithOverrides,
  saveShelfOverrides,
  type ShelfOverrides,
} from './lib/bookStorage';
import { BookCard } from './components/BookCard';
import { BookDetailModal } from './components/BookDetailModal';
import { BookEditorModal } from './components/BookEditorModal';
import { ExportShelfModal } from './components/ExportShelfModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const catalog = rawCatalog as BooksCatalog;

export default function App() {
  const [overrides, setOverrides] = useState<ShelfOverrides>(EMPTY_OVERRIDES);
  const [storageReady, setStorageReady] = useState(false);
  const [activeSection, setActiveSection] = useState<BookSectionId>('2026');
  const [formatFilter, setFormatFilter] = useState<'todos' | BookFormat>('todos');
  const [genreFilter, setGenreFilter] = useState<string>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [editorState, setEditorState] = useState<{
    open: boolean;
    book: Book | null;
  }>({ open: false, book: null });
  const [exportOpen, setExportOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  };

  // Load saved edits, uploads, and deletions from IndexedDB on startup
  useEffect(() => {
    let cancelled = false;
    loadShelfOverrides().then((loaded) => {
      if (!cancelled) {
        setOverrides(loaded);
        setStorageReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist overrides whenever user saves/edits/deletes a book
  useEffect(() => {
    if (!storageReady) return;
    void saveShelfOverrides(overrides);
  }, [overrides, storageReady]);

  // Clean up toast timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const allBooks = useMemo<Book[]>(
    () => mergeCatalogWithOverrides(catalog.books, overrides),
    [overrides]
  );

  const dirtyLocalChanges = useMemo(() => hasOverrides(overrides), [overrides]);

  // Keep header quick-nav active underline synced with scroll position
  useEffect(() => {
    const sectionIds = catalog.sections.map((s) => s.id);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible.length > 0) {
          setActiveSection(visible[0].target.id as BookSectionId);
        }
      },
      {
        rootMargin: '-22% 0px -65% 0px',
        threshold: 0,
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const genres = useMemo(() => {
    const unique = new Set<string>();
    allBooks.forEach((book) => {
      if (book.genre) unique.add(book.genre);
    });
    return Array.from(unique).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [allBooks]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allBooks.filter((book) => {
      if (formatFilter !== 'todos' && book.format !== formatFilter) return false;
      if (genreFilter !== 'todos' && book.genre !== genreFilter) return false;
      if (q) {
        const haystack = `${book.title} ${book.author} ${book.genre} ${(book.tags ?? []).join(' ')}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [allBooks, formatFilter, genreFilter, searchQuery]);

  const hasActiveFilters =
    formatFilter !== 'todos' || genreFilter !== 'todos' || searchQuery.trim().length > 0;

  const stats = useMemo(() => {
    const physical = allBooks.filter((b) => b.format === 'fisico').length;
    const digital = allBooks.filter((b) => b.format === 'digital').length;
    return { total: allBooks.length, physical, digital };
  }, [allBooks]);

  const selectedIndex = useMemo(
    () => (selectedBookId ? filteredBooks.findIndex((b) => b.id === selectedBookId) : -1),
    [filteredBooks, selectedBookId]
  );

  const selectedBook = selectedIndex >= 0 ? filteredBooks[selectedIndex] : null;
  const selectedSectionLabel = selectedBook
    ? catalog.sections.find((s) => s.id === selectedBook.section)?.label ?? selectedBook.section
    : '';

  const handleScrollToSection = (sectionId: BookSectionId) => {
    setActiveSection(sectionId);
    const target = document.getElementById(sectionId);
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleResetFilters = () => {
    setFormatFilter('todos');
    setGenreFilter('todos');
    setSearchQuery('');
  };

  const handleSaveBook = (savedBook: Book, isNew: boolean) => {
    setOverrides((prev) => {
      const nextUpserts = { ...prev.upserts, [savedBook.id]: savedBook };
      const nextDeleted = prev.deletedIds.filter((id) => id !== savedBook.id);
      const isBaseBook = catalog.books.some((b) => b.id === savedBook.id);
      const nextAddedOrder =
        isNew && !isBaseBook && !prev.addedOrder.includes(savedBook.id)
          ? [...prev.addedOrder, savedBook.id]
          : prev.addedOrder;

      return {
        upserts: nextUpserts,
        deletedIds: nextDeleted,
        addedOrder: nextAddedOrder,
      };
    });

    if (isNew) {
      showToast(`"${savedBook.title}" adicionado à estante.`);
      window.setTimeout(() => handleScrollToSection(savedBook.section), 120);
    } else {
      showToast(`"${savedBook.title}" atualizado.`);
    }
  };

  const handleDeleteBook = (bookId: string) => {
    const targetBook = allBooks.find((b) => b.id === bookId);
    const isBaseBook = catalog.books.some((b) => b.id === bookId);

    setOverrides((prev) => {
      const nextUpserts = { ...prev.upserts };
      delete nextUpserts[bookId];
      const nextAddedOrder = prev.addedOrder.filter((id) => id !== bookId);
      const nextDeleted = isBaseBook
        ? Array.from(new Set([...prev.deletedIds, bookId]))
        : prev.deletedIds;

      return {
        upserts: nextUpserts,
        deletedIds: nextDeleted,
        addedOrder: nextAddedOrder,
      };
    });

    setSelectedBookId(null);
    if (targetBook) {
      showToast(`"${targetBook.title}" excluído.`);
    }
  };

  const handleEditFromDetail = (book: Book) => {
    setSelectedBookId(null);
    setEditorState({ open: true, book });
  };

  const handleResetAll = () => {
    setOverrides(EMPTY_OVERRIDES);
    showToast('Estante restaurada para os dados originais.');
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#141413]">
      {/* Fixed 3-zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[#E7E5E0]/90 bg-[#FAFAFA]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1800px] items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-10">
          {/* Zone 1: Single wordmark */}
          <a
            href="#topo"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-serif text-[21px] font-medium tracking-[-0.02em] text-[#141413] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
          >
            Estante
          </a>

          {/* Zone 2: Quick smooth-scroll navigation buttons */}
          <nav
            aria-label="Seções da biblioteca"
            className="flex items-center gap-4 sm:gap-7"
          >
            {catalog.sections.map((section) => {
              const isActive = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => handleScrollToSection(section.id)}
                  className={`relative py-2 text-[13.5px] sm:text-[14px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded ${
                    isActive
                      ? 'text-[#141413]'
                      : 'text-[#5C5B57] hover:text-[#141413]'
                  }`}
                >
                  {section.label}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full bg-[#1D4ED8] transition-opacity duration-200 ${
                      isActive ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <button
            type="button"
            onClick={() => setEditorState({ open: true, book: null })}
            aria-label="Adicionar livro"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#141413] px-3 sm:px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Adicionar livro</span>
          </button>
        </div>
      </header>

      <main id="topo" className="mx-auto max-w-[1800px] px-4 sm:px-6 lg:px-10 pt-10 pb-20 sm:pt-12">
        {/* Compact Editorial Header + Scalable Quick Controls */}
        <section className="flex flex-col gap-6 pb-8 border-b border-[#E7E5E0]">
          <div className="flex flex-col gap-2">
            <h1
              className="font-serif text-[clamp(2rem,3.6vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.025em] text-[#141413]"
              style={{ textWrap: 'balance' }}
            >
              Leituras registradas
            </h1>
            <p className="text-[14px] text-[#5C5B57] tabular-nums">
              {stats.total} {stats.total === 1 ? 'livro' : 'livros'}
              <span className="mx-2 text-[#C7C4BC]" aria-hidden="true">
                ·
              </span>
              {stats.physical} {stats.physical === 1 ? 'físico' : 'físicos'}
              <span className="mx-2 text-[#C7C4BC]" aria-hidden="true">
                ·
              </span>
              {stats.digital} {stats.digital === 1 ? 'digital' : 'digitais'}
            </p>
          </div>

          {/* Minimalist toolbar (format filter + genre + search) */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <div
                role="group"
                aria-label="Filtrar por formato"
                className="inline-flex items-center gap-1 rounded-lg bg-[#EFECE7] p-1"
              >
                {(
                  [
                    { id: 'todos', label: 'Todos' },
                    { id: 'fisico', label: 'Físico' },
                    { id: 'digital', label: 'Digital' },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setFormatFilter(option.id)}
                    className={`rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      formatFilter === option.id
                        ? 'bg-white text-[#141413] shadow-xs'
                        : 'text-[#5C5B57] hover:text-[#141413]'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              <select
                aria-label="Filtrar por gênero"
                value={genreFilter}
                onChange={(e) => setGenreFilter(e.target.value)}
                className="h-[34px] rounded-lg border border-[#E2E0DA] bg-white px-3 pr-8 text-[12.5px] font-medium text-[#141413] hover:border-[#C7C4BC] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
              >
                <option value="todos">Todos os gêneros</option>
                {genres.map((genre) => (
                  <option key={genre} value={genre}>
                    {genre}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-[12.5px] font-medium text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0"
                >
                  Limpar filtros
                </button>
              )}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787670]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar título ou autor..."
                aria-label="Buscar livros por título ou autor"
                className="h-[34px] w-full rounded-lg border border-[#E2E0DA] bg-white pl-8 pr-8 text-[12.5px] text-[#141413] placeholder:text-[#8A8882] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpar busca"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#787670] hover:text-[#141413]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Quiet local-edits bar shown only after adding/editing/deleting */}
          {dirtyLocalChanges && (
            <div className="flex flex-col gap-2 rounded-lg border border-[#E2E0DA] bg-white px-4 py-2.5 text-[13px] sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[#5C5B57]">
                Você tem alterações salvas neste navegador. Para atualizar o site publicado, exporte os dados.
              </p>
              <button
                type="button"
                onClick={() => setExportOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 self-start sm:self-auto rounded-md border border-[#E2E0DA] bg-[#FAFAFA] px-3 text-[12.5px] font-medium text-[#141413] hover:bg-[#EFECE6] transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Salvar para todos
              </button>
            </div>
          )}
        </section>

        {/* Scrollable Book Sections */}
        <div className="divide-y divide-[#E7E5E0]">
          {catalog.sections.map((section) => {
            const sectionBooks = filteredBooks.filter(
              (book) => book.section === section.id
            );

            return (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-24 py-12 sm:py-14"
                aria-labelledby={`heading-${section.id}`}
              >
                <div className="mb-7 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                  <div className="flex items-baseline gap-3">
                    <h2
                      id={`heading-${section.id}`}
                      className="font-serif text-[26px] sm:text-[30px] font-medium tracking-[-0.02em] text-[#141413]"
                    >
                      {section.label}
                    </h2>
                    <span className="text-[13px] tabular-nums text-[#787670]">
                      {sectionBooks.length}{' '}
                      {sectionBooks.length === 1 ? 'livro' : 'livros'}
                    </span>
                  </div>
                  <p className="text-[13.5px] text-[#5C5B57]">{section.subtitle}</p>
                </div>

                {sectionBooks.length > 0 ? (
                  <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] sm:gap-x-5 sm:gap-y-8 lg:grid-cols-[repeat(auto-fill,minmax(160px,1fr))]">
                    {sectionBooks.map((book) => (
                      <BookCard
                        key={book.id}
                        book={book}
                        onSelect={(chosen) => setSelectedBookId(chosen.id)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#DAD7CF] bg-[#F5F4F0]/50 px-6 py-10 text-center">
                    <p className="text-[14px] text-[#5C5B57]">
                      {hasActiveFilters
                        ? 'Nenhum livro corresponde aos filtros aplicados nesta seção.'
                        : 'Nenhum livro registrado nesta seção ainda.'}
                    </p>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="mt-3 text-[13px] font-medium text-[#1D4ED8] hover:underline"
                      >
                        Limpar filtros
                      </button>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E7E5E0] bg-white">
        <div className="mx-auto flex max-w-[1800px] flex-col gap-3 px-4 py-7 text-[13px] text-[#5C5B57] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
          <p>Clique em qualquer livro para ver detalhes, editar ou excluir.</p>
          <div className="flex flex-wrap items-center gap-4">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="text-left font-medium text-[#141413] underline-offset-4 hover:text-[#1D4ED8] hover:underline sm:text-right whitespace-nowrap shrink-0"
            >
              Exportar dados e capas
            </button>
          </div>
        </div>
      </footer>

      {/* Detail Lightbox Modal (with Edit & Delete for every book) */}
      <BookDetailModal
        book={selectedBook}
        sectionLabel={selectedSectionLabel}
        onClose={() => setSelectedBookId(null)}
        onPrev={
          selectedIndex > 0
            ? () => setSelectedBookId(filteredBooks[selectedIndex - 1].id)
            : undefined
        }
        onNext={
          selectedIndex >= 0 && selectedIndex < filteredBooks.length - 1
            ? () => setSelectedBookId(filteredBooks[selectedIndex + 1].id)
            : undefined
        }
        onEdit={handleEditFromDetail}
        onDelete={handleDeleteBook}
      />

      {/* Unified Visual Book & Cover Editor Modal */}
      <BookEditorModal
        open={editorState.open}
        editingBook={editorState.book}
        defaultSection={activeSection}
        sections={catalog.sections}
        existingIds={allBooks.map((b) => b.id)}
        onClose={() => setEditorState({ open: false, book: null })}
        onSave={handleSaveBook}
        onDelete={handleDeleteBook}
      />

      {/* Simple Export / Restore Modal */}
      <ExportShelfModal
        open={exportOpen}
        sections={catalog.sections}
        books={allBooks}
        hasChanges={dirtyLocalChanges}
        onClose={() => setExportOpen(false)}
        onResetAll={handleResetAll}
      />

      {/* Subtle transient confirmation toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-[#141413] px-4 py-2.5 text-[13px] font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      {/* Offline connectivity banner */}
      <OfflineIndicator />
    </div>
  );
}
