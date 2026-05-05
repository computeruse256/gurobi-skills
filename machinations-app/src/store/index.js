import { createStore } from 'vuex'
import { v4 as uuidv4 } from 'uuid'

// Default lemonade stand diagram nodes
const defaultNodes = [
  { id: uuidv4(), type: 'source', label: 'Cash', x: 80, y: 180, value: 5, resource: 'Money', outputRate: 1 },
  { id: uuidv4(), type: 'pool', label: 'Cost of Production', x: 200, y: 180, value: 0, resource: 'Money', capacity: -1 },
  { id: uuidv4(), type: 'converter', label: 'Make Lemonade', x: 320, y: 130, value: 0, resource: 'Lemonade', inputRate: 1, outputRate: 1 },
  { id: uuidv4(), type: 'pool', label: 'Yield', x: 440, y: 130, value: 0, resource: 'Lemonade', capacity: -1 },
  { id: uuidv4(), type: 'converter', label: 'Lemonade Stand', x: 560, y: 130, value: 0, resource: 'Lemonade', inputRate: 1, outputRate: 1 },
  { id: uuidv4(), type: 'gate', label: 'Sales', x: 660, y: 130, value: 0, resource: 'Money' },
  { id: uuidv4(), type: 'drain', label: 'Sell to Customers', x: 780, y: 100, value: 0, resource: 'Money' },
  { id: uuidv4(), type: 'pool', label: 'Earnings', x: 320, y: 260, value: 10, resource: 'Money', capacity: -1 },
  { id: uuidv4(), type: 'pool', label: 'Lemonade Stand', x: 440, y: 200, value: 0, resource: 'Lemonade', capacity: -1 },
  { id: uuidv4(), type: 'converter', label: 'Sell to Customers', x: 560, y: 200, value: 0, resource: 'Money', inputRate: 1, outputRate: 1 },
  { id: uuidv4(), type: 'pool', label: 'Revenue Top', x: 700, y: 260, value: 0, resource: 'Money', capacity: -1 },
  { id: uuidv4(), type: 'source', label: 'Revenue Tap', x: 620, y: 340, value: 0, resource: 'Money', outputRate: 3 },
  { id: uuidv4(), type: 'pool', label: 'Collect', x: 780, y: 200, value: 0, resource: 'Money', capacity: -1, tracked: true },
]

// Create connections between nodes
function createDefaultConnections(nodes) {
  const conns = []
  const byLabel = {}
  nodes.forEach(n => { byLabel[n.label] = byLabel[n.label] || n.id })
  
  // Simple linear connections for the lemonade economy
  const pairs = [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6],
    [2, 8], [8, 9], [9, 10], [7, 1], [11, 10], [10, 12]
  ]
  pairs.forEach(([from, to]) => {
    if (nodes[from] && nodes[to]) {
      conns.push({
        id: uuidv4(),
        from: nodes[from].id,
        to: nodes[to].id,
        type: 'resource',
        label: '',
        resourceType: nodes[from].resource || 'Money'
      })
    }
  })
  return conns
}

const defaultConnections = createDefaultConnections(defaultNodes)

