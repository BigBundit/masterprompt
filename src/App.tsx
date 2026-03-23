import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Copy, Check, Play, Bookmark, Trash2, LayoutTemplate, Plus, Download, Upload, Terminal, Search, FileText, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SavedPrompt {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'generator' | 'saved'>('generator');
  const [masterPrompt, setMasterPrompt] = useState<string>('');
  const [articleContent, setArticleContent] = useState<string>('');
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [generatedPrompt, setGeneratedPrompt] = useState<string>('');
  const [isCopied, setIsCopied] = useState(false);
  const [isOutputModalOpen, setIsOutputModalOpen] = useState(false);
  
  const [savedPrompts, setSavedPrompts] = useState<SavedPrompt[]>([]);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [saveTitle, setSaveTitle] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('ios_saved_prompts');
    if (saved) {
      try {
        setSavedPrompts(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse saved prompts');
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('ios_saved_prompts', JSON.stringify(savedPrompts));
  }, [savedPrompts]);

  const placeholders = useMemo(() => {
    if (!masterPrompt) return [];
    const regex = /\[(.*?)\]/g;
    const matches = [...masterPrompt.matchAll(regex)].map(m => m[1]);
    return [...new Set(matches)];
  }, [masterPrompt]);

  useEffect(() => {
    setFormValues(prev => {
      const newValues: Record<string, string> = {};
      placeholders.forEach(p => {
        newValues[p] = prev[p] || '';
      });
      return newValues;
    });
  }, [placeholders]);

  const handleInputChange = (placeholder: string, value: string) => {
    setFormValues(prev => ({ ...prev, [placeholder]: value }));
  };

  const handleGenerate = () => {
    let result = masterPrompt;
    placeholders.forEach(p => {
      const regex = new RegExp(`\\[${escapeRegExp(p)}\\]`, 'g');
      result = result.replace(regex, formValues[p] || `[${p}]`);
    });
    
    if (articleContent.trim()) {
      result += `\n\nนี่คือบทความ เนื้อหาทั้งหมดคือเนื้อหาต้นฉบับ ห้ามแก้ไขบทความเด็ดขาด ให้เพิ่มแค่ AIO ของบทความนี้เท่านั้น\n\n${articleContent}`;
    }
    
    setGeneratedPrompt(result);
    setIsCopied(false);
    setIsOutputModalOpen(true);
  };

  const handleCopy = async () => {
    if (!generatedPrompt) return;
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const handleOpenGemini = async () => {
    if (!generatedPrompt) return;
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
      window.open('https://gemini.google.com/app', '_blank');
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const escapeRegExp = (string: string) => {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  };

  const handleSavePrompt = () => {
    if (!saveTitle.trim() || !masterPrompt.trim()) return;
    
    const newPrompt: SavedPrompt = {
      id: Date.now().toString(),
      title: saveTitle.trim(),
      content: masterPrompt,
      updatedAt: Date.now()
    };
    
    setSavedPrompts(prev => [newPrompt, ...prev]);
    setIsSaveModalOpen(false);
    setSaveTitle('');
  };

  const loadPrompt = (prompt: SavedPrompt) => {
    setMasterPrompt(prompt.content);
    setGeneratedPrompt('');
    setActiveTab('generator');
  };

  const deletePrompt = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedPrompts(prev => prev.filter(p => p.id !== id));
  };

  const handleNew = () => {
    setMasterPrompt('');
    setArticleContent('');
    setGeneratedPrompt('');
    setFormValues({});
    setActiveTab('generator');
  };

  const handleExport = () => {
    if (savedPrompts.length === 0) {
      alert("No saved prompts to export.");
      return;
    }
    const dataStr = JSON.stringify(savedPrompts, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `master-prompts-backup-${new Date().toISOString().split('T')[0]}.json`;
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const handleImportClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const parsedData = JSON.parse(content);
        
        if (Array.isArray(parsedData) && parsedData.every(item => item.id && item.title && item.content)) {
          setSavedPrompts(prev => {
            const existingIds = new Set(prev.map(p => p.id));
            const newPrompts = parsedData.filter(p => !existingIds.has(p.id));
            return [...newPrompts, ...prev];
          });
          alert(`Successfully imported ${parsedData.length} prompts.`);
        } else {
          alert("Invalid file format. Please upload a valid backup JSON file.");
        }
      } catch (error) {
        console.error("Error parsing imported file:", error);
        alert("Failed to read the file. Please ensure it's a valid JSON file.");
      }
    };
    reader.readAsText(file);
    if (event.target) event.target.value = '';
  };

  return (
    <div className="mac-desktop text-[#1d1d1f]">
      <input type="file" accept=".json" ref={fileInputRef} onChange={handleImport} className="hidden" />

      <div className="mac-window w-full max-w-6xl h-full md:h-[85vh] flex flex-col relative">
        
        {/* macOS Title Bar */}
        <div className="h-12 bg-gradient-to-b from-white/60 to-white/30 border-b border-black/10 flex items-center px-4 flex-shrink-0 relative">
          <div className="flex space-x-2 absolute left-4">
            <div className="w-3 h-3 rounded-full bg-[#FF5F56] border border-[#E0443E]"></div>
            <div className="w-3 h-3 rounded-full bg-[#FFBD2E] border border-[#DEA123]"></div>
            <div className="w-3 h-3 rounded-full bg-[#27C93F] border border-[#1AAB29]"></div>
          </div>
          <div className="w-full text-center text-[13px] font-semibold text-gray-700">
            Prompt Master
          </div>
          <div className="absolute right-4 flex space-x-2">
            <button onClick={handleImportClick} title="Import Prompts" className="text-gray-500 hover:text-gray-800 transition-colors">
              <Upload className="w-4 h-4" strokeWidth={2} />
            </button>
            <button onClick={handleExport} title="Export Prompts" className="text-gray-500 hover:text-gray-800 transition-colors">
              <Download className="w-4 h-4" strokeWidth={2} />
            </button>
            <button onClick={handleNew} title="New Prompt" className="text-gray-500 hover:text-gray-800 transition-colors">
              <Plus className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Main App Body */}
        <div className="flex flex-1 overflow-hidden">
          
          {/* Sidebar */}
          <div className={`${activeTab === 'saved' ? 'flex' : 'hidden'} md:flex mac-sidebar w-full md:w-64 flex-shrink-0 flex-col h-full z-10 pb-16 md:pb-0`}>
            <div className="p-4">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Saved Prompts</h2>
            </div>
            <div className="flex-1 overflow-y-auto px-2 hide-scrollbar">
              {savedPrompts.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-gray-400 space-y-2">
                  <FileText className="w-8 h-8" strokeWidth={1.5} />
                  <p className="text-sm">No saved prompts</p>
                </div>
              ) : (
                <div className="space-y-1 pb-4">
                  {savedPrompts.map((prompt) => (
                    <div 
                      key={prompt.id} 
                      onClick={() => loadPrompt(prompt)}
                      className="relative px-3 py-2 rounded-md cursor-pointer hover:bg-black/5 group transition-colors flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-3 overflow-hidden">
                        <FileText className="w-4 h-4 text-blue-500 flex-shrink-0" strokeWidth={1.5} />
                        <div className="truncate">
                          <h3 className="text-sm font-medium text-gray-800 truncate">{prompt.title}</h3>
                        </div>
                      </div>
                      <button 
                        onClick={(e) => deletePrompt(prompt.id, e)}
                        className="opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity p-1 hover:bg-black/10 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-gray-500" strokeWidth={1.5} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Content */}
          <div className={`${activeTab === 'generator' ? 'flex' : 'hidden'} md:flex flex-1 bg-white/50 flex-col relative pb-16 md:pb-0`}>
            
            <div className="flex-1 overflow-y-auto hide-scrollbar p-6 md:p-8">
              <div className="max-w-4xl mx-auto h-full flex flex-col lg:flex-row gap-8">
                
                {/* Column 1: Master Template & Content */}
                <div className="flex-1 flex flex-col space-y-6 min-h-[400px] lg:min-h-0">
                  
                  {/* Master Template */}
                  <div className="flex-1 flex flex-col space-y-3">
                    <div className="flex justify-between items-center">
                      <h2 className="text-sm font-semibold text-gray-700">Master Template</h2>
                      <button 
                        onClick={() => setIsSaveModalOpen(true)}
                        disabled={!masterPrompt.trim()}
                        className="mac-btn-secondary px-3 py-1 text-xs disabled:opacity-50"
                      >
                        Save
                      </button>
                    </div>
                    <div className="flex-1 flex flex-col">
                      <textarea
                        className="mac-input flex-1 w-full p-4 resize-none text-sm leading-relaxed text-gray-800"
                        placeholder="Enter your prompt template here...&#10;&#10;Use [brackets] to create variables.&#10;Example: Write a [Topic] for [Target Audience]."
                        value={masterPrompt}
                        onChange={(e) => setMasterPrompt(e.target.value)}
                        spellCheck={false}
                      />
                    </div>
                  </div>

                  {/* Content Input */}
                  <div className="flex-1 flex flex-col space-y-3">
                    <div className="flex justify-between items-center">
                      <h2 className="text-sm font-semibold text-gray-700">Content</h2>
                    </div>
                    <div className="flex-1 flex flex-col">
                      <textarea
                        className="mac-input flex-1 w-full p-4 resize-none text-sm leading-relaxed text-gray-800"
                        placeholder="Paste your article or content here..."
                        value={articleContent}
                        onChange={(e) => setArticleContent(e.target.value)}
                        spellCheck={false}
                      />
                    </div>
                  </div>

                </div>

                {/* Column 2: Variables & Output */}
                <div className="flex-1 flex flex-col space-y-6 lg:max-w-md">
                  
                  {/* Variables Section */}
                  <AnimatePresence>
                    {placeholders.length > 0 && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="space-y-3"
                      >
                        <h2 className="text-sm font-semibold text-gray-700">Variables</h2>
                        <div className="bg-white border border-black/10 rounded-lg overflow-hidden shadow-sm">
                          {placeholders.map((p, index) => {
                            const displayName = p.trim() ? p : '[ ]';
                            return (
                              <div key={p} className={`flex items-center p-3 ${index !== placeholders.length - 1 ? 'border-b border-black/5' : ''}`}>
                                <label className="w-2/5 text-sm font-medium text-gray-700 capitalize pr-3 leading-tight break-words">
                                  {displayName}
                                </label>
                                <input
                                  type="text"
                                  className="mac-input w-3/5 text-sm px-3 py-1.5"
                                  placeholder={p.trim() ? `Value for ${p}` : "Value"}
                                  value={formValues[p] || ''}
                                  onChange={(e) => handleInputChange(p, e.target.value)}
                                  spellCheck={false}
                                />
                              </div>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Generate Button */}
                  <button
                    onClick={handleGenerate}
                    disabled={!masterPrompt.trim() && !articleContent.trim()}
                    className="mac-btn-primary w-full py-2.5 text-sm flex items-center justify-center flex-shrink-0 disabled:opacity-50"
                  >
                    <Play className="w-4 h-4 mr-2 fill-current" strokeWidth={1.5} />
                    Generate Prompt
                  </button>
                </div>

              </div>
            </div>
          </div>
        </div>

        {/* Mobile Tab Bar */}
        <div className="md:hidden absolute bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t border-black/10 flex justify-around items-center z-40 p-2 pb-safe">
          <button 
            onClick={() => setActiveTab('generator')}
            className={`flex flex-col items-center p-2 px-6 rounded-md transition-all ${activeTab === 'generator' ? 'text-blue-500' : 'text-gray-500'}`}
          >
            <LayoutTemplate className="w-5 h-5" strokeWidth={1.5} />
            <span className="text-[10px] font-medium mt-1">Generator</span>
          </button>
          <button 
            onClick={() => setActiveTab('saved')}
            className={`flex flex-col items-center p-2 px-6 rounded-md transition-all ${activeTab === 'saved' ? 'text-blue-500' : 'text-gray-500'}`}
          >
            <Bookmark className="w-5 h-5" strokeWidth={1.5} />
            <span className="text-[10px] font-medium mt-1">Saved</span>
          </button>
        </div>
      </div>

      {/* Output Modal (macOS Style) */}
      <AnimatePresence>
        {isOutputModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOutputModalOpen(false)}
              className="absolute inset-0 bg-black/20 backdrop-blur-sm z-50"
            />
            <motion.div 
              initial={{ y: 20, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 20, opacity: 0, scale: 0.95 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] md:w-[600px] max-h-[80vh] flex flex-col bg-white rounded-xl shadow-2xl border border-black/10 z-50 overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-black/10 bg-gray-50/80 flex justify-between items-center flex-shrink-0">
                <h3 className="font-semibold text-sm text-gray-800">Generated Prompt</h3>
                <button onClick={() => setIsOutputModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <Plus className="w-5 h-5 rotate-45" strokeWidth={1.5} />
                </button>
              </div>
              <div className="p-6 flex-1 overflow-y-auto relative min-h-[150px]">
                <p className="text-sm leading-relaxed text-gray-800 whitespace-pre-wrap select-all">
                  {generatedPrompt}
                </p>
              </div>
              <div className="px-4 py-3 border-t border-black/10 bg-gray-50/80 flex justify-end flex-shrink-0 space-x-2">
                <button
                  onClick={() => setIsOutputModalOpen(false)}
                  className="mac-btn-secondary px-4 py-1.5 text-sm"
                >
                  Close
                </button>
                <button
                  onClick={handleCopy}
                  className="mac-btn-secondary px-4 py-1.5 text-sm flex items-center"
                >
                  {isCopied ? (
                    <><Check className="w-4 h-4 mr-1.5" strokeWidth={2} /> Copied</>
                  ) : (
                    <><Copy className="w-4 h-4 mr-1.5" strokeWidth={1.5} /> Copy</>
                  )}
                </button>
                <button
                  onClick={handleOpenGemini}
                  className="px-4 py-1.5 text-sm flex items-center rounded-md font-medium text-white shadow-sm transition-all active:scale-95 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600"
                >
                  <Sparkles className="w-4 h-4 mr-1.5" strokeWidth={1.5} /> Open in Gemini
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Save Modal (macOS Style) */}
      <AnimatePresence>
        {isSaveModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSaveModalOpen(false)}
              className="absolute inset-0 bg-black/20 backdrop-blur-sm z-50"
            />
            <motion.div 
              initial={{ y: 20, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 20, opacity: 0, scale: 0.95 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] md:w-[400px] bg-white rounded-xl shadow-2xl border border-black/10 z-50 overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-black/10 bg-gray-50/80 flex justify-between items-center">
                <h3 className="font-semibold text-sm text-gray-800">Save Template</h3>
                <button onClick={() => setIsSaveModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <Plus className="w-5 h-5 rotate-45" strokeWidth={1.5} />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Template Name</label>
                  <input
                    type="text"
                    autoFocus
                    placeholder="e.g., Blog Post Outline"
                    className="mac-input w-full p-2.5 text-sm"
                    value={saveTitle}
                    onChange={(e) => setSaveTitle(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSavePrompt()}
                    spellCheck={false}
                  />
                </div>
                <div className="flex justify-end space-x-2 pt-2">
                  <button 
                    onClick={() => setIsSaveModalOpen(false)} 
                    className="mac-btn-secondary px-4 py-1.5 text-sm"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleSavePrompt} 
                    disabled={!saveTitle.trim()} 
                    className="mac-btn-primary px-4 py-1.5 text-sm disabled:opacity-50"
                  >
                    Save
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}
