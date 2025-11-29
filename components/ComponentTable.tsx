import React from 'react';
import { PidComponent } from '../types';

interface ComponentTableProps {
  components: PidComponent[];
}

const ComponentTable: React.FC<ComponentTableProps> = ({ components }) => {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left text-slate-600">
        <thead className="text-xs text-slate-700 uppercase bg-slate-100">
          <tr>
            <th className="px-4 py-3 rounded-tl-lg">ID</th>
            <th className="px-4 py-3">Label</th>
            <th className="px-4 py-3">Type</th>
            <th className="px-4 py-3 rounded-tr-lg">Description</th>
          </tr>
        </thead>
        <tbody>
          {components.map((component, idx) => (
            <tr key={component.id + idx} className="bg-white border-b hover:bg-slate-50">
              <td className="px-4 py-3 font-medium text-slate-900">{component.id}</td>
              <td className="px-4 py-3">{component.label}</td>
              <td className="px-4 py-3">
                <span className={`px-2 py-1 rounded-full text-xs font-medium
                  ${component.type === 'VALVE' ? 'bg-amber-100 text-amber-800' : 
                    component.type === 'PUMP' ? 'bg-red-100 text-red-800' :
                    component.type === 'TANK' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }
                `}>
                  {component.type}
                </span>
              </td>
              <td className="px-4 py-3 text-slate-500">{component.description || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ComponentTable;
