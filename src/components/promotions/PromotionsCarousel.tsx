import { useState, useEffect, useCallback, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { ChevronLeft, ChevronRight, ExternalLink, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"

interface SheetPromo {
  id: string
  title: string
  imageUrl: string
  linkUrl: string
  subtitle: string
}

const FALLBACK_PROMOS: SheetPromo[] = [
  {
    id: "f1",
    title: "CARREGANDO OFERTAS...",
    subtitle: "As melhores promoções estão chegando",
    imageUrl:
      "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=600",
    linkUrl: "#",
  },
]

// Fisher-Yates Shuffle
function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array]

  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }

  return arr
}

export function PromotionsCarousel() {
  const navigate = useNavigate()

  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [promos, setPromos] = useState<SheetPromo[]>(FALLBACK_PROMOS)

  const touchStart = useRef<number | null>(null)
  const touchEnd = useRef<number | null>(null)

  const SHEET_ID = "1Ypgnsh_5YYSmUfXAn87FjW-WoUkKUzAlTDPh5PBhl7I"

  const SHEET_CSV_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv`

  const fetchSheetData = useCallback(async () => {
    try {
      const controller = new AbortController()

      const timeout = setTimeout(() => controller.abort(), 6000)

      const response = await fetch(SHEET_CSV_URL, {
        signal: controller.signal,
      })

      clearTimeout(timeout)

      const csvText = await response.text()

      const rows = csvText.split("\n").slice(1)

      const safe = (v?: string) => v?.replace(/"/g, "").trim() || ""

      const parsed = rows
        .map((row) => {
          const columns = row.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)

          return {
            id: safe(columns[0]) || crypto.randomUUID(),
            title: safe(columns[1]),
            imageUrl: safe(columns[2]),
            linkUrl: safe(columns[4]),
            subtitle: columns[3]
              ? `Apenas R$ ${safe(columns[3])}`
              : "Confira o preço",
          }
        })
        .filter((p) => p.title && p.imageUrl)

      if (parsed.length > 0) {
        setPromos(shuffleArray(parsed))
        setCurrentIndex(0)
      }
    } catch (error) {
      console.error("Erro ao carregar promoções:", error)
    }
  }, [SHEET_CSV_URL])

  useEffect(() => {
    fetchSheetData()
  }, [fetchSheetData])

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % promos.length)
  }, [promos.length])

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + promos.length) % promos.length)
  }, [promos.length])

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStart.current = e.targetTouches[0].clientX
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEnd.current = e.targetTouches[0].clientX
  }

  const handleTouchEnd = () => {
    if (touchStart.current === null || touchEnd.current === null) return

    const distance = touchStart.current - touchEnd.current

    if (distance > 50) nextSlide()

    if (distance < -50) prevSlide()

    touchStart.current = null
    touchEnd.current = null
  }

  const handleBannerClick = () => {
    const current = promos[currentIndex]

    if (current.id === "f1") return

    navigate("/promotions", {
      state: { highlightId: current.id },
    })
  }

  useEffect(() => {
    if (isPaused || promos.length <= 1) return

    const interval = setInterval(nextSlide, 5000)

    return () => clearInterval(interval)
  }, [isPaused, nextSlide, promos.length])

  const current = promos[currentIndex]

  return (
    <div
      className="relative group overflow-hidden rounded-2xl mb-2 shadow-lg border border-white/5 bg-muted/20 select-none touch-pan-y"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {promos.length > 1 && (
        <>
          <button
            onClick={(e) => {
              e.stopPropagation()
              prevSlide()
            }}
            className="absolute left-2 top-1/2 -translate-y-1/2 z-30 p-1.5 rounded-full bg-black/30 backdrop-blur-md text-white opacity-0 group-hover:opacity-100 transition-opacity hidden md:flex"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation()
              nextSlide()
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 z-30 p-1.5 rounded-full bg-black/30 backdrop-blur-md text-white opacity-0 group-hover:opacity-100 transition-opacity hidden md:flex"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      <div
        onClick={handleBannerClick}
        className="relative h-[130px] w-full overflow-hidden cursor-pointer"
      >
        <img
          src={current.imageUrl}
          alt={current.title}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
          onError={(e) => {
            ;(e.target as HTMLImageElement).src =
              "https://images.unsplash.com/photo-1555421689-491a97ff2040?w=600"
          }}
        />

        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/40 to-transparent" />

        <div className="absolute inset-0 p-4 flex flex-col justify-center">
          <div className="max-w-[80%] space-y-1">
            <span className="bg-primary text-primary-foreground text-[7px] font-black uppercase px-1.5 py-0.5 rounded flex items-center gap-1 w-fit">
              <Sparkles className="w-2 h-2" />
              Destaque
            </span>

            <h3 className="font-black text-white text-sm uppercase tracking-tight line-clamp-1">
              {current.title}
            </h3>

            <p className="text-[10px] text-white/70 font-bold uppercase line-clamp-1">
              {current.subtitle}
            </p>

            <div className="pt-1 flex items-center gap-1 text-primary text-[9px] font-black uppercase">
              Ver Oferta
              <ExternalLink className="w-3 h-3" />
            </div>
          </div>
        </div>
      </div>

      {promos.length > 1 && (
        <div className="absolute bottom-3 right-4 flex gap-1 z-20">
          {promos.map((_, idx) => (
            <div
              key={idx}
              className={cn(
                "h-1 rounded-full transition-all duration-300",
                idx === currentIndex
                  ? "bg-primary w-4"
                  : "bg-white/20 w-1.5"
              )}
            />
          ))}
        </div>
      )}
    </div>
  )
}