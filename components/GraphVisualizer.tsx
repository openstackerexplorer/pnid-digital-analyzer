import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { DigitizedData, PidComponent, PidConnection } from '../types';
import { MousePointer, Move, Trash2, Link as LinkIcon, Edit2, CornerDownRight, RefreshCcw } from 'lucide-react';

interface GraphVisualizerProps {
  data: DigitizedData;
  onUpdateComponent: (component: PidComponent) => void;
  onDeleteComponent: (id: string) => void;
  onAddComponent: (x: number, y: number) => void;
  onAddConnection: (fromId: string, toId: string) => void;
  onUpdateConnection: (connection: PidConnection) => void;
  onDeleteConnection: (id: string) => void;
  isFullScreen: boolean;
  onToggleFullScreen: () => void;
}

type ToolMode = 'SELECT' | 'MOVE' | 'CONNECT';

const GraphVisualizer: React.FC<GraphVisualizerProps> = ({ 
  data, 
  onUpdateComponent, 
  onDeleteComponent,
  onAddComponent,
  onAddConnection,
  onUpdateConnection,
  onDeleteConnection,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 1200, height: 800 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<'COMPONENT' | 'CONNECTION' | null>(null);
  const [toolMode, setToolMode] = useState<ToolMode>('MOVE');
  
  // Property Editing State
  const [editLabel, setEditLabel] = useState("");
  const [editType, setEditType] = useState("");
  const [isCustomType, setIsCustomType] = useState(false);

  // Update dimensions
  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight
        });
      }
    };
    window.addEventListener('resize', updateDimensions);
    updateDimensions();
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  // Update local edit state when selection changes
  useEffect(() => {
    if (selectedId) {
      if (selectedType === 'COMPONENT') {
        const c = data.components.find(x => x.id === selectedId);
        if (c) {
          setEditLabel(c.label);
          setEditType(c.type);
          setIsCustomType(!['VALVE', 'PUMP', 'TANK', 'INSTRUMENT', 'EXCHANGER', 'PIPE_CONNECTOR', 'UNKNOWN'].includes(c.type));
        }
      } else if (selectedType === 'CONNECTION') {
        const c = data.connections.find(x => x.id === selectedId);
        if (c) {
          setEditLabel(c.label || "");
          setEditType(c.type);
          setIsCustomType(!['LIQUID', 'GAS', 'SIGNAL'].includes(c.type));
        }
      }
    }
  }, [selectedId, selectedType, data]);

  // Main D3 Rendering
  useEffect(() => {
    if (!svgRef.current || !data) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const { width, height } = dimensions;

    // --- Definitions ---
    const defs = svg.append("defs");
    
    // Markers
    const createMarker = (id: string, color: string) => {
      defs.append("marker")
        .attr("id", id)
        .attr("viewBox", "0 -5 10 10")
        .attr("refX", 28) // Offset to not overlap node
        .attr("refY", 0)
        .attr("markerWidth", 8)
        .attr("markerHeight", 8)
        .attr("orient", "auto")
        .append("path")
        .attr("d", "M0,-5L10,0L0,5")
        .attr("fill", color);
    };

    createMarker("arrowhead", "#64748b");
    createMarker("arrowhead-selected", "#2563eb");
    createMarker("arrowhead-reverse", "#64748b"); 

    // Grid Pattern
    const pattern = defs.append("pattern")
        .attr("id", "grid")
        .attr("width", 50)
        .attr("height", 50)
        .attr("patternUnits", "userSpaceOnUse");
    
    pattern.append("path")
        .attr("d", "M 50 0 L 0 0 0 50")
        .attr("fill", "none")
        .attr("stroke", "#e2e8f0")
        .attr("stroke-width", 1);

    // --- Background ---
    const bgGroup = svg.append("g").attr("class", "background");
    bgGroup.append("rect")
        .attr("width", "100%")
        .attr("height", "100%")
        .attr("fill", "url(#grid)");

    // --- Main Graph Container ---
    const g = svg.append("g");

    // Define extended type for nodes to support D3 drag properties
    type GraphNode = PidComponent & { 
        x: number; 
        y: number; 
        _tempX?: number; 
        _tempY?: number; 
    };

    // --- Coordinate Mapping ---
    // We assume 0-100 coordinates.
    // To maintain aspect ratio better, we can use the smaller dimension scaling or just stretch.
    // Sticking to stretch for full screen usage as per user request to "fill layout".
    const nodes: GraphNode[] = data.components.map(c => ({
      ...c,
      x: (c.position.x / 100) * width,
      y: (c.position.y / 100) * height
    }));

    const links = data.connections.map(c => {
      const source = nodes.find(n => n.id === c.fromId);
      const target = nodes.find(n => n.id === c.toId);
      return { ...c, source, target };
    }).filter(l => l.source && l.target) as (PidConnection & { source: GraphNode, target: GraphNode })[];

    // --- Draw Links ---
    // Group for links to ensure they are below nodes
    const linkGroup = g.append("g").attr("class", "links");

    // Interaction Line (invisible thick line for easier clicking)
    linkGroup.selectAll(".link-hit")
      .data(links)
      .join("path")
      .attr("class", "link-hit")
      .attr("d", d => `M${d.source.x},${d.source.y} L${d.target.x},${d.target.y}`)
      .attr("stroke", "transparent")
      .attr("stroke-width", 15)
      .attr("fill", "none")
      .attr("cursor", "pointer")
      .on("click", (event, d) => {
        event.stopPropagation();
        setSelectedId(d.id);
        setSelectedType('CONNECTION');
      });

    // Visible Line
    linkGroup.selectAll(".link-visible")
      .data(links)
      .join("path")
      .attr("class", "link-visible")
      .attr("d", d => `M${d.source.x},${d.source.y} L${d.target.x},${d.target.y}`)
      .attr("stroke", d => d.id === selectedId ? "#2563eb" : "#475569")
      .attr("stroke-width", d => d.id === selectedId ? 3 : 2)
      .attr("stroke-dasharray", d => d.type === 'SIGNAL' ? "4,4" : "none")
      .attr("marker-end", d => {
         if (d.direction === 'REVERSE') return "none";
         return d.id === selectedId ? "url(#arrowhead-selected)" : "url(#arrowhead)";
      })
      .attr("marker-start", d => {
         if (d.direction === 'REVERSE') return d.id === selectedId ? "url(#arrowhead-selected)" : "url(#arrowhead)";
         if (d.direction === 'BIDIRECTIONAL') return d.id === selectedId ? "url(#arrowhead-selected)" : "url(#arrowhead)";
         return "none";
      })
      .attr("fill", "none")
      .attr("pointer-events", "none"); // Let clicks pass to hit area

    // Link Labels (e.g. "HWL-1-100")
    const linkLabelGroup = g.append("g").attr("class", "link-labels");
    
    const linkLabelNodes = linkLabelGroup.selectAll("g")
      .data(links.filter(l => l.label))
      .join("g")
      .attr("transform", d => {
        const mx = (d.source.x + d.target.x) / 2;
        const my = (d.source.y + d.target.y) / 2;
        return `translate(${mx},${my})`;
      })
      .attr("cursor", "pointer")
      .on("click", (event, d) => {
        event.stopPropagation();
        setSelectedId(d.id);
        setSelectedType('CONNECTION');
      });

    linkLabelNodes.append("rect")
      .attr("x", d => -((d.label?.length || 0) * 3.5) - 4)
      .attr("y", -8)
      .attr("width", d => ((d.label?.length || 0) * 7) + 8)
      .attr("height", 16)
      .attr("fill", "white")
      .attr("stroke", d => d.id === selectedId ? "#2563eb" : "#cbd5e1")
      .attr("rx", 2);

    linkLabelNodes.append("text")
      .text(d => d.label || "")
      .attr("dy", 3)
      .attr("text-anchor", "middle")
      .attr("class", "text-[10px] font-mono fill-slate-700 select-none pointer-events-none");


    // --- Draw Nodes ---
    const nodeGroup = g.append("g").attr("class", "nodes")
      .selectAll("g")
      .data(nodes)
      .join("g")
      .attr("transform", d => `translate(${d.x},${d.y})`)
      .attr("cursor", toolMode === 'MOVE' ? "grab" : toolMode === 'CONNECT' ? "crosshair" : "default")
      .on("click", (event, d) => {
        event.stopPropagation();
        setSelectedId(d.id);
        setSelectedType('COMPONENT');
      });

    // Selection Halo
    nodeGroup.append("circle")
      .attr("r", 28)
      .attr("fill", "white")
      .attr("fill-opacity", 0)
      .attr("stroke", d => d.id === selectedId ? "#2563eb" : "none")
      .attr("stroke-width", 2)
      .attr("stroke-dasharray", "4,2");

    // Component Body
    nodeGroup.append("circle")
      .attr("r", 20)
      .attr("fill", d => {
        switch(d.type) {
           case 'TANK': return '#dbeafe';
           case 'PUMP': return '#fee2e2';
           case 'VALVE': return '#fef3c7';
           case 'INSTRUMENT': return '#f3e8ff';
           default: return '#f1f5f9';
        }
      })
      .attr("stroke", d => {
        switch(d.type) {
           case 'TANK': return '#2563eb';
           case 'PUMP': return '#dc2626';
           case 'VALVE': return '#d97706';
           case 'INSTRUMENT': return '#7c3aed';
           default: return '#64748b';
        }
      })
      .attr("stroke-width", 2)
      .attr("class", "shadow-sm");

    // Icon / Text
    nodeGroup.append("text")
      .text(d => {
         // Simple icon mapping via text
         if (d.type === 'VALVE') return '⧈';
         if (d.type === 'PUMP') return '◎';
         if (d.type === 'TANK') return '☐';
         if (d.type === 'INSTRUMENT') return '⊕';
         return d.type.substring(0,2).toUpperCase();
      })
      .attr("dy", 5)
      .attr("text-anchor", "middle")
      .attr("class", "text-[14px] font-bold fill-slate-700 pointer-events-none select-none");

    // Label Badge
    const labelGroup = nodeGroup.append("g")
      .attr("transform", "translate(0, -32)");

    labelGroup.append("rect")
      .attr("x", d => -(d.label.length * 4) - 6)
      .attr("y", -10)
      .attr("width", d => (d.label.length * 8) + 12)
      .attr("height", 18)
      .attr("rx", 9)
      .attr("fill", "rgba(255, 255, 255, 0.95)")
      .attr("stroke", "#94a3b8")
      .attr("stroke-width", 1);

    labelGroup.append("text")
      .text(d => d.label)
      .attr("dy", 3)
      .attr("text-anchor", "middle")
      .attr("class", "text-[11px] font-bold fill-slate-800 select-none");


    // --- Interactions ---

    // Zoom
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 5])
      .on("zoom", (event) => {
        g.attr("transform", event.transform);
        bgGroup.attr("transform", event.transform); 
      });
    
    svg.call(zoom).on("dblclick.zoom", null);

    // Drag (Move Nodes)
    if (toolMode === 'MOVE') {
      const drag = d3.drag<SVGGElement, GraphNode>()
        .on("start", (event, d) => {
           d3.select(event.sourceEvent.target).attr("cursor", "grabbing");
           event.sourceEvent.stopPropagation();
        })
        .on("drag", (event, d) => {
          const transform = d3.zoomTransform(svg.node() as Element);
          const newX = (event.x - transform.x) / transform.k;
          const newY = (event.y - transform.y) / transform.k;
          
          d3.select(event.sourceEvent.target.closest("g")).attr("transform", `translate(${newX},${newY})`);
          
          // Fast visual update for links (full React render happens on end)
          const nodeLinks = links.filter(l => l.source.id === d.id || l.target.id === d.id);
          nodeLinks.forEach(l => {
             const sx = l.source.id === d.id ? newX : l.source.x;
             const sy = l.source.id === d.id ? newY : l.source.y;
             const tx = l.target.id === d.id ? newX : l.target.x;
             const ty = l.target.id === d.id ? newY : l.target.y;
             // We can't easily select the specific path element here without ID, so we rely on React re-render for lines mostly,
             // or we would need to select by ID if performance was critical.
             // Given the request complexity, we'll just set temp vars and let onEnd handle the heavy lift.
          });
          
          d._tempX = newX;
          d._tempY = newY;
        })
        .on("end", (event, d) => {
           d3.select(event.sourceEvent.target).attr("cursor", "grab");
           if (d._tempX !== undefined && d._tempY !== undefined) {
             const newXPct = (d._tempX / width) * 100;
             const newYPct = (d._tempY / height) * 100;
             onUpdateComponent({
               ...d,
               position: { x: Math.max(0, newXPct), y: Math.max(0, newYPct) }
             });
             delete d._tempX;
             delete d._tempY;
           }
        });

      nodeGroup.call(drag);
    }

    // Connect Behavior
    if (toolMode === 'CONNECT') {
       let dragLine: d3.Selection<SVGLineElement, unknown, null, undefined> | null = null;
       let startNodeId: string | null = null;

       const connectDrag = d3.drag<SVGGElement, GraphNode>()
        .on("start", (event, d) => {
          startNodeId = d.id;
          dragLine = g.append("line")
            .attr("stroke", "#2563eb")
            .attr("stroke-width", 2)
            .attr("stroke-dasharray", "4,4")
            .attr("x1", d.x).attr("y1", d.y)
            .attr("x2", d.x).attr("y2", d.y);
          event.sourceEvent.stopPropagation();
        })
        .on("drag", (event) => {
           if (dragLine) {
             const transform = d3.zoomTransform(svg.node() as Element);
             const mouseX = (event.sourceEvent.offsetX - transform.x) / transform.k;
             const mouseY = (event.sourceEvent.offsetY - transform.y) / transform.k;
             dragLine.attr("x2", mouseX).attr("y2", mouseY);
           }
        })
        .on("end", (event) => {
           dragLine?.remove();
           dragLine = null;
           
           const transform = d3.zoomTransform(svg.node() as Element);
           const mouseX = (event.sourceEvent.offsetX - transform.x) / transform.k;
           const mouseY = (event.sourceEvent.offsetY - transform.y) / transform.k;

           const targetNode = nodes.find(n => {
             const dist = Math.sqrt(Math.pow(n.x - mouseX, 2) + Math.pow(n.y - mouseY, 2));
             return dist < 30 && n.id !== startNodeId;
           });

           if (targetNode && startNodeId) {
             onAddConnection(startNodeId, targetNode.id);
           }
           startNodeId = null;
        });

       nodeGroup.call(connectDrag);
    }

    // Background Click
    svg.on("click", (event) => {
      if (event.target === svg.node() || event.target.tagName === 'rect') {
        setSelectedId(null);
        setSelectedType(null);
      }
    });

    // Add Component
    svg.on("dblclick", (event) => {
        if (event.target === svg.node() || event.target.tagName === 'rect') {
            const transform = d3.zoomTransform(svg.node() as Element);
            const mx = (event.offsetX - transform.x) / transform.k;
            const my = (event.offsetY - transform.y) / transform.k;
            const xPct = (mx / width) * 100;
            const yPct = (my / height) * 100;
            onAddComponent(xPct, yPct);
        }
    });

  }, [data, dimensions, toolMode, selectedId, onUpdateComponent, onAddConnection, onAddComponent]);


  // --- Property Panel Helpers ---
  
  const handleSave = () => {
      if (selectedType === 'COMPONENT' && selectedId) {
          const comp = data.components.find(c => c.id === selectedId);
          if (comp) {
              onUpdateComponent({ ...comp, label: editLabel, type: editType });
          }
      } else if (selectedType === 'CONNECTION' && selectedId) {
          const conn = data.connections.find(c => c.id === selectedId);
          if (conn) {
              onUpdateConnection({ ...conn, label: editLabel, type: editType });
          }
      }
  };

  const handleDelete = () => {
    if (selectedType === 'COMPONENT' && selectedId) {
      onDeleteComponent(selectedId);
      setSelectedId(null);
    } else if (selectedType === 'CONNECTION' && selectedId) {
        onDeleteConnection(selectedId);
        setSelectedId(null);
    }
  };

  const handleReverseDirection = () => {
      if (selectedType === 'CONNECTION' && selectedId) {
          const conn = data.connections.find(c => c.id === selectedId);
          if (conn) {
              let newDir: any = 'FORWARD';
              if (conn.direction === 'FORWARD') newDir = 'REVERSE';
              else if (conn.direction === 'REVERSE') newDir = 'BIDIRECTIONAL';
              else if (conn.direction === 'BIDIRECTIONAL') newDir = 'FORWARD';
              onUpdateConnection({ ...conn, direction: newDir });
          }
      }
  }

  const standardComponentTypes = ['VALVE', 'PUMP', 'TANK', 'INSTRUMENT', 'EXCHANGER', 'PIPE_CONNECTOR', 'UNKNOWN'];
  const standardConnectionTypes = ['LIQUID', 'GAS', 'SIGNAL'];

  return (
    <div 
        ref={containerRef} 
        className="w-full h-full bg-slate-50 relative overflow-hidden"
    >
      {/* Toolbar */}
      <div className="absolute top-6 left-6 flex flex-col gap-2 bg-white p-1.5 rounded-lg shadow-md border border-slate-200 z-10">
        <button title="Select / Pan" onClick={() => setToolMode('SELECT')} className={`p-2.5 rounded-md transition-all ${toolMode === 'SELECT' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-100'}`}>
          <MousePointer className="w-5 h-5" />
        </button>
        <button title="Move Nodes" onClick={() => setToolMode('MOVE')} className={`p-2.5 rounded-md transition-all ${toolMode === 'MOVE' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-100'}`}>
          <Move className="w-5 h-5" />
        </button>
        <button title="Connect" onClick={() => setToolMode('CONNECT')} className={`p-2.5 rounded-md transition-all ${toolMode === 'CONNECT' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-100'}`}>
          <LinkIcon className="w-5 h-5" />
        </button>
      </div>

      {/* Helper Toast */}
      <div className="absolute top-6 left-24 pointer-events-none select-none z-10">
          <div className="bg-white/80 backdrop-blur border border-slate-200 px-4 py-2 rounded-full shadow-sm text-xs font-medium text-slate-600 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            {toolMode === 'SELECT' && "Pan: Drag background • Zoom: Scroll"}
            {toolMode === 'MOVE' && "Drag components to reposition • Dbl-Click background to add new"}
            {toolMode === 'CONNECT' && "Drag from one component to another"}
          </div>
      </div>

      {/* Properties Panel */}
      {selectedId && (
          <div className="absolute top-6 right-6 w-80 bg-white rounded-xl shadow-xl border border-slate-200 z-10 animate-in fade-in slide-in-from-right-4 overflow-hidden">
              <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 flex justify-between items-center">
                  <h3 className="font-semibold text-slate-800 text-sm">
                    {selectedType === 'COMPONENT' ? 'Component Properties' : 'Connection Properties'}
                  </h3>
                  <button onClick={handleDelete} className="text-slate-400 hover:text-red-500 transition-colors p-1" title="Delete">
                      <Trash2 className="w-4 h-4" />
                  </button>
              </div>

              <div className="p-4 space-y-4">
                  {/* Common: Label & Type */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Label / Tag</label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        value={editLabel}
                        onChange={(e) => {
                            setEditLabel(e.target.value);
                            // Auto-save on change or require button? Auto-save is smoother
                            if (selectedType === 'COMPONENT') {
                                const c = data.components.find(x => x.id === selectedId);
                                if(c) onUpdateComponent({...c, label: e.target.value});
                            } else {
                                const c = data.connections.find(x => x.id === selectedId);
                                if(c) onUpdateConnection({...c, label: e.target.value});
                            }
                        }}
                        className="w-full text-sm border border-slate-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        placeholder={selectedType === 'CONNECTION' ? "e.g. HWL-1-100" : "e.g. P-101"}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex justify-between">
                        <span>Category</span>
                        <button 
                            onClick={() => setIsCustomType(!isCustomType)}
                            className="text-blue-600 hover:text-blue-700 text-[10px] font-medium"
                        >
                            {isCustomType ? "Select Standard" : "Add Custom"}
                        </button>
                    </label>
                    
                    {isCustomType ? (
                        <input 
                            type="text"
                            value={editType}
                            onChange={(e) => {
                                setEditType(e.target.value);
                                if (selectedType === 'COMPONENT') {
                                    const c = data.components.find(x => x.id === selectedId);
                                    if(c) onUpdateComponent({...c, type: e.target.value});
                                } else {
                                    const c = data.connections.find(x => x.id === selectedId);
                                    if(c) onUpdateConnection({...c, type: e.target.value});
                                }
                            }}
                            className="w-full text-sm border border-slate-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-blue-50"
                            placeholder="Enter custom type..."
                        />
                    ) : (
                        <select 
                            value={editType}
                            onChange={(e) => {
                                setEditType(e.target.value);
                                if (selectedType === 'COMPONENT') {
                                    const c = data.components.find(x => x.id === selectedId);
                                    if(c) onUpdateComponent({...c, type: e.target.value});
                                } else {
                                    const c = data.connections.find(x => x.id === selectedId);
                                    if(c) onUpdateConnection({...c, type: e.target.value});
                                }
                            }}
                            className="w-full text-sm border border-slate-300 rounded-md px-3 py-2 bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        >
                            {(selectedType === 'COMPONENT' ? standardComponentTypes : standardConnectionTypes).map(t => (
                                <option key={t} value={t}>{t}</option>
                            ))}
                        </select>
                    )}
                  </div>

                  {/* Connection Specific: Direction */}
                  {selectedType === 'CONNECTION' && (
                       <div className="space-y-1 pt-2 border-t border-slate-100">
                           <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Flow Direction</label>
                           <div className="flex items-center gap-2">
                               <button 
                                  onClick={handleReverseDirection}
                                  className="flex items-center gap-2 w-full justify-center px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-md text-sm font-medium text-slate-700 transition-colors"
                               >
                                  <RefreshCcw className="w-4 h-4" />
                                  <span>
                                      {data.connections.find(c => c.id === selectedId)?.direction || 'FORWARD'}
                                  </span>
                               </button>
                           </div>
                           <p className="text-[10px] text-slate-400 text-center pt-1">Click to cycle: Forward → Reverse → Bidirectional</p>
                       </div>
                  )}

                  {/* Component Specific: Coords */}
                  {selectedType === 'COMPONENT' && (
                        <div className="pt-2 border-t border-slate-100 mt-2">
                             <div className="flex justify-between text-xs text-slate-400 font-mono">
                                 <span>X: {data.components.find(c => c.id === selectedId)?.position.x.toFixed(1)}%</span>
                                 <span>Y: {data.components.find(c => c.id === selectedId)?.position.y.toFixed(1)}%</span>
                             </div>
                        </div>
                  )}
              </div>
          </div>
      )}

      {/* Canvas */}
      <svg ref={svgRef} width="100%" height="100%" className="block touch-none"></svg>
    </div>
  );
};

export default GraphVisualizer;