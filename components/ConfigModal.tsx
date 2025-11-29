
import React, { useState } from 'react';
import { X, Save, ShieldAlert } from 'lucide-react';
import { AppConfig } from '../types';

interface ConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: AppConfig;
  onSave: (newConfig: AppConfig) => void;
}

const ConfigModal: React.FC<ConfigModalProps> = ({ isOpen, onClose, config, onSave }) => {
  const [localConfig, setLocalConfig] = useState<AppConfig>(config);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100 rounded-lg">
                <ShieldAlert className="w-5 h-5 text-indigo-600" />
            </div>
            <h2 className="text-lg font-bold text-slate-800">Agent Configuration</h2>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
            {/* --- THIS DIV IS NOW COMMENTED OUT --- */}
            {/* <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 text-sm text-blue-700">
                <strong>Note on API Key:</strong> The Gemini API Key is securely managed via environment variables to ensure application safety. It cannot be changed from the frontend client.
            </div> 
            */}
            {/* ------------------------------------- */}

            <div className="space-y-3">
                <label className="block text-sm font-bold text-slate-700">
                    Safety Rules & Best Practices Context
                </label>
                <p className="text-xs text-slate-500">
                    Provide specific context for the Validation Agent. Mention company standards (e.g., "Shell DEP", "Chevron CES"), specific safety requirements, or process-specific hazards.
                </p>
                <textarea 
                    className="w-full h-48 p-4 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 font-mono bg-slate-50"
                    placeholder="e.g. 1. All centrifugal pumps must have a check valve on the discharge line.&#10;2. Thermal relief valves are required on all vessels blocked in by valves.&#10;3. Control valves must have bypass lines for maintenance."
                    value={localConfig.safetyRules}
                    onChange={(e) => setLocalConfig({...localConfig, safetyRules: e.target.value})}
                />
            </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
            <button 
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition-colors"
            >
                Cancel
            </button>
            <button 
                onClick={() => {
                    onSave(localConfig);
                    onClose();
                }}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors"
            >
                <Save className="w-4 h-4" />
                Save Configuration
            </button>
        </div>
      </div>
    </div>
  );
};

export default ConfigModal;
