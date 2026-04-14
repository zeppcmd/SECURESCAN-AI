import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Upload, 
  FileImage, 
  FileText, 
  Download, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle,
  Scan,
  Printer,
  Trash2,
  ChevronRight,
  ChevronLeft
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { detectIDCardCorners } from "./lib/gemini";
import { rectifyImage } from "./lib/imageProcessing";
import { exportToPDF, exportToWord, exportToImage } from "./lib/export";
import confetti from "canvas-confetti";

interface IDCardState {
  original: string | null;
  processed: string | null;
  isProcessing: boolean;
  error: string | null;
}

export default function App() {
  const [front, setFront] = useState<IDCardState>({ original: null, processed: null, isProcessing: false, error: null });
  const [back, setBack] = useState<IDCardState>({ original: null, processed: null, isProcessing: false, error: null });
  const [activeTab, setActiveTab] = useState("upload");
  const [zoom, setZoom] = useState(100);

  const handleFileUpload = async (side: 'front' | 'back', file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error("请上传图片文件");
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = e.target?.result as string;
      const setter = side === 'front' ? setFront : setBack;
      
      setter(prev => ({ ...prev, original: base64, processed: null, isProcessing: true, error: null }));
      
      try {
        toast.info(`正在进行 AI 智能识别与增强 (${side === 'front' ? '正面' : '反面'})...`);
        const corners = await detectIDCardCorners(base64, file.type);
        
        if (corners) {
          const processed = await rectifyImage(base64, corners);
          setter(prev => ({ ...prev, processed, isProcessing: false }));
          toast.success(`${side === 'front' ? '正面' : '反面'}识别并矫正成功`);
        } else {
          throw new Error("未能识别到身份证边界，请确保照片清晰且背景对比明显");
        }
      } catch (err) {
        console.error(err);
        setter(prev => ({ ...prev, isProcessing: false, error: (err as Error).message }));
        toast.error(`识别失败: ${(err as Error).message}`);
      }
    };
    reader.readAsDataURL(file);
  };

  const resetSide = (side: 'front' | 'back') => {
    const setter = side === 'front' ? setFront : setBack;
    setter({ original: null, processed: null, isProcessing: false, error: null });
  };

  const handleExport = async (type: 'pdf' | 'word' | 'image') => {
    if (!front.processed || !back.processed) {
      toast.error("请先上传并处理正反两面照片");
      return;
    }

    try {
      toast.loading("正在生成文件...");
      if (type === 'pdf') await exportToPDF(front.processed, back.processed);
      else if (type === 'word') await exportToWord(front.processed, back.processed);
      else if (type === 'image') await exportToImage(front.processed, back.processed);
      
      toast.dismiss();
      toast.success("文件生成成功！");
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (err) {
      toast.dismiss();
      toast.error("导出失败，请重试");
    }
  };

  const isReady = front.processed && back.processed;

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#E5E5E7] font-sans selection:bg-[#D4AF37]/30">
      <Toaster position="top-center" />
      
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-[#2C2C2E] bg-[#161618]/80 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37] text-black shadow-lg shadow-[#D4AF37]/20">
              <Scan size={24} />
            </div>
            <div>
              <h1 className="text-xl font-serif italic tracking-wider text-[#D4AF37]">SECURESCAN AI</h1>
              <p className="text-[10px] text-[#8E8E93] font-medium uppercase tracking-[2px]">ID Card Document Generator</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" className="hidden sm:flex text-[#8E8E93] hover:text-[#E5E5E7]">帮助</Button>
            <Button variant="outline" size="sm" className="hidden sm:flex border-[#2C2C2E] text-[#E5E5E7] hover:bg-[#2C2C2E]">关于</Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-5xl py-8 px-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          <div className="flex justify-center">
            <TabsList className="grid w-full max-w-md grid-cols-2 bg-[#161618] p-1 rounded-2xl border border-[#2C2C2E]">
              <TabsTrigger value="upload" className="rounded-xl data-[state=active]:bg-[#2C2C2E] data-[state=active]:text-[#D4AF37] data-[state=active]:shadow-sm transition-all">
                1. 上传与处理
              </TabsTrigger>
              <TabsTrigger value="preview" className="rounded-xl data-[state=active]:bg-[#2C2C2E] data-[state=active]:text-[#D4AF37] data-[state=active]:shadow-sm transition-all" disabled={!isReady}>
                2. 预览与导出
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="upload" className="space-y-8 outline-none">
            <div className="grid gap-8 md:grid-cols-2">
              {/* Front Side */}
              <UploadCard 
                title="身份证正面 (人像面)" 
                side="front"
                state={front}
                onUpload={(file) => handleFileUpload('front', file)}
                onReset={() => resetSide('front')}
              />

              {/* Back Side */}
              <UploadCard 
                title="身份证反面 (国徽面)" 
                side="back"
                state={back}
                onUpload={(file) => handleFileUpload('back', file)}
                onReset={() => resetSide('back')}
              />
            </div>

            <div className="flex justify-center pt-4">
              <Button 
                size="lg" 
                className="h-14 px-12 rounded-2xl bg-[#D4AF37] hover:bg-[#C49F27] text-black text-lg font-bold shadow-xl shadow-[#D4AF37]/10 transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100"
                disabled={!isReady}
                onClick={() => setActiveTab("preview")}
              >
                下一步：预览生成文件 <ChevronRight className="ml-2" />
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="preview" className="space-y-8 outline-none">
            <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
              {/* A4 Preview */}
              <Card className="border border-[#2C2C2E] shadow-2xl shadow-black/50 overflow-hidden bg-[#161618] rounded-3xl">
                <CardHeader className="bg-[#0A0A0B]/50 border-b border-[#2C2C2E]">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg text-[#E5E5E7]">A4 打印预览</CardTitle>
                      <CardDescription className="text-[#8E8E93]">正面在上，反面在下，标准 A4 布局</CardDescription>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 bg-[#0A0A0B] border border-[#2C2C2E] rounded-lg px-2 py-1">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-6 w-6 text-[#8E8E93] hover:text-[#D4AF37]"
                          onClick={() => setZoom(Math.max(50, zoom - 10))}
                        >
                          <ChevronLeft size={16} />
                        </Button>
                        <span className="text-[10px] font-mono text-[#D4AF37] w-10 text-center">{zoom}%</span>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-6 w-6 text-[#8E8E93] hover:text-[#D4AF37]"
                          onClick={() => setZoom(Math.min(200, zoom + 10))}
                        >
                          <ChevronRight size={16} />
                        </Button>
                      </div>
                      <div className="text-[10px] px-2 py-1 rounded bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/30 font-bold tracking-widest uppercase">
                        A4 Standard
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-12 flex justify-center bg-[#0A0A0B] overflow-auto max-h-[700px] custom-scrollbar">
                  <div 
                    className="relative bg-white shadow-[0_30px_60px_-12px_rgba(0,0,0,0.8)] w-full max-w-[440px] aspect-[1/1.414] p-[10%] flex flex-col items-center gap-[10%] transition-transform duration-200 origin-top"
                    style={{ transform: `scale(${zoom / 100})` }}
                  >
                    {front.processed && (
                      <motion.div className="relative w-full">
                        <motion.img 
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          src={front.processed} 
                          className="w-full h-auto shadow-md rounded-sm border border-gray-100"
                          alt="Front Preview"
                        />
                        <div className="absolute top-2 right-2 bg-black/70 text-white text-[8px] px-1.5 py-0.5 rounded backdrop-blur-sm border border-white/10">AI ENHANCED</div>
                      </motion.div>
                    )}
                    {back.processed && (
                      <motion.div className="relative w-full">
                        <motion.img 
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.1 }}
                          src={back.processed} 
                          className="w-full h-auto shadow-md rounded-sm border border-gray-100"
                          alt="Back Preview"
                        />
                        <div className="absolute top-2 right-2 bg-[#D4AF37] text-black text-[8px] px-1.5 py-0.5 rounded font-bold">AI ENHANCED</div>
                      </motion.div>
                    )}
                    <div className="mt-auto font-serif text-[10px] text-gray-300 tracking-[2px] opacity-50">
                      GENERATED BY SECURESCAN AI
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Export Options */}
              <div className="space-y-6">
                <Card className="border border-[#2C2C2E] shadow-xl bg-[#161618] rounded-3xl">
                  <CardHeader>
                    <CardTitle className="text-lg text-[#E5E5E7]">导出文件</CardTitle>
                    <CardDescription className="text-[#8E8E93]">选择您需要的文件格式</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button 
                      variant="outline" 
                      className="w-full h-14 justify-start gap-3 rounded-2xl border-[#2C2C2E] bg-[#0A0A0B] hover:border-[#D4AF37]/50 hover:bg-[#D4AF37]/5 transition-all group"
                      onClick={() => handleExport('image')}
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37]/10 text-[#D4AF37] group-hover:bg-[#D4AF37]/20">
                        <FileImage size={20} />
                      </div>
                      <div className="text-left">
                        <div className="font-semibold text-[#E5E5E7]">PNG 图片</div>
                        <div className="text-[10px] text-[#8E8E93] uppercase tracking-wider">High Quality</div>
                      </div>
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full h-14 justify-start gap-3 rounded-2xl border-[#2C2C2E] bg-[#0A0A0B] hover:border-[#D4AF37]/50 hover:bg-[#D4AF37]/5 transition-all group"
                      onClick={() => handleExport('pdf')}
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37]/10 text-[#D4AF37] group-hover:bg-[#D4AF37]/20">
                        <FileText size={20} />
                      </div>
                      <div className="text-left">
                        <div className="font-semibold text-[#E5E5E7]">PDF 文档</div>
                        <div className="text-[10px] text-[#8E8E93] uppercase tracking-wider">Print Ready</div>
                      </div>
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full h-14 justify-start gap-3 rounded-2xl border-[#2C2C2E] bg-[#0A0A0B] hover:border-[#D4AF37]/50 hover:bg-[#D4AF37]/5 transition-all group"
                      onClick={() => handleExport('word')}
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37]/10 text-[#D4AF37] group-hover:bg-[#D4AF37]/20">
                        <FileText size={20} />
                      </div>
                      <div className="text-left">
                        <div className="font-semibold text-[#E5E5E7]">Word 格式</div>
                        <div className="text-[10px] text-[#8E8E93] uppercase tracking-wider">Editable Doc</div>
                      </div>
                    </Button>
                  </CardContent>
                  <CardFooter>
                    <Button variant="ghost" className="w-full text-[#8E8E93] hover:text-[#E5E5E7] hover:bg-transparent" onClick={() => setActiveTab("upload")}>
                      <ChevronLeft className="mr-2 h-4 w-4" /> 返回修改
                    </Button>
                  </CardFooter>
                </Card>

                <div className="p-6 bg-[#D4AF37]/5 rounded-3xl border border-[#D4AF37]/20">
                  <h4 className="text-xs font-bold text-[#D4AF37] mb-2 flex items-center gap-2 uppercase tracking-widest">
                    <AlertCircle size={14} /> 安全提示 / Security
                  </h4>
                  <p className="text-[11px] text-[#8E8E93] leading-relaxed">
                    您的照片仅在本地浏览器处理，AI 识别过程通过加密通道传输，我们不会存储您的个人身份证信息。
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      <footer className="mt-auto border-t border-[#2C2C2E] py-8 bg-[#0A0A0B]">
        <div className="container mx-auto px-4 text-center text-[10px] text-[#8E8E93] uppercase tracking-[2px] font-serif">
          <p>© 2024 SECURESCAN AI | POWERED BY GEMINI</p>
        </div>
      </footer>
    </div>
  );
}

interface UploadCardProps {
  title: string;
  side: 'front' | 'back';
  state: IDCardState;
  onUpload: (file: File) => void;
  onReset: () => void;
}

function UploadCard({ title, side, state, onUpload, onReset }: UploadCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <Card className="group relative overflow-hidden border border-[#2C2C2E] shadow-xl bg-[#161618] rounded-3xl transition-all hover:border-[#D4AF37]/30 hover:shadow-black/40">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-bold text-[#E5E5E7]">{title}</CardTitle>
          {state.processed && <CheckCircle2 className="text-[#D4AF37]" size={18} />}
        </div>
      </CardHeader>
      <CardContent>
        <div 
          className={`relative aspect-[1.58/1] rounded-2xl border border-dashed transition-all flex flex-col items-center justify-center overflow-hidden
            ${state.original ? 'border-transparent bg-[#0A0A0B]' : 'border-[#2C2C2E] hover:border-[#D4AF37]/50 hover:bg-[#D4AF37]/5'}
            ${state.isProcessing ? 'cursor-wait' : 'cursor-pointer'}
          `}
          onClick={() => !state.isProcessing && fileInputRef.current?.click()}
        >
          <AnimatePresence mode="wait">
            {state.isProcessing ? (
              <motion.div 
                key="processing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center gap-4"
              >
                <RefreshCw className="h-10 w-10 text-[#D4AF37] animate-spin" />
                <div className="text-center">
                  <p className="text-xs font-bold text-[#D4AF37] tracking-widest uppercase">AI Enhancing...</p>
                  <p className="text-[10px] text-[#8E8E93] mt-1 uppercase tracking-wider">Removing noise & blur</p>
                </div>
              </motion.div>
            ) : state.processed ? (
              <motion.div 
                key="processed"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative w-full h-full"
              >
                <img src={state.processed} className="w-full h-full object-cover" alt="Processed" />
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 backdrop-blur-[2px]">
                  <Button variant="secondary" size="sm" className="rounded-full bg-[#D4AF37] text-black hover:bg-[#C49F27] font-bold">
                    <RefreshCw className="mr-2 h-4 w-4" /> 重新上传
                  </Button>
                </div>
              </motion.div>
            ) : state.original ? (
              <motion.div 
                key="original"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="relative w-full h-full"
              >
                <img src={state.original} className="w-full h-full object-cover opacity-30 grayscale" alt="Original" />
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                  <AlertCircle className="text-red-500" size={32} />
                  <p className="text-xs font-medium text-red-400 px-4 text-center">{state.error || "识别失败，请重试"}</p>
                  <Button variant="outline" size="sm" className="mt-2 border-[#2C2C2E] text-white">重试</Button>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="empty"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center gap-3 p-6 text-center"
              >
                <div className="h-16 w-16 rounded-2xl bg-[#0A0A0B] border border-[#2C2C2E] flex items-center justify-center text-[#8E8E93] group-hover:border-[#D4AF37]/50 group-hover:text-[#D4AF37] transition-all">
                  <Upload size={32} />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#E5E5E7] uppercase tracking-widest">点击或拖拽上传</p>
                  <p className="text-[10px] text-[#8E8E93] mt-1 uppercase tracking-wider">JPG, PNG Format</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept="image/*" 
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUpload(file);
            e.target.value = '';
          }}
        />
      </CardContent>
      {state.processed && (
        <CardFooter className="pt-0">
          <Button variant="ghost" size="sm" className="text-red-400 hover:text-red-300 hover:bg-transparent ml-auto" onClick={(e) => {
            e.stopPropagation();
            onReset();
          }}>
            <Trash2 size={14} className="mr-2" /> 移除
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
