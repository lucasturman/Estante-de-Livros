export type BookSectionId = 'ja-lidos' | '2026' | '2027';

export type BookFormat = 'fisico' | 'digital';

export type BookStatus = 'lido' | 'lendo' | 'quero-ler';

export type CoverMotif = 'orbit' | 'arch' | 'horizon' | 'grid' | 'botanical' | 'frame';

export interface CoverPalette {
  bg: string;
  text: string;
  accent: string;
  motif?: CoverMotif;
}

export interface BookSectionConfig {
  id: BookSectionId;
  label: string;
  subtitle: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  section: BookSectionId;
  format: BookFormat;
  /** Caminho da imagem da capa (ex.: "/covers/meu-livro.webp" ou URL). Deixe vazio para usar capa tipográfica. */
  coverUrl?: string;
  /** Ajuste fino opcional de zoom caso a imagem tenha borda branca externa (padrão: 1). */
  coverScale?: number;
  /** Estilo da capa tipográfica usada quando não há coverUrl ou se a imagem falhar. */
  coverPalette?: CoverPalette;
  /** Campos prontos para filtros futuros (gênero, etiquetas, avaliação, páginas, editora, etc.). */
  genre: string;
  tags?: string[];
  rating?: number | null;
  status: BookStatus;
  dateFinished?: string | null;
  pages?: number;
  publisher?: string;
  isbn?: string;
  language?: string;
  notes?: string;
  /** Flag interna usada apenas em livros adicionados pelo formulário no navegador. */
  isLocal?: boolean;
}

export interface BooksCatalog {
  sections: BookSectionConfig[];
  books: Book[];
}
