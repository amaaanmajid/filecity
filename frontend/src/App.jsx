import { useState, useCallback, useEffect } from 'react'
import CityScene from './CityScene'
import ChatPanel from './ChatPanel'
import { scanPath, fetchGraph, fetchNode } from './api'

const EXT_COLORS = {
  py: '#3b82f6', js: '#eab308', jsx: '#eab308', ts: '#3b82f6', tsx: '#3b82f6',
  md: '#f1f5f9', png: '#22c55e', jpg: '#22c55e', mp4: '#ef4444',
  pdf: '#f97316', zip: '#a855f7', json: '#06b6d4', html: '#f97316', css: '#818cf8',
}

function formatBytes(bytes) {
  if (!bytes) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`
}

function Sidebar({ node, onClose }) {
  if (!node) return null
  const isFile = node.type === 'File'
  return (
    <div className="absolute top-4 left-4 w-64 bg-[#111118] border border-[#1e1e2e] rounded-2xl p-4 shadow-xl z-10">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full flex-shrink-0"
            style={{ background: isFile ? (EXT_COLORS[node.extension] || '#6b7280') : '#4b5563' }}
          />
          <span className="text-sm font-semibold text-slate-200 truncate">{node.name}</span>
        </div>
        <button onClick={onClose} className="text-slate-500 hover:text-slate-300 text-lg leading-none">×</button>
      </div>
      <div className="space-y-1.5 text-xs text-slate-400">
        <div className="flex justify-between">
          <span>Type</span>
          <span className="text-slate-300">{node.type}</span>
        </div>
        {isFile && (
          <>
            <div className="flex justify-between">
              <span>Extension</span>
              <span className="text-slate-300">.{node.extension || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span>Size</span>
              <span className="text-slate-300">{formatBytes(node.size)}</span>
            </div>
          </>
        )}
        {!isFile && (
          <div className="flex justify-between">
            <span>Children</span>
            <span className="text-slate-300">{node.child_count ?? '—'}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span>Depth</span>
          <span className="text-slate-300">{node.depth}</span>
        </div>
        {node.modified && (
          <div className="flex justify-between">
            <span>Modified</span>
            <span className="text-slate-300">{new Date(node.modified).toLocaleDateString()}</span>
          </div>
        )}
        <div className="mt-2 pt-2 border-t border-[#1e1e2e] break-all text-slate-500 leading-relaxed">
          {node.path}
        </div>
      </div>
    </div>
  )
}

function Legend() {
  const items = [
    { color: '#3b82f6', label: 'Python / TS' },
    { color: '#eab308', label: 'JS / JSX' },
    { color: '#22c55e', label: 'Images' },
    { color: '#ef4444', label: 'Video' },
    { color: '#f97316', label: 'PDF / HTML' },
    { color: '#a855f7', label: 'Archives' },
    { color: '#06b6d4', label: 'Data' },
    { color: '#6b7280', label: 'Other' },
  ]
  return (
    <div className="absolute bottom-4 left-4 bg-[#111118] border border-[#1e1e2e] rounded-xl p-3 z-10">
      <div className="text-xs text-slate-500 mb-2 font-medium">File Types</div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1">
        {items.map(({ color, label }) => (
          <div key={label} className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: color }} />
            <span className="text-xs text-slate-400">{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function App() {
  const [nodes, setNodes] = useState([])
  const [edges, setEdges] = useState([])
  const [highlightedIds, setHighlightedIds] = useState([])
  const [selectedNode, setSelectedNode] = useState(null)
  const [scanInput, setScanInput] = useState('')
  const [depth, setDepth] = useState(4)
  const [scanning, setScanning] = useState(false)
  const [scanStatus, setScanStatus] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    fetchGraph().then(graph => {
      if (graph.nodes.length > 0) {
        setNodes(graph.nodes)
        setEdges(graph.edges)
        setScanStatus(`Loaded: ${graph.nodes.length} nodes`)
      }
    }).catch(() => {})
  }, [])

  async function handleScan() {
    if (!scanInput.trim()) return
    setScanning(true)
    setError('')
    setScanStatus('Scanning filesystem...')
    setHighlightedIds([])
    setSelectedNode(null)
    try {
      const result = await scanPath(scanInput.trim(), depth)
      setScanStatus(`Scanned: ${result.nodes_created} nodes, ${result.edges_created} edges`)
      const graph = await fetchGraph()
      setNodes(graph.nodes)
      setEdges(graph.edges)
    } catch (err) {
      setError(err.message)
      setScanStatus('')
    } finally {
      setScanning(false)
    }
  }

  const handleNodeClick = useCallback(async (node) => {
    setSelectedNode(node)
  }, [])

  const handleHighlight = useCallback((ids) => {
    setHighlightedIds(ids)
  }, [])

  return (
    <div className="flex h-screen w-screen bg-[#0a0a0f] overflow-hidden">
      {/* 3D City — left panel */}
      <div className="flex-1 relative">
        {/* Top bar */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 bg-[#111118] border border-[#1e1e2e] rounded-2xl px-3 py-2 shadow-xl w-[480px]">
          <input
            value={scanInput}
            onChange={e => setScanInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleScan()}
            placeholder="Enter directory path, e.g. ~/Documents"
            className="flex-1 bg-transparent text-sm text-slate-200 placeholder-slate-600 outline-none"
          />
          <div className="flex items-center gap-1 text-xs text-slate-500 border-l border-[#1e1e2e] pl-2">
            <span>Depth</span>
            <input
              type="number"
              value={depth}
              onChange={e => setDepth(Number(e.target.value))}
              min={1}
              max={8}
              className="w-8 bg-[#1e1e2e] text-slate-300 text-center rounded px-1 outline-none"
            />
          </div>
          <button
            onClick={handleScan}
            disabled={scanning || !scanInput.trim()}
            className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs rounded-lg transition-colors"
          >
            {scanning ? 'Scanning…' : 'Scan'}
          </button>
        </div>

        {/* Status / error */}
        {(scanStatus || error) && (
          <div className={`absolute top-20 left-1/2 -translate-x-1/2 z-10 text-xs px-3 py-1.5 rounded-lg ${
            error ? 'bg-red-900/50 text-red-300 border border-red-800' : 'bg-[#111118] text-slate-400 border border-[#1e1e2e]'
          }`}>
            {error || scanStatus}
          </div>
        )}

        {/* Empty state */}
        {nodes.length === 0 && !scanning && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center">
              <div className="text-5xl mb-4">🏙️</div>
              <p className="text-slate-500 text-sm">Enter a directory path above and click Scan</p>
              <p className="text-slate-600 text-xs mt-1">Your filesystem will appear as a 3D city</p>
            </div>
          </div>
        )}

        <CityScene
          nodes={nodes}
          edges={edges}
          highlightedIds={highlightedIds}
          onNodeClick={handleNodeClick}
        />

        <Sidebar node={selectedNode} onClose={() => setSelectedNode(null)} />
        {nodes.length > 0 && <Legend />}
      </div>

      {/* Chat panel — right */}
      <div className="w-80 flex-shrink-0">
        <ChatPanel onHighlight={handleHighlight} />
      </div>
    </div>
  )
}
