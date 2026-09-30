import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { IMAGES } from './images';
import { SUITES } from './suites';
import Carousel from './Carousel';
import GalleryCarousel from './GalleryCarousel';
import { WHATSAPP_NUMBER, BOOKING_URL } from './config';
import { captureTracking, trackWhatsappClick } from './tracking';

export const GALLERY_CATEGORIES = [
  { key: 'quartos', label: 'Quartos & Suítes' },
  { key: 'piscina', label: 'Piscina & Lazer' },
  { key: 'comida-cafe-almoco', label: 'Restaurante & Café' },
] as const;

export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number]['key'];

/* ------------------------------------------------------------------ */
/* Constantes (fora do componente: não recriam a cada render)          */
/* ------------------------------------------------------------------ */



const SECTIONS = ['home', 'sobre', 'suites', 'galeria', 'depoimentos', 'faq', 'contato'];

const NAV_LINKS = [
  { id: 'home', label: 'Início' },
  { id: 'sobre', label: 'Sobre' },
  { id: 'suites', label: 'Suítes' },
  { id: 'galeria', label: 'Galeria' },
  { id: 'depoimentos', label: 'Avaliações' },
  { id: 'faq', label: 'FAQ' },
  { id: 'contato', label: 'Contato' },
];

const REVIEWS = [
  {
    stars: 5,
    text: `"Me hospedei com minha namorada e amamos! O lugar é simples e muito aconchegante, tudo bem limpo e organizado. A localização é ótima, me senti bem segura e o atendimento também foi show! Recomendo!"`,
    author: 'Carol Amparo',
    source: 'Google Avaliações',
  },
  {
    stars: 5,
    text: `"Viajei para Pontal a trabalho e me hospedei na pousada. O atendimento com os hóspedes em geral é excelente, especialmente o atendimento da equipe, muito acolhedora e prestativa, me senti em casa. Os quartos são aconchegantes e limpos, tem wi-fi em toda a pousada, o café da manhã é ótimo. Além de estar pertinho da praia, tem uma piscina que sempre está limpinha e no restaurante tem uma comida excelente com preço justo. Super recomendo!"`,
    author: 'Ataine Lopes',
    source: 'Google Avaliações',
  },
  {
    stars: 5,
    text: `"Super indico a pousada Fênix, minha experiência foi ótima nesse lugar! Fomos muito bem atendidos, o lugar é aconchegante e limpo, o café da manhã servido é maravilhoso com variedade e os pratos do restaurante são ótimos. Tivemos um problema com ar-condicionado e foi resolvido rapidamente, estavam sempre de prontidão. A pousada é próxima à praia e com fácil acesso ao centro, com certeza voltarei."`,
    author: 'Jaqueline Mariano',
    source: 'Google Avaliações',
  },
  {
    stars: 5,
    text: `"Excepcional! A pousada fica bem pertinho da praia, os quartos têm ar-condicionado excelente e camas confortáveis. A piscina no pátio é deliciosa e os funcionários nos atenderam com muito carinho. O café da manhã é sensacional!"`,
    author: 'Renato F. S.',
    source: 'Booking.com',
  },
];

const FAQS = [
  {
    question: 'Qual a distância da pousada até a praia?',
    answer:
      'A Pousada Fênix está localizada a apenas 300 metros da beira-mar de Praia de Leste, em Pontal do Paraná. Isso equivale a uma caminhada de aproximadamente 4 a 5 minutos por uma rua reta e de fácil acesso.',
  },
  {
    question: 'Quais são os horários de check-in e check-out?',
    answer:
      'O nosso horário padrão de check-in é das 14:00 às 22:00. O check-out deve ser realizado das 09:00 até as 12:00. Caso precise de horários flexíveis, entre em contato conosco antecipadamente para verificar a disponibilidade.',
  },
  {
    question: 'Crianças pagam diária?',
    answer:
      'Crianças de até 5 anos de idade são totalmente isentas de pagamento de diárias na Pousada Fênix, desde que acomodadas na mesma suíte dos responsáveis.',
  },
  {
    question: 'Vocês oferecem café da manhã nas estadias?',
    answer:
      'Sim! Nós oferecemos diárias com café da manhã completo e variado (servido em estilo buffet). Também temos a opção de diárias sem café da manhã para quem busca tarifas mais econômicas. Você seleciona a sua preferência no momento da reserva.',
  },
  {
    question: 'A pousada aceita animais de estimação (Pets)?',
    answer:
      'Infelizmente, para garantir a tranquilidade, o silêncio e as normas de higienização das nossas acomodações para todos os hóspedes, não aceitamos pets na pousada.',
  },
  {
    question: 'O restaurante e a piscina são abertos a não-hóspedes?',
    answer:
      'O nosso restaurante (Churrascaria e Parrilla Fênix) é aberto ao público em geral, servindo pratos excelentes para almoço e jantar. A área de lazer com a piscina, contudo, é de uso estritamente exclusivo de hóspedes.',
  },
];

