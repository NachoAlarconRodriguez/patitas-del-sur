import React, { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { fetchProductsFromSupabase, getCachedProducts } from '../services/productsService';
import { PRODUCTS as FALLBACK_PRODUCTS } from '../data/mockData';
import { getHiddenProductIdentifiers, isProductHidden } from '../utils/productVisibility';
import {
  areProductsSameGroup,
  extractProductFormat,
  groupProductsForStore,
} from '../utils/productVariants';
import { COMPANY_INFO } from '../constants';
import { WhatsAppIcon } from '../components/OfficialIcons';
import { getDispatchZonesFromSupabase } from '../services/dispatchService';
import { getSavedVerifiedSector } from '../services/analyticsService';
import { CHRISTMAS_ASSETS, isChristmasThemeActive } from '../config/seasonalTheme';
import { LogoSantaHatOverlay } from '../components/catalog/CatalogChristmasDecor';
import {
  HeroCornerHolly,
  HeroGentleSnow,
} from '../components/home/HomeChristmasDecor';
import '../styles/homeChristmas.css';

const CoverageVerifierModal = lazy(() => import('../components/CoverageVerifierModal'));

const REVIEWS_DATA = [
  {
    photo: '/images/reviews/resena-toby.webp',
    alt: 'Toby, Frutillar Bajo',
    tag: 'Frutillar Bajo · 4 años',
    title: 'Llegó en menos de 2 horas',
    quote: '“Increíble atención. Pedimos el saco de Acana por la mañana y antes del almuerzo ya estaba en la puerta de la casa.”',
    author: 'Camila M.',
    withPet: 'con Toby',
  },
  {
    photo: '/images/reviews/resena-nala.webp',
    alt: 'Nala, Golden, Punta Larga Frutillar',
    tag: 'Punta Larga · Golden, 3 años',
    title: 'Pelaje brillante y cero alergias',
    quote: '“Nos asesoraron por WhatsApp para cambiar a una receta libre de granos. En dos semanas notamos el cambio en su digestión.”',
    author: 'Javier P.',
    withPet: 'con Nala',
  },
  {
    photo: '/images/jack_cat.jpg',
    alt: 'Milo, Gato, Frutillar Alto',
    tag: 'Frutillar Alto · Felino, 2 años',
    title: 'A nuestro gato le fascina',
    quote: '“Siempre nos costaba encontrar Bravery y snacks naturales para gatos a buen precio en la zona. Ahora compramos todo acá.”',
    author: 'Valentina S.',
    withPet: 'con Milo',
  },
  {
    photo: '/images/reviews/resena-rufo.webp',
    alt: 'Rufo, Mestizo, Reserva Frutillar',
    tag: 'Reserva Frutillar · 5 años',
    title: 'Los mejores precios en Frutillar',
    quote: '“Comparé en varias tiendas y Patitas del Sur tiene el mejor precio en alimentos Super Premium, además acumulas puntos.”',
    author: 'Marta G.',
    withPet: 'con Rufo',
  },
  {
    photo: '/images/reviews/resena-kira.webp',
    alt: 'Kira, Pastor, Lagunita Frutillar',
    tag: 'Lagunita Frutillar · Senior, 10 años',
    title: 'Encargo especial impecable',
    quote: '“Necesitábamos una fórmula específica para senior. La encargaron y nos avisaron por WhatsApp apenas llegó.”',
    author: 'Andrés L.',
    withPet: 'con Kira',
  },
  {
    photo: '/images/reviews/resena-pipa.webp',
    alt: 'Pipa, Cachorro, Parcelas Frutillar',
    tag: 'Parcelas Frutillar · Cachorro, 6 meses',
    title: 'Cachorro feliz y sano',
    quote: '“Sus snacks deshidratados naturales son el premio favorito de Pipa. Se nota el cariño y dedicación detrás de la tienda.”',
    author: 'Sara R.',
    withPet: 'con Pipa',
  },
];

export default function HomeView({
  onSelectProduct,
  onAddToCart: _onAddToCart,
  cartCount = 0,
  onOpenCart,
  user,
  onOpenAuthModal: _onOpenAuthModal,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const isChristmas = isChristmasThemeActive('publicSite', location.search);
  const heroKiraSrc = isChristmas
    ? CHRISTMAS_ASSETS.kiraHero
    : '/images/kira_hero_still_alpha.png?v=5';
  const heroKiraSrcRef = useRef(heroKiraSrc);
  heroKiraSrcRef.current = heroKiraSrc;
  const reloadHeroCanvasImgRef = useRef(null);
  const cached = getCachedProducts();
  const [allProducts, setAllProducts] = useState(cached || FALLBACK_PRODUCTS);
  const [hiddenProducts, setHiddenProducts] = useState(getHiddenProductIdentifiers);
  const [dispatchZones, setDispatchZones] = useState([]);
  const [activeReviewDot, setActiveReviewDot] = useState(0);

  const pageRef = useRef(null);
  const navRef = useRef(null);
  const burgerRef = useRef(null);
  const heroRef = useRef(null);
  const dogWrapRef = useRef(null);
  const dogElRef = useRef(null);
  const kiraHeadRef = useRef(null);
  const tittleRef = useRef(null);
  const wmHalfLRef = useRef(null);
  const wmHalfRRef = useRef(null);
  const rvTrackRef = useRef(null);
  const rvStadiumRef = useRef(null);
  const rvPeekRef = useRef(null);

  useEffect(() => {
    if (reloadHeroCanvasImgRef.current) {
      reloadHeroCanvasImgRef.current(heroKiraSrc);
    }
  }, [heroKiraSrc]);

  // Sync products from Supabase
  useEffect(() => {
    let isMounted = true;
    const loadProducts = async () => {
      try {
        const data = await fetchProductsFromSupabase();
        if (isMounted && data && data.length > 0) {
          setAllProducts(data);
        }
      } catch (err) {
        console.error('Error al sincronizar productos en la portada:', err);
      }
    };
    loadProducts();
    const handleStorage = () => {
      setHiddenProducts(getHiddenProductIdentifiers());
      loadProducts();
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('patitas_products_updated', loadProducts);
    return () => {
      isMounted = false;
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('patitas_products_updated', loadProducts);
    };
  }, []);

  // Sync dispatch zones (cities, baseFee, freeThreshold) from Admin Panel in Supabase
  useEffect(() => {
    let isMounted = true;
    const loadDispatchZones = async () => {
      try {
        const zones = await getDispatchZonesFromSupabase();
        if (isMounted && Array.isArray(zones)) {
          setDispatchZones(zones);
        }
      } catch (err) {
        console.warn('Error al sincronizar zonas de despacho en la portada:', err);
      }
    };
    loadDispatchZones();
    const handleZonesUpdated = (e) => {
      if (e?.detail && Array.isArray(e.detail)) {
        setDispatchZones(e.detail);
      } else {
        loadDispatchZones();
      }
    };
    window.addEventListener('patitas_dispatch_zones_updated', handleZonesUpdated);
    return () => {
      isMounted = false;
      window.removeEventListener('patitas_dispatch_zones_updated', handleZonesUpdated);
    };
  }, []);

  const [isCoverageModalOpen, setIsCoverageModalOpen] = useState(false);
  const [verifiedSector, setVerifiedSector] = useState(() => getSavedVerifiedSector());

  const formatCLP = (price) => {
    if (!price && price !== 0) return '$19.990';
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      maximumFractionDigits: 0,
    }).format(price);
  };

  // Dynamic values computed from Admin Panel dispatch_zones
  const dispatchSummary = useMemo(() => {
    const active = (dispatchZones || []).filter((z) => z && z.active !== false);
    const cityNames = Array.from(
      new Set(
        active
          .map((z) => (z.name || '').trim())
          .filter(Boolean)
      )
    );

    let citiesLabel = 'Frutillar';
    if (cityNames.length === 1) {
      citiesLabel = cityNames[0];
    } else if (cityNames.length === 2) {
      citiesLabel = `${cityNames[0]} y ${cityNames[1]}`;
    } else if (cityNames.length > 2) {
      citiesLabel = `${cityNames.slice(0, -1).join(', ')} y ${cityNames[cityNames.length - 1]}`;
    }

    const freeThresholds = active
      .map((z) => Number(z.freeThreshold))
      .filter((t) => !Number.isNaN(t) && t > 0);
    const freeThreshold =
      freeThresholds.length > 0
        ? Math.min(...freeThresholds)
        : active.length > 0
          ? 0
          : 25000;

    const baseFees = active
      .map((z) => Number(z.baseFee))
      .filter((f) => !Number.isNaN(f) && f >= 0);
    const minBaseFee = baseFees.length > 0 ? Math.min(...baseFees) : 2000;
    const maxBaseFee = baseFees.length > 0 ? Math.max(...baseFees) : 2000;

    return {
      citiesLabel,
      freeThreshold,
      minBaseFee,
      sameFee: minBaseFee === maxBaseFee,
    };
  }, [dispatchZones]);

  // Top 5 featured recipes/products for the Bento Grid (agrupados con ID canónico)
  const featuredFive = useMemo(() => {
    const visible = allProducts.filter(
      (p) => !isProductHidden(p, hiddenProducts) && !p.isPaused && p.isActive !== false && p.is_active !== false
    );
    return groupProductsForStore(visible).slice(0, 5);
  }, [allProducts, hiddenProducts]);

  // MASTER KIBORY ENGINE (Single requestAnimationFrame loop + Video Frame Decoder + Scroll FX)
  useEffect(() => {
    const html = document.documentElement;
    const page = pageRef.current;
    if (!page) return;

    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
    const RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const FINE = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const BONE = FINE && !RM;

    html.classList.add('js');
    if (!RM) {
      html.classList.add('motion', 'intro');
    }

    // Set --li on all mask lines
    page.querySelectorAll('[data-reveal="mask"]').forEach((el) => {
      el.querySelectorAll('.ln > span').forEach((sp, idx) => {
        sp.style.setProperty('--li', String(idx));
      });
    });

    // Split statement into words (.w) and characters (.ch) for karaoke letter-by-letter scroll fill
    const statementEl = page.querySelector('.statement');
    const statementWords = [];
    if (statementEl && !RM) {
      if (!statementEl.dataset.splitDone) {
        statementEl.dataset.splitDone = 'true';
        const splitNode = (node, inHl) => {
          if (node.nodeType === 3) {
            const parts = node.textContent.split(/(\s+)/);
            const frag = document.createDocumentFragment();
            parts.forEach((part) => {
              if (!part) return;
              if (/^\s+$/.test(part)) {
                frag.appendChild(document.createTextNode(part));
              } else {
                const wordSpan = document.createElement('span');
                wordSpan.className = 'w';
                for (const ch of Array.from(part)) {
                  const chSpan = document.createElement('span');
                  chSpan.className = 'ch';
                  if (inHl) chSpan.dataset.hl = '1';
                  chSpan.style.color = inHl ? 'var(--muted-hl)' : 'var(--muted)';
                  chSpan.textContent = ch;
                  wordSpan.appendChild(chSpan);
                  statementWords.push({ el: chSpan, hl: inHl, prev: -1 });
                }
                frag.appendChild(wordSpan);
              }
            });
            node.parentNode.replaceChild(frag, node);
          } else if (node.nodeType === 1) {
            const isHl = inHl || node.classList.contains('hl');
            Array.from(node.childNodes).forEach((child) => splitNode(child, isHl));
          }
        };
        splitNode(statementEl, false);
      } else {
        statementEl.querySelectorAll('.ch, .w').forEach((el) => {
          if (el.classList.contains('ch') || !el.querySelector('.ch')) {
            const inHl = el.dataset.hl === '1' || Boolean(el.closest('.hl'));
            statementWords.push({ el, hl: inHl, prev: -1 });
          }
        });
      }
    }

    // Engine state
    const ptr = { x: window.innerWidth / 2, y: window.innerHeight / 2, nx: 0, ny: 0, seen: false };
    const scroll = { y: window.scrollY, prevY: window.scrollY, v: 0, dir: 1, dirty: true };
    const dog = {
      enabled: true,
      ready: false,
      target: 0.5,
      current: 0.5,
      lean: 0,
      shiftX: 0,
      eyeTargetX: 0,
      eyeTargetY: 0,
      eyeX: 0,
      eyeY: 0,
      blinkStart: -1e4,
      nextBlinkAt: performance.now() + 2600,
      hx: window.innerWidth * 0.5,
      hy: window.innerHeight * 0.42,
      visible: true,
    };
    const geo = { dirty: true, tx: -1e4, ty: -1e4, heroH: 0, hDirty: true };
    const req = { bite: false };
    let biteAt = -1e4;
    let hopAt = -1e4;

    const pills = Array.from(page.querySelectorAll('.hero .pill')).map((el) => ({
      el,
      depth: parseFloat(el.style.getPropertyValue('--depth')) || 12,
    }));
    let px = 0;
    let py = 0;
    let lastHeroKey = '';

    const measure = () => {
      if (kiraHeadRef.current) {
        const r = kiraHeadRef.current.getBoundingClientRect();
        if (r.width > 0 || r.left > 0) {
          dog.hx = r.left + r.width / 2;
          dog.hy = r.top + r.height / 2;
        }
      }
      if (tittleRef.current) {
        const r = tittleRef.current.getBoundingClientRect();
        geo.tx = r.left + r.width / 2;
        geo.ty = r.top + r.height / 2;
      }
      geo.dirty = false;
    };

    const mapX = (x) => clamp01(0.5 + (x - dog.hx) / (window.innerWidth * 0.65));
    const updateEyeTarget = (clientX, clientY) => {
      let dx = (clientX - dog.hx) / (window.innerWidth * 0.34);
      let dy = (clientY - dog.hy) / (window.innerHeight * 0.34);
      const mag = Math.hypot(dx, dy);
      if (mag > 1) {
        dx /= mag;
        dy /= mag;
      }
      dog.eyeTargetX = dx * 5.2;
      dog.eyeTargetY = dy * 3.8;
    };

    // Ultra-HD 800x1000 Retina Kira stage + real-time 360-degree 3D eye-tracking & blinking rig
    const STAGE_W = 800;
    const STAGE_H = 1000;
    const EYES_SPEC = [
      { cx: 328.2, cy: 249.4, rx: 18.8, ry: 16.4 },
      { cx: 468.8, cy: 249.0, rx: 18.5, ry: 16.2 },
    ];
    let stillImg = null;
    let fctx = null;
    let lastEyeKey = '';
    let decodeCancelled = false;

    const drawKiraEyes = (gx, gy, blink) => {
      if (!fctx || !stillImg) return;
      // Restore clean eye region from Ultra-HD base image
      fctx.clearRect(295, 220, 205, 60);
      fctx.drawImage(stillImg, 295, 220, 205, 60, 295, 220, 205, 60);

      for (let i = 0; i < EYES_SPEC.length; i++) {
        const { cx, cy, rx, ry } = EYES_SPEC[i];
        fctx.save();
        fctx.beginPath();
        fctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        fctx.clip();

        // 1. Shaded dog sclera base
        const scleraGrad = fctx.createRadialGradient(cx, cy, rx * 0.35, cx, cy, rx * 1.05);
        scleraGrad.addColorStop(0, '#7a6b66');
        scleraGrad.addColorStop(1, '#291c17');
        fctx.fillStyle = scleraGrad;
        fctx.fillRect(cx - rx - 2, cy - ry - 2, rx * 2 + 4, ry * 2 + 4);

        const ix = cx + gx;
        const iy = cy + gy;

        // 2. Dark limbal ring (r = 17.6)
        fctx.fillStyle = '#120502';
        fctx.beginPath();
        fctx.arc(ix, iy, 17.6, 0, Math.PI * 2);
        fctx.fill();

        // 3. Rich warm mahogany-amber 3D iris (r = 15.6)
        const irisGrad = fctx.createLinearGradient(ix, iy - 15.6, ix, iy + 15.6);
        irisGrad.addColorStop(0, '#1a0802');
        irisGrad.addColorStop(0.45, '#471e0d');
        irisGrad.addColorStop(1, '#7a3b1c');
        fctx.fillStyle = irisGrad;
        fctx.beginPath();
        fctx.arc(ix, iy, 15.6, 0, Math.PI * 2);
        fctx.fill();

        // 4. Deep velvet black pupil (r = 10.2)
        const pxEye = ix + gx * 0.12;
        const pyEye = iy + gy * 0.12;
        fctx.fillStyle = '#080200';
        fctx.beginPath();
        fctx.arc(pxEye, pyEye, 10.2, 0, Math.PI * 2);
        fctx.fill();

        // 5. Upper corneal sky dome reflection
        fctx.fillStyle = 'rgba(166, 189, 224, 0.20)';
        fctx.beginPath();
        fctx.ellipse(ix, iy - 6.0, 8.0, 4.5, 0, 0, Math.PI * 2);
        fctx.fill();

        // 6. Primary white specular catchlight (moves with 1.18x corneal dome parallax)
        const hlX = cx + 6.2 + gx * 1.18;
        const hlY = cy - 5.0 + gy * 1.18;
        fctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
        fctx.beginPath();
        fctx.ellipse(hlX, hlY, 3.7, 3.0, -0.35, 0, Math.PI * 2);
        fctx.fill();

        // Secondary pinpoint catchlight
        fctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
        fctx.beginPath();
        fctx.arc(hlX + 2.9, hlY + 4.3, 1.4, 0, Math.PI * 2);
        fctx.fill();

        // 7. Fixed upper-eyelid ambient occlusion shadow
        const aoGrad = fctx.createLinearGradient(cx, cy - ry, cx, cy - ry + 8.5);
        aoGrad.addColorStop(0, 'rgba(10, 3, 0, 0.65)');
        aoGrad.addColorStop(1, 'rgba(10, 3, 0, 0)');
        fctx.fillStyle = aoGrad;
        fctx.fillRect(cx - rx - 2, cy - ry - 2, rx * 2 + 4, 10);

        // 8. Natural eyelid blink
        if (blink > 0.01) {
          const upperY = cy - ry + (ry * 1.35) * blink;
          const lowerY = cy + ry - (ry * 0.75) * blink;
          fctx.fillStyle = '#ede6df';
          fctx.fillRect(cx - rx - 2, cy - ry - 2, rx * 2 + 4, upperY - (cy - ry - 2));
          fctx.fillRect(cx - rx - 2, lowerY, rx * 2 + 4, cy + ry + 2 - lowerY);
          fctx.strokeStyle = '#140804';
          fctx.lineWidth = 2.6;
          fctx.beginPath();
          fctx.moveTo(cx - rx - 2, upperY);
          fctx.quadraticCurveTo(cx, upperY + 2.5 * blink, cx + rx + 2, upperY);
          fctx.stroke();
        }

        // 9. Outer eyeliner rim
        fctx.strokeStyle = 'rgba(15, 5, 2, 0.98)';
        fctx.lineWidth = 3.2;
        fctx.beginPath();
        fctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        fctx.stroke();

        fctx.restore();
      }
    };

    const dogEl = dogElRef.current;
    if (dogEl && !RM) {
      let canvas = dogEl.querySelector('.dog__canvas');
      if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.className = 'dog__canvas';
        canvas.width = STAGE_W;
        canvas.height = STAGE_H;
        canvas.setAttribute('aria-hidden', 'true');
        dogEl.insertBefore(canvas, dogEl.firstChild);
      }
      fctx = canvas.getContext('2d');

      let activeLoadToken = 0;
      const loadHeroCanvasImage = (srcUrl) => {
        const token = ++activeLoadToken;
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          if (decodeCancelled || token !== activeLoadToken) return;
          stillImg = img;
          lastEyeKey = '';
          dog.ready = true;
          dog.enabled = true;
          fctx.clearRect(0, 0, STAGE_W, STAGE_H);
          fctx.drawImage(stillImg, 0, 0, STAGE_W, STAGE_H);
          drawKiraEyes(dog.eyeCurX || 0, dog.eyeCurY || 0, 0);
          dogEl.classList.add('has-video');
        };
        img.src = srcUrl;
      };
      reloadHeroCanvasImgRef.current = loadHeroCanvasImage;
      loadHeroCanvasImage(heroKiraSrcRef.current);
    }

    const enableDog = () => {
      measure();
      dog.enabled = true;
      if (dog.ready && dogElRef.current) {
        dogElRef.current.classList.add('has-video');
      }
      dog.target = ptr.seen ? mapX(ptr.x) : 0.5;
    };

    // Reveal IntersectionObserver
    const revealEls = Array.from(page.querySelectorAll('[data-reveal]'));
    let revealIO = null;
    if ('IntersectionObserver' in window) {
      revealIO = new IntersectionObserver(
        (entries) => {
          entries.forEach((ent) => {
            if (ent.isIntersecting) {
              ent.target.classList.add('in');
              revealIO.unobserve(ent.target);
            }
          });
        },
        { threshold: 0.18, rootMargin: '0px 0px -8% 0px' }
      );
      revealEls.forEach((el) => revealIO.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add('in'));
    }

    // Hero visibility IntersectionObserver
    let heroIO = null;
    if ('IntersectionObserver' in window && heroRef.current) {
      heroIO = new IntersectionObserver(
        (entries) => {
          entries.forEach((ent) => {
            dog.visible = ent.isIntersecting;
            if (ent.isIntersecting) geo.dirty = true;
          });
        },
        { threshold: 0 }
      );
      heroIO.observe(heroRef.current);
    }

    // Count-up stats IntersectionObserver
    const counting = [];
    const statNums = Array.from(page.querySelectorAll('.stat__num[data-count]'));
    let countIO = null;
    if (!RM && 'IntersectionObserver' in window) {
      countIO = new IntersectionObserver(
        (entries) => {
          entries.forEach((ent) => {
            if (ent.isIntersecting) {
              const el = ent.target;
              countIO.unobserve(el);
              const to = parseFloat(el.dataset.count || '0');
              const decimals = parseInt(el.dataset.decimals || '0', 10);
              const suffix = el.dataset.suffix || '';
              let fmt;
              try {
                fmt = new Intl.NumberFormat('es-ES', {
                  minimumFractionDigits: decimals,
                  maximumFractionDigits: decimals,
                  useGrouping: 'always',
                });
              } catch {
                fmt = new Intl.NumberFormat('es-ES', {
                  minimumFractionDigits: decimals,
                  maximumFractionDigits: decimals,
                  useGrouping: true,
                });
              }
              counting.push({ el, to, suffix, fmt, start: performance.now() });
            }
          });
        },
        { threshold: 0.6 }
      );
      statNums.forEach((el) => countIO.observe(el));
    }

    // Scroll FX registrations
    const band = (el, start = 0.88, span = 0.62) => {
      const rect = el.getBoundingClientRect();
      return clamp01((window.innerHeight * start - rect.top) / (window.innerHeight * span + rect.height * 0.35));
    };
    const traverse = (el) => {
      const rect = el.getBoundingClientRect();
      return clamp01((window.innerHeight - rect.top) / (window.innerHeight + rect.height));
    };

    const pupEl = page.querySelector('.mf__pup');

    // 3D Tilt state for Recipe cards
    const tilt = { dirty: false, activeCard: null, x: 0, y: 0, resetSet: new Set() };

    // Reviews Carousel state
    const rv = {
      vis: true,
      dragging: false,
      moved: false,
      startX: 0,
      startScroll: 0,
      targetDelta: 0,
      pos: [],
      max: 0,
      lastScrollLeft: -1,
    };

    const measureReviews = () => {
      const track = rvTrackRef.current;
      if (!track) return;
      const cards = Array.from(track.querySelectorAll('.rv'));
      const padLeft = parseFloat(window.getComputedStyle(track).scrollPaddingLeft) || 28;
      rv.pos = cards.map((c) => c.offsetLeft - padLeft);
      rv.max = Math.max(0, track.scrollWidth - track.clientWidth);
    };
    measureReviews();

    // Event Listeners (ONLY store values; ZERO DOM writes here)
    const onPointerMove = (e) => {
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.nx = e.clientX / window.innerWidth - 0.5;
      ptr.ny = e.clientY / window.innerHeight - 0.5;
      ptr.seen = true;

      if (dog.enabled && dog.visible) {
        dog.target = mapX(e.clientX);
        updateEyeTarget(e.clientX, e.clientY);
      }

      if (BONE) {
        const rc = e.target && e.target.closest ? e.target.closest('.rc') : null;
        if (rc) {
          if (tilt.activeCard && tilt.activeCard !== rc) {
            tilt.resetSet.add(tilt.activeCard);
          }
          tilt.activeCard = rc;
          tilt.x = e.clientX;
          tilt.y = e.clientY;
          tilt.dirty = true;
        } else if (tilt.activeCard) {
          tilt.resetSet.add(tilt.activeCard);
          tilt.activeCard = null;
          tilt.dirty = true;
        }
      }
    };

    const onPointerDown = (e) => {
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.seen = true;
      if (dog.enabled && dog.visible) {
        dog.target = mapX(e.clientX);
        updateEyeTarget(e.clientX, e.clientY);
      }

      const now = performance.now();
      const hitRadius = Math.min(150, window.innerWidth * 0.12);
      const distKira = Math.hypot(e.clientX - dog.hx, e.clientY - dog.hy);
      const isBite =
        dog.enabled &&
        dog.visible &&
        now - biteAt > 900 &&
        distKira <= hitRadius;

      if (isBite) {
        biteAt = now;
        dog.blinkStart = now;
        req.bite = true;
      }
    };

    const onScroll = () => {
      scroll.y = window.scrollY;
      scroll.dirty = true;
      geo.dirty = true;
    };

    const onResize = () => {
      geo.dirty = true;
      geo.hDirty = true;
      scroll.dirty = true;
      measureReviews();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    // Update functions called strictly inside the single rAF master loop
    const updPointerFx = (now) => {
      if (
        ptr.seen &&
        dog.visible &&
        !html.classList.contains('intro') &&
        now - hopAt > 1200 &&
        tittleRef.current &&
        Math.hypot(ptr.x - geo.tx, ptr.y - geo.ty) <= 140
      ) {
        hopAt = now;
        tittleRef.current.classList.add('is-hop');
      }
    };

    const updDog = (now) => {
      dog.current += (dog.target - dog.current) * 0.11;
      dog.eyeX += (dog.eyeTargetX - dog.eyeX) * 0.16;
      dog.eyeY += (dog.eyeTargetY - dog.eyeY) * 0.16;

      if (now >= dog.nextBlinkAt) {
        dog.blinkStart = now;
        dog.nextBlinkAt = now + 3200 + Math.random() * 2800;
      }
      let blink = 0;
      const blinkElapsed = now - dog.blinkStart;
      if (blinkElapsed >= 0 && blinkElapsed <= 165) {
        blink = Math.sin((blinkElapsed / 165) * Math.PI);
      }

      if (dog.ready && fctx && stillImg) {
        const key = `${dog.eyeX.toFixed(2)}_${dog.eyeY.toFixed(2)}_${blink.toFixed(2)}`;
        if (key !== lastEyeKey) {
          lastEyeKey = key;
          drawKiraEyes(dog.eyeX, dog.eyeY, blink);
        }
      }

      dog.lean += ((dog.current - 0.5) * 5.2 - dog.lean) * 0.1;
      dog.shiftX += ((dog.current - 0.5) * 14 - dog.shiftX) * 0.1;
      const breathY = Math.sin(now * 0.0024) * 2.6;
      const rotY = (dog.current - 0.5) * 8.5;
      const rotX = clamp(-dog.eyeY * 0.85, -4, 4);

      if (dogElRef.current) {
        dogElRef.current.style.rotate = `${dog.lean.toFixed(3)}deg`;
        dogElRef.current.style.translate = `calc(${dog.shiftX.toFixed(2)} * var(--u)) calc(${breathY.toFixed(2)} * var(--u))`;
        dogElRef.current.style.transform = `perspective(900px) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg)`;
      }
    };

    const updHero = () => {
      let e = 0;
      if (!RM && !html.classList.contains('intro') && geo.heroH) {
        const hp = clamp01(scroll.y / (geo.heroH * 0.65));
        e = hp * hp * (3 - 2 * hp);
      }
      const t4 = window.matchMedia('(max-width: 899px), (max-aspect-ratio: 11/10)').matches;
      if (BONE) {
        px += (-ptr.nx - px) * 0.07;
        py += (-ptr.ny - py) * 0.07;
      }
      pills.forEach(({ el, depth }) => {
        const d = depth * 2;
        const tx = px * d;
        const ty = py * d - (t4 ? 0 : 80 * e);
        el.style.translate = `calc(${tx.toFixed(2)} * var(--u)) calc(${ty.toFixed(2)} * var(--u))`;
        el.style.opacity = e > 0 ? String((1 - 0.9 * e).toFixed(3)) : '';
      });

      const k = t4 ? 0 : e;
      const key = `${k.toFixed(4)}_${t4}`;
      if (key !== lastHeroKey) {
        lastHeroKey = key;
        if (wmHalfLRef.current) wmHalfLRef.current.style.translate = `calc(${(-110 * k).toFixed(2)} * var(--u)) 0`;
        if (wmHalfRRef.current) wmHalfRRef.current.style.translate = `calc(${(110 * k).toFixed(2)} * var(--u)) 0`;
        if (dogWrapRef.current && !html.classList.contains('intro')) {
          dogWrapRef.current.style.translate = `0 calc(${(40 * k).toFixed(2)} * var(--u))`;
        }
      }
    };

    const updScrollFx = () => {
      if (RM) return;

      // 1. Manifesto puppy parallax
      if (pupEl) {
        const q = 0.5 - traverse(pupEl);
        pupEl.style.translate = `0 ${(q * 70).toFixed(1)}px`;
        pupEl.style.rotate = `${(q * 5).toFixed(2)}deg`;
      }

      // 2. Manifesto karaoke letter-by-letter fill
      if (statementEl && statementWords.length) {
        const p = band(statementEl, 0.85, 0.52);
        const feather = 4;
        const head = p * (statementWords.length + feather);
        for (let i = 0; i < statementWords.length; i++) {
          const wObj = statementWords[i];
          const k = clamp01((head - i) / feather);
          if (Math.abs(k - wObj.prev) > 0.01 || ((k === 0 || k === 1) && k !== wObj.prev)) {
            wObj.prev = k;
            const to = wObj.hl ? 'var(--green-text)' : 'var(--ink)';
            const from = wObj.hl ? 'var(--muted-hl)' : 'var(--muted)';
            wObj.el.style.color = `color-mix(in oklab, ${to} ${(k * 100).toFixed(1)}%, ${from})`;
          }
        }
      }

      // 3. Reviews peek dog rising from floor
      if (rvStadiumRef.current && rvPeekRef.current) {
        const b = band(rvStadiumRef.current, 0.95, 0.55);
        const e = 1 - Math.pow(1 - b, 3);
        const peekVal = (1 - e) * 72;
        rvPeekRef.current.style.setProperty('--peek', `${peekVal.toFixed(2)}%`);
      }
    };

    const updReviews = () => {
      const track = rvTrackRef.current;
      if (!track) return;
      if (rv.dragging) {
        track.classList.add('is-dragging');
        track.scrollLeft = rv.startScroll - rv.targetDelta;
      } else if (track.classList.contains('is-dragging')) {
        track.classList.remove('is-dragging');
      }

      if (track.scrollLeft !== rv.lastScrollLeft) {
        rv.lastScrollLeft = track.scrollLeft;
        let idx = 0;
        if (track.scrollLeft >= rv.max - 2 && rv.pos.length) {
          idx = rv.pos.length - 1;
        } else {
          let best = Infinity;
          rv.pos.forEach((p, i) => {
            const d = Math.abs(track.scrollLeft - p);
            if (d < best) {
              best = d;
              idx = i;
            }
          });
        }
        setActiveReviewDot(idx);
      }
    };

    const updCounters = (now) => {
      for (let i = counting.length - 1; i >= 0; i--) {
        const item = counting[i];
        const p = clamp01((now - item.start) / 1400);
        const eased = 1 - Math.pow(1 - p, 3);
        const val = item.to * eased;
        item.el.textContent = item.fmt.format(val) + item.suffix;
        if (p >= 1) {
          item.el.textContent = item.fmt.format(item.to) + item.suffix;
          counting.splice(i, 1);
        }
      }
    };

    const updTilt = () => {
      tilt.resetSet.forEach((card) => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
      tilt.resetSet.clear();

      if (tilt.activeCard) {
        const r = tilt.activeCard.getBoundingClientRect();
        const lx = clamp01((tilt.x - r.left) / (r.width || 1));
        const ly = clamp01((tilt.y - r.top) / (r.height || 1));
        const rx = clamp((0.5 - ly) * 10, -5, 5);
        const ry = clamp((lx - 0.5) * 10, -5, 5);
        tilt.activeCard.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
        tilt.activeCard.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      }
      tilt.dirty = false;
    };

    const updNav = () => {
      const nav = navRef.current;
      if (!nav) return;
      const floating = scroll.y > 24;
      const wasFloating = nav.classList.contains('is-floating');
      if (floating !== wasFloating) {
        nav.classList.toggle('is-floating', floating);
      }
      nav.classList.remove('is-hidden');
    };

    // Master requestAnimationFrame loop
    let rafId = 0;
    let last = performance.now();

    const frame = (now) => {
      const _dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      scroll.v = scroll.y - scroll.prevY;
      scroll.prevY = scroll.y;
      if (scroll.v) scroll.dir = Math.sign(scroll.v);

      if (geo.hDirty && heroRef.current) {
        geo.heroH = heroRef.current.offsetHeight;
        geo.hDirty = false;
      }
      if (geo.dirty && dog.visible) {
        measure();
      }

      if (req.bite) {
        if (dogElRef.current) {
          dogElRef.current.classList.add('is-bump');
        }
        req.bite = false;
      }

      if (BONE) updPointerFx(now);
      if (dog.visible && dog.enabled) updDog(now);
      if (dog.visible) updHero();
      if (scroll.dirty) updScrollFx(now);
      if (rv.vis) updReviews();
      if (counting.length) updCounters(now);
      if (tilt.dirty) updTilt();
      updNav();

      scroll.dirty = false;
      rafId = requestAnimationFrame(frame);
    };

    measure();
    rafId = requestAnimationFrame(frame);

    // Entrance sequence driver
    let introTimer = 0;
    let failsafeTimer = 0;
    if (!html.classList.contains('intro')) {
      enableDog();
    } else {
      Promise.race([
        document.fonts ? document.fonts.ready : Promise.resolve(),
        new Promise((r) => setTimeout(r, 500)),
      ]).then(() => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            html.classList.add('play');
            setTimeout(enableDog, 1750);
            introTimer = window.setTimeout(() => {
              html.classList.remove('intro', 'play');
              html.classList.add('live');
              geo.dirty = true;
              scroll.dirty = true;
            }, 2700);
          });
        });
      });

      failsafeTimer = window.setTimeout(() => {
        html.classList.remove('intro', 'play');
        html.classList.add('live');
        enableDog();
      }, 3200);
    }

    // Track drag handlers for Reviews
    const track = rvTrackRef.current;
    const onTrackDown = (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      rv.dragging = true;
      rv.moved = false;
      rv.startX = e.clientX;
      rv.startScroll = track.scrollLeft;
      rv.targetDelta = 0;
      track.setPointerCapture(e.pointerId);
    };
    const onTrackMove = (e) => {
      if (!rv.dragging) return;
      const dx = e.clientX - rv.startX;
      if (Math.abs(dx) > 6) rv.moved = true;
      rv.targetDelta = dx;
    };
    const onTrackUp = (e) => {
      if (!rv.dragging) return;
      rv.dragging = false;
      try {
        track.releasePointerCapture(e.pointerId);
      } catch {}
    };
    const onTrackClick = (e) => {
      if (rv.moved) {
        e.preventDefault();
        e.stopPropagation();
        rv.moved = false;
      }
    };

    if (track) {
      track.addEventListener('pointerdown', onTrackDown);
      track.addEventListener('pointermove', onTrackMove);
      track.addEventListener('pointerup', onTrackUp);
      track.addEventListener('pointercancel', onTrackUp);
      track.addEventListener('click', onTrackClick, true);
    }

    return () => {
      decodeCancelled = true;
      reloadHeroCanvasImgRef.current = null;
      cancelAnimationFrame(rafId);
      clearTimeout(introTimer);
      clearTimeout(failsafeTimer);
      html.classList.remove('intro', 'play', 'live', 'motion');
      document.body.classList.remove('menu-open');
      if (revealIO) revealIO.disconnect();
      if (heroIO) heroIO.disconnect();
      if (countIO) countIO.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (track) {
        track.removeEventListener('pointerdown', onTrackDown);
        track.removeEventListener('pointermove', onTrackMove);
        track.removeEventListener('pointerup', onTrackUp);
        track.removeEventListener('pointercancel', onTrackUp);
        track.removeEventListener('click', onTrackClick, true);
      }
    };
  }, []);

  // Mobile Menu helper (Phase 2.10)
  const setMenu = (open, refocus = false) => {
    const nav = navRef.current;
    const burger = burgerRef.current;
    if (!nav || !burger) return;
    nav.classList.add('is-snap');
    nav.setAttribute('data-open', open ? 'true' : 'false');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    document.body.classList.toggle('menu-open', open);
    void nav.offsetWidth;
    nav.classList.remove('is-snap');
    if (open) {
      const firstLink = nav.querySelector('.nav__links a');
      if (firstLink) firstLink.focus({ preventScroll: true });
    } else if (refocus) {
      burger.focus({ preventScroll: true });
    }
  };

  // Carousel controls
  const scrollReviewsByDir = (dir) => {
    const track = rvTrackRef.current;
    if (!track) return;
    const firstCard = track.querySelector('.rv');
    const cardW = firstCard ? firstCard.offsetWidth : 380;
    const RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({ left: dir * (cardW + 16), behavior: RM ? 'auto' : 'smooth' });
  };

  const scrollToReviewDot = (idx) => {
    const track = rvTrackRef.current;
    if (!track) return;
    const cards = Array.from(track.querySelectorAll('.rv'));
    if (!cards[idx]) return;
    const padLeft = parseFloat(window.getComputedStyle(track).scrollPaddingLeft) || 28;
    const RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollTo({ left: cards[idx].offsetLeft - padLeft, behavior: RM ? 'auto' : 'smooth' });
  };

  return (
    <div ref={pageRef} className={`kibo-page${isChristmas ? ' kibo-christmas' : ''}`}>
      <SEOHead
        title="Alimento para Perros y Gatos en Frutillar | Despacho a Domicilio"
        description="Tienda de alimentos super premium, recetas Grain Free, snacks naturales y antiparasitarios para perros y gatos con despacho a domicilio el mismo día en Frutillar y alrededores (~9 km desde Frutillar Alto). Envío gratis desde $25.000 CLP y Pedido Urgente los domingos."
        canonical="/"
        keywords="alimento para perros frutillar, alimento para gatos frutillar, tienda de mascotas frutillar, comida mascotas frutillar, despacho alimento mascotas frutillar, parcelas frutillar, lagunita frutillar, colonia la radio"
      />

      <a className="skip" href="#main-kibo">
        Saltar al contenido
      </a>

      {/* Shared SVG Symbols */}
      <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}>
        <symbol id="i-paw" viewBox="0 0 24 24">
          <g fill="currentColor">
            <ellipse cx="12" cy="16.2" rx="5.2" ry="4.4" />
            <ellipse cx="5.4" cy="10.4" rx="2.1" ry="2.6" transform="rotate(-20 5.4 10.4)" />
            <ellipse cx="9.5" cy="6.3" rx="2.2" ry="2.8" transform="rotate(-8 9.5 6.3)" />
            <ellipse cx="14.5" cy="6.3" rx="2.2" ry="2.8" transform="rotate(8 14.5 6.3)" />
            <ellipse cx="18.6" cy="10.4" rx="2.1" ry="2.6" transform="rotate(20 18.6 10.4)" />
          </g>
        </symbol>
        <symbol id="i-star" viewBox="0 0 24 24">
          <path
            fill="currentColor"
            d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"
          />
        </symbol>
      </svg>

      {/* ONE Unified Header (Hero Nav -> Floating Pill -> Mobile Panel) */}
      <header ref={navRef} className="kibo-nav" data-open="false">
        <a
          className="nav__logo"
          href="#inicio"
          aria-label="Patitas del Sur, inicio"
          data-in="rise-down"
          style={{ '--d': '200ms' }}
        >
          <span className="nav__logo-paw-wrap">
            <svg className="paw" viewBox="0 0 24 24" aria-hidden="true">
              <use href="#i-paw" />
            </svg>
            {isChristmas && <LogoSantaHatOverlay className="nav__xmas-hat" />}
          </span>
          <span>patitas del sur</span>
        </a>

        <nav
          className="nav__links"
          id="nav-links"
          aria-label="Principal"
          data-in="rise-down"
          style={{ '--d': '240ms' }}
          onClick={(e) => {
            if (e.target.closest('a')) setMenu(false, false);
          }}
        >
          <Link to="/perros">Perros</Link>
          <Link to="/gatos">Gatos</Link>
          <Link to={user ? (user.role === 'admin' ? '/admin' : '/mi-cuenta') : '/login'}>
            {user ? user.name?.split(' ')[0] || 'Mi Cuenta' : 'Ingresar'}
          </Link>
        </nav>

        <div className="nav__actions" data-in="rise-down" style={{ '--d': '280ms' }}>
          <button
            type="button"
            onClick={onOpenCart}
            className="nav__cta btn btn--ink"
            data-cursor-label="Abrir carrito"
          >
            {cartCount > 0 ? `Carrito (${cartCount})` : 'Pedir ahora'}
          </button>
          <button
            ref={burgerRef}
            className="nav__burger"
            type="button"
            aria-expanded="false"
            aria-controls="nav-links"
            aria-label="Abrir menú"
            onClick={() => {
              const isOpen = navRef.current?.getAttribute('data-open') === 'true';
              setMenu(!isOpen, isOpen);
            }}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      <main id="main-kibo">
        {/* ═══════════════════════════════════════════════════════════════════
            1 · HERO SECTION (#inicio) WITH KIRA & JACK TRANSPARENT CUTOUT
            ═══════════════════════════════════════════════════════════════════ */}
        <section ref={heroRef} className="hero" id="inicio" aria-label="Patitas del Sur">
          <div className="hero__scene">
            <div className="card card-a" data-in="settle" style={{ '--d': '0ms' }}>
              {isChristmas && (
                <>
                  <HeroCornerHolly />
                  <HeroGentleSnow variant="light" />
                </>
              )}
              <p className="hero__note hero__note--l" data-in="rise" style={{ '--d': '700ms' }}>
                Stock permanente de las marcas
                <br />
                favoritas de tu perro o gato.
              </p>
              <p className="hero__note hero__note--r" data-in="rise" style={{ '--d': '760ms' }}>
                <span className="live-dot" />
                Despacho en {dispatchSummary.citiesLabel} ·{' '}
                {dispatchSummary.sameFee
                  ? `Reparto ${formatCLP(dispatchSummary.minBaseFee)}`
                  : `desde ${formatCLP(dispatchSummary.minBaseFee)}`}
              </p>
            </div>

            <div className="card card-b" data-in="settle" style={{ '--d': '80ms' }}>
              {isChristmas && <HeroGentleSnow variant="dark" />}
            </div>

            <div className="stage">
              <h1 className="wm">
                <span className="sr-only">
                  Patitas del Sur, alimento real y nutrición natural para perros y gatos
                </span>
                <span ref={wmHalfLRef} className="wm__half wm__half--l" aria-hidden="true">
                  <span className="wm__mask">
                    <span className="wm__ch" data-in="reveal" style={{ '--d': '250ms' }}>
                      p
                    </span>
                  </span>
                  <span className="wm__mask">
                    <span className="wm__ch" data-in="reveal" style={{ '--d': '300ms' }}>
                      a
                    </span>
                  </span>
                  <span className="wm__mask">
                    <span className="wm__ch" data-in="reveal" style={{ '--d': '350ms' }}>
                      t
                    </span>
                  </span>
                  <span className="wm__i">
                    <span className="wm__mask">
                      <span className="wm__ch" data-in="reveal" style={{ '--d': '400ms' }}>
                        ı
                      </span>
                    </span>
                    <span
                      ref={tittleRef}
                      className="tittle"
                      data-in="drop"
                      style={{ '--d': '900ms' }}
                      onAnimationEnd={(e) => {
                        if (e.animationName === 'kibo-hop') {
                          e.currentTarget.classList.remove('is-hop');
                        }
                      }}
                    >
                      <svg className="tittle__paw" viewBox="0 0 24 24" aria-hidden="true">
                        <use href="#i-paw" />
                      </svg>
                    </span>
                  </span>
                </span>

                <span className="wm__gap" aria-hidden="true" />

                <span ref={wmHalfRRef} className="wm__half wm__half--r" aria-hidden="true">
                  <span className="wm__mask">
                    <span className="wm__ch" data-in="reveal" style={{ '--d': '460ms' }}>
                      t
                    </span>
                  </span>
                  <span className="wm__mask">
                    <span className="wm__ch" data-in="reveal" style={{ '--d': '530ms' }}>
                      a
                    </span>
                  </span>
                  <span className="wm__mask wm__mask--desc">
                    <span className="wm__ch" data-in="reveal" style={{ '--d': '600ms' }}>
                      s
                    </span>
                  </span>
                </span>
              </h1>

              {/* Kira Transparent Stage (4:5 portrait, Kibory §1.5) */}
              <div className="dog-clip">
                <div ref={dogWrapRef} className="dog-wrap" data-in="peek" style={{ '--d': '650ms' }}>
                  <div
                    ref={dogElRef}
                    className="dog"
                    onAnimationEnd={(e) => {
                      if (e.animationName === 'kibo-bump') {
                        e.currentTarget.classList.remove('is-bump');
                      }
                    }}
                  >
                    <img
                      className="dog__still"
                      src={heroKiraSrc}
                      alt="Kira, embajadora de Patitas del Sur"
                      width="800"
                      height="1000"
                      decoding="async"
                    />
                    <span ref={kiraHeadRef} className="dog__head" aria-hidden="true" />
                  </div>
                </div>
              </div>

              {/* Floating Parallax Pills */}
              <div
                className="pill pill--1"
                aria-hidden="true"
                style={{ '--depth': 14, '--r': '-8deg' }}
              >
                <span className="pill__bob">
                  <span className="pill__face" data-in="pop" style={{ '--d': '1550ms' }}>
                    🐾 Kira · Peludos
                  </span>
                </span>
              </div>

              <div
                className="pill pill--2"
                aria-hidden="true"
                style={{ '--depth': 10, '--r': '7deg' }}
              >
                <span className="pill__bob">
                  <span className="pill__face" data-in="pop" style={{ '--d': '1640ms' }}>
                    🐱 Jack · Michis
                  </span>
                </span>
              </div>

              <div
                className="pill pill--3"
                aria-hidden="true"
                style={{ '--depth': 18, '--r': '5deg' }}
              >
                <span className="pill__bob">
                  <span className="pill__face" data-in="pop" style={{ '--d': '1730ms' }}>
                    {isChristmas ? '¡Plato limpio en Navidad!' : '¡Plato limpio todos los días!'}
                  </span>
                </span>
              </div>

              <div
                className="pill pill--4"
                aria-hidden="true"
                style={{ '--depth': 12, '--r': '-6deg' }}
              >
                <span className="pill__bob">
                  <span className="pill__face" data-in="pop" style={{ '--d': '1820ms' }}>
                    {dispatchSummary.freeThreshold > 0
                      ? `Envío gratis sobre ${formatCLP(dispatchSummary.freeThreshold)}`
                      : `Despacho ${formatCLP(dispatchSummary.minBaseFee)}`}
                  </span>
                </span>
              </div>

              <svg
                className="paw paw--b1"
                data-in="pop"
                style={{ '--d': '1900ms', '--r': '-16deg' }}
                aria-hidden="true"
              >
                <use href="#i-paw" />
              </svg>
              <svg
                className="paw paw--b2"
                data-in="pop"
                style={{ '--d': '1980ms', '--r': '12deg' }}
                aria-hidden="true"
              >
                <use href="#i-paw" />
              </svg>
            </div>
          </div>

          <div className="hero__copy">
            <h2 className="hero__title">
              <span className="ln">
                <span data-in="reveal" style={{ '--d': '1050ms' }}>
                  Nunca más
                </span>
              </span>
              <span className="ln">
                <span data-in="reveal" style={{ '--d': '1120ms' }}>
                  sin su comida.
                </span>
              </span>
            </h2>
            <p className="hero__lead" data-in="rise" style={{ '--d': '1250ms' }}>
              Su marca favorita siempre en stock, directo a tu puerta hoy.
            </p>
            <div className="hero__ctas">
              <button
                type="button"
                onClick={() => navigate('/perros')}
                className="btn btn--ink btn--arrow"
                data-in="settle"
                style={{ '--d': '1380ms' }}
                data-cursor-label="Ir a Perros"
              >
                Explorar Perros
                <span className="btn__ico" aria-hidden="true">
                  ↗
                </span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/gatos')}
                className="btn btn--ink btn--arrow"
                data-in="settle"
                style={{ '--d': '1450ms' }}
                data-cursor-label="Ir a Gatos"
              >
                Explorar Gatos
                <span className="btn__ico" aria-hidden="true">
                  ↗
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            2 · MANIFESTO SECTION (#manifiesto)
            ═══════════════════════════════════════════════════════════════════ */}
        <section
          className="sec sec--manifesto card"
          id="manifiesto"
          aria-labelledby="mf-title"
        >
          <div className="mf__left">
            <h2 className="kicker" id="mf-title">
              Sobre Patitas del Sur
              <span className="kicker__dot" />
            </h2>
            <div className="experts" data-reveal="rise">
              <span className="avatars avatars--lg">
                <img
                  src={isChristmas ? CHRISTMAS_ASSETS.kiraAvatar : '/images/kira_dog.jpg'}
                  alt="Kira"
                  width="44"
                  height="44"
                />
                <img
                  src={isChristmas ? CHRISTMAS_ASSETS.jackAvatar : '/images/jack_cat.jpg'}
                  alt="Jack"
                  width="44"
                  height="44"
                />
              </span>
              <p>
                <b>100 %</b> comprometidos con que a tu perro o gato nunca le falte su comida
                favorita
              </p>
            </div>
            <figure className="mf__pup" data-scroll="parallax" data-ph="Kira con suéter">
              <img
                src={isChristmas ? CHRISTMAS_ASSETS.kiraSweater : '/images/kira_sweater_alpha.png?v=2'}
                alt="Kira, Samoyedo de Patitas del Sur con suéter"
                width="770"
                height="1115"
                loading="lazy"
                decoding="async"
              />
            </figure>
          </div>

          <div className="mf__right">
            <p className="statement">
              En Patitas del Sur nos aseguramos de que su plato <em className="hl">nunca quede vacío</em>: tenemos siempre disponible <em className="hl">su marca y formato favorito</em>, a precios bajos y con despacho rápido a tu puerta, para que tú tengas <em className="hl">cero preocupaciones y tu regalón su comida siempre a tiempo.</em>
            </p>

            <ul className="stats">
              <li data-reveal="draw" style={{ '--i': 0 }}>
                <span className="stat__num" data-count="100" data-suffix=" %" aria-hidden="true">
                  100 %
                </span>
                <span className="sr-only">100 %</span>
                <span className="stat__label">
                  disponibilidad cuidada en las marcas favoritas de perros y gatos
                </span>
              </li>
              <li data-reveal="draw" style={{ '--i': 1 }}>
                <span className="stat__num" data-count="1500" data-suffix="+" aria-hidden="true">
                  1.500+
                </span>
                <span className="sr-only">1.500+</span>
                <span className="stat__label">
                  familias del sur que ya reciben su alimento a tiempo en casa
                </span>
              </li>
              <li data-reveal="draw" style={{ '--i': 2 }}>
                <span
                  className="stat__num"
                  data-count="4.9"
                  data-decimals="1"
                  data-suffix="/5"
                  aria-hidden="true"
                >
                  4,9/5
                </span>
                <span className="sr-only">4,9 sobre 5</span>
                <span className="stat__label">
                  valoración media por nuestra rapidez, stock y atención cercana
                </span>
              </li>
            </ul>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            3 · RECIPES / FEATURED PRODUCTS BENTO GRID (#recetas)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="sec sec--recipes card" id="recetas" aria-labelledby="rc-title">
          <header className="sec__head">
            <div>
              <h2 className="h2" id="rc-title" data-reveal="mask">
                <span className="ln">
                  <span>
                    <svg className="paw paw--inline" viewBox="0 0 24 24" aria-hidden="true">
                      <use href="#i-paw" />
                    </svg>
                    Nuestras recetas
                  </span>
                </span>
                <span className="ln">
                  <span>semanales</span>
                </span>
              </h2>
            </div>

            <div className="sec__aside" data-reveal="rise">
              <p>
                Fórmulas holísticas, libres de granos y ricas en proteína animal real listas para
                llegar hoy mismo a tu puerta.
              </p>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <Link className="btn btn--ghost" to="/perros">
                  Catálogo Perros
                </Link>
                <Link className="btn btn--ghost" to="/gatos">
                  Catálogo Gatos
                </Link>
              </div>
            </div>
          </header>

          <figure className="rc__perch" data-reveal="rise" aria-hidden="true">
            <img
              src={isChristmas ? CHRISTMAS_ASSETS.jackPerch : '/images/jack_perch_alpha.png?v=2'}
              alt="Jack asomándose sobre las recetas"
              width="1024"
              height="1024"
              loading="lazy"
              decoding="async"
            />
          </figure>

          <ul className="rc-grid" data-reveal="stagger">
            {featuredFive.map((product, idx) => {
              const isFeat = idx === 0;
              const numStr = `0${idx + 1}.`;
              const relatedItems = allProducts.filter(
                (p) => !isProductHidden(p, hiddenProducts) && !p.isPaused && areProductsSameGroup(product, p)
              );
              const rawWeightFormats = (relatedItems.length > 0 ? relatedItems : [product]).flatMap((item) => {
                if (Array.isArray(item.weights) && item.weights.length > 0) {
                  return item.weights.map((w) => String(w).trim()).filter(Boolean);
                }
                const extracted = extractProductFormat(item);
                return extracted && extracted !== 'Estándar' ? [extracted] : [];
              });
              const uniqueWeights = Array.from(new Set(rawWeightFormats));
              const tags = uniqueWeights.length > 0 ? uniqueWeights : [extractProductFormat(product)];

              return (
                <li key={product.id || idx} style={{ '--i': idx }}>
                  <Link
                    to={`/producto/${product.id}`}
                    onClick={(e) => {
                      if (onSelectProduct && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        onSelectProduct(product);
                      }
                    }}
                    className={`rc ${isFeat ? 'rc--feat' : ''}`}
                    style={{ textDecoration: 'none' }}
                    data-cursor-label="Ver producto"
                  >
                    <span className="rc__top">
                      <span className="rc__num">{numStr}</span>
                      <span className="rc__arrow" aria-hidden="true">
                        →
                      </span>
                    </span>
                    <h3 className="rc__name">{product.name}</h3>
                    <span className="tags">
                      {tags.map((t, ti) => (
                        <span key={ti} className="tag">
                          {t}
                        </span>
                      ))}
                    </span>
                    <figure className="rc__img" data-ph={product.name}>
                      <img
                        src={product.image}
                        alt={product.name}
                        width="600"
                        height="800"
                        loading="lazy"
                        decoding="async"
                      />
                    </figure>
                    <span className="rc__price">desde {formatCLP(product.price)}</span>
                    {isFeat && (
                      <span className="hand-note" aria-hidden="true">
                        ¡el favorito de Kira y Jack!
                        <svg viewBox="0 0 80 50">
                          <path
                            d="M4 6 C 30 4, 58 14, 70 40 M 62 34 L 70 41 L 74 31"
                            pathLength="1"
                          />
                        </svg>
                      </span>
                    )}
                  </Link>
                  {isFeat && (
                    <span className="rc__trio" aria-hidden="true">
                      <img
                        src="/images/trio/trio-1.webp"
                        alt=""
                        width="600"
                        height="800"
                        loading="lazy"
                        decoding="async"
                        style={{ '--e': 0.8 }}
                      />
                      <img
                        src="/images/trio/trio-2.webp"
                        alt=""
                        width="600"
                        height="800"
                        loading="lazy"
                        decoding="async"
                        style={{ '--e': 0.88 }}
                      />
                      <img
                        src="/images/trio/trio-3.webp"
                        alt=""
                        width="600"
                        height="800"
                        loading="lazy"
                        decoding="async"
                        style={{ '--e': 0.82 }}
                      />
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            5 · PHOTO BAND A
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="card sec--photo" data-reveal="photo" aria-labelledby="ph-title">
          <figure className="ph__bg" data-ph="Kira y Jack en la Patagonia">
            <img
              src="/images/frutillar_mascot_story.jpg?v=3"
              alt="Kira y Jack contemplando el Volcán Osorno y el Lago Llanquihue"
              width="2048"
              height="1152"
              loading="lazy"
              decoding="async"
            />
          </figure>
          <div className="ph__copy">
            <h2 className="ph__title" id="ph-title" data-reveal="rise">
              Del Lago Llanquihue directo a su plato
            </h2>
            <p className="ph__text" data-reveal="rise">
              Despachamos directo a tu puerta o parcela en Frutillar Bajo, Frutillar Alto, Punta
              Larga, Reserva Frutillar, Lagunita Frutillar, Parcelas Frutillar, Colonia La Radio y
              alrededores (~9 km). Tu regalón solo tiene que disfrutar su comida; nosotros nos
              encargamos del resto.
            </p>
            <div style={{ marginTop: '14px' }}>
              <button
                type="button"
                onClick={() => setIsCoverageModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F5BA13] hover:bg-[#e5ab09] text-[#1D1D1F] text-xs sm:text-sm font-extrabold shadow-md transition-all active:scale-95 cursor-pointer"
              >
                <MapPin className="w-4 h-4 shrink-0" />
                <span>
                  {verifiedSector
                    ? `${verifiedSector.sector}${verifiedSector.inCoverage ? ' · ¡Despacho hoy disponible!' : ' · Consultar despacho'}`
                    : 'Verificar cobertura en tu sector'}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            6 · PHOTO BAND B (GIANT PAW SVG CLIPPATH — CLUB PATITAS)
            ═══════════════════════════════════════════════════════════════════ */}
        <section
          className="card sec--photo sec--photo-b"
          data-reveal="photo"
          aria-labelledby="ph2-title"
        >
          <figure className="ph__bg ph__bg--paw">
            <svg
              className="ph__paw"
              viewBox="0 0 100 100"
              aria-hidden="true"
              focusable="false"
            >
              <defs>
                <clipPath id="paw-clip">
                  <path d="M37 50C37 34 51 16 67 10C81 5 94 9 96 22C97 30 92 36 93 42C94 46 97 48 97 50C97 52 94 54 93 58C92 64 97 70 96 78C94 91 81 95 67 90C51 84 37 66 37 50Z" />
                  <ellipse
                    cx="22.5"
                    cy="61.5"
                    rx="13.5"
                    ry="10.5"
                    transform="rotate(-8 22.5 61.5)"
                  />
                  <ellipse
                    cx="22.5"
                    cy="38.5"
                    rx="13.5"
                    ry="10.5"
                    transform="rotate(8 22.5 38.5)"
                  />
                  <ellipse
                    cx="36.5"
                    cy="84"
                    rx="12.5"
                    ry="9.5"
                    transform="rotate(-35 36.5 84)"
                  />
                  <ellipse
                    cx="36.5"
                    cy="16"
                    rx="12.5"
                    ry="9.5"
                    transform="rotate(35 36.5 16)"
                  />
                </clipPath>
              </defs>
              <g clipPath="url(#paw-clip)">
                <g className="ph__zoom">
                  <rect width="100" height="100" fill={isChristmas ? '#14532D' : '#78350F'} />
                  <image
                    href="/images/kira_kibble_paw.jpg?v=1"
                    x="8"
                    y="16"
                    width="94"
                    height="68"
                    preserveAspectRatio="xMidYMid slice"
                  />
                </g>
              </g>
            </svg>
            <img
              className="ph__flat"
              src="/images/kira_kibble_paw.jpg?v=1"
              alt="Kira disfrutando su alimento"
              width="1376"
              height="768"
              loading="lazy"
              decoding="async"
            />
          </figure>
          <div className="ph__copy">
            <h2 className="ph__title" id="ph2-title" data-reveal="rise">
              Club Patitas,
              <br />
              <span className="ph__hl">suma y ahorra</span>
            </h2>
            <p className="ph__text" data-reveal="rise">
              Al comprar como usuario registrado acumulas puntos en cada pedido: por cada $1.000 CLP
              de compra sumas 1 punto que después puedes canjear por descuentos en la comida de tu
              regalón.
            </p>
            <div
              data-reveal="rise"
              style={{
                marginTop: '24px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              {user ? (
                <button
                  type="button"
                  onClick={() => navigate(user.role === 'admin' ? '/admin' : '/mi-cuenta')}
                  className="btn btn--ink btn--arrow"
                  data-cursor-label="Mi cuenta"
                >
                  Ver mis puntos
                  <span className="btn__ico" aria-hidden="true">
                    ↗
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/login?mode=register')}
                  className="btn btn--ink btn--arrow"
                  data-cursor-label="Crear cuenta"
                >
                  Inscribirme al Club
                  <span className="btn__ico" aria-hidden="true">
                    ↗
                  </span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            7 · REVIEWS CAROUSEL IN BROWN SECTION (#opiniones)
            ═══════════════════════════════════════════════════════════════════ */}
        <section
          className="sec sec--reviews card card--green"
          id="opiniones"
          aria-labelledby="rv-title"
          aria-roledescription="carrusel"
        >
          <header className="rv__head">
            <p className="pill-label" data-reveal="rise">
              <svg className="paw" viewBox="0 0 24 24" aria-hidden="true">
                <use href="#i-paw" />
              </svg>
              Familias Patitas del Sur
            </p>
            <h2 className="h2" id="rv-title" data-reveal="mask">
              <span className="ln">
                <span>Lo que dicen en casa</span>
              </span>
              <span className="ln">
                <span>(y en el plato).</span>
              </span>
            </h2>
          </header>

          <figure className="rv__perch" data-reveal="rise" aria-hidden="true">
            <img
              src={isChristmas ? CHRISTMAS_ASSETS.kiraPerch : '/images/kira_perch_alpha.png?v=1'}
              alt="Kira asomándose sobre las reseñas"
              width="900"
              height="618"
              loading="lazy"
              decoding="async"
            />
          </figure>

          <div className="rv__box">
            <div ref={rvStadiumRef} className="rv__stadium">
              <ul
                ref={rvTrackRef}
                className="rv__track"
                id="rv-track"
                data-reveal="stagger"
                data-cursor-label="Arrastra"
                tabIndex={0}
                aria-label="Reseñas de clientes"
              >
                {REVIEWS_DATA.map((item, idx) => (
                  <li key={idx} className="rv" style={{ '--i': idx }}>
                    <figure className="rv__dog" data-ph={item.alt}>
                      <img
                        src={item.photo}
                        alt={item.alt}
                        width="750"
                        height="1000"
                        loading="lazy"
                        decoding="async"
                      />
                    </figure>
                    <span className="rv__tag">{item.tag}</span>
                    <h3 className="rv__title">{item.title}</h3>
                    <p className="rv__text">{item.quote}</p>
                    <footer className="rv__foot">
                      <span className="rv__stars" role="img" aria-label="5 de 5">
                        {[0, 1, 2, 3, 4].map((s) => (
                          <svg key={s} viewBox="0 0 24 24" aria-hidden="true">
                            <use href="#i-star" />
                          </svg>
                        ))}
                      </span>
                      <span>
                        <b>{item.author}</b>
                        <small>{item.withPet}</small>
                      </span>
                    </footer>
                  </li>
                ))}
              </ul>

              <div className="rv__ctrl">
                <button
                  type="button"
                  className="rv__btn"
                  onClick={() => scrollReviewsByDir(-1)}
                  aria-controls="rv-track"
                  aria-label="Reseña anterior"
                >
                  ←
                </button>
                <div className="rv__dots" role="group" aria-label="Elegir reseña">
                  {REVIEWS_DATA.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Ir a la reseña ${idx + 1}`}
                      aria-current={activeReviewDot === idx ? 'true' : undefined}
                      onClick={() => scrollToReviewDot(idx)}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  className="rv__btn"
                  onClick={() => scrollReviewsByDir(1)}
                  aria-controls="rv-track"
                  aria-label="Reseña siguiente"
                >
                  →
                </button>
              </div>

              <p className="rv__giant" aria-hidden="true" data-reveal="mask">
                <span className="ln">
                  <span>Club Patitas</span>
                </span>
              </p>
            </div>

            <figure
              ref={rvPeekRef}
              className="rv__peek"
              data-scroll="peek"
              data-ph="Jack asomándose"
            >
              <img
                src={isChristmas ? CHRISTMAS_ASSETS.jackPeek : '/images/jack_peek_alpha.png?v=1'}
                alt="Jack asomándose"
                width="882"
                height="773"
                loading="lazy"
                decoding="async"
              />
            </figure>
          </div>
        </section>
      </main>

      {/* ═══════════════════════════════════════════════════════════════════
          9 · MONUMENTAL FOOTER STAGE
          ═══════════════════════════════════════════════════════════════════ */}
      <footer className="foot">
        <div className="foot__row">
          <p className="foot__claim">
            Que nunca le falte <span>su comida preferida.</span>
          </p>
          <nav className="foot__links" aria-label="Pie">
            <Link to="/despacho/frutillar">Despacho Frutillar</Link>
            <Link to="/catalogo">Catálogo Digital</Link>
            <Link to="/politicas-de-privacidad">Privacidad</Link>
            <Link to="/politicas-de-despacho">Despachos</Link>
            <Link to="/terminos-y-condiciones">Términos y condiciones</Link>
            <Link to="/cambios-y-devoluciones">Cambios y devoluciones</Link>
            <Link to="/nosotros">Nosotros</Link>
          </nav>
          <div className="foot__social">
            <a
              className="foot__ico"
              href={COMPANY_INFO.instagramUrl || 'https://www.instagram.com/patitasdelsur.cl'}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="2" y="2" width="20" height="20" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
              </svg>
            </a>
            <a
              className="foot__ico"
              href={COMPANY_INFO.whatsappUrl || 'https://wa.me/56953332492'}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
            >
              <WhatsAppIcon className="w-5 h-5" colored={false} />
            </a>
          </div>
        </div>

        <div className="foot__stage">
          <a className="foot__wm" href="#inicio" aria-label="Patitas del Sur, volver al inicio">
            patitas
          </a>
          <div className="foot__dogs" data-reveal="dogs">
            <img
              src="/images/mascotas-fila.png?v=2"
              alt="Perros y gatos de Patitas del Sur"
              width="2010"
              height="687"
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>

        <div className="foot__legal">
          <span>© 2026 Patitas del Sur · Comercial Kira SpA</span>
          <p style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: '5px', minHeight: '44px' }}>
            Desarrollado con{' '}
            <svg
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="#F97316"
              aria-label="cariño"
              style={{ display: 'inline-block', flexShrink: 0 }}
            >
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>{' '}
            por{' '}
            <a
              href="https://www.orangedesign.cl"
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontWeight: 800, color: '#F97316' }}
            >
              Orange Design
            </a>
          </p>
        </div>
      </footer>

      {isCoverageModalOpen && (
        <Suspense fallback={null}>
          <CoverageVerifierModal
            isOpen={isCoverageModalOpen}
            onClose={() => setIsCoverageModalOpen(false)}
            onVerified={(res) => setVerifiedSector(res)}
          />
        </Suspense>
      )}
    </div>
  );
}
