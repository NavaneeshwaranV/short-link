import React, { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle2, AlertCircle, Copy, Check, ListRestart } from 'lucide-react';
import { UrlItem } from '../types.js';

interface BulkUploadProps {
  token: string | null;
  onUrlsCreated: (urls: UrlItem[]) => void;
  apiBase: string;
}

export function BulkUpload({ token, onUrlsCreated, apiBase }: BulkUploadProps) {
  const [pasteText, setPasteText] = useState('');
  const [expiryDays, setExpiryDays] = useState('never');
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [parsedItems, setParsedItems] = useState<{ originalUrl: string; customAlias?: string }[]>([]);
  const [shortenedResults, setShortenedResults] = useState<UrlItem[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Parse lines of URLs from bulk pasted text
  const handleParseText = () => {
    setErrorMsg('');
    if (!pasteText.trim()) {
      setErrorMsg('Please paste some URLs to shorten.');
      return;
    }

    const lines = pasteText.split('\n');
    const itemsList: { originalUrl: string; customAlias?: string }[] = [];

    lines.forEach(line => {
      const cleanLine = line.trim();
      if (!cleanLine) return;

      // Check if line contains a comma (CSV style: url, alias)
      if (cleanLine.includes(',')) {
        const parts = cleanLine.split(',');
        const originalUrl = parts[0].trim();
        const customAlias = parts[1] ? parts[1].trim() : undefined;
        if (originalUrl) {
          itemsList.push({ originalUrl, customAlias });
        }
      } else {
        itemsList.push({ originalUrl: cleanLine });
      }
    });

    if (itemsList.length === 0) {
      setErrorMsg('Could not find any valid URLs in the pasted text.');
      return;
    }

    setParsedItems(itemsList);
    setErrorMsg('');
  };

  // Parse input change of drag/drop or clicked file selector
  const handleFile = (file: File) => {
    setErrorMsg('');
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text) return;

      const lines = text.split('\n');
      const itemsList: { originalUrl: string; customAlias?: string }[] = [];

      // Detect header row and skip if it starts with 'url'
      let isFirstLine = true;

      lines.forEach(line => {
        const cleanLine = line.trim();
        if (!cleanLine) return;

        if (isFirstLine && cleanLine.toLowerCase().startsWith('url')) {
          isFirstLine = false;
          return;
        }
        isFirstLine = false;

        if (cleanLine.includes(',')) {
          const parts = cleanLine.split(',');
          const originalUrl = parts[0].trim();
          const customAlias = parts[1] ? parts[1].trim() : undefined;
          if (originalUrl) {
            itemsList.push({ originalUrl, customAlias });
          }
        } else {
          itemsList.push({ originalUrl: cleanLine });
        }
      });

      if (itemsList.length === 0) {
        setErrorMsg('Could not extract valid rows from this file. Format should be: url,optional_alias');
        return;
      }

      setParsedItems(itemsList);
    };
    reader.onerror = () => {
      setErrorMsg('Failed to read selected CSV files.');
    };
    reader.readAsText(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  // Send request to server bulk API
  const handleBulkShorten = async () => {
    if (parsedItems.length === 0) return;
    setLoading(true);
    setErrorMsg('');

    try {
      const response = await fetch(`${apiBase}/api/url/bulk`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          urls: parsedItems,
          expiryDays
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Server error shortening bulk URLs.');
      }

      setShortenedResults(data.items || []);
      onUrlsCreated(data.items || []);
      setParsedItems([]); // clear queue
    } catch (err: any) {
      setErrorMsg(err.message || 'Operation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleReset = () => {
    setPasteText('');
    setParsedItems([]);
    setShortenedResults([]);
    setErrorMsg('');
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm max-w-4xl mx-auto" id="bulk-upload-module">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-800">Bulk Shorten URL Portal</h2>
        <p className="text-xs text-slate-500 mt-1">
          Create massive quantities of short routing links at once by dropping CSV sheets or pasting lists below.
        </p>
      </div>

      {errorMsg && (
        <div className="mb-4 bg-rose-50 border border-rose-100 text-rose-700 p-3.5 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Mode selectors */}
      {parsedItems.length === 0 && shortenedResults.length === 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Method A: Paste Paste Text */}
          <div className="border border-slate-100 p-5 rounded-2xl bg-slate-50/50 flex flex-col justify-between">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Paste URLs List
              </label>
              <textarea
                className="w-full h-36 bg-white border border-slate-200 rounded-xl p-3 text-xs font-mono focus:ring-2 focus:ring-blue-100 focus:border-blue-500 outline-none resize-none placeholder-slate-400"
                placeholder="Format (One per line):&#10;https://example.com/item1, alias1&#10;https://example.com/item2&#10;https://example.com/item3, custom-code"
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
              />
            </div>
            <button
              onClick={handleParseText}
              className="mt-4 w-full bg-slate-800 hover:bg-slate-900 text-white font-medium text-xs py-2.5 rounded-xl transition duration-150 flex items-center justify-center gap-1.5"
            >
              <FileText className="w-4 h-4" /> Parse Pasted Content
            </button>
          </div>

          {/* Method B: Drop CSV file */}
          <div 
            className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center transition-colors duration-150 ${
              dragActive ? 'border-blue-500 bg-blue-50/20' : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
            }`}
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
          >
            <div className="bg-white p-3.5 rounded-xl shadow-xs text-blue-500 mb-3.5">
              <Upload className="w-6 h-6" />
            </div>
            <p className="text-xs font-medium text-slate-700">Drag & Drop Your CSV File Here</p>
            <p className="text-[10px] text-slate-400 mt-1 mb-4 select-none">
              Or, click the browse button. Standard text and .csv files accepted.
            </p>
            <input
              type="file"
              ref={fileInputRef}
              onChange={onFileInputChange}
              accept=".csv,.txt"
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-xs px-4 py-2 rounded-lg shadow-2xs transition duration-150"
            >
              Browse Files
            </button>
          </div>
        </div>
      )}

      {/* Stage: Parsed Preview list details prior to shortening */}
      {parsedItems.length > 0 && (
        <div className="bg-slate-50/50 border border-slate-100 p-5 rounded-2xl">
          <div className="flex justify-between items-center mb-4">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Bulk Queue</span>
              <span className="text-sm font-semibold text-slate-800">{parsedItems.length} URLs extracted and ready</span>
            </div>
            <button 
              onClick={handleReset}
              className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
            >
              <ListRestart className="w-3.5 h-3.5" /> Clear Queue
            </button>
          </div>

          {/* Expiry config */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4 bg-white p-3.5 border border-slate-100 rounded-xl">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">Set Expiry for All links</label>
              <select
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs focus:ring-1 focus:ring-blue-100 focus:border-blue-500 outline-none"
                value={expiryDays}
                onChange={(e) => setExpiryDays(e.target.value)}
              >
                <option value="never">Never (Persistent)</option>
                <option value="1">1 Day</option>
                <option value="7">7 Days</option>
                <option value="30">30 Days</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                disabled={loading}
                onClick={handleBulkShorten}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-medium text-xs py-2.5 rounded-lg transition duration-150 flex items-center justify-center gap-1.5"
              >
                {loading ? 'Shortening queue...' : 'Confirm & Shorten All URLs'}
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-100 rounded-xl overflow-hidden max-h-56 overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100">
                  <th className="px-4 py-2">#</th>
                  <th className="px-4 py-2">Original URL</th>
                  <th className="px-4 py-2">Custom Alias</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {parsedItems.map((item, idx) => (
                  <tr key={idx} className="text-xs hover:bg-slate-50/50">
                    <td className="px-4 py-2 font-mono text-slate-400">{idx + 1}</td>
                    <td className="px-4 py-2 font-medium text-slate-800 truncate max-w-[280px]">{item.originalUrl}</td>
                    <td className="px-4 py-2 text-slate-500 font-mono italic">{item.customAlias || 'Auto Generated'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stage: Successful Shortened Results */}
      {shortenedResults.length > 0 && (
        <div className="bg-emerald-50/40 border border-emerald-100 p-5 rounded-2xl">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2">
              <div className="bg-emerald-100 text-emerald-700 p-1 rounded-full">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider block">Success</span>
                <span className="text-sm font-semibold text-slate-800">{shortenedResults.length} URLs Shortened Successfully!</span>
              </div>
            </div>
            <button
              onClick={handleReset}
              className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-xs px-3.5 py-1.5 rounded-lg transition duration-150"
            >
              Shorten New Batch
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden max-h-64 overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] text-slate-400 font-bold uppercase border-b border-slate-100">
                  <th className="px-4 py-3">Original Link</th>
                  <th className="px-4 py-3">Shortened Code</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shortenedResults.map((item, idx) => {
                  const shortUrl = `${window.location.origin}/${item.shortCode}`;
                  return (
                    <tr key={idx} className="text-xs hover:bg-slate-50/50">
                      <td className="px-4 py-3 font-medium text-slate-800 truncate max-w-[200px]">{item.originalUrl}</td>
                      <td className="px-4 py-3 text-blue-600 font-mono font-medium">{shortUrl}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => copyToClipboard(shortUrl, idx)}
                          className="inline-flex items-center gap-1 text-slate-500 hover:text-blue-600 font-medium"
                        >
                          {copiedIndex === idx ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                              <span className="text-emerald-500 text-[11px]">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span className="text-[11px]">Copy</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
