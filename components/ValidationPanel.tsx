
import React from 'react';
import { AlertTriangle, Info, AlertOctagon, X } from 'lucide-react';
import { ValidationIssue } from '../types';

interface ValidationPanelProps {
  issues: ValidationIssue[];
  isOpen: boolean;
  onClose: () => void;
  onSelectIssue: (componentId?: string, connectionId?: string) => void;
}

const ValidationPanel: React.FC<ValidationPanelProps> = ({ issues, isOpen, onClose, onSelectIssue }) => {
  if (!isOpen) return null;

  return (
    <div className="absolute top-4 right-4 bottom-4 w-96 bg-white rounded-xl shadow-2xl border border-slate-200 z-30 flex flex-col animate-in slide-in-from-right-4">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 rounded-t-xl">
        <div className="flex items-center gap-2">
            <div className="bg-orange-100 p-1.5 rounded-md">
                <AlertTriangle className="w-5 h-5 text-orange-600" />
            </div>
            <div>
                <h3 className="font-bold text-slate-800 text-sm">Safety Report</h3>
                <p className="text-xs text-slate-500">{issues.length} issues found</p>
            </div>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {issues.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-center">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-3">
                    <Info className="w-6 h-6 text-green-600" />
                </div>
                <p className="text-sm font-medium text-slate-800">No issues found!</p>
                <p className="text-xs text-slate-500 mt-1">The Digital Twin passed the validation check based on provided rules.</p>
            </div>
        ) : (
            issues.map((issue) => (
                <div 
                    key={issue.id} 
                    onClick={() => onSelectIssue(issue.componentId, issue.connectionId)}
                    className="group p-4 rounded-lg border border-slate-100 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer bg-white"
                >
                    <div className="flex items-start gap-3">
                        <div className="mt-0.5 shrink-0">
                            {issue.severity === 'CRITICAL' && <AlertOctagon className="w-4 h-4 text-red-500" />}
                            {issue.severity === 'WARNING' && <AlertTriangle className="w-4 h-4 text-orange-500" />}
                            {issue.severity === 'INFO' && <Info className="w-4 h-4 text-blue-500" />}
                        </div>
                        <div className="space-y-1">
                            <h4 className={`text-sm font-bold ${
                                issue.severity === 'CRITICAL' ? 'text-red-700' :
                                issue.severity === 'WARNING' ? 'text-orange-700' :
                                'text-blue-700'
                            }`}>
                                {issue.title}
                            </h4>
                            <p className="text-xs text-slate-600 leading-relaxed">{issue.description}</p>
                            
                            <div className="pt-2 mt-2 border-t border-slate-100">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Recommendation</span>
                                <p className="text-xs text-slate-700 mt-0.5 font-medium">{issue.recommendation}</p>
                            </div>
                        </div>
                    </div>
                </div>
            ))
        )}
      </div>
    </div>
  );
};

export default ValidationPanel;