/** Monta o link do WhatsApp com a mensagem já contextualizada pela origem do clique. */
const waLink = (message: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

/** Palavras que chegam sem acento no nome do arquivo. */
const ACENTOS: Record<string, string> = {
  suite: 'suíte',
  familia: 'família',
  cafe: 'café',
  manha: 'manhã',
  economica: 'econômica',
  area: 'área',
  refeicao: 'refeição',
  decoracao: 'decoração',
};

/** "pousada-fenix-litoral-pr-suite-familia-cama-2.webp" -> "Suíte família cama" */
const formatCaption = (imgName: string) => {
  const texto = imgName
    .replace(/\.[^/.]+$/, '')
    .replace(/^a[a-z]-/, '')
    .replace(/^pousada-(restaurante-)?fenix-/, '')
    .replace(/^(litoral-pr|pontal-do-parana|praia-de-leste)-/, '')
    .replace(/-(nova|v\d)\b/g, '')
    .replace(/-\d+$/, '')
    .split('-')
    .map((p) => ACENTOS[p] ?? p)
    .join(' ');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

interface LightboxFoto {
  src: string;
  alt: string;
}

/* ------------------------------------------------------------------ */

export default function App() {
  // 1. Tarifas - Removido exibição de preços do site
  const withBreakfast = false;

  // 2. Galeria
  const [currentCategory, setCurrentCategory] = useState<GalleryCategory>('quartos');

  const galeriaFotos = useMemo(
    () =>
      (IMAGES[currentCategory] || []).map((nome) => ({
        src: `fotos-fenix/${currentCategory}/${nome}`,
        thumb: `fotos-fenix/thumbs/${currentCategory}/${nome.replace(/\.[^/.]+$/, '')}.webp`,
        alt: formatCaption(nome),
      })),
    [currentCategory],
  );

  // 3. Depoimentos
  const [currentReviewIdx, setCurrentReviewIdx] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentReviewIdx((prev) => (prev + 1) % REVIEWS.length);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  // 4. FAQ
  const [activeFaqIdx, setActiveFaqIdx] = useState<number | null>(null);
  const toggleFaq = (idx: number) => setActiveFaqIdx((prev) => (prev === idx ? null : idx));

  // 5. Lightbox — serve tanto a galeria quanto os carrosséis das suítes
  const [lightbox, setLightbox] = useState<{ fotos: LightboxFoto[]; idx: number } | null>(null);

  const navigateLightbox = useCallback((direcao: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setLightbox((atual) => {
      if (!atual) return atual;
      const total = atual.fotos.length;
      return { ...atual, idx: (atual.idx + direcao + total) % total };
    });
  }, []);

  useEffect(() => {
    if (!lightbox) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') navigateLightbox(-1);
      if (e.key === 'ArrowRight') navigateLightbox(1);
      if (e.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    // Trava o scroll do fundo enquanto a foto está aberta.
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [lightbox, navigateLightbox]);

  const abrirGaleriaNoLightbox = (idx: number) => setLightbox({ fotos: galeriaFotos, idx });

  // 6. Menu mobile
  const [menuOpen, setMenuOpen] = useState(false);

  // 7. Seção ativa no menu
  const [activeSection, setActiveSection] = useState('home');

  useEffect(() => {
    const handleScroll = () => {
      let current = 'home';
      for (const sectionId of SECTIONS) {
        const el = document.getElementById(sectionId);
        if (el && el.getBoundingClientRect().top <= 140) current = sectionId;
      }
      setActiveSection(current);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // 8. Tracking: captura origem do tráfego uma vez no boot.
  useEffect(() => {
    captureTracking();
  }, []);

  // 9. Intersection Observer for scroll animations
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
    );

    const elements = document.querySelectorAll('.animate-on-scroll');
    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  const categoriaAtual = GALLERY_CATEGORIES.find((c) => c.key === currentCategory)!;
  const totalFotos = Object.values(IMAGES).reduce((soma, lista) => soma + lista.length, 0);

  return (
    <div className="app-root">
      {/* Header / Navbar */}
      <header className="navbar">
        <div className="nav-container">
          <a href="#home" className="logo" aria-label="Pousada Restaurante Fênix — início">
            <img
              src="logo.webp"
              alt="Pousada Restaurante Fênix"
              className="logo-img"
              width={360}
              height={146}
            />
          </a>

          <nav className="nav-menu" aria-label="Navegação principal">
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                className={`nav-link ${activeSection === link.id ? 'active' : ''}`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="nav-cta">
            <a
              href={waLink('Olá! Vim pelo site da Pousada Fênix e gostaria de fazer uma reserva.')}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm"
              onClick={() => trackWhatsappClick('header')}
            >
              <i className="fa-brands fa-whatsapp" aria-hidden="true"></i> Reservar
            </a>
            <button
              type="button"
              className="nav-toggle"
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <i className={`fa-solid ${menuOpen ? 'fa-xmark' : 'fa-bars'}`} aria-hidden="true"></i>
            </button>
          </div>
        </div>

        {/* Menu mobile */}
        <nav
          id="mobile-menu"
          className={`mobile-menu ${menuOpen ? 'open' : ''}`}
          aria-label="Navegação mobile"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              className={`mobile-menu-link ${activeSection === link.id ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </a>
          ))}
        </nav>
      </header>

      {/* Hero */}
      <section id="home" className="hero">
        <div className="hero-bg-overlay"></div>
        <div className="hero-content">
          <span className="hero-badge">
            <i className="fa-solid fa-umbrella-beach" aria-hidden="true"></i> A apenas 300m do mar 🌊
          </span>
          <h1 className="hero-title">Pousada a 300m do mar em Praia de Leste</h1>
          <p className="hero-subtitle">
            Suítes climatizadas, piscina externa e churrascaria própria em Pontal do Paraná. Reserve
            direto com a gente pelo WhatsApp, sem taxa de intermediação.
          </p>
          <div className="hero-actions">
            <a
              href={waLink('Olá! Vim pelo site da Pousada Fênix e quero consultar disponibilidade e valores.')}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-lg"
              onClick={() => trackWhatsappClick('hero')}
            >
              <i className="fa-brands fa-whatsapp" aria-hidden="true"></i> Reservar no WhatsApp
            </a>
            <a href="#suites" className="btn btn-secondary btn-lg">
              Ver Suítes e Tarifas
            </a>
          </div>
        </div>
        <div className="hero-scroll-indicator">
          <a href="#sobre" aria-label="Ir para a seção Sobre">
            <i className="fa-solid fa-chevron-down" aria-hidden="true"></i>
          </a>
        </div>
        <div className="hero-wave" aria-hidden="true">
          <svg data-name="Layer 1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path
              d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V120H0V0C26.9,8.75,57.05,18.3,87.43,26.79,166.42,48.81,248.8,69.93,321.39,56.44Z"
              className="shape-fill"
            ></path>
          </svg>
        </div>
        {/* Credito obrigatorio da foto (CC BY-SA 4.0) */}
        <a
          className="hero-credit"
          href="https://commons.wikimedia.org/wiki/File:Pontal_do_Parana,_Praia_de_Leste.jpg"
          target="_blank"
          rel="noopener noreferrer"
        >
          Foto: Jair Prandi/viagensecaminhos.com (CC BY-SA 4.0)
        </a>
      </section>

      {/* Sobre */}
      <section id="sobre" className="section sobre">
        <div className="container grid grid-2">
          <div className="sobre-img-wrapper animate-on-scroll">
            <div className="image-box">
              <img
                src="fotos-fenix/piscina/pousada-fenix-litoral-pr-piscina-ao-ar-livre-1.webp"
                alt="Piscina externa e fachada da Pousada Fênix em Praia de Leste"
                className="main-img"
                width={800}
                height={800}
                loading="lazy"
                decoding="async"
              />
              <div className="experience-badge">
                <span className="number">25</span>
                <span className="text">Suítes (Até 100 Hóspedes)</span>
              </div>
            </div>
          </div>
          <div className="sobre-info animate-on-scroll">
            <span className="section-badge animate-on-scroll">Sobre Nós</span>
            <h2 className="section-title animate-on-scroll">O equilíbrio perfeito para suas férias no litoral</h2>
            <p className="section-text">
              Na Pousada Fênix, oferecemos uma experiência acolhedora que fará você se sentir em
              casa. Com uma administração familiar dedicada e atenciosa, nosso foco é garantir o seu
              descanso total a poucos passos da praia.
            </p>
            <div className="features-list">
              <div className="feature-item animate-on-scroll">
                <i className="fa-solid fa-umbrella-beach" aria-hidden="true"></i>
                <div>
                  <h3>Pertinho do Mar</h3>
                  <p>Estamos a apenas 300 metros da praia, uma curta caminhada de 4 minutos.</p>
                </div>
              </div>
              <div className="feature-item animate-on-scroll">
                <i className="fa-solid fa-utensils" aria-hidden="true"></i>
                <div>
                  <h3>Restaurante Integrado</h3>
                  <p>Delicie-se com a nossa churrascaria e parrilla integrada, servindo pratos excelentes.</p>
                </div>
              </div>
              <div className="feature-item animate-on-scroll">
                <i className="fa-solid fa-swimming-pool" aria-hidden="true"></i>
                <div>
                  <h3>Piscina &amp; Lazer</h3>
                  <p>Piscina externa sempre limpa e área com mesas para socializar e relaxar.</p>
                </div>
              </div>
              <div className="feature-item animate-on-scroll">
                <i className="fa-solid fa-users" aria-hidden="true"></i>
                <div>
                  <h3>Ideal para Excursões &amp; Grupos</h3>
                  <p>Com 25 suítes no total, nossa pousada acomoda confortavelmente até 100 hóspedes simultaneamente.</p>
                </div>
              </div>
            </div>
            <a
              href={waLink('Olá! Vim pelo site da Pousada Fênix e quero saber mais sobre a pousada.')}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
              onClick={() => trackWhatsappClick('sobre')}
            >
              <i className="fa-brands fa-whatsapp" aria-hidden="true"></i> Tirar dúvidas no WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* Suítes */}
      <section id="suites" className="section suites">
        <div className="container text-center">
          <span className="section-badge animate-on-scroll">Nossas Suítes</span>
          <h2 className="section-title animate-on-scroll">Acomodações sob medida para você</h2>
          <p className="section-subtitle animate-on-scroll">
            Arraste as fotos para conhecer cada suíte por dentro e clique para consultar a disponibilidade.
          </p>

          <div className="suites-grid">
            {SUITES.map((suite, indiceSuite) => (
              <article className="suite-card animate-on-scroll" key={suite.id}>
                <div className="suite-img-container">
                  <Carousel
                    fotos={suite.fotos}
                    ariaLabel={`Fotos da ${suite.nome}`}
                    prioridade={indiceSuite === 0}
                    onExpand={(i) =>
                      setLightbox({
                        fotos: suite.fotos.map((f) => ({ src: f.arquivo, alt: f.alt })),
                        idx: i,
                      })
                    }
                  />
                  {suite.badge && <span className="suite-badge">{suite.badge}</span>}
                </div>

                <div className="suite-info">
                  <h3>{suite.nome}</h3>
                  <p className="suite-desc">{suite.descricao}</p>
                  <ul className="suite-amenities">
                    {suite.comodidades.map((c) => (
                      <li key={c.texto}>
                        <i className={`fa-solid ${c.icone}`} aria-hidden="true"></i> {c.texto}
                      </li>
                    ))}
                  </ul>

                  <a
                    href={waLink(suite.mensagem.replace(' (%CAFE%)', '').replace('(%CAFE%)', '').replace('%CAFE%', ''))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline-primary btn-block"
                    onClick={() =>
                      trackWhatsappClick(suite.id, {
                        suite: suite.nome,
                        ...(suite.tarifa ? { cafe_da_manha: withBreakfast } : {}),
                      })
                    }
                  >
                    {suite.ctaLabel}
                  </a>
                </div>
              </article>
            ))}
          </div>

          <div className="booking-callout animate-on-scroll">
            <div className="booking-badge">
              <span className="booking-logo">Booking.com</span>
              <span className="booking-score">7.9</span>
              <span className="booking-rating-text">Muito Bom (89 avaliações)</span>
            </div>
            <h3>Quer ver todas as nossas 25 acomodações?</h3>
            <p className="booking-review-quote">
              "Excelente custo-benefício, pertinho da praia, piscina limpa e equipe super atenciosa!" — Avaliação real no Booking.com
            </p>
            <p>
              Oferecemos tarifas sob medida para casais, famílias e grandes grupos. Consulte todas as nossas opções de quartos, datas e realize sua reserva com segurança diretamente pelo Booking.com.
            </p>
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-booking"
            >
              <i className="fa-solid fa-hotel"></i> Ver todos os quartos no Booking.com
            </a>
          </div>
        </div>
      </section>

      {/* Galeria */}
      <section id="galeria" className="section galeria">
        <div className="container">
          <div className="text-center">
            <span className="section-badge animate-on-scroll">Galeria de Fotos</span>
            <h2 className="section-title animate-on-scroll">Explore as fotos da nossa pousada</h2>
            <p className="section-subtitle animate-on-scroll">
              São {totalFotos} fotos reais das nossas instalações. Escolha uma categoria, navegue
              pelas setas ou miniaturas e clique na foto para ampliar.
            </p>
          </div>

          <div className="gallery-tabs" role="tablist" aria-label="Categorias da galeria">
            {GALLERY_CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                role="tab"
                aria-selected={currentCategory === cat.key}
                className={`tab-btn ${currentCategory === cat.key ? 'active' : ''}`}
                onClick={() => setCurrentCategory(cat.key)}
              >
                {cat.label} <span className="tab-count">{IMAGES[cat.key].length}</span>
              </button>
            ))}
          </div>

          <div className="gallery-stage" role="tabpanel" aria-label={categoriaAtual.label}>
            <GalleryCarousel
              key={currentCategory}
              fotos={galeriaFotos}
              titulo={categoriaAtual.label}
              onExpand={abrirGaleriaNoLightbox}
              cta={
                <a
                  href={waLink(`Olá! Vim pelo site da Pousada Fênix, vi as fotos de ${categoriaAtual.label} e quero consultar disponibilidade.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                  onClick={() => trackWhatsappClick('galeria', { categoria: categoriaAtual.label })}
                >
                  <i className="fa-brands fa-whatsapp" aria-hidden="true"></i> Consultar disponibilidade
                </a>
              }
            />
          </div>
        </div>
      </section>

      {/* Depoimentos */}
      <section id="depoimentos" className="section depoimentos">
        <div className="container text-center">
          <span className="section-badge animate-on-scroll">Depoimentos</span>
          <h2 className="section-title animate-on-scroll">O que dizem os nossos hóspedes</h2>

          <div className="reviews-slider animate-on-scroll">
            {REVIEWS.map((rev, i) => (
              <div className={`review-card ${i === currentReviewIdx ? 'active' : ''}`} key={rev.author}>
                <div className="review-stars" aria-label={`${rev.stars} de 5 estrelas`}>
                  {[...Array(rev.stars)].map((_, s) => (
                    <i className="fa-solid fa-star" key={s} aria-hidden="true"></i>
                  ))}
                </div>
                <p className="review-text">{rev.text}</p>
                <h3 className="review-author">{rev.author}</h3>
                <span className="review-source">{rev.source}</span>
              </div>
            ))}
          </div>

          <div className="review-dots">
            {REVIEWS.map((rev, i) => (
              <button
                type="button"
                className={`dot ${i === currentReviewIdx ? 'active' : ''}`}
                key={rev.author}
                onClick={() => setCurrentReviewIdx(i)}
                aria-label={`Ver depoimento de ${rev.author}`}
              ></button>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="section faq">
        <div className="container">
          <div className="text-center">
            <span className="section-badge animate-on-scroll">FAQ</span>
            <h2 className="section-title animate-on-scroll">Dúvidas Frequentes</h2>
            <p className="section-subtitle animate-on-scroll">
              Encontre respostas rápidas para as principais perguntas sobre a sua estadia na Pousada
              Fênix.
            </p>
          </div>

          <div className="faq-accordion animate-on-scroll">
            {FAQS.map((faq, i) => (
              <div className={`faq-item ${activeFaqIdx === i ? 'active' : ''}`} key={faq.question}>
                <h3>
                  <button
                    type="button"
                    className="faq-question"
                    onClick={() => toggleFaq(i)}
                    aria-expanded={activeFaqIdx === i}
                    aria-controls={`faq-answer-${i}`}
                  >
                    <span>{faq.question}</span>
                    <i className="fa-solid fa-chevron-down faq-icon" aria-hidden="true"></i>
                  </button>
                </h3>
                <div className="faq-answer" id={`faq-answer-${i}`} role="region">
                  <p>{faq.answer}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="faq-cta text-center animate-on-scroll">
            <p>Ficou com alguma dúvida que não está aqui?</p>
            <a
              href={waLink('Olá! Vim pelo site da Pousada Fênix e tenho uma dúvida sobre a hospedagem.')}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-lg"
              onClick={() => trackWhatsappClick('faq')}
            >
              <i className="fa-brands fa-whatsapp" aria-hidden="true"></i> Falar com a recepção
            </a>
          </div>
        </div>
      </section>

      {/* Contato */}
      <section id="contato" className="section contato">
        <div className="container grid grid-2">
          <div className="contato-info animate-on-scroll">
            <span className="section-badge animate-on-scroll">Fale Conosco</span>
            <h2 className="section-title animate-on-scroll">Estamos prontos para receber você</h2>
            <p className="section-text">
              Deseja fazer uma reserva direta ou tirar alguma dúvida? Entre em contato pelos canais
              abaixo ou envie uma mensagem no WhatsApp.
            </p>

            <div className="contact-details">
              <div className="contact-item">
                <i className="fa-solid fa-phone" aria-hidden="true"></i>
                <div>
                  <h3>WhatsApp / Telefone</h3>
                  <p>
                    <a
                      href={waLink('Olá! Vim pelo site da Pousada Fênix e gostaria de falar com vocês.')}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackWhatsappClick('contato')}
                    >
                      +55 41 98904-7277
                    </a>
                  </p>
                </div>
              </div>
              <div className="contact-item">
                <i className="fa-solid fa-envelope" aria-hidden="true"></i>
                <div>
                  <h3>E-mail de Suporte</h3>
                  <p>
                    <a href="mailto:fenixpousadaerestaurante@gmail.com">
                      fenixpousadaerestaurante@gmail.com
                    </a>
                  </p>
                </div>
              </div>
              <div className="contact-item">
                <i className="fa-solid fa-location-dot" aria-hidden="true"></i>
                <div>
                  <h3>Nosso Endereço</h3>
                  <p>R. Dário Veloso, 287 - Praia de Leste, Pontal do Paraná - PR, 83255-000</p>
                </div>
              </div>
              <div className="contact-item">
                <i className="fa-regular fa-clock" aria-hidden="true"></i>
                <div>
                  <h3>Check-in e Check-out</h3>
                  <p>Check-in das 14h às 22h · Check-out das 09h às 12h</p>
                </div>
              </div>
            </div>

            <div className="social-links">
              <a
                href="https://www.facebook.com/fenixpousada/?locale=pt_BR"
                target="_blank"
                rel="noopener noreferrer"
                className="social-icon"
                aria-label="Facebook da Pousada Fênix"
              >
                <i className="fa-brands fa-facebook" aria-hidden="true"></i>
              </a>
              <a
                href="https://www.instagram.com/fenixpousadaerestaurante/"
                target="_blank"
                rel="noopener noreferrer"
                className="social-icon"
                aria-label="Instagram da Pousada Fênix"
              >
                <i className="fa-brands fa-instagram" aria-hidden="true"></i>
              </a>
            </div>
          </div>

          <div className="contato-mapa animate-on-scroll">
            <iframe
              src="https://www.google.com/maps?q=R.+D%C3%A1rio+Veloso,+287+-+Praia+de+Leste,+Pontal+do+Paran%C3%A1+-+PR,+83255-000&z=15&hl=pt-BR&output=embed"
              style={{ border: 0, width: '100%', height: '100%', minHeight: '380px', borderRadius: '18px' }}
              allowFullScreen={true}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Localização da Pousada Fênix no Google Maps"
            ></iframe>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer>
        <div className="container footer-grid">
          <div className="footer-brand">
            <img
              src="logo.webp"
              alt="Pousada Restaurante Fênix"
              className="footer-logo"
              width={360}
              height={146}
              loading="lazy"
            />
            <p>Conforto, lazer e gastronomia a apenas 300 metros do mar em Praia de Leste.</p>
          </div>
          <div className="footer-links">
            <h4>Links Rápidos</h4>
            <a href="#home">Início</a>
            <a href="#sobre">Sobre</a>
            <a href="#suites">Suítes</a>
            <a href="#galeria">Galeria</a>
            <a href="#faq">FAQ</a>
          </div>
          <div className="footer-contact">
            <h4>Contato</h4>
            <p><i className="fa-solid fa-phone" aria-hidden="true"></i> +55 41 98904-7277</p>
            <p><i className="fa-solid fa-envelope" aria-hidden="true"></i> fenixpousadaerestaurante@gmail.com</p>
            <p><i className="fa-solid fa-location-dot" aria-hidden="true"></i> R. Dário Veloso, 287 - Praia de Leste, Pontal do Paraná/PR</p>
          </div>
          <div className="footer-certifications">
            <h4>Certificação Oficial</h4>
            <div className="cadastur-badge">
              <span className="cadastur-title">CADASTUR</span>
              <span className="cadastur-subtitle">Turismo Legal</span>
              <span className="cadastur-number">33.681.427/0001-51</span>
              <span className="cadastur-status">Meio de Hospedagem</span>
            </div>
            <p className="cadastur-desc">
              Cadastro regularizado sob CNPJ 33.681.427/0001-51. Validade: 2026 a 2028.
            </p>
          </div>
        </div>
        <div className="container footer-bottom text-center">
          <p>&copy; 2026 Pousada Restaurante Fênix. Todos os direitos reservados. Praia de Leste, PR.</p>
          <p className="footer-signature">
            Desenvolvido por:{' '}
            <a href="https://atualizeguest.com.br" target="_blank" rel="noopener noreferrer">
              R. C. e Publicidade Ltda- 31.385.532/0001-18 - atualizeguest.com.br
            </a>
          </p>
        </div>
      </footer>

      {/* CTA fixo mobile */}
      <div className="sticky-cta">
        <a
          href={waLink('Olá! Vim pelo site da Pousada Fênix e quero consultar disponibilidade.')}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary btn-block"
          onClick={() => trackWhatsappClick('sticky-mobile')}
        >
          <i className="fa-brands fa-whatsapp" aria-hidden="true"></i> Reservar no WhatsApp
        </a>
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div
          id="lightbox"
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Visualização ampliada da foto"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            className="close-lightbox"
            aria-label="Fechar"
            onClick={() => setLightbox(null)}
          >
            &times;
          </button>
          <img
            className="lightbox-content"
            src={lightbox.fotos[lightbox.idx].src}
            alt={lightbox.fotos[lightbox.idx].alt}
            onClick={(e) => e.stopPropagation()}
          />
          <div className="lightbox-caption">
            {lightbox.fotos[lightbox.idx].alt} ({lightbox.idx + 1}/{lightbox.fotos.length})
          </div>
          {lightbox.fotos.length > 1 && (
            <>
              <button
                type="button"
                className="prev-lightbox"
                aria-label="Foto anterior"
                onClick={(e) => navigateLightbox(-1, e)}
              >
                &#10094;
              </button>
              <button
                type="button"
                className="next-lightbox"
                aria-label="Próxima foto"
                onClick={(e) => navigateLightbox(1, e)}
              >
                &#10095;
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
