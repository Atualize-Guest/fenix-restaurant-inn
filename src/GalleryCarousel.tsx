import React, { useEffect, useRef, useState } from 'react';

export interface GalleryPhoto {
  /** Arquivo original: foto principal e lightbox. */
  src: string;
  /** Miniatura leve (400px): só nos thumbs. */
  thumb: string;
  alt: string;
}

interface GalleryCarouselProps {
  fotos: GalleryPhoto[];
  /** Nome da categoria, para leitores de tela (ex.: "Quartos & Suítes"). */
  titulo: string;
  onExpand: (indice: number) => void;
  /** Chamada para ação exibida ao lado da foto (ex.: botão do WhatsApp). */
  cta?: React.ReactNode;
}

const LIMIAR_SWIPE = 40; // px
const QTD_THUMBS = 3;

/**
 * Carrossel da galeria: 1 foto grande em retrato + as 3 seguintes em
 * miniatura. Clicar numa miniatura traz a foto para o destaque; clicar no
 * destaque abre o lightbox. Navega por setas, arrasto e teclado.
 *
 * Fotos em paisagem ficam inteiras no destaque (object-fit: contain) sobre
 * um fundo desfocado da própria foto, em vez de serem cortadas pela metade.
 */
export default function GalleryCarousel({ fotos, titulo, onExpand, cta }: GalleryCarouselProps) {
  const [indice, setIndice] = useState(0);
  const toqueX = useRef<number | null>(null);
  const total = fotos.length;

  const irPara = (proximo: number) => setIndice(((proximo % total) + total) % total);

  // Pré-carrega a foto anterior e a seguinte em tamanho cheio: a troca fica instantânea.
  useEffect(() => {
    if (total < 2) return;
    [indice + 1, indice - 1].forEach((i) => {
      const img = new Image();
      img.src = fotos[((i % total) + total) % total].src;
    });
  }, [indice, fotos, total]);

  if (total === 0) return null;

  const atual = fotos[indice];
  const proximas = Array.from({ length: Math.min(QTD_THUMBS, total - 1) }, (_, k) => (indice + 1 + k) % total);

  const aoTeclar = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      irPara(indice - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      irPara(indice + 1);
    }
  };

  const aoTocarFim = (e: React.TouchEvent) => {
    if (toqueX.current === null) return;
    const delta = e.changedTouches[0].clientX - toqueX.current;
    if (Math.abs(delta) > LIMIAR_SWIPE) irPara(indice + (delta < 0 ? 1 : -1));
    toqueX.current = null;
  };

  return (
    <div
      className="gcar"
      role="group"
      aria-roledescription="carrossel"
      aria-label={`Fotos: ${titulo}`}
      tabIndex={0}
      onKeyDown={aoTeclar}
    >
      <div
        className="gcar-main"
        onTouchStart={(e) => (toqueX.current = e.touches[0].clientX)}
        onTouchEnd={aoTocarFim}
      >
        <img className="gcar-main-backdrop" src={atual.thumb} alt="" aria-hidden="true" />
        <button
          type="button"
          className="gcar-main-btn"
          onClick={() => onExpand(indice)}
          aria-label={`Ampliar foto: ${atual.alt}`}
        >
          <img key={atual.src} className="gcar-main-img" src={atual.src} alt={atual.alt} decoding="async" />
          <span className="gcar-zoom" aria-hidden="true">
            <i className="fa-solid fa-expand"></i>
          </span>
        </button>

        {total > 1 && (
          <>
            <button type="button" className="gcar-arrow prev" aria-label="Foto anterior" onClick={() => irPara(indice - 1)}>
              <i className="fa-solid fa-chevron-left" aria-hidden="true"></i>
            </button>
            <button type="button" className="gcar-arrow next" aria-label="Próxima foto" onClick={() => irPara(indice + 1)}>
              <i className="fa-solid fa-chevron-right" aria-hidden="true"></i>
            </button>
          </>
        )}
      </div>

      <div className="gcar-side">
        <div className="gcar-head">
          <h3>{titulo}</h3>
          <p>
            Fotos reais, sem filtro. Clique na foto grande para ver em tela cheia ou use as setas do
            teclado.
          </p>
          {cta}
        </div>

        <div className="gcar-meta">
          <span className="gcar-counter" aria-live="polite">
            <strong>{String(indice + 1).padStart(2, '0')}</strong> / {String(total).padStart(2, '0')}
          </span>
          <div className="gcar-progress" aria-hidden="true">
            <span style={{ width: `${((indice + 1) / total) * 100}%` }}></span>
          </div>
          <p className="gcar-caption">{atual.alt}</p>
        </div>

        {proximas.length > 0 && (
          <>
            <span className="gcar-next-label">A seguir</span>
            <div className="gcar-thumbs">
              {proximas.map((i) => (
                <button
                  type="button"
                  key={fotos[i].src}
                  className="gcar-thumb"
                  onClick={() => irPara(i)}
                  aria-label={`Ver foto ${i + 1} de ${total}: ${fotos[i].alt}`}
                >
                  <img src={fotos[i].thumb} alt="" loading="lazy" decoding="async" width={400} height={533} />
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
