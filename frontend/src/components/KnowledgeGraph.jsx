import React, { useState, useEffect } from 'react';
import { Network, Users, Calendar, Tags, HelpCircle } from 'lucide-react';

export default function KnowledgeGraph({ setSelectedMeetingId, setActiveTab }) {
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [loading, setLoading] = useState(true);
  const [hoveredNodeId, setHoveredNodeId] = useState(null);
  const [selectedEntity, setSelectedEntity] = useState(null); // { id, label, type }

  const fetchGraphData = async () => {
    try {
      setLoading(true);
      const res = await fetch('http://localhost:5001/api/graph');
      if (res.ok) {
        const data = await res.json();
        setGraphData(data);
      }
    } catch (err) {
      console.error('Failed to fetch graph data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGraphData();
  }, []);

  // Separate nodes by type for columns
  const meetings = graphData.nodes.filter(n => n.type === 'meeting').sort((a, b) => new Date(b.date) - new Date(a.date));
  const topics = graphData.nodes.filter(n => n.type === 'topic');
  const people = graphData.nodes.filter(n => n.type === 'person');

  // Compute node coordinates based on columns
  // Left column: Topics | Center column: Meetings | Right column: People
  const width = 800;
  const height = Math.max(400, Math.max(meetings.length, Math.max(topics.length, people.length)) * 60 + 80);

  const getCoordinates = () => {
    const coords = {};

    // Topics: Left Column (x = 100)
    topics.forEach((node, idx) => {
      const spacing = height / (topics.length + 1);
      coords[node.id] = { x: 120, y: spacing * (idx + 1) };
    });

    // Meetings: Center Column (x = 400)
    meetings.forEach((node, idx) => {
      const spacing = height / (meetings.length + 1);
      coords[node.id] = { x: 400, y: spacing * (idx + 1) };
    });

    // People: Right Column (x = 680)
    people.forEach((node, idx) => {
      const spacing = height / (people.length + 1);
      coords[node.id] = { x: 680, y: spacing * (idx + 1) };
    });

    return coords;
  };

  const coords = getCoordinates();

  // Find linked node IDs for hover highlights
  const getConnectedNodeIds = (nodeId) => {
    const connected = new Set([nodeId]);
    graphData.links.forEach(link => {
      if (link.source === nodeId) connected.add(link.target);
      if (link.target === nodeId) connected.add(link.source);
    });
    return connected;
  };

  const activeConnectedIds = hoveredNodeId ? getConnectedNodeIds(hoveredNodeId) : null;

  const isLinkActive = (link) => {
    if (!hoveredNodeId) return true;
    return link.source === hoveredNodeId || link.target === hoveredNodeId;
  };

  const isNodeActive = (nodeId) => {
    if (!hoveredNodeId) return true;
    return activeConnectedIds.has(nodeId);
  };

  const handleNodeClick = (node) => {
    if (node.type === 'meeting') {
      setSelectedMeetingId(node.id);
      setActiveTab('meeting-detail');
    } else {
      setSelectedEntity(node);
    }
  };

  // Find meetings linked to selected topic or person
  const getLinkedMeetings = () => {
    if (!selectedEntity) return [];
    
    return graphData.links
      .filter(link => {
        // If topic or person matches target, return source (meeting)
        if (selectedEntity.type === 'topic' || selectedEntity.type === 'person') {
          return link.target === selectedEntity.id;
        }
        return false;
      })
      .map(link => {
        const meetingNode = graphData.nodes.find(n => n.id === link.source);
        return meetingNode;
      })
      .filter(Boolean);
  };

  const linkedMeetings = getLinkedMeetings();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '300px', color: 'hsl(var(--text-muted))' }}>
        <span>Generating interactive Knowledge Graph...</span>
      </div>
    );
  }

  return (
    <div className="animated-fade-in" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h3 style={{ fontSize: '20px', fontWeight: '700' }}>Synaptic Knowledge Graph</h3>
          <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '13px' }}>Explore the semantic connections between Topics, Meetings, and People.</p>
        </div>
      </div>

      {graphData.nodes.length === 0 ? (
        <div className="glass-panel" style={{ padding: '60px', textAlign: 'center', color: 'hsl(var(--text-secondary))' }}>
          <Network size={48} style={{ margin: '0 auto 16px', color: 'hsl(var(--text-muted))' }} />
          <h4 style={{ fontWeight: '600', marginBottom: '4px' }}>Graph is Empty</h4>
          <p style={{ fontSize: '13px' }}>Process a transcript first to build node connections automatically.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '24px', flexGrow: 1, minHeight: 0, overflow: 'hidden' }}>
          
          {/* Left panel: SVG Canvas */}
          <div className="glass-panel" style={{ overflow: 'auto', padding: '24px', display: 'flex', justifyContent: 'center', background: 'hsl(var(--bg-panel) / 0.3)' }}>
            <div style={{ position: 'relative', width: `${width}px`, height: `${height}px` }}>
              
              <svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0 }}>
                {/* SVG Definitions for Gradients */}
                <defs>
                  <linearGradient id="link-grad-cyan" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="hsl(var(--cyan-base))" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="hsl(var(--accent-base))" stopOpacity="0.6" />
                  </linearGradient>
                  <linearGradient id="link-grad-violet" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="hsl(var(--accent-base))" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="hsl(var(--violet-base))" stopOpacity="0.6" />
                  </linearGradient>
                </defs>

                {/* Draw links */}
                {graphData.links.map((link, idx) => {
                  const sourceCoord = coords[link.source];
                  const targetCoord = coords[link.target];

                  if (!sourceCoord || !targetCoord) return null;

                  // Determine gradient color based on target node type
                  const isTopicLink = link.target.startsWith('topic_');
                  const gradId = isTopicLink ? 'url(#link-grad-cyan)' : 'url(#link-grad-violet)';

                  const active = isLinkActive(link);
                  const strokeWidth = active && hoveredNodeId ? 2 : 1;
                  const opacity = active ? (hoveredNodeId ? 0.9 : 0.25) : 0.05;

                  // Curved Bezier path between columns
                  // Control points bend outwards slightly for a modern aesthetic
                  const dx = Math.abs(targetCoord.x - sourceCoord.x) * 0.5;
                  const pathData = `M ${sourceCoord.x} ${sourceCoord.y} C ${sourceCoord.x + (sourceCoord.x < targetCoord.x ? dx : -dx)} ${sourceCoord.y}, ${targetCoord.x + (sourceCoord.x < targetCoord.x ? -dx : dx)} ${targetCoord.y}, ${targetCoord.x} ${targetCoord.y}`;

                  return (
                    <path
                      key={idx}
                      d={pathData}
                      fill="none"
                      stroke={gradId}
                      strokeWidth={strokeWidth}
                      opacity={opacity}
                      style={{ transition: 'all 0.3s ease' }}
                    />
                  );
                })}
              </svg>

              {/* Draw Nodes as HTML elements overlays (enables hover, tooltips and clean typography easily) */}
              {graphData.nodes.map(node => {
                const coord = coords[node.id];
                if (!coord) return null;

                const active = isNodeActive(node.id);
                const isHovered = hoveredNodeId === node.id;
                
                // Color variables based on type
                let colorClass = 'tag-accent';
                let dotColor = 'hsl(var(--accent-base))';
                if (node.type === 'topic') {
                  colorClass = 'tag-cyan';
                  dotColor = 'hsl(var(--cyan-base))';
                } else if (node.type === 'person') {
                  colorClass = 'tag-violet';
                  dotColor = 'hsl(var(--violet-base))';
                }

                return (
                  <div
                    key={node.id}
                    className={`tag ${colorClass}`}
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    onClick={() => handleNodeClick(node)}
                    style={{
                      position: 'absolute',
                      left: `${coord.x}px`,
                      top: `${coord.y}px`,
                      transform: 'translate(-50%, -50%)',
                      cursor: 'pointer',
                      fontSize: '12px',
                      padding: '8px 14px',
                      borderRadius: '20px',
                      zIndex: isHovered ? 5 : 2,
                      opacity: active ? 1 : 0.25,
                      boxShadow: isHovered ? `0 0 15px ${dotColor}50` : 'none',
                      border: isHovered ? `1px solid ${dotColor}` : undefined,
                      transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                      userSelect: 'none',
                      fontWeight: '600'
                    }}
                  >
                    <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: dotColor, marginRight: '8px', display: 'inline-block' }} />
                    {node.label}
                  </div>
                );
              })}

              {/* Column Labels */}
              <div style={{ position: 'absolute', top: '10px', left: '120px', transform: 'translateX(-50%)', color: 'hsl(var(--cyan-base))', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.15em' }}>
                Topics
              </div>
              <div style={{ position: 'absolute', top: '10px', left: '400px', transform: 'translateX(-50%)', color: 'hsl(var(--accent-base))', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.15em' }}>
                Meetings
              </div>
              <div style={{ position: 'absolute', top: '10px', left: '680px', transform: 'translateX(-50%)', color: 'hsl(var(--violet-base))', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.15em' }}>
                People
              </div>
            </div>
          </div>

          {/* Right panel: Node Inspector / Detail Info */}
          <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: '700', borderBottom: '1px solid hsl(var(--color-border) / 0.5)', paddingBottom: '10px' }}>
              Synaptic Inspector
            </h4>

            {!selectedEntity ? (
              <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifySelf: 'center', justifyContent: 'center', alignItems: 'center', textAlign: 'center', color: 'hsl(var(--text-muted))', gap: '12px' }}>
                <HelpCircle size={32} />
                <p style={{ fontSize: '12px', maxWidth: '200px' }}>
                  Hover over links to trace connections. Click on any **Topic** or **Person** to view all their associated meetings.
                </p>
              </div>
            ) : (
              <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <div style={{ fontSize: '11px', color: 'hsl(var(--text-muted))', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Selected Node</div>
                  <div 
                    className={`tag ${selectedEntity.type === 'topic' ? 'tag-cyan' : 'tag-violet'}`}
                    style={{ fontSize: '14px', padding: '6px 12px', borderRadius: '8px', marginTop: '6px', fontWeight: '600' }}
                  >
                    {selectedEntity.label}
                  </div>
                </div>

                <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                  <div style={{ fontSize: '11px', color: 'hsl(var(--text-muted))', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                    Connected Meetings ({linkedMeetings.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', overflowY: 'auto', flexGrow: 1, paddingRight: '4px' }}>
                    {linkedMeetings.map(m => (
                      <div 
                        key={m.id} 
                        className="glass-panel"
                        onClick={() => {
                          setSelectedMeetingId(m.id);
                          setActiveTab('meeting-detail');
                        }}
                        style={{ 
                          padding: '10px 12px', 
                          cursor: 'pointer', 
                          background: 'hsl(var(--bg-space) / 0.5)', 
                          fontSize: '12.5px',
                          border: '1px solid hsl(var(--color-border) / 0.4)'
                        }}
                      >
                        <div style={{ fontWeight: '600', color: 'white', marginBottom: '2px' }}>{m.label}</div>
                        <div style={{ fontSize: '10px', color: 'hsl(var(--text-muted))' }}>{m.date}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <button 
                  className="btn btn-secondary" 
                  style={{ width: '100%', fontSize: '12px' }} 
                  onClick={() => setSelectedEntity(null)}
                >
                  Clear Selection
                </button>
              </div>
            )}
          </div>

        </div>
      )}
    </div>
  );
}
