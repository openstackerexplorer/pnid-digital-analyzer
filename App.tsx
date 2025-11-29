
import React, { useState } from 'react';
import { FileText, Activity, Layers, Download, RefreshCw, Zap, Eye, ShieldCheck, Settings } from 'lucide-react';
import FileUpload from './components/FileUpload';
import GraphVisualizer from './components/GraphVisualizer';
import ConfigModal from './components/ConfigModal';
import ValidationPanel from './components/ValidationPanel';
import { digitizePid, validatePidDesign } from './services/geminiService';
import { DigitizedData, ProcessingState, PidComponent, PidConnection, AppConfig, ValidationIssue } from './types';

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [data, setData] = useState<DigitizedData | null>(null);
  const [state, setState] = useState<ProcessingState>({ status: 'IDLE' });
  
  // Validation State
  const [validationIssues, setValidationIssues] = useState<ValidationIssue[]>([]);
  const [isValidationPanelOpen, setIsValidationPanelOpen] = useState(false);
  
  // Config State
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [config, setConfig] = useState<AppConfig>({
    safetyRules: "1. All pumps must have isolation valves on suction and discharge.\n2. Ensure check valves are present on pump discharge.\n3. Verify relief valves on all pressure vessels."
  });

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    const objectUrl = URL.createObjectURL(selectedFile);
    setPdfUrl(objectUrl);
    setData(null);
    setValidationIssues([]);
    setIsValidationPanelOpen(false);
    setState({ status: 'ANALYZING', message: 'Converting PDF...' });

    try {
      const reader = new FileReader();
      reader.readAsDataURL(selectedFile);
      
      reader.onload = async () => {
        const base64String = (reader.result as string).split(',')[1];
        
        setState({ status: 'ANALYZING', message: 'Identifying components...' });
        
        const result = await digitizePid(base64String);
        
        setData(result);
        setState({ status: 'COMPLETE' });
      };

      reader.onerror = () => {
        setState({ status: 'ERROR', message: 'Failed to read file' });
      };

    } catch (error) {
      console.error(error);
      setState({ status: 'ERROR', message: 'AI Digitization failed. Please try again.' });
    }
  };

  const handleRunValidation = async () => {
    if (!data) return;
    setState({ status: 'VALIDATING', message: 'Agent performing safety audit...' });
    
    try {
        const issues = await validatePidDesign(data, config.safetyRules);
        setValidationIssues(issues);
        setState({ status: 'COMPLETE' });
        setIsValidationPanelOpen(true);
    } catch (error) {
        console.error(error);
        setState({ status: 'ERROR', message: 'Validation failed.' });
    }
  };

  const handleReset = () => {
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    setFile(null);
    setPdfUrl(null);
    setData(null);
    setValidationIssues([]);
    setState({ status: 'IDLE' });
    setIsValidationPanelOpen(false);
  };

  // --- Graph Editing Handlers ---

  const handleUpdateComponent = (updatedComponent: PidComponent) => {
    if (!data) return;
    setData({
      ...data,
      components: data.components.map(c => c.id === updatedComponent.id ? updatedComponent : c)
    });
  };

  const handleDeleteComponent = (id: string) => {
    if (!data) return;
    setData({
      ...data,
      components: data.components.filter(c => c.id !== id),
      // Also remove associated connections
      connections: data.connections.filter(c => c.fromId !== id && c.toId !== id)
    });
  };

  const handleAddComponent = (x: number, y: number) => {
    if (!data) return;
    const newComponent: PidComponent = {
      id: `NEW-${Date.now()}`,
      type: 'UNKNOWN',
      label: 'New Item',
      position: { x, y }
    };
    setData({
      ...data,
      components: [...data.components, newComponent]
    });
  };

  const handleAddConnection = (fromId: string, toId: string) => {
    if (!data) return;
    if (data.connections.some(c => c.fromId === fromId && c.toId === toId)) return;

    const newConn: PidConnection = {
      id: `conn-${Date.now()}`,
      fromId,
      toId,
      type: 'LIQUID',
      direction: 'FORWARD'
    };

    setData({
      ...data,
      connections: [...data.connections, newConn]
    });
  };

  const handleUpdateConnection = (updatedConnection: PidConnection) => {
    if (!data) return;
    setData({
      ...data,
      connections: data.connections.map(c => c.id === updatedConnection.id ? updatedConnection : c)
    });
  };

  const handleDeleteConnection = (id: string) => {
    if (!data) return;
    setData({
      ...data,
      connections: data.connections.filter(c => c.id !== id)
    });
  };

  const downloadJson = () => {
      if(!data) return;
      const jsonString = `data:text/json;chatset=utf-8,${encodeURIComponent(
        JSON.stringify({ ...data, validationIssues }, null, 2)
      )}`;
      const link = document.createElement("a");
      link.href = jsonString;
      link.download = `pid-digital-twin-${Date.now()}.json`;
      link.click();
  };

  // Highlight helper (simplistic implementation via selecting id in graph visualizer logic if we had exposed it, 
  // but for now we just rely on the user visually matching. 
  // Ideally GraphVisualizer would take a 'highlightedId' prop, but we only have selectedId there.
  // We can simulate selecting by passing selectedId prop if we lift state up, but GraphVisualizer manages its own selection mostly.
  // We will leave the selection logic as internal to Visualizer for now, but in a real app we would lift selection state.)

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans h-screen overflow-hidden">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 z-40 shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-600 rounded-lg shadow-sm">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">P&ID Digitizer <span className="text-blue-600">AI</span></h1>
          </div>
          <div className="flex items-center gap-3">
             <button 
                onClick={() => setIsConfigOpen(true)}
                className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors px-3 py-2 rounded-md hover:bg-slate-100"
             >
               <Settings className="w-4 h-4" />
               Config
             </button>
             
             {state.status === 'COMPLETE' && (
                <>
                  <div className="h-6 w-px bg-slate-200 mx-1"></div>
                  <button 
                    onClick={handleRunValidation}
                    className="flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition-colors px-3 py-2 rounded-md border border-indigo-200"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Safety Check
                  </button>
                  <button 
                    onClick={downloadJson}
                    className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors px-3 py-2 rounded-md hover:bg-slate-50"
                  >
                    <Download className="w-4 h-4" />
                    Export
                  </button>
                  <button 
                    onClick={handleReset}
                    className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-red-600 transition-colors px-3 py-2 rounded-md hover:bg-red-50"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Reset
                  </button>
                </>
             )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full overflow-hidden flex flex-col relative">
        
        {/* State: IDLE / Upload */}
        {!file && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 overflow-y-auto animate-in fade-in duration-700">
             <div className="max-w-xl space-y-4 text-center">
              <br/> 
               <h2 className="text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
                
                 Transform Static P&IDs into <br/><span className="text-blue-600">Digital Twins</span>
               </h2>
               <p className="text-lg text-slate-500 leading-relaxed">
                 Upload your engineering diagrams. Our AI extracts components, identifies flow directions, and creates an editable digital model instantly.
               </p>
             </div>
             <FileUpload onFileSelect={handleFileSelect} isProcessing={state.status === 'ANALYZING'} />
             
             {/* Features Grid */}
             <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12 w-full max-w-4xl text-left">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:border-blue-200 transition-colors">
                  <Activity className="w-8 h-8 text-blue-500 mb-4" />
                  <h3 className="font-semibold text-slate-900 mb-2">Smart Flow Analysis</h3>
                  <p className="text-sm text-slate-500">Automatically traces pipe lines and determines flow direction between units with computer vision.</p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:border-indigo-200 transition-colors">
                  <ShieldCheck className="w-8 h-8 text-indigo-500 mb-4" />
                  <h3 className="font-semibold text-slate-900 mb-2">Safety Validator</h3>
                  <p className="text-sm text-slate-500">Autonomous agent checks your diagram against best practices and safety standards.</p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:border-emerald-200 transition-colors">
                  <Download className="w-8 h-8 text-emerald-500 mb-4" />
                  <h3 className="font-semibold text-slate-900 mb-2">Structured Export</h3>
                  <p className="text-sm text-slate-500">Download clean, standard JSON data ready for your asset management systems.</p>
                </div>
             </div>
          </div>
        )}

        {/* State: Processing or Complete */}
        {file && (
          <div className="flex-1 flex flex-col relative bg-slate-100">
            {/* Status Bar */}
            <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-50 flex items-center justify-center pointer-events-none">
               {(state.status === 'ANALYZING' || state.status === 'VALIDATING') && (
                 <div className="flex items-center gap-3 text-blue-600 bg-white/90 backdrop-blur px-6 py-3 rounded-full border border-blue-100 shadow-lg pointer-events-auto">
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span className="text-sm font-medium">{state.message}</span>
                 </div>
               )}
               {state.status === 'ERROR' && (
                  <div className="text-red-600 bg-white/90 backdrop-blur px-6 py-3 rounded-full border border-red-100 shadow-lg pointer-events-auto flex items-center gap-2">
                      <span className="font-bold">Error:</span> {state.message}
                  </div>
               )}
            </div>

            {/* Main Full Screen Canvas */}
            <div className="flex-1 relative w-full h-full overflow-hidden">
                {data ? (
                     <GraphVisualizer 
                        data={data}
                        onUpdateComponent={handleUpdateComponent}
                        onDeleteComponent={handleDeleteComponent}
                        onAddComponent={handleAddComponent}
                        onAddConnection={handleAddConnection}
                        onUpdateConnection={handleUpdateConnection}
                        onDeleteConnection={handleDeleteConnection}
                        isFullScreen={true}
                        onToggleFullScreen={() => {}}
                     />
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 bg-slate-50">
                    {state.status === 'ANALYZING' ? (
                      <div className="flex flex-col items-center animate-pulse">
                         <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mb-6">
                            <Activity className="w-10 h-10 text-blue-500" />
                         </div>
                         <p className="text-lg font-medium text-slate-600">Digitizing your P&ID...</p>
                         <p className="text-sm text-slate-400 mt-2">This may take up to 30 seconds</p>
                      </div>
                    ) : (
                       state.status === 'ERROR' && (
                        <div className="flex flex-col items-center">
                           <p className="text-lg font-medium text-slate-500 mb-4">Digitization failed.</p>
                           <button onClick={handleReset} className="text-blue-600 hover:underline">Try another file</button>
                        </div>
                       )
                    )}
                  </div>
                )}
            </div>

            {/* Validation Panel */}
            <ValidationPanel 
                isOpen={isValidationPanelOpen} 
                onClose={() => setIsValidationPanelOpen(false)}
                issues={validationIssues}
                onSelectIssue={(compId) => {
                    // In a full implementation, this would trigger selection in GraphVisualizer
                    console.log("Selected issue for component:", compId);
                }}
            />

            {/* Bottom Panel Info */}
            {data && !isValidationPanelOpen && (
                <div className="absolute bottom-6 left-6 z-40 pointer-events-none">
                    <div className="bg-white/90 backdrop-blur-sm border border-slate-200 rounded-lg shadow-lg p-4 pointer-events-auto max-w-sm">
                         <div className="flex items-center gap-3 mb-2">
                            <div className="p-2 bg-slate-100 rounded">
                              <FileText className="w-5 h-5 text-slate-600" />
                            </div>
                            <div>
                              <h3 className="font-semibold text-sm text-slate-900 truncate max-w-[200px]">{file.name}</h3>
                              <p className="text-xs text-slate-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                            </div>
                         </div>
                         <div className="text-xs text-slate-500 space-y-1">
                            <p><strong>{data.components.length}</strong> components identified</p>
                            <p><strong>{data.connections.length}</strong> flow lines traced</p>
                         </div>
                    </div>
                </div>
            )}
          </div>
        )}

        <ConfigModal 
            isOpen={isConfigOpen} 
            onClose={() => setIsConfigOpen(false)} 
            config={config}
            onSave={setConfig}
        />
      </main>
    </div>
  );
}

export default App;
