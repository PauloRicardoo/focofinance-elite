// FocoFinance - Aba de Promoções (Catálogo Completo)
// V6.0 - Lógica Aleatória (Shuffle) + Sincronia Google Sheets

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { ShoppingBag, ExternalLink, Search, Tag, RefreshCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface Product {
  id: string;
  name: string;
  image: string;
  price: string;
  link: string;
  category: string;
}

export function PromotionsPage() {
  const location = useLocation();
  const highlightId = (location.state as any)?.highlightId;

  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const SHEET_ID = "1Ypgnsh_5YYSmUfXAn87FjW-WoUkKUzAlTDPh5PBhl7I";
  const SHEET_CSV_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv`;

  // 🔥 FUNÇÃO PARA EMBARALHAR (Algoritmo Fisher-Yates)
  const shuffleArray = (array: any[]) => {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
  };

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(SHEET_CSV_URL);
      const csvText = await response.text();
      const rows = csvText.split('\n').slice(1);
      
      const parsed = rows.map(row => {
        const cols = row.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
        return {
          id: cols[0]?.replace(/"/g, '') || Math.random().toString(),
          name: cols[1]?.replace(/"/g, '') || '',
          image: cols[2]?.replace(/"/g, '') || '',
          price: cols[3]?.replace(/"/g, '') || '0,00',
          link: cols[4]?.replace(/"/g, '') || '#',
          category: cols[5]?.replace(/"/g, '') || 'Geral'
        };
      }).filter(p => p.name && p.image);

      // 🔥 APLICA O EMBARALHAMENTO LOGO APÓS CARREGAR
      setProducts(shuffleArray(parsed));
    } catch (error) {
      console.error("Erro ao carregar catálogo:", error);
    } finally {
      setLoading(false);
    }
  }, [SHEET_CSV_URL]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  // EFEITO DE SCROLL E DESTAQUE
  useEffect(() => {
    if (!loading && highlightId && products.length > 0) {
      setTimeout(() => {
        const element = document.getElementById(`promo-${highlightId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 500);
    }
  }, [loading, highlightId, products]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [products, searchTerm]);

  return (
    <div className="space-y-6 animate-fade-in pb-28 px-4 pt-4">
      <header className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-black text-foreground flex items-center gap-2 uppercase tracking-tighter">
            <ShoppingBag className="text-primary w-6 h-6" /> Foco Ofertas
          </h1>
          <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">
            Promoções Aleatórias • Atualizado
          </p>
        </div>
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={fetchProducts} 
          className={cn("rounded-full", loading && "animate-spin")}
        >
          <RefreshCcw className="w-4 h-4 text-muted-foreground" />
        </Button>
      </header>

      <div className="relative group">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
        <Input 
          placeholder="PESQUISAR PRODUTOS..." 
          className="pl-10 bg-muted/30 border-none h-12 text-xs font-bold uppercase rounded-2xl"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {loading ? (
          [1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-56 bg-muted/20 animate-pulse rounded-2xl border border-white/5" />)
        ) : (
          filteredProducts.map((product) => {
            const isHighlighted = product.id === highlightId;
            
            return (
              <div 
                key={product.id} 
                id={`promo-${product.id}`}
                className={cn(
                  "glass-card overflow-hidden flex flex-col border transition-all duration-500 group",
                  isHighlighted 
                    ? "border-primary ring-2 ring-primary/50 shadow-[0_0_30px_rgba(16,185,129,0.2)] scale-[1.02]" 
                    : "border-white/5"
                )}
              >
                <div className="relative aspect-square bg-white p-2 flex items-center justify-center overflow-hidden">
                  <img 
                    src={product.image} 
                    alt={product.name} 
                    className="max-h-full object-contain transition-transform duration-500 group-hover:scale-110" 
                  />
                  <div className="absolute top-2 left-2">
                    <span className="bg-primary/90 text-primary-foreground text-[7px] font-black uppercase px-1.5 py-0.5 rounded flex items-center gap-1">
                      <Tag className="w-2 h-2" /> {product.category}
                    </span>
                  </div>
                </div>
                <div className="p-3 flex flex-col flex-1 justify-between gap-2 bg-gradient-to-b from-transparent to-black/20">
                  <div>
                    <h3 className="text-[10px] font-black text-foreground uppercase line-clamp-2 leading-tight group-hover:text-primary transition-colors">
                      {product.name}
                    </h3>
                    <p className="text-sm font-black text-primary mt-1">R$ {product.price}</p>
                  </div>
                  <Button asChild className="w-full h-8 text-[9px] font-black uppercase rounded-xl gap-1.5 shadow-lg shadow-primary/10">
                    <a href={product.link} target="_blank" rel="noopener noreferrer">
                      VER LOJA <ExternalLink className="w-3 h-3" />
                    </a>
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {!loading && filteredProducts.length === 0 && (
        <div className="text-center py-20 bg-muted/10 rounded-3xl border border-dashed border-white/5">
          <ShoppingBag className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" />
          <p className="text-xs font-bold uppercase text-muted-foreground">Nenhum produto encontrado.</p>
        </div>
      )}
    </div>
  );
}