import React, { useState, useRef } from 'react';
import { 
  Download, 
  Image as ImageIcon, 
  Mic, 
  FileText, 
  Link as LinkIcon, 
  Loader2, 
  Sparkles, 
  CheckCircle2,
  AlertCircle,
  Copy,
  Trash2,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Modality } from "@google/genai";
import { cn } from './lib/utils';

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

type Tab = 'image' | 'audio' | 'text' | 'url';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('image');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Image State
  const [imagePrompt, setImagePrompt] = useState('');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);

  // Audio State
  const [audioText, setAudioText] = useState('');
  const [generatedAudio, setGeneratedAudio] = useState<string | null>(null);
  const [voice, setVoice] = useState<'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr'>('Kore');

  // Text State
  const [textContent, setTextContent] = useState('');
  const [fileName, setFileName] = useState('document');
  const [fileExtension, setFileExtension] = useState<'txt' | 'md' | 'json'>('txt');

  // URL State
  const [urlInput, setUrlInput] = useState('');
  const [urlPreview, setUrlPreview] = useState<string | null>(null);

  const showSuccess = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 3000);
  };

  const generateImage = async () => {
    if (!imagePrompt.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: [{ parts: [{ text: imagePrompt }] }],
      });

      let imageUrl = null;
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }

      if (imageUrl) {
        setGeneratedImage(imageUrl);
        showSuccess('Image generated successfully!');
      } else {
        throw new Error('No image was generated. Try a different prompt.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to generate image');
    } finally {
      setLoading(false);
    }
  };

  const generateAudio = async () => {
    if (!audioText.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: audioText }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voice },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        setGeneratedAudio(`data:audio/mpeg;base64,${base64Audio}`);
        showSuccess('Audio generated successfully!');
      } else {
        throw new Error('Failed to generate audio');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to generate audio');
    } finally {
      setLoading(false);
    }
  };

  const downloadBlob = (data: string, name: string, type: string) => {
    const link = document.createElement('a');
    link.href = data;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showSuccess(`${name} downloaded!`);
  };

  const downloadTextFile = () => {
    if (!textContent.trim()) return;
    const blob = new Blob([textContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    downloadBlob(url, `${fileName}.${fileExtension}`, 'text/plain');
    URL.revokeObjectURL(url);
  };

  const previewUrlImage = () => {
    if (!urlInput.trim()) return;
    setUrlPreview(urlInput);
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-[#1a1a1a] font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-black/5 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Download className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">AssetDownloader</h1>
              <p className="text-xs text-black/40 font-medium uppercase tracking-widest">Pro Edition</p>
            </div>
          </div>
          
          <nav className="hidden md:flex items-center gap-1 bg-black/5 p-1 rounded-xl">
            {(['image', 'audio', 'text', 'url'] as Tab[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 capitalize",
                  activeTab === tab 
                    ? "bg-white text-emerald-600 shadow-sm" 
                    : "text-black/50 hover:text-black/80"
                )}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        {/* Mobile Nav */}
        <div className="md:hidden flex overflow-x-auto gap-2 pb-6 no-scrollbar">
          {(['image', 'audio', 'text', 'url'] as Tab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "whitespace-nowrap px-6 py-3 rounded-2xl text-sm font-semibold transition-all shadow-sm",
                activeTab === tab 
                  ? "bg-emerald-500 text-white" 
                  : "bg-white text-black/60"
              )}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Main Content Area */}
          <div className="lg:col-span-8 space-y-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="bg-white rounded-3xl p-8 shadow-xl shadow-black/5 border border-black/5"
              >
                {activeTab === 'image' && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                      <ImageIcon className="text-emerald-500" />
                      <h2 className="text-2xl font-bold">AI Image Generator</h2>
                    </div>
                    <p className="text-black/60">Describe the image you want to create and download.</p>
                    
                    <div className="space-y-4">
                      <textarea
                        value={imagePrompt}
                        onChange={(e) => setImagePrompt(e.target.value)}
                        placeholder="A futuristic city with flying cars and neon lights, digital art style..."
                        className="w-full h-32 p-4 rounded-2xl bg-black/5 border-none focus:ring-2 focus:ring-emerald-500 transition-all resize-none"
                      />
                      <button
                        onClick={generateImage}
                        disabled={loading || !imagePrompt.trim()}
                        className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 disabled:bg-black/10 disabled:text-black/30 text-white rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20"
                      >
                        {loading ? <Loader2 className="animate-spin" /> : <Sparkles size={20} />}
                        {loading ? 'Generating...' : 'Generate Image'}
                      </button>
                    </div>

                    {generatedImage && (
                      <motion.div 
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="mt-8 relative group"
                      >
                        <img 
                          src={generatedImage} 
                          alt="Generated" 
                          className="w-full rounded-2xl shadow-2xl border border-black/5"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex items-center justify-center gap-4">
                          <button
                            onClick={() => downloadBlob(generatedImage, `ai-image-${Date.now()}.png`, 'image/png')}
                            className="bg-white text-black px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:scale-105 transition-transform"
                          >
                            <Download size={18} /> Download
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </div>
                )}

                {activeTab === 'audio' && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                      <Mic className="text-emerald-500" />
                      <h2 className="text-2xl font-bold">AI Voice Generator</h2>
                    </div>
                    <p className="text-black/60">Convert your text into high-quality speech audio.</p>
                    
                    <div className="space-y-4">
                      <textarea
                        value={audioText}
                        onChange={(e) => setAudioText(e.target.value)}
                        placeholder="Enter the text you want to convert to speech..."
                        className="w-full h-32 p-4 rounded-2xl bg-black/5 border-none focus:ring-2 focus:ring-emerald-500 transition-all resize-none"
                      />
                      
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'] as const).map((v) => (
                          <button
                            key={v}
                            onClick={() => setVoice(v)}
                            className={cn(
                              "py-2 rounded-xl text-xs font-bold border-2 transition-all",
                              voice === v 
                                ? "border-emerald-500 bg-emerald-50 text-emerald-700" 
                                : "border-transparent bg-black/5 text-black/40 hover:bg-black/10"
                            )}
                          >
                            {v}
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={generateAudio}
                        disabled={loading || !audioText.trim()}
                        className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 disabled:bg-black/10 disabled:text-black/30 text-white rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20"
                      >
                        {loading ? <Loader2 className="animate-spin" /> : <Mic size={20} />}
                        {loading ? 'Processing...' : 'Generate Audio'}
                      </button>
                    </div>

                    {generatedAudio && (
                      <motion.div 
                        initial={{ y: 10, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="mt-8 p-6 bg-emerald-50 rounded-2xl border border-emerald-100 flex flex-col sm:flex-row items-center justify-between gap-4"
                      >
                        <audio controls src={generatedAudio} className="w-full sm:w-auto" />
                        <button
                          onClick={() => downloadBlob(generatedAudio, `ai-voice-${Date.now()}.mp3`, 'audio/mpeg')}
                          className="w-full sm:w-auto bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-emerald-600 transition-all"
                        >
                          <Download size={18} /> Download MP3
                        </button>
                      </motion.div>
                    )}
                  </div>
                )}

                {activeTab === 'text' && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                      <FileText className="text-emerald-500" />
                      <h2 className="text-2xl font-bold">Text to File</h2>
                    </div>
                    <p className="text-black/60">Create and download text documents instantly.</p>
                    
                    <div className="space-y-4">
                      <div className="flex gap-4">
                        <input
                          type="text"
                          value={fileName}
                          onChange={(e) => setFileName(e.target.value)}
                          placeholder="Filename"
                          className="flex-1 p-4 rounded-2xl bg-black/5 border-none focus:ring-2 focus:ring-emerald-500 transition-all"
                        />
                        <select
                          value={fileExtension}
                          onChange={(e) => setFileExtension(e.target.value as any)}
                          className="p-4 rounded-2xl bg-black/5 border-none focus:ring-2 focus:ring-emerald-500 transition-all font-bold"
                        >
                          <option value="txt">.txt</option>
                          <option value="md">.md</option>
                          <option value="json">.json</option>
                        </select>
                      </div>
                      <textarea
                        value={textContent}
                        onChange={(e) => setTextContent(e.target.value)}
                        placeholder="Type or paste your content here..."
                        className="w-full h-64 p-4 rounded-2xl bg-black/5 border-none focus:ring-2 focus:ring-emerald-500 transition-all resize-none font-mono text-sm"
                      />
                      <button
                        onClick={downloadTextFile}
                        disabled={!textContent.trim()}
                        className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 disabled:bg-black/10 disabled:text-black/30 text-white rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20"
                      >
                        <Download size={20} />
                        Download {fileExtension.toUpperCase()}
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === 'url' && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                      <LinkIcon className="text-emerald-500" />
                      <h2 className="text-2xl font-bold">URL Image Grabber</h2>
                    </div>
                    <p className="text-black/60">Paste an image URL to preview and download it locally.</p>
                    
                    <div className="space-y-4">
                      <div className="flex gap-2">
                        <input
                          type="url"
                          value={urlInput}
                          onChange={(e) => setUrlInput(e.target.value)}
                          placeholder="https://example.com/image.jpg"
                          className="flex-1 p-4 rounded-2xl bg-black/5 border-none focus:ring-2 focus:ring-emerald-500 transition-all"
                        />
                        <button
                          onClick={previewUrlImage}
                          className="px-6 bg-black text-white rounded-2xl font-bold hover:bg-black/80 transition-all"
                        >
                          Preview
                        </button>
                      </div>
                    </div>

                    {urlPreview && (
                      <motion.div 
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="mt-8 relative group"
                      >
                        <img 
                          src={urlPreview} 
                          alt="Preview" 
                          className="w-full rounded-2xl shadow-2xl border border-black/5 max-h-[500px] object-contain bg-black/5"
                          onError={() => {
                            setError('Could not load image from URL. It might be protected or invalid.');
                            setUrlPreview(null);
                          }}
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex items-center justify-center">
                          <button
                            onClick={() => downloadBlob(urlPreview!, `downloaded-asset-${Date.now()}.png`, 'image/png')}
                            className="bg-white text-black px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:scale-105 transition-transform"
                          >
                            <Download size={18} /> Download
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Sidebar Info */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-black/5">
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                <Sparkles size={18} className="text-emerald-500" />
                Quick Tips
              </h3>
              <ul className="space-y-4 text-sm text-black/60">
                <li className="flex gap-3">
                  <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 text-[10px] font-bold">1</div>
                  <p>Use descriptive prompts for better AI image results.</p>
                </li>
                <li className="flex gap-3">
                  <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 text-[10px] font-bold">2</div>
                  <p>Try different voices to find the perfect tone for your audio.</p>
                </li>
                <li className="flex gap-3">
                  <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 text-[10px] font-bold">3</div>
                  <p>Markdown (.md) is great for formatted notes and documentation.</p>
                </li>
              </ul>
            </div>

            <div className="bg-black text-white rounded-3xl p-6 shadow-xl shadow-black/20 overflow-hidden relative">
              <div className="relative z-10">
                <h3 className="font-bold text-lg mb-2">Pro Features</h3>
                <p className="text-white/60 text-sm mb-6">Unlock more formats and higher resolution assets.</p>
                <div className="space-y-3">
                  {['Unlimited AI Tokens', '4K Image Export', 'Custom Voice Models', 'Batch Processing'].map((feature) => (
                    <div key={feature} className="flex items-center gap-2 text-xs font-medium">
                      <CheckCircle2 size={14} className="text-emerald-400" />
                      {feature}
                    </div>
                  ))}
                </div>
                <button className="w-full mt-8 py-3 bg-white text-black rounded-xl font-bold text-sm hover:bg-emerald-400 transition-colors">
                  Upgrade to Pro
                </button>
              </div>
              <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-emerald-500/20 rounded-full blur-3xl"></div>
            </div>
          </div>
        </div>
      </main>

      {/* Notifications */}
      <AnimatePresence>
        {success && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] bg-emerald-600 text-white px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 font-bold"
          >
            <CheckCircle2 size={20} />
            {success}
          </motion.div>
        )}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] bg-red-600 text-white px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 font-bold"
          >
            <AlertCircle size={20} />
            {error}
            <button onClick={() => setError(null)} className="ml-2 opacity-60 hover:opacity-100">
              <Trash2 size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="max-w-5xl mx-auto px-6 py-12 border-t border-black/5 text-center">
        <p className="text-sm text-black/40 font-medium">
          Built with Google AI Studio & Gemini • © 2026 AssetDownloader Pro
        </p>
      </footer>
    </div>
  );
}
