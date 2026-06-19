import { useState, useEffect, useRef } from 'react';
import { Volume2, Play, Settings, Type, Download, History, Trash2, Mic, SlidersHorizontal, Settings2, Moon, Sun, Search, ChevronDown, Globe, HeartPulse, Sparkles, BookmarkPlus, Bookmark, MessageSquare, Plus } from 'lucide-react';
import './index.css';

function App() {
  const [theme, setTheme] = useState('dark');
  const [text, setText] = useState('Hello! I am a high-quality, fully customizable text-to-speech voice.');
  const [voices, setVoices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [locales, setLocales] = useState([]);
  const [selectedLocale, setSelectedLocale] = useState('All');
  const [selectedVoice, setSelectedVoice] = useState('en-US-AriaNeural');
  const [emotion, setEmotion] = useState('neutral');
  const [rate, setRate] = useState(0); 
  const [pitch, setPitch] = useState(0);
  const [volume, setVolume] = useState(0);
  
  const [loading, setLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const [metadata, setMetadata] = useState([]);
  const [currentWordIndex, setCurrentWordIndex] = useState(-1);
  const [errorMessage, setErrorMessage] = useState('');
  
  const [appMode, setAppMode] = useState('single'); // 'single' or 'dialogue'
  const [dialogueBlocks, setDialogueBlocks] = useState([
    { id: Date.now(), text: '', voice: 'en-US-AriaNeural' }
  ]);
  
  const [history, setHistory] = useState([]);
  const [presets, setPresets] = useState(() => {
    const saved = localStorage.getItem('tts_presets');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    fetch('http://localhost:8000/voices')
      .then(res => res.json())
      .then(data => {
        setVoices(data.voices);
        const uniqueCategories = ['All', ...new Set(data.voices.map(v => v.category))];
        setCategories(uniqueCategories);
        const uniqueLocales = ['All', ...new Set(data.voices.map(v => v.locale))].sort();
        setLocales(uniqueLocales);
      })
      .catch(err => console.error("Error fetching voices:", err));
  }, []);

  const filteredVoices = voices.filter(v => 
    (selectedCategory === 'All' || v.category === selectedCategory) &&
    (selectedLocale === 'All' || v.locale === selectedLocale)
  );

  useEffect(() => {
    if (filteredVoices.length > 0 && !filteredVoices.find(v => v.name === selectedVoice)) {
      setSelectedVoice(filteredVoices[0].name);
    }
  }, [filteredVoices, selectedVoice]);

  const formatPercentage = (val) => val >= 0 ? `+${val}%` : `${val}%`;
  const formatHz = (val) => val >= 0 ? `+${val}Hz` : `${val}Hz`;

  const getLanguageName = (locale) => {
    if (locale === 'All') return 'All Languages';
    try {
      return new Intl.DisplayNames(['en'], { type: 'language' }).of(locale) || locale;
    } catch (e) {
      return locale;
    }
  };

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const handleGenerate = async () => {
    setLoading(true);
    setAudioUrl(null);
    setErrorMessage('');
    
    try {
      let endpoint = 'http://localhost:8000/generate';
      let bodyData = {};

      if (appMode === 'single') {
        bodyData = {
          text,
          voice: selectedVoice,
          rate: formatPercentage(rate),
          pitch: formatHz(pitch),
          volume: formatPercentage(volume)
        };
      } else {
        endpoint = 'http://localhost:8000/generate_dialogue';
        bodyData = {
          blocks: dialogueBlocks.map(b => ({
            text: b.text,
            voice: b.voice,
            rate: formatPercentage(rate),
            pitch: formatHz(pitch),
            volume: formatPercentage(volume)
          }))
        };
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData)
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || "Failed to generate audio");
      }
      
      const data = await response.json();
      const url = `http://localhost:8000/audio/${data.audio_id}`;
      setAudioUrl(url);
      setMetadata(data.metadata || []);
      setCurrentWordIndex(-1);
      
      const newHistoryItem = {
        id: Date.now(),
        url,
        text: appMode === 'single' ? text : "Dialogue Generation",
        voice: appMode === 'single' ? selectedVoice : "Multiple Voices",
        timestamp: new Date().toLocaleTimeString(),
        metadata: data.metadata || []
      };
      setHistory(prev => [newHistoryItem, ...prev]);

    } catch (err) {
      console.error(err);
      setErrorMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (url, filename) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `tts-audio-${Date.now()}.mp3`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const removeHistoryItem = (id) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  const handleSavePreset = () => {
    const name = prompt("Enter a name for this preset:");
    if (name && name.trim()) {
      const newPreset = {
        id: Date.now(),
        name: name.trim(),
        voice: selectedVoice,
        speed,
        pitch,
        volume
      };
      const newPresets = [...presets, newPreset];
      setPresets(newPresets);
      localStorage.setItem('tts_presets', JSON.stringify(newPresets));
    }
  };

  const applyPreset = (preset) => {
    setSelectedVoice(preset.voice);
    setSpeed(preset.speed);
    setPitch(preset.pitch);
    setVolume(preset.volume);
  };

  const removePreset = (id) => {
    const newPresets = presets.filter(p => p.id !== id);
    setPresets(newPresets);
    localStorage.setItem('tts_presets', JSON.stringify(newPresets));
  };

  const handleTimeUpdate = (e) => {
    const timeInTicks = e.target.currentTime * 10000000; // Edge TTS uses 10-millionths of a second
    let activeIndex = -1;
    for (let i = 0; i < metadata.length; i++) {
      const item = metadata[i];
      if (item.type && item.type.includes("Boundary")) {
        if (timeInTicks >= item.offset && timeInTicks <= (item.offset + item.duration)) {
          activeIndex = i;
          break;
        } else if (timeInTicks > item.offset) {
          activeIndex = i; // Keep the last passed word active if between words
        }
      }
    }
    setCurrentWordIndex(activeIndex);
  };

  const renderHighlightedText = () => {
    if (!metadata || metadata.length === 0) return <div className="playback-text">{text}</div>;
    
    // Naive highlighting: if we have metadata, we can't easily map exact string indices if there's punctuation differences, 
    // but we can just map the text from the metadata itself.
    return (
      <div className="playback-text" style={{ padding: '2rem', fontSize: '1.25rem', lineHeight: '1.8', color: 'var(--text-main)', whiteSpace: 'pre-wrap' }}>
        {metadata.map((item, i) => {
          if (!item.type || !item.type.includes("Boundary")) return null;
          const isActive = i === currentWordIndex;
          return (
            <span key={i} style={{ 
              backgroundColor: isActive ? 'var(--primary-color)' : 'transparent',
              color: isActive ? 'white' : 'inherit',
              borderRadius: '4px',
              padding: '0 2px',
              transition: 'all 0.1s ease'
            }}>
              {item.text} 
            </span>
          );
        })}
      </div>
    );
  };

  return (
    <>
      <nav className="top-nav">
        <div className="nav-brand">
          <Sparkles size={24} color="var(--primary-color)" />
          Vocalize
        </div>
        <button className="theme-toggle" onClick={toggleTheme}>
          {theme === 'dark' ? <><Sun size={16} /> Light</> : <><Moon size={16} /> Dark</>}
        </button>
      </nav>

      <div className="app-content">
        <div className="editor-section">
          <div className="editor-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2>{appMode === 'single' ? 'Text Editor' : 'Dialogue Editor'}</h2>
            <div style={{ display: 'flex', gap: '0.5rem', background: 'var(--bg-input)', padding: '0.25rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
              <button 
                onClick={() => setAppMode('single')} 
                style={{ padding: '0.5rem 1rem', border: 'none', background: appMode === 'single' ? 'var(--bg-panel)' : 'transparent', color: appMode === 'single' ? 'var(--primary-color)' : 'var(--text-muted)', borderRadius: '6px', cursor: 'pointer', fontWeight: appMode === 'single' ? 600 : 500, boxShadow: appMode === 'single' ? 'var(--shadow-sm)' : 'none' }}>
                <Type size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} /> Single
              </button>
              <button 
                onClick={() => setAppMode('dialogue')} 
                style={{ padding: '0.5rem 1rem', border: 'none', background: appMode === 'dialogue' ? 'var(--bg-panel)' : 'transparent', color: appMode === 'dialogue' ? 'var(--primary-color)' : 'var(--text-muted)', borderRadius: '6px', cursor: 'pointer', fontWeight: appMode === 'dialogue' ? 600 : 500, boxShadow: appMode === 'dialogue' ? 'var(--shadow-sm)' : 'none' }}>
                <MessageSquare size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} /> Dialogue
              </button>
            </div>
          </div>
          <div className="textarea-container" style={{ background: appMode === 'dialogue' ? 'transparent' : 'var(--bg-panel)', border: appMode === 'dialogue' ? 'none' : '1px solid var(--border-color)', boxShadow: appMode === 'dialogue' ? 'none' : 'var(--shadow-sm)' }}>
            
            {audioUrl && appMode === 'single' ? (
              <div style={{ flex: 1, overflowY: 'auto', paddingBottom: '80px' }}>
                {renderHighlightedText()}
                <div style={{ position: 'absolute', top: '1.5rem', right: '1.5rem' }}>
                  <button className="btn-secondary" onClick={() => { setAudioUrl(null); setMetadata([]); }} style={{ background: 'var(--bg-panel)', border: '1px solid var(--border-color)', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', boxShadow: 'var(--shadow-md)', color: 'var(--text-main)', fontWeight: 500 }}>
                    ✎ Edit Text
                  </button>
                </div>
              </div>
            ) : appMode === 'single' ? (
              <textarea 
                className="main-textarea"
                value={text} 
                onChange={(e) => setText(e.target.value)}
                placeholder="Start typing your script here..."
                spellCheck="false"
              />
            ) : (
              <div className="dialogue-list" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1, overflowY: 'auto' }}>
                {dialogueBlocks.map((block, idx) => (
                  <div key={block.id} style={{ display: 'flex', gap: '1rem', background: 'var(--bg-panel)', padding: '1rem', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
                      <select 
                        value={block.voice} 
                        onChange={(e) => setDialogueBlocks(prev => prev.map(b => b.id === block.id ? { ...b, voice: e.target.value } : b))}
                        style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-input)', color: 'var(--text-main)' }}>
                        {filteredVoices.map(v => <option key={v.name} value={v.name}>{v.simpleName}</option>)}
                      </select>
                      <textarea 
                        style={{ width: '100%', height: '80px', padding: '0.75rem', background: 'transparent', border: 'none', color: 'var(--text-main)', resize: 'none', outline: 'none' }}
                        value={block.text}
                        onChange={(e) => setDialogueBlocks(prev => prev.map(b => b.id === block.id ? { ...b, text: e.target.value } : b))}
                        placeholder="Character dialogue..."
                      />
                    </div>
                    {dialogueBlocks.length > 1 && (
                      <button onClick={() => setDialogueBlocks(prev => prev.filter(b => b.id !== block.id))} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '0.5rem' }}>
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                ))}
                <button 
                  onClick={() => setDialogueBlocks(prev => [...prev, { id: Date.now(), text: '', voice: selectedVoice }])}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '1rem', borderRadius: '12px', border: '2px dashed var(--border-color)', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}>
                  <Plus size={18} /> Add Block
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="settings-panel">
          <div className="settings-scroll-area">
            <div className="settings-header">
              <h2 className="settings-title"><Settings2 size={20} /> Voice Settings</h2>
            </div>
            
            {presets.length > 0 && (
              <div className="input-group" style={{ marginBottom: '1.5rem', paddingBottom: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
                <label><Bookmark size={16} /> Saved Presets</label>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                  {presets.map(preset => (
                    <div key={preset.id} style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-main)', border: '1px solid var(--border-color)', borderRadius: '6px', overflow: 'hidden' }}>
                      <button onClick={() => applyPreset(preset)} style={{ padding: '0.5rem 0.75rem', border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-main)', fontSize: '0.85rem' }}>
                        {preset.name}
                      </button>
                      <button onClick={() => removePreset(preset.id)} style={{ padding: '0.5rem', border: 'none', borderLeft: '1px solid var(--border-color)', background: 'var(--bg-panel)', cursor: 'pointer', color: '#ef4444' }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="input-group">
              <label><Globe size={16} /> Language / Locale</label>
              <div className="select-wrapper">
                <select value={selectedLocale} onChange={(e) => setSelectedLocale(e.target.value)}>
                  {locales.map(l => <option key={l} value={l}>{getLanguageName(l)} ({l})</option>)}
                </select>
              </div>
            </div>

            <div className="input-group">
              <label><SlidersHorizontal size={16} /> Voice Category</label>
              <div className="select-wrapper">
                <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)}>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="input-group">
              <label><Volume2 size={16} /> Selected Voice</label>
              <div className="select-wrapper">
                <select value={selectedVoice} onChange={(e) => setSelectedVoice(e.target.value)}>
                  {filteredVoices.map(v => (
                    <option key={v.name} value={v.name}>
                      {v.simpleName} ({v.locale}, {v.gender})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="slider-group" style={{ marginTop: '0.5rem' }}>
              <div className="slider-header">
                <label>Speed</label>
                <span className="slider-value">{formatPercentage(rate)}</span>
              </div>
              <input type="range" min="-100" max="100" value={rate} onChange={(e) => setRate(e.target.value)} />
            </div>

            <div className="slider-group">
              <div className="slider-header">
                <label>Pitch</label>
                <span className="slider-value">{formatHz(pitch)}</span>
              </div>
              <input type="range" min="-100" max="100" value={pitch} onChange={(e) => setPitch(e.target.value)} />
            </div>

            <div className="slider-group">
              <div className="slider-header">
                <label>Volume</label>
                <span className="slider-value">{formatPercentage(volume)}</span>
              </div>
              <input type="range" min="-100" max="100" value={volume} onChange={(e) => setVolume(e.target.value)} />
            </div>

            <button className="btn-secondary" onClick={handleSavePreset} title="Save Current Settings as Preset" style={{ width: '100%', marginBottom: '1.5rem', padding: '0.75rem', borderRadius: '8px', border: '1px dashed var(--border-color)', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
              <BookmarkPlus size={18} /> Save current settings as preset
            </button>

            {errorMessage && (
              <div style={{ color: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '1rem', borderRadius: '8px', border: '1px solid #ef4444', fontSize: '0.9rem', marginTop: '1rem', wordBreak: 'break-word' }}>
                <strong>Error:</strong> {errorMessage}
              </div>
            )}

            <button className="btn-generate" onClick={handleGenerate} disabled={loading || (appMode === 'single' ? !text.trim() : dialogueBlocks.every(b => !b.text.trim()))}>
              {loading ? <div className="spinner" /> : <><Play size={18} fill="currentColor" /> Generate Speech</>}
            </button>
            
            {audioUrl && (
              <div className="audio-player-wrapper" style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <audio controls src={audioUrl} className="audio-player" autoPlay onTimeUpdate={handleTimeUpdate} style={{ flex: 1 }} />
                <button className="btn-secondary" onClick={() => handleDownload(audioUrl, 'latest-speech.mp3')} title="Download Audio" style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-main)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Download size={18} /> Download
                </button>
              </div>
            )}
            
            {history.length > 0 && (
              <div className="history-section" style={{ marginTop: '2rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
                <div className="history-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}><History size={16} /> Session History</h3>
                  <button onClick={() => setHistory([])} title="Clear History" style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="history-list" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '300px', overflowY: 'auto', paddingRight: '0.5rem' }}>
                  {history.map(item => (
                    <div key={item.id} className="history-item" style={{ background: 'var(--bg-main)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '1rem' }}>
                      <div className="history-info" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        <span className="history-voice" style={{ fontWeight: 500, color: 'var(--primary-color)' }}>{item.voice}</span>
                        <span className="history-time">{item.timestamp}</span>
                      </div>
                      <p className="history-text" style={{ fontSize: '0.9rem', marginBottom: '1rem', wordBreak: 'break-word', color: 'var(--text-main)' }}>
                        {item.text.substring(0, 80)}{item.text.length > 80 ? '...' : ''}
                      </p>
                      <div className="history-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <audio controls src={item.url} style={{ height: '36px', flex: 1 }} />
                        <button onClick={() => handleDownload(item.url, `speech-${item.id}.mp3`)} style={{ background: 'var(--bg-panel)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem', cursor: 'pointer', color: 'var(--text-main)' }}>
                          <Download size={16} />
                        </button>
                        <button onClick={() => removeHistoryItem(item.id)} style={{ background: 'var(--bg-panel)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem', cursor: 'pointer', color: '#ef4444' }}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
          </div>
        </div></div>

      {audioUrl && (
        <div className="bottom-player" style={{ zIndex: 100, border: '2px solid var(--primary-color)' }}>
          <audio className="custom-audio" controls src={audioUrl} autoPlay onTimeUpdate={handleTimeUpdate} />
          <a href={audioUrl} download="vocalize_output.mp3" className="btn-download">
            <Download size={16} />
            Download
          </a>
        </div>
      )}
    </>
  );
}

export default App;
