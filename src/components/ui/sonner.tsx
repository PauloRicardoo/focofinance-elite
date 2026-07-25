import { useTheme } from "next-themes";
import { Toaster as Sonner, toast } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      // Mantendo o tempo rápido que você gostou (2.5s)
      duration={2500} 
      toastOptions={{
        classNames: {
          toast:
            // 🔥 CORREÇÃO DE COR E LEITURA:
            // 1. Light Mode: Fundo branco, texto preto.
            // 2. Dark Mode: Fundo 'bg-zinc-900' (Cinza Chumbo) e texto 'text-white' (Branco Puro).
            // 3. Adicionei 'border-zinc-800' para destacar a borda no escuro.
            "group toast group-[.toaster]:bg-white dark:group-[.toaster]:bg-zinc-900 group-[.toaster]:text-black dark:group-[.toaster]:text-white group-[.toaster]:border-border dark:group-[.toaster]:border-zinc-800 group-[.toaster]:shadow-2xl !opacity-100 border-2",
          
          description: 
            "group-[.toast]:text-muted-foreground dark:group-[.toast]:text-zinc-400", // Descrição cinza claro para não brigar com o título
          
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };