// src/features/settings/SettingsPage.tsx
// ============================================================================
// CONFIGURAÇÕES ELITE V33.0 — CROSS-PLATFORM EDITION (WEB & MOBILE)
// FOCO: GRID DE 2 COLUNAS NO PC E PAINEL DE CONTROLE EXPANDIDO
// ============================================================================

import { useState, useRef, useEffect } from 'react';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch'; 
import { AvatarUpload } from '@/components/AvatarUpload';
import { AvatarWithOverlay, OverlayIconType } from '@/components/AvatarWithOverlay';
import { ExportPDF } from '@/components/ExportPDF';
import { ExcelImportModal } from './components/ExcelImportModal';
import { THEMES, SOUND_PACKS } from '@/core/constants/themes';
import { ThemeId } from '@/core/types/finance';
import { resetOnboardingFromSettings } from '@/components/Onboarding';
import { playSound, playClick } from '@/lib/sounds';
import { MASTER_ACHIEVEMENTS } from '@/core/constants/achievements';
import { generateId } from '@/core/utils/helpers'; 
import { DonateModal } from './components/modals/DonateModal';
import {
  Settings, User, Palette, Volume2, Download, Upload, Trash2,
  Lock, Check, Info, Trophy, Sparkles, Camera, RotateCcw,
  ChevronDown, ChevronUp, Bell, Pencil, X, LayoutTemplate, DollarSign,
  Heart, Coffee, Gem, Cloud, LogOut, Loader2, Smartphone, MousePointer2,
  Target, ShieldAlert, EyeOff, Code
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { clearAllIndexedDB } from '@/lib/indexedDB';
import { useBackupService } from '@/hooks/useBackupService';
import { Link, useNavigate } from 'react-router-dom';
import { signInWithPopup, signOut, linkWithPopup } from 'firebase/auth'; 
import { auth, googleProvider } from '@/core/services/firebase';
import { motion, AnimatePresence } from 'framer-motion';

const DEVELOPER_PIX_KEY = "00020101021126580014br.gov.bcb.pix01367e4dd8c1-90db-4bf4-a3a1-467351d72d5d5204000053039865802BR5917PAULO R R DE LIMA6006RECIFE62070503***6304B626";

export default function SettingsPage() {
  const navigate = useNavigate();
  
  const { 
    user, settings, incomes, 
    updateUser, updateSettings, 
    setTheme, toggleTab, toggleFab, clearAllData,
    addIncome, updateIncome, checkAchievements
  } = useFinanceStore();

  const { activeGroupId, updateMyProfile } = useCoupleStore();
  const { exportData, importData, isProcessing } = useBackupService();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showDonateModal, setShowDonateModal] = useState(false);
  
  // No PC, manteremos as seções expandidas por padrão em alguns casos, mas a lógica de clique continua.
  const [activeSection, setActiveSection] = useState<string | null>(null);
  
  const isGoogleAccount = auth.currentUser?.providerData.some(p => p.providerId === 'google.com');

  const [profileData, setProfileData] = useState({ 
    name: user.name,  
    salaryDay: user.salaryDay.toString(),
    salary: user.salary?.toString() || '0' 
  });

  useEffect(() => {
    if (editingProfile) {
      setProfileData({
        name: user.name,
        salaryDay: user.salaryDay.toString(),
        salary: user.salary?.toString() || '0'
      });
    }
  }, [editingProfile, user]);

  const toggleSection = (key: string) => {
    const nextSection = activeSection === key ? null : key;
    setActiveSection(nextSection);
    if (nextSection && settings.soundEnabled) playClick();
  };

  const handleGoogleLogin = async () => {
    if (settings.soundEnabled) playClick();
    setIsLoggingIn(true);
    try {
      if (auth.currentUser) {
        const result = await linkWithPopup(auth.currentUser, googleProvider);
        updateUser({ 
          name: result.user.displayName || user.name,
          avatarImage: result.user.photoURL || undefined
        });
        if (settings.soundEnabled) playSound('success');
        toast.success(`Conta vinculada com sucesso! Seus dados estão seguros.`);
      } else {
        const result = await signInWithPopup(auth, googleProvider);
        updateUser({ 
          name: result.user.displayName || user.name,
          avatarImage: result.user.photoURL || undefined
        });
        if (settings.soundEnabled) playSound('success');
        toast.success(`Login realizado com sucesso!`);
      }
    } catch (error: any) {
      if (settings.soundEnabled) playSound('error' as any);
      if (error.code === 'auth/credential-already-in-use') {
         toast.error("Este e-mail do Google já está sendo usado em outra conta.");
      } else {
         toast.error("Erro ao vincular Google. Verifique a conexão.");
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (settings.soundEnabled) playClick();
    if(confirm("Deseja sair da conta Google?")) {
      await signOut(auth);
      window.location.reload();
    }
  };

  const handleSaveProfile = () => {
    const newSalary = parseFloat(profileData.salary) || 0;
    const newSalaryDay = parseInt(profileData.salaryDay) || 5;

    updateUser({ 
      name: profileData.name, 
      salaryDay: newSalaryDay,
      salary: newSalary 
    });

    if (newSalary > 0) {
        const currentMonth = new Date().getMonth();
        const existingThisMonth = incomes.find(i => i.category === 'salario' && new Date(i.date).getMonth() === currentMonth);
        
        if (!existingThisMonth) {
            addIncome({
                id: generateId(),
                name: 'SALÁRIO MENSAL',
                description: 'Atualizado via Ajustes',
                amount: newSalary,
                category: 'salario',
                date: new Date().toISOString(),
                person: 'user1'
            });
        }
    }

    if (activeGroupId) {
        updateMyProfile({ 
            name: profileData.name, 
            salary: newSalary,
            avatarIcon: user.avatarIcon
        });
    }

    setEditingProfile(false);
    toast.success('Perfil e Renda atualizados!');
    if (settings.soundEnabled) playSound('success');
    if (checkAchievements) checkAchievements();
  };

  const handleThemeChange = (themeId: ThemeId) => {
    const theme = THEMES.find((t) => t.id === themeId);
    const isUnlocked = !theme?.isPremium || user.themesUnlocked?.includes(themeId);
    if (!isUnlocked) {
      if (settings.soundEnabled) playSound('error' as any);
      const requiredAch = MASTER_ACHIEVEMENTS.find(a => a.unlocksTheme === themeId);
      toast.error(`Tema Bloqueado!`, { description: requiredAch ? `Conquista necessária: "${requiredAch.name}"` : 'Continue usando o app para desbloquear.' });
      return;
    }
    setTheme(themeId);
    if (settings.soundEnabled) playClick();
    toast.success(`Tema ${theme?.name} ativado!`);
  };

  const handleExportClick = async () => {
    if (settings.soundEnabled) playClick();
    const success = await exportData();
    if (success) toast.success('Backup gerado com sucesso!');
  };

  const handleImportClick = () => {
    if (settings.soundEnabled) playClick();
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const success = await importData(file);
      if (success) {
        if (settings.soundEnabled) playSound('success');
        toast.success('Dados importados! Reiniciando...');
        setTimeout(() => window.location.reload(), 1500);
      } else {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    }
  };

  const handleClearData = async () => {
    if (settings.soundEnabled) playSound('delete' as any);
    if (confirm('⚠️ PERIGO: Isso apagará TUDO localmente. Tem certeza?')) {
      await clearAllIndexedDB(); 
      clearAllData(); 
      localStorage.clear(); 
      window.location.reload();
    }
  };

  const handleToggleCoupleMode = (enabled: boolean) => {
    if (settings.soundEnabled) playClick();
    if (enabled) navigate('/couple');
    else navigate('/settings/couple'); 
  };

  const handleDonate = () => {
    setShowDonateModal(true);
    if (settings.soundEnabled) playClick();
  };

  const unlockedCount = user.achievementsUnlocked ? user.achievementsUnlocked.length : 0;
  const progressPercent = Math.min((unlockedCount / MASTER_ACHIEVEMENTS.length) * 100, 100);
  const userIcon = (user.avatarIcon || 'none') as OverlayIconType;

  return (
    // 🔥 MUDANÇA 1: max-w-lg alterado para max-w-md lg:max-w-5xl (Liberando o layout no PC)
    <div className="space-y-4 animate-fade-in pb-28 px-4 pt-8 lg:pt-10 max-w-md lg:max-w-5xl mx-auto font-sans">
      
      {/* CABEÇALHO */}
      <header className="flex justify-between items-start mb-8 lg:mb-10">
        <div>
          <h1 className="text-3xl lg:text-4xl font-black text-white flex items-center gap-3 uppercase tracking-tighter italic">
            <Settings className="w-8 h-8 lg:w-10 lg:h-10 text-primary" strokeWidth={2.5} /> 
            Ajustes
          </h1>
          <p className="text-xs lg:text-sm text-zinc-400 mt-2 font-bold uppercase tracking-widest">
            Personalize sua experiência
          </p>
        </div>
        <Button onClick={handleDonate} variant="ghost" size="icon" className="text-yellow-500 hover:bg-yellow-500/10 rounded-2xl h-12 w-12 lg:h-14 lg:w-14">
            <Heart className="w-6 h-6 lg:w-7 lg:h-7 fill-yellow-500/20" />
        </Button>
      </header>

      {/* 🔥 MUDANÇA 2: Divisão em GRID de 2 Colunas no PC (lg:grid-cols-2) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
        
        {/* ========================================================= */}
        {/* COLUNA ESQUERDA: Pessoal, Casal, Temas e Conquistas */}
        {/* ========================================================= */}
        <div className="space-y-4 lg:space-y-6">
          
          {/* 1. IDENTIDADE & SALÁRIO */}
          <section className={cn("glass-card overflow-hidden transition-all rounded-[24px]", activeSection === 'profile' ? "border-primary/40 bg-primary/5 shadow-glow-soft" : "border-white/5 bg-zinc-900/40")}>
            <button onClick={() => toggleSection('profile')} className="w-full p-4 flex items-center justify-between transition-colors hover:bg-white/5">
              <div className="flex items-center gap-4">
                <div className={cn("p-2.5 rounded-2xl transition-all", activeSection === 'profile' ? "bg-primary text-black" : "bg-white/5 text-zinc-400")}><User size={20} /></div>
                <h2 className="font-semibold text-[15px] text-white">Identidade</h2>
              </div>
              {activeSection === 'profile' ? <ChevronUp className="w-5 h-5 text-primary" /> : <ChevronDown className="w-5 h-5 text-zinc-500" />}
            </button>
            <AnimatePresence>
              {activeSection === 'profile' && (
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="p-4 pt-0 overflow-hidden">
                  <div className="h-px bg-white/10 w-full mb-4" />
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Dados Pessoais</span>
                    <Button variant="ghost" size="sm" className={cn("h-8 rounded-xl font-medium text-xs", editingProfile ? "bg-red-500/10 text-red-500" : "bg-primary/10 text-primary")} onClick={() => { if(settings.soundEnabled) playClick(); setEditingProfile(!editingProfile); }}>
                      {editingProfile ? <><X size={14} className="mr-1"/> Cancelar</> : <><Pencil size={12} className="mr-1"/> Editar</>}
                    </Button>
                  </div>
                  {editingProfile ? (
                    <div className="space-y-4 animate-in fade-in duration-300">
                      <div className="space-y-2">
                        <label className="text-xs font-medium text-zinc-400 ml-1">Nome Completo</label>
                        <Input value={profileData.name} onChange={(e) => setProfileData({ ...profileData, name: e.target.value })} className="h-14 font-medium bg-zinc-950/50 border-white/10 rounded-2xl" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-medium text-zinc-400 ml-1">Dia Salário</label>
                          <Input type="number" value={profileData.salaryDay} onChange={(e) => setProfileData({ ...profileData, salaryDay: e.target.value })} className="h-14 font-medium bg-zinc-950/50 border-white/10 rounded-2xl" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-medium text-zinc-400 ml-1">Renda Base</label>
                          <div className="relative">
                            <DollarSign className="absolute left-3 top-4 w-4 h-4 text-emerald-500" />
                            <Input type="number" value={profileData.salary} onChange={(e) => setProfileData({ ...profileData, salary: e.target.value })} className="pl-9 h-14 font-semibold text-emerald-500 bg-zinc-950/50 border-white/10 rounded-2xl" />
                          </div>
                        </div>
                      </div>
                      <Button onClick={handleSaveProfile} className="w-full h-14 text-sm font-bold mt-2 bg-primary text-black rounded-2xl shadow-lg shadow-primary/20 active:scale-95 transition-all">Salvar Alterações</Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-4 bg-zinc-950/40 p-4 rounded-3xl border border-white/5">
                      <button onClick={() => { if(settings.soundEnabled) playClick(); setShowAvatarModal(true); }} className="relative group shrink-0 active:scale-95 transition-transform">
                        <AvatarWithOverlay size="lg" overlayIcon={userIcon} />
                        <div className="absolute inset-0 rounded-full bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"><Camera className="w-5 h-5 text-white" /></div>
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-lg text-white truncate">{user.name}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-2">
                          <div className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 font-medium text-xs text-zinc-300">Dia {user.salaryDay}</div>
                          <div className="px-3 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 font-semibold text-xs text-emerald-500">R$ {user.salary?.toLocaleString('pt-BR')}</div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 hidden sm:block">
                        <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary/10 border border-primary/20">
                          <Sparkles className="w-4 h-4 text-primary" />
                          <span className="font-bold text-xs text-primary">LV {user.level}</span>
                        </div>
                        <p className="text-xs text-zinc-500 mt-2 font-medium">{user.xp} XP</p>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* 2. MODO CASAL */}
          <section className="glass-card overflow-hidden rounded-[24px] bg-zinc-900/40 border border-pink-500/30 shadow-[0_0_20px_-5px_rgba(236,72,153,0.15)]">
            <div className="w-full p-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-2.5 bg-pink-500/10 rounded-2xl"><Heart className="w-5 h-5 text-pink-500 fill-pink-500/20" /></div>
                <div>
                  <h2 className="font-semibold text-[15px] text-white">Sincronia Casal</h2>
                  <p className="text-xs text-zinc-500 font-medium mt-0.5">{activeGroupId ? "Conectado" : "Off-line"}</p>
                </div>
              </div>
              <Switch checked={!!activeGroupId} onCheckedChange={handleToggleCoupleMode} className="data-[state=checked]:bg-pink-500" />
            </div>
          </section>

          {/* 3. TEMAS */}
          <section className={cn("glass-card overflow-hidden transition-all rounded-[24px]", activeSection === 'themes' ? "border-primary/40 bg-primary/5" : "border-white/5 bg-zinc-900/40")}>
            <button onClick={() => toggleSection('themes')} className="w-full p-4 flex items-center justify-between transition-colors hover:bg-white/5">
              <div className="flex items-center gap-4">
                <div className={cn("p-2.5 rounded-2xl transition-all", activeSection === 'themes' ? "bg-primary text-black" : "bg-white/5 text-zinc-400")}><Palette size={20} /></div>
                <h2 className="font-semibold text-[15px] text-white">Estilos Premium</h2>
              </div>
              {activeSection === 'themes' ? <ChevronUp className="w-5 h-5 text-primary" /> : <ChevronDown className="w-5 h-5 text-zinc-500" />}
            </button>
            <AnimatePresence>
              {activeSection === 'themes' && (
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="p-4 pt-0 overflow-hidden grid grid-cols-3 gap-4">
                  <div className="col-span-3 h-px bg-white/10 w-full mb-1" />
                  {THEMES.map(t => (
                    <button 
                      key={t.id} 
                      onClick={() => handleThemeChange(t.id)} 
                      className={cn('p-2 rounded-[24px] border-2 transition-all active:scale-95 relative bg-zinc-950/40', settings.theme === t.id ? 'border-primary shadow-glow-soft' : 'border-transparent hover:bg-white/5')}
                    >
                      <div className="aspect-square rounded-2xl mb-2 bg-cover bg-center border border-white/10" style={{ backgroundColor: t.preview, backgroundImage: t.bgImage ? `url('${t.bgImage}')` : undefined }} />
                      <p className={cn("text-xs font-semibold text-center truncate px-1", settings.theme === t.id ? "text-white" : "text-zinc-500")}>{t.name}</p>
                      {t.isPremium && !user.themesUnlocked?.includes(t.id) && <div className="absolute top-3 right-3 bg-black/80 rounded-full p-1.5 border border-white/10"><Lock size={12} className="text-zinc-400"/></div>}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* 4. CONQUISTAS */}
          <section className={cn("glass-card overflow-hidden transition-all rounded-[24px]", activeSection === 'achievements' ? "border-yellow-500/40 bg-yellow-500/5" : "border-white/5 bg-zinc-900/40")}>
            <button onClick={() => toggleSection('achievements')} className="w-full p-4 flex items-center justify-between transition-colors hover:bg-white/5">
              <div className="flex items-center gap-4">
                <div className={cn("p-2.5 rounded-2xl transition-all", activeSection === 'achievements' ? "bg-yellow-500 text-black" : "bg-white/5 text-zinc-400")}><Trophy size={20} /></div>
                <h2 className="font-semibold text-[15px] text-white">Troféus & Jornada</h2>
              </div>
              {activeSection === 'achievements' ? <ChevronUp className="w-5 h-5 text-yellow-500" /> : <ChevronDown className="w-5 h-5 text-zinc-500" />}
            </button>
            <AnimatePresence>
              {activeSection === 'achievements' && (
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="p-4 pt-0 overflow-hidden space-y-4">
                  <div className="h-px bg-white/10 w-full mb-2" />
                  <div className="flex justify-between text-xs font-semibold uppercase tracking-wider">
                    <span className="text-zinc-500">Progresso Global</span>
                    <span className="text-yellow-500">{unlockedCount} / {MASTER_ACHIEVEMENTS?.length || 10}</span>
                  </div>
                  <div className="h-3 bg-zinc-950 rounded-full overflow-hidden border border-white/5 p-0.5">
                    <div className="h-full bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full transition-all duration-1000" style={{ width: `${progressPercent}%` }} />
                  </div>
                  <div className="grid grid-cols-4 gap-3 pt-3">
                    {MASTER_ACHIEVEMENTS.slice(0, 8).map(ach => {
                      const isUnlocked = user.achievementsUnlocked?.includes(ach.id);
                      return (
                        <div key={ach.id} className={cn("aspect-square rounded-[20px] flex items-center justify-center border transition-all", isUnlocked ? "bg-yellow-500/10 border-yellow-500/40 shadow-glow-soft" : "bg-zinc-950/50 border-white/5 opacity-40")}>
                          <span className="text-2xl">{ach.icon}</span>
                        </div>
                      );
                    })}
                  </div>
                  <Link to="/achievements" onClick={() => { if(settings.soundEnabled) playClick(); }} className="block text-center text-xs font-bold text-yellow-500 underline mt-4 hover:text-yellow-400 transition-colors">Abrir Galeria Completa</Link>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

        </div>

        {/* ========================================================= */}
        {/* COLUNA DIREITA: Interface, Notificações, Nuvem, Backup */}
        {/* ========================================================= */}
        <div className="space-y-4 lg:space-y-6">

          {/* 5. NUVEM DO GOOGLE */}
          <section className={cn("glass-card overflow-hidden transition-all rounded-[24px]", activeSection === 'cloud' ? "border-blue-500/40 bg-blue-500/5 shadow-glow-soft" : "border-white/5 bg-zinc-900/40")}>
            <button onClick={() => toggleSection('cloud')} className="w-full p-4 flex items-center justify-between hover:bg-white/5 transition-colors">
              <div className="flex items-center gap-4">
                <div className={cn("p-2.5 rounded-2xl transition-all", activeSection === 'cloud' ? "bg-blue-500 text-black" : "bg-white/5 text-zinc-400")}><Cloud size={20} /></div>
                <h2 className="font-semibold text-[15px] text-white">Nuvem Google</h2>
              </div>
              {activeSection === 'cloud' ? <ChevronUp className="w-5 h-5 text-blue-500" /> : <ChevronDown className="w-5 h-5 text-zinc-500" />}
            </button>
            <AnimatePresence>
              {activeSection === 'cloud' && (
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="p-5 pt-0 overflow-hidden text-center space-y-4">
                  <div className="h-px bg-white/10 w-full mb-4" />
                    {!isGoogleAccount ? (
                      <div className="flex flex-col items-center gap-4">
                        <div className="w-16 h-16 bg-white rounded-[24px] flex items-center justify-center shadow-lg border-4 border-white active:scale-95 transition-transform"><img src="https://www.google.com/favicon.ico" className="w-8 h-8" /></div>
                        <div>
                          <h2 className="font-bold text-sm text-white">Proteção Ativa</h2>
                          <p className="text-xs text-zinc-400 font-medium leading-relaxed max-w-[240px] mx-auto mt-2">Sincronize seus dados com o Google para abrir em outros celulares sem perder nada.</p>
                        </div>
                        <Button onClick={handleGoogleLogin} disabled={isLoggingIn} className="w-full h-14 bg-white text-black font-bold text-sm rounded-[20px] active:scale-95 transition-all mt-2">
                           {isLoggingIn ? <Loader2 className="animate-spin" /> : "Vincular com Google"}
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-left bg-zinc-950/50 p-4 rounded-3xl border border-white/10">
                         <div className="flex items-center gap-4 overflow-hidden">
                            <img src={auth.currentUser?.photoURL || ''} className="w-12 h-12 rounded-2xl border border-white/10" alt="Avatar" />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-blue-400 uppercase tracking-wider">Sincronizado</p>
                              <p className="text-sm font-medium text-white truncate mt-1">{auth.currentUser?.email}</p>
                            </div>
                         </div>
                         <Button variant="ghost" onClick={handleLogout} className="text-zinc-500 hover:text-red-500 hover:bg-red-500/10 p-3 rounded-xl transition-all"><LogOut size={20} /></Button>
                      </div>
                    )}
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* 6. NOTIFICAÇÕES */}
          <section className={cn("glass-card overflow-hidden transition-all rounded-[24px]", activeSection === 'notifications' ? "border-primary/40 bg-primary/5" : "border-white/5 bg-zinc-900/40")}>
            <button onClick={() => toggleSection('notifications')} className="w-full p-4 flex items-center justify-between transition-colors hover:bg-white/5">
              <div className="flex items-center gap-4">
                <div className={cn("p-2.5 rounded-2xl transition-all", activeSection === 'notifications' ? "bg-primary text-black" : "bg-white/5 text-zinc-400")}><Bell size={20} /></div>
                <h2 className="font-semibold text-[15px] text-white">Alertas & Privacidade</h2>
              </div>
              {activeSection === 'notifications' ? <ChevronUp className="w-5 h-5 text-primary" /> : <ChevronDown className="w-5 h-5 text-zinc-500" />}
            </button>
            <AnimatePresence>
              {activeSection === 'notifications' && (
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="p-4 pt-0 overflow-hidden space-y-5">
                  <div className="h-px bg-white/10 w-full mb-2" />
                  <div className="flex gap-2 bg-zinc-950/50 p-1.5 rounded-2xl border border-white/5">
                    {(['low', 'normal', 'high'] as const).map((level) => (
                      <button 
                        key={level} 
                        onClick={() => { if(settings.soundEnabled) playClick(); updateSettings({ notificationLevel: level }); }} 
                        className={cn("flex-1 py-3 text-xs font-bold rounded-xl transition-all", settings.notificationLevel === level ? "bg-primary text-black shadow-lg" : "text-zinc-500 hover:text-white")}
                      >
                        {level === 'low' ? 'Mínimo' : level === 'normal' ? 'Padrão' : 'Frequente'}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-4 bg-zinc-950/40 rounded-2xl border border-white/5 hover:bg-white/5 transition-all">
                      <div className="flex items-center gap-3"><EyeOff size={18} className="text-zinc-500"/><span className="text-sm font-medium text-zinc-300">Modo Privacidade</span></div>
                      <Switch checked={settings.privacyMode} onCheckedChange={(c) => { if(settings.soundEnabled) playClick(); updateSettings({ privacyMode: c }); }} />
                    </div>
                    <div className="flex items-center justify-between p-4 bg-zinc-950/40 rounded-2xl border border-white/5 hover:bg-white/5 transition-all">
                      <div className="flex items-center gap-3"><Target size={18} className="text-zinc-500"/><span className="text-sm font-medium text-zinc-300">Alertas de Metas</span></div>
                      <Switch checked={settings.notifyGoals} onCheckedChange={(c) => { if(settings.soundEnabled) playClick(); updateSettings({ notifyGoals: c }); }} />
                    </div>
                    <div className="flex items-center justify-between p-4 bg-zinc-950/40 rounded-2xl border border-white/5 hover:bg-white/5 transition-all">
                      <div className="flex items-center gap-3"><ShieldAlert size={18} className="text-zinc-500"/><span className="text-sm font-medium text-zinc-300">Foco Crítico (Dívidas)</span></div>
                      <Switch checked={settings.debtNotifyMode === 'critical'} onCheckedChange={(c) => { if(settings.soundEnabled) playClick(); updateSettings({ debtNotifyMode: c ? 'critical' : 'all' }); }} />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* 7. PERSONALIZAR INTERFACE */}
          <section className={cn("glass-card overflow-hidden transition-all rounded-[24px]", activeSection === 'interface' ? "border-primary/40 bg-primary/5" : "border-white/5 bg-zinc-900/40")}>
            <button onClick={() => toggleSection('interface')} className="w-full p-4 flex items-center justify-between transition-colors hover:bg-white/5">
              <div className="flex items-center gap-4">
                <div className={cn("p-2.5 rounded-2xl transition-all", activeSection === 'interface' ? "bg-primary text-black" : "bg-white/5 text-zinc-400")}><LayoutTemplate size={20} /></div>
                <h2 className="font-semibold text-[15px] text-white">Interface e Abas</h2>
              </div>
              {activeSection === 'interface' ? <ChevronUp className="w-5 h-5 text-primary" /> : <ChevronDown className="w-5 h-5 text-zinc-500" />}
            </button>
            <AnimatePresence>
              {activeSection === 'interface' && (
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="p-4 pt-0 overflow-hidden">
                  <div className="h-px bg-white/10 w-full mb-4" />
                  <div className="space-y-4">
                    
                    <div>
                      <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-3">Recursos Globais</span>
                      <div className="flex items-center justify-between p-4 bg-zinc-950/40 border border-white/5 rounded-2xl hover:bg-white/5 transition-all">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-primary/10 rounded-xl text-primary"><Smartphone size={18} /></div>
                          <div>
                            <p className="font-medium text-sm text-white">Botão Flutuante (FAB)</p>
                            <p className="text-xs text-zinc-500 mt-0.5">Acesso rápido global</p>
                          </div>
                        </div>
                        <Switch checked={settings.showFab} onCheckedChange={() => { if(settings.soundEnabled) playClick(); toggleFab(); }} className="data-[state=checked]:bg-primary" />
                      </div>
                    </div>

                    <div>
                      <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-3">Gestão do Rodapé</span>
                      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                        {[
                          { id: 'debts', label: '💳 Dívidas e Contas' }, 
                          { id: 'income', label: '💰 Gestão de Rendas' },
                          { id: 'savings', label: '🐷 Cofrinhos de Meta' }, 
                          { id: 'calendar', label: '📅 Agenda 360º' },
                          { id: 'couple', label: '💕 Central do Casal' }, 
                          { id: 'notes', label: '🧠 Cérebro Digital' },
                          { id: 'tasks', label: '🎯 Mural Missões' },
                          { id: 'settings', label: '⚙️ Ajustes Sistema' },
                        ].map(tab => (
                          <div key={tab.id} className="flex items-center justify-between p-4 bg-zinc-950/40 rounded-2xl border border-white/5 hover:bg-white/5 transition-all">
                            <span className="text-sm font-medium text-zinc-300">{tab.label}</span>
                            <Switch checked={settings.visibleTabs?.includes(tab.id)} onCheckedChange={() => { if(settings.soundEnabled) playClick(); toggleTab(tab.id); }} disabled={tab.id === 'couple' && !activeGroupId} />
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* 8. SONS */}
          <section className={cn("glass-card overflow-hidden transition-all rounded-[24px]", activeSection === 'sounds' ? "border-primary/40 bg-primary/5" : "border-white/5 bg-zinc-900/40")}>
            <div onClick={() => toggleSection('sounds')} className="w-full p-4 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors">
              <div className="flex items-center gap-4">
                <div className={cn("p-2.5 rounded-2xl transition-all", activeSection === 'sounds' ? "bg-primary text-black" : "bg-white/5 text-zinc-400")}><Volume2 size={20} /></div>
                <h2 className="font-semibold text-[15px] text-white">Motor Sonoro</h2>
              </div>
              <div className="flex items-center gap-4">
                  <div onClick={(e) => e.stopPropagation()}>
                    <Switch checked={settings.soundEnabled} onCheckedChange={(c) => { updateSettings({ soundEnabled: c }); if(c) playClick(); }} />
                  </div>
                  {activeSection === 'sounds' ? <ChevronUp className="w-5 h-5 text-primary" /> : <ChevronDown className="w-5 h-5 text-zinc-500" />}
              </div>
            </div>
            <AnimatePresence>
              {activeSection === 'sounds' && (
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="p-4 pt-0 overflow-hidden grid grid-cols-1 gap-3">
                  <div className="h-px bg-white/10 w-full mb-2" />
                  {SOUND_PACKS.map((pack) => {
                    const isUnlocked = !pack.isPremium || user.soundsUnlocked?.includes(pack.id);
                    const isActive = settings.soundPack === pack.id;
                    return (
                      <button 
                        key={pack.id} 
                        onClick={() => { 
                          if (!isUnlocked) { if(settings.soundEnabled) playSound('error' as any); return; }
                          updateSettings({ soundPack: pack.id }); 
                          if (settings.soundEnabled) playClick(); 
                        }} 
                        className={cn('p-4 rounded-2xl border-2 text-left transition-all', isActive ? 'border-primary bg-primary/10' : 'border-white/5 bg-zinc-950/40 hover:bg-white/5')}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <p className={cn("font-bold text-sm", isActive ? "text-primary" : "text-white")}>
                            {pack.name} {!isUnlocked && <Lock size={14} className="inline ml-1 text-zinc-600" />}
                          </p>
                          {isActive && <Check className="w-5 h-5 text-primary" />}
                        </div>
                        <p className="text-xs text-zinc-500 font-medium">{pack.description}</p>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* 9. DADOS E BACKUP */}
          <section className={cn("glass-card overflow-hidden transition-all rounded-[24px]", activeSection === 'data' ? "border-orange-500/40 bg-orange-500/5" : "border-white/5 bg-zinc-900/40")}>
            <button onClick={() => toggleSection('data')} className="w-full p-4 flex items-center justify-between transition-colors hover:bg-white/5">
              <div className="flex items-center gap-4">
                <div className={cn("p-2.5 rounded-2xl transition-all", activeSection === 'data' ? "bg-orange-500 text-black" : "bg-white/5 text-zinc-400")}><Download size={20} /></div>
                <h2 className="font-semibold text-[15px] text-white">Backup & Sistema</h2>
              </div>
              {activeSection === 'data' ? <ChevronUp className="w-5 h-5 text-orange-500" /> : <ChevronDown className="w-5 h-5 text-zinc-500" />}
            </button>
            <AnimatePresence>
              {activeSection === 'data' && (
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="p-4 pt-0 overflow-hidden space-y-4">
                  <div className="h-px bg-white/10 w-full mb-2" />
                  <ExportPDF />
                  <div className="grid grid-cols-2 gap-4">
                    <Button variant="outline" className="h-14 rounded-2xl text-xs font-bold bg-zinc-950/50 border-white/10 hover:bg-white/10 transition-all" onClick={handleExportClick} disabled={isProcessing}>
                      <Upload className="w-4 h-4 mr-2 text-primary" /> Exportar
                    </Button>
                    <Button variant="outline" className="h-14 rounded-2xl text-xs font-bold bg-zinc-950/50 border-white/10 hover:bg-white/10 transition-all" onClick={handleImportClick} disabled={isProcessing}>
                      <Download className="w-4 h-4 mr-2 text-primary" /> Importar
                    </Button>
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".json" className="hidden" />
                  </div>
                  <ExcelImportModal />
                  <div className="h-px bg-white/10 w-full my-4" />
                  <Button variant="destructive" className="w-full h-14 rounded-2xl text-xs font-bold bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all border border-red-500/20" onClick={handleClearData}>
                    <Trash2 className="w-4 h-4 mr-2" /> Apagar Todos os Dados
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

        </div>
      </div>

      {/* ========================================================= */}
      {/* SEÇÃO INFERIOR: APOIO & RODAPÉ */}
      {/* ========================================================= */}
      <div className="mt-8 lg:mt-12 space-y-6">
        
        {/* APOIO AO DESENVOLVEDOR */}
        <section className="rounded-[32px] border border-yellow-500/30 bg-gradient-to-br from-yellow-500/10 via-transparent to-transparent p-6 shadow-2xl relative overflow-hidden group max-w-2xl mx-auto">
            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:scale-125 transition-transform duration-1000 pointer-events-none"><Gem size={140} /></div>
            <div className="flex items-start gap-5 relative z-10">
              <div className="p-4 rounded-2xl bg-yellow-500 text-black shadow-xl animate-pulse shadow-yellow-500/30"><Gem size={28} /></div>
              <div className="flex-1">
                 <h3 className="text-[15px] font-bold text-yellow-500">Apoiar Projeto</h3>
                 <p className="text-xs font-medium text-zinc-400 mt-2 leading-relaxed">Sua doação ajuda a financiar os servidores e garante novas atualizações do app.</p>
              </div>
            </div>
            <Button onClick={handleDonate} className="w-full mt-6 h-14 bg-yellow-500 text-black font-bold text-sm hover:bg-yellow-400 active:scale-95 transition-all shadow-lg shadow-yellow-500/20 border-b-4 border-yellow-700 rounded-2xl">
              <Coffee className="w-5 h-5 mr-3" /> Fazer uma Doação
            </Button>
        </section>

        {/* RODAPÉ 2 COLUNAS */}
        <footer className="grid grid-cols-2 gap-4 pb-8 max-w-2xl mx-auto">
          {/* Lado Esquerdo: Tutorial */}
          <div 
            onClick={() => { if(settings.soundEnabled) playClick(); resetOnboardingFromSettings(); }}
            className="glass-card p-4 rounded-[28px] flex flex-col items-center justify-center text-center gap-2 border border-white/5 bg-zinc-900/40 hover:bg-white/10 transition-all cursor-pointer active:scale-95 group"
          >
            <div className="p-3 bg-zinc-950 rounded-2xl text-zinc-400 group-hover:text-primary transition-colors">
              <RotateCcw size={22} />
            </div>
            <div>
              <p className="text-sm font-bold text-white tracking-wide">Tutorial</p>
              <p className="text-xs text-zinc-500 mt-1 font-medium">Rever uso do app</p>
            </div>
          </div>

          {/* Lado Direito: Assinatura DEV BLACK */}
          <div className="glass-card p-4 rounded-[28px] flex flex-col items-center justify-center text-center gap-2 border border-primary/30 bg-primary/5 transition-all">
            <div className="p-3 bg-primary/20 rounded-2xl text-primary">
              <Code size={22} />
            </div>
            <div>
              <p className="text-sm font-black text-white tracking-widest uppercase">Dev Black</p>
              <p className="text-[10px] font-bold text-primary mt-1 uppercase tracking-widest opacity-80">Desenvolvedor</p>
            </div>
          </div>
        </footer>

      </div>

      {/* MODAIS GLOBAIS */}
      <Modal isOpen={showAvatarModal} onClose={() => setShowAvatarModal(false)} title="CENTRAL DE AVATAR"><AvatarUpload onClose={() => setShowAvatarModal(false)} /></Modal>
      <DonateModal isOpen={showDonateModal} onClose={() => setShowDonateModal(false)} pixKey={DEVELOPER_PIX_KEY} />
    </div>
  );
}