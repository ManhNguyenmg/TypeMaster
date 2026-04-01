import React, { useRef, useState } from 'react';
import { Upload, Globe, ChevronDown, Clock, TrendingUp, User, Terminal, Target, RefreshCw, FileText, BookOpen, Code, Bolt, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import * as mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';

// Set worker for pdfjs
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export const PracticeArena: React.FC = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      let text = "";
      const fileType = file.name.split('.').pop()?.toLowerCase();

      if (fileType === 'txt') {
        text = await file.text();
      } else if (fileType === 'docx') {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        text = result.value;
      } else if (fileType === 'pdf') {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        let fullText = "";
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const pageText = textContent.items.map((item: any) => item.str).join(" ");
          fullText += pageText + "\n";
        }
        text = fullText;
      } else {
        alert("Unsupported file format. Please upload .txt, .pdf or .docx");
        return;
      }

      if (text.trim().length > 0) {
        navigate('/typing-test', { state: { customText: text } });
      } else {
        alert("File is empty or could not be read.");
      }
    } catch (error) {
      console.error("Error reading file:", error);
      alert("Error reading file. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-6xl mx-auto"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">Practice Arena</h1>
          <p className="text-secondary font-medium uppercase tracking-widest text-xs">Practice with your own text</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept=".txt,.pdf,.docx" 
            onChange={handleFileUpload}
          />
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-primary/20 active:scale-95 transition-all disabled:opacity-50"
          >
            {isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
            {isUploading ? "Processing..." : "Upload Text"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-slate-900">Community Texts</h3>
            </div>
            
            <div className="p-12 text-center text-slate-400">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p>No community texts yet. Be the first to submit!</p>
            </div>
          </div>

          <div className="bg-slate-50 rounded-2xl p-8 border border-slate-200">
            <div className="mb-6">
              <h3 className="text-xl font-bold text-slate-900">Submit New Practice Text</h3>
              <p className="text-sm text-slate-500">Share your own content with the community. All submissions are reviewed by admins.</p>
            </div>
            <form className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 ml-1">Title</label>
                  <input className="w-full bg-white border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm p-2.5" placeholder="e.g. Daily Motivation" type="text"/>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 ml-1">Category</label>
                  <select className="w-full bg-white border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm p-2.5">
                    <option>Literature</option>
                    <option>Programming</option>
                    <option>News</option>
                    <option>Self Improvement</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 ml-1">Content</label>
                <textarea className="w-full bg-white border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm leading-relaxed p-4" placeholder="Paste your practice text here (min 100 words)..." rows={6}></textarea>
              </div>
              <div className="flex justify-end">
                <button className="bg-primary/10 text-primary px-8 py-2.5 rounded-lg font-bold hover:bg-primary/20 active:scale-95 transition-all" type="button">
                  Submit for Review
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h4 className="text-sm font-bold text-slate-400 mb-4 uppercase tracking-wider">Your Statistics</h4>
            <div className="p-4 text-center text-slate-400 text-xs italic">
              Complete a test to see your statistics here.
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