export default createStore({
  state() {
    return {
      // Simulation
      simulationTitle: 'New Simulation',
      simulationRunning: false,
      simulationPaused: false,
      currentStep: 0,
      totalSteps: 100,
      simulationSpeed: 20,
      simulationHistory: [], // Array of snapshots per step
      
      // Diagram
      nodes: defaultNodes,
      connections: defaultConnections,
      selectedNodeId: null,
      selectedConnectionId: null,
      
      // Resources
      resources: [
        { id: uuidv4(), name: 'Lemonade', color: '#F5A623', icon: '🍋' },
        { id: uuidv4(), name: 'Lemons', color: '#E8912D', icon: '🍊' },
        { id: uuidv4(), name: 'Money', color: '#4CAF50', icon: '💵' },
        { id: uuidv4(), name: 'Sugar', color: '#9E9E9E', icon: '⬜' },
      ],
      
      // Canvas
      canvasZoom: 0.5,
      canvasOffsetX: 0,
      canvasOffsetY: 0,
      
      // UI State
      activeLeftPanel: 'resources',
      showPropertiesPanel: true,
      showChartsPanel: true,
      showErrorPopup: true,
      dontShowErrors: false,
      changesSaved: true,
      isPublic: true,
      
      // Chart data
      chartData: [],
      trackedNodes: [],
      
      // History (undo/redo)
      undoStack: [],
      redoStack: [],
      
      // Properties
      owner: 'louatimahdi390',
      createdDate: 'Aug 17, 2024',
      lastModified: '01:00:56 PM',
      description: '',
      tags: [],
      
      // Usage
      monthlyEventsUsed: 48912,
      monthlyEventsTotal: 50000,
      
      // Tool
      activeTool: 'select',
      
      // Layers
      layers: [
        { id: 'default', name: 'Default Layer', visible: true, locked: false }
      ],
      
      // Debugger
      errors: [
        { id: 1, message: 'Node "Make Lemonade" has no input connection for resource "Lemons"', nodeId: null },
        { id: 2, message: 'Node "Sell to Customers" output rate exceeds input capacity', nodeId: null },
        { id: 3, message: 'Circular dependency detected in "Earnings" path', nodeId: null },
      ],
      showDebugger: false,
    }
  },
  
  getters: {
    getNodeById: (state) => (id) => state.nodes.find(n => n.id === id),
    getConnectionsForNode: (state) => (id) => 
      state.connections.filter(c => c.from === id || c.to === id),
    trackedNodeData: (state) => {
      return state.nodes.filter(n => n.tracked)
    },
    componentCount: (state) => state.nodes.length + state.connections.length,
    canUndo: (state) => state.undoStack.length > 0,
    canRedo: (state) => state.redoStack.length > 0,
  },
  
  mutations: {
    SET_SIMULATION_TITLE(state, title) { state.simulationTitle = title },
    SET_SIMULATION_RUNNING(state, val) { state.simulationRunning = val },
    SET_SIMULATION_PAUSED(state, val) { state.simulationPaused = val },
    SET_CURRENT_STEP(state, step) { state.currentStep = step },
    INCREMENT_STEP(state) { state.currentStep++ },
    SET_TOTAL_STEPS(state, steps) { state.totalSteps = steps },
    SET_SIMULATION_SPEED(state, speed) { state.simulationSpeed = speed },
    
    ADD_NODE(state, node) {
      state.nodes.push({ ...node, id: node.id || uuidv4() })
    },
    UPDATE_NODE(state, { id, updates }) {
      const node = state.nodes.find(n => n.id === id)
      if (node) Object.assign(node, updates)
    },
    REMOVE_NODE(state, id) {
      state.nodes = state.nodes.filter(n => n.id !== id)
      state.connections = state.connections.filter(c => c.from !== id && c.to !== id)
    },
    SELECT_NODE(state, id) { state.selectedNodeId = id; state.selectedConnectionId = null },
    
    ADD_CONNECTION(state, conn) {
      state.connections.push({ ...conn, id: conn.id || uuidv4() })
    },
    REMOVE_CONNECTION(state, id) {
      state.connections = state.connections.filter(c => c.id !== id)
    },
    SELECT_CONNECTION(state, id) { state.selectedConnectionId = id; state.selectedNodeId = null },
    
    ADD_RESOURCE(state, resource) {
      state.resources.push({ ...resource, id: resource.id || uuidv4() })
    },
    REMOVE_RESOURCE(state, id) {
      state.resources = state.resources.filter(r => r.id !== id)
    },
    UPDATE_RESOURCE(state, { id, updates }) {
      const r = state.resources.find(res => res.id === id)
      if (r) Object.assign(r, updates)
    },
    
    SET_CANVAS_ZOOM(state, zoom) { state.canvasZoom = Math.max(0.1, Math.min(3, zoom)) },
    SET_CANVAS_OFFSET(state, { x, y }) { state.canvasOffsetX = x; state.canvasOffsetY = y },
    
    SET_ACTIVE_LEFT_PANEL(state, panel) { state.activeLeftPanel = panel },
    SET_SHOW_PROPERTIES(state, val) { state.showPropertiesPanel = val },
    SET_SHOW_CHARTS(state, val) { state.showChartsPanel = val },
    SET_SHOW_ERROR_POPUP(state, val) { state.showErrorPopup = val },
    SET_DONT_SHOW_ERRORS(state, val) { state.dontShowErrors = val },
    SET_CHANGES_SAVED(state, val) { state.changesSaved = val },
    SET_IS_PUBLIC(state, val) { state.isPublic = val },
    
    SET_ACTIVE_TOOL(state, tool) { state.activeTool = tool },
    
    ADD_CHART_DATA(state, data) { state.chartData.push(data) },
    CLEAR_CHART_DATA(state) { state.chartData = [] },
    
    PUSH_UNDO(state, snapshot) {
      state.undoStack.push(snapshot)
      if (state.undoStack.length > 50) state.undoStack.shift()
    },
    POP_UNDO(state) { return state.undoStack.pop() },
    PUSH_REDO(state, snapshot) { state.redoStack.push(snapshot) },
    CLEAR_REDO(state) { state.redoStack = [] },
    
    SET_DESCRIPTION(state, desc) { state.description = desc },
    ADD_TAG(state, tag) { state.tags.push(tag) },
    REMOVE_TAG(state, tag) { state.tags = state.tags.filter(t => t !== tag) },
    
    SET_SHOW_DEBUGGER(state, val) { state.showDebugger = val },
    
    ADD_SIMULATION_SNAPSHOT(state, snapshot) {
      state.simulationHistory.push(snapshot)
    },
    CLEAR_SIMULATION_HISTORY(state) { state.simulationHistory = [] },
    
    SET_MONTHLY_EVENTS(state, val) { state.monthlyEventsUsed = val },
    
    UPDATE_LAST_MODIFIED(state) {
      const now = new Date()
      state.lastModified = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    },
    
    MOVE_NODE(state, { id, x, y }) {
      const node = state.nodes.find(n => n.id === id)
      if (node) { node.x = x; node.y = y }
    },
  },
  
  actions: {
    simulateStep({ state, commit }) {
      if (state.currentStep >= state.totalSteps) {
        commit('SET_SIMULATION_RUNNING', false)
        return
      }
      
      // Simple simulation: process each node
      const snapshot = {}
      state.nodes.forEach(node => {
        let newValue = node.value || 0
        
        // Source: generates resources
        if (node.type === 'source') {
          newValue = (node.outputRate || 1) * (state.currentStep + 1)
        }
        
        // Pool: accumulates from inputs
        if (node.type === 'pool') {
          const inputs = state.connections.filter(c => c.to === node.id)
          inputs.forEach(conn => {
            const fromNode = state.nodes.find(n => n.id === conn.from)
            if (fromNode) {
              newValue += (fromNode.outputRate || 1) * 0.5
            }
          })
        }
        
        // Converter: transforms input to output
        if (node.type === 'converter') {
          const inputs = state.connections.filter(c => c.to === node.id)
          let inputSum = 0
          inputs.forEach(conn => {
            const fromNode = state.nodes.find(n => n.id === conn.from)
            if (fromNode) inputSum += fromNode.value || 0
          })
          newValue = Math.floor(inputSum * (node.outputRate || 1) * 0.3)
        }
        
        // Gate: distributes
        if (node.type === 'gate') {
          const inputs = state.connections.filter(c => c.to === node.id)
          let inputSum = 0
          inputs.forEach(conn => {
            const fromNode = state.nodes.find(n => n.id === conn.from)
            if (fromNode) inputSum += fromNode.value || 0
          })
          newValue = Math.floor(inputSum * 0.5)
        }
        
        // Drain: consumes
        if (node.type === 'drain') {
          newValue = 0
        }
        
        snapshot[node.id] = newValue
        commit('UPDATE_NODE', { id: node.id, updates: { value: Math.round(newValue) } })
      })
      
      // Track chart data for tracked nodes
      const trackedData = { step: state.currentStep + 1 }
      state.nodes.filter(n => n.tracked).forEach(n => {
        trackedData[n.id] = snapshot[n.id] || n.value
      })
      commit('ADD_CHART_DATA', trackedData)
      
      commit('INCREMENT_STEP')
      commit('ADD_SIMULATION_SNAPSHOT', snapshot)
      commit('SET_MONTHLY_EVENTS', state.monthlyEventsUsed + 1)
      commit('UPDATE_LAST_MODIFIED')
      commit('SET_CHANGES_SAVED', true)
    },
    
    startSimulation({ state, commit, dispatch }) {
      if (state.currentStep >= state.totalSteps) return
      commit('SET_SIMULATION_RUNNING', true)
      commit('SET_SIMULATION_PAUSED', false)
      
      const runStep = () => {
        if (!state.simulationRunning || state.simulationPaused) return
        if (state.currentStep >= state.totalSteps) {
          commit('SET_SIMULATION_RUNNING', false)
          return
        }
        dispatch('simulateStep')
        const delay = Math.max(20, 1000 / state.simulationSpeed)
        setTimeout(runStep, delay)
      }
      runStep()
    },
    
    pauseSimulation({ commit }) {
      commit('SET_SIMULATION_PAUSED', true)
    },
    
    resumeSimulation({ state, commit, dispatch }) {
      commit('SET_SIMULATION_PAUSED', false)
      commit('SET_SIMULATION_RUNNING', true)
      dispatch('startSimulation')
    },
    
    resetSimulation({ state, commit }) {
      commit('SET_SIMULATION_RUNNING', false)
      commit('SET_SIMULATION_PAUSED', false)
      commit('SET_CURRENT_STEP', 0)
      commit('CLEAR_CHART_DATA')
      commit('CLEAR_SIMULATION_HISTORY')
      // Reset node values
      state.nodes.forEach(node => {
        let defaultVal = 0
        if (node.label === 'Cash') defaultVal = 5
        if (node.label === 'Earnings') defaultVal = 10
        commit('UPDATE_NODE', { id: node.id, updates: { value: defaultVal } })
      })
    },
    
    stepForward({ dispatch }) {
      dispatch('simulateStep')
    },
    
    saveSnapshot({ state, commit }) {
      const snapshot = JSON.stringify({ nodes: state.nodes, connections: state.connections })
      commit('PUSH_UNDO', snapshot)
      commit('CLEAR_REDO')
    },
    
    undo({ state, commit }) {
      if (state.undoStack.length === 0) return
      const current = JSON.stringify({ nodes: state.nodes, connections: state.connections })
      commit('PUSH_REDO', current)
      const prev = state.undoStack.pop()
      const data = JSON.parse(prev)
      state.nodes = data.nodes
      state.connections = data.connections
    },
    
    redo({ state, commit }) {
      if (state.redoStack.length === 0) return
      const current = JSON.stringify({ nodes: state.nodes, connections: state.connections })
      commit('PUSH_UNDO', current)
      const next = state.redoStack.pop()
      const data = JSON.parse(next)
      state.nodes = data.nodes
      state.connections = data.connections
    },
  }
})
