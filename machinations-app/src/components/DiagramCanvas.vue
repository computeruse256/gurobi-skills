<template>
  <div class="diagram-canvas-container" ref="container"
    @mousedown="onMouseDown"
    @mousemove="onMouseMove"
    @mouseup="onMouseUp"
    @wheel="onWheel"
    @dblclick="onDblClick"
    @contextmenu.prevent="onContextMenu"
  >
    <canvas ref="canvas" class="diagram-canvas"></canvas>

    <!-- Node Edit Popup -->
    <div v-if="editingNode" class="node-edit-popup" :style="editPopupStyle">
      <div class="field">
        <label>Label</label>
        <input v-model="editForm.label" @keyup.enter="saveEdit" />
      </div>
      <div class="field">
        <label>Value</label>
        <input type="number" v-model.number="editForm.value" @keyup.enter="saveEdit" />
      </div>
      <div class="field">
        <label>Type</label>
        <select v-model="editForm.type">
          <option value="source">Source</option>
          <option value="pool">Pool</option>
          <option value="converter">Converter</option>
          <option value="gate">Gate</option>
          <option value="drain">Drain</option>
          <option value="register">Register</option>
          <option value="delay">Delay</option>
          <option value="end">End Condition</option>
        </select>
      </div>
      <div class="field">
        <label>Resource</label>
        <select v-model="editForm.resource">
          <option v-for="r in $store.state.resources" :key="r.id" :value="r.name">{{ r.name }}</option>
        </select>
      </div>
      <div class="field">
        <label>
          <input type="checkbox" v-model="editForm.tracked" /> Tracked
        </label>
      </div>
      <div class="popup-actions">
        <button class="delete-btn" @click="deleteNode">Delete</button>
        <button class="cancel-btn" @click="cancelEdit">Cancel</button>
        <button class="save-btn" @click="saveEdit">Save</button>
      </div>
    </div>

    <!-- Context Menu for canvas -->
    <div v-if="ctxMenu.show" class="context-menu" :style="{ top: ctxMenu.y + 'px', left: ctxMenu.x + 'px' }">
      <div class="menu-item" @click="addNodeAt('source')">&#9650; Add Source</div>
      <div class="menu-item" @click="addNodeAt('pool')">&#9675; Add Pool</div>
      <div class="menu-item" @click="addNodeAt('converter')">&#9655; Add Converter</div>
      <div class="menu-item" @click="addNodeAt('gate')">&#9671; Add Gate</div>
      <div class="menu-item" @click="addNodeAt('drain')">&#9660; Add Drain</div>
      <div class="menu-sep"></div>
      <div class="menu-item" @click="addNodeAt('register')">&#9654; Add Register</div>
      <div class="menu-item" @click="addNodeAt('delay')">&#11040; Add Delay</div>
      <div class="menu-item" @click="addNodeAt('end')">&#9673; Add End Condition</div>
      <div class="menu-sep"></div>
      <div class="menu-item" @click="ctxMenu.show = false">Cancel</div>
    </div>
  </div>
</template>

<script>
import { v4 as uuidv4 } from 'uuid'

const NODE_COLORS = {
  source: '#4CAF50',
  pool: '#2196F3',
  converter: '#FF9800',
  gate: '#9C27B0',
  drain: '#F44336',
  register: '#00BCD4',
  delay: '#795548',
  end: '#607D8B',
}

const NODE_SHAPES = {
  source: 'triangle-up',
  pool: 'circle',
  converter: 'arrow-right',
  gate: 'diamond',
  drain: 'triangle-down',
  register: 'play',
  delay: 'pentagon',
  end: 'double-circle',
}

export default {
  name: 'DiagramCanvas',
  data() {
    return {
      ctx: null,
      dragging: null, // { nodeId, offsetX, offsetY }
      panning: false,
      panStart: { x: 0, y: 0 },
      connecting: null, // { fromId, startX, startY, currentX, currentY }
      editingNode: null,
      editForm: { label: '', value: 0, type: '', resource: '', tracked: false },
      editPopupStyle: {},
      ctxMenu: { show: false, x: 0, y: 0, canvasX: 0, canvasY: 0 },
      animFrame: null,
    }
  },
  mounted() {
    this.setupCanvas()
    this.renderLoop()
    window.addEventListener('resize', this.setupCanvas)
  },
  beforeUnmount() {
    window.removeEventListener('resize', this.setupCanvas)
    if (this.animFrame) cancelAnimationFrame(this.animFrame)
  },
  methods: {
    setupCanvas() {
      const container = this.$refs.container
      const canvas = this.$refs.canvas
      if (!container || !canvas) return
      canvas.width = container.clientWidth
      canvas.height = container.clientHeight
      this.ctx = canvas.getContext('2d')
      this.draw()
    },

    renderLoop() {
      this.draw()
      this.animFrame = requestAnimationFrame(this.renderLoop)
    },

    toCanvasCoords(clientX, clientY) {
      const rect = this.$refs.canvas.getBoundingClientRect()
      const zoom = this.$store.state.canvasZoom
      const ox = this.$store.state.canvasOffsetX
      const oy = this.$store.state.canvasOffsetY
      return {
        x: (clientX - rect.left - ox) / zoom,
        y: (clientY - rect.top - oy) / zoom,
      }
    },

    toScreenCoords(x, y) {
      const zoom = this.$store.state.canvasZoom
      const ox = this.$store.state.canvasOffsetX
      const oy = this.$store.state.canvasOffsetY
      return { x: x * zoom + ox, y: y * zoom + oy }
    },

    draw() {
      if (!this.ctx) return
      const ctx = this.ctx
      const canvas = this.$refs.canvas
      const zoom = this.$store.state.canvasZoom
      const ox = this.$store.state.canvasOffsetX
      const oy = this.$store.state.canvasOffsetY

      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // Background grid
      ctx.save()
      ctx.translate(ox, oy)
      ctx.scale(zoom, zoom)

      this.drawGrid(ctx, canvas.width / zoom, canvas.height / zoom)

      // Draw connections
      const nodes = this.$store.state.nodes
      const connections = this.$store.state.connections

      connections.forEach(conn => {
        const from = nodes.find(n => n.id === conn.from)
        const to = nodes.find(n => n.id === conn.to)
        if (from && to) {
          this.drawConnection(ctx, from, to, conn)
        }
      })

      // Draw in-progress connection
      if (this.connecting) {
        ctx.beginPath()
        ctx.strokeStyle = '#999'
        ctx.lineWidth = 2
        ctx.setLineDash([5, 3])
        ctx.moveTo(this.connecting.startX, this.connecting.startY)
        ctx.lineTo(this.connecting.currentX, this.connecting.currentY)
        ctx.stroke()
        ctx.setLineDash([])
      }

      // Draw nodes
      nodes.forEach(node => {
        this.drawNode(ctx, node)
      })

      ctx.restore()
    },

    drawGrid(ctx, w, h) {
      const gridSize = 30
      ctx.strokeStyle = '#f0f0f0'
      ctx.lineWidth = 0.5
      for (let x = -2000; x < w + 2000; x += gridSize) {
        ctx.beginPath()
        ctx.moveTo(x, -2000)
        ctx.lineTo(x, h + 2000)
        ctx.stroke()
      }
      for (let y = -2000; y < h + 2000; y += gridSize) {
        ctx.beginPath()
        ctx.moveTo(-2000, y)
        ctx.lineTo(w + 2000, y)
        ctx.stroke()
      }
    },

    drawConnection(ctx, from, to, conn) {
      const isSelected = this.$store.state.selectedConnectionId === conn.id
      const fromX = from.x + 25
      const fromY = from.y + 20
      const toX = to.x + 25
      const toY = to.y + 20

      // Draw line
      ctx.beginPath()
      ctx.strokeStyle = isSelected ? '#2196F3' : '#555'
      ctx.lineWidth = isSelected ? 2.5 : 1.5

      if (conn.type === 'state') {
        ctx.setLineDash([6, 4])
      }

      // Bezier curve
      const midX = (fromX + toX) / 2
      ctx.moveTo(fromX, fromY)
      ctx.bezierCurveTo(midX, fromY, midX, toY, toX, toY)
      ctx.stroke()
      ctx.setLineDash([])

      // Arrow head
      const angle = Math.atan2(toY - fromY, toX - fromX)
      const arrowLen = 10
      ctx.beginPath()
      ctx.moveTo(toX, toY)
      ctx.lineTo(toX - arrowLen * Math.cos(angle - 0.4), toY - arrowLen * Math.sin(angle - 0.4))
      ctx.moveTo(toX, toY)
      ctx.lineTo(toX - arrowLen * Math.cos(angle + 0.4), toY - arrowLen * Math.sin(angle + 0.4))
      ctx.stroke()

      // Label on connection
      if (conn.label) {
        ctx.fillStyle = '#666'
        ctx.font = '10px Inter, sans-serif'
        ctx.fillText(conn.label, midX - 10, (fromY + toY) / 2 - 5)
      }

      // Resource indicator
      const res = this.$store.state.resources.find(r => r.name === conn.resourceType)
      if (res) {
        const indicatorX = midX
        const indicatorY = (fromY + toY) / 2
        ctx.beginPath()
        ctx.arc(indicatorX, indicatorY, 5, 0, Math.PI * 2)
        ctx.fillStyle = res.color
        ctx.fill()
      }
    },

    drawNode(ctx, node) {
      const x = node.x
      const y = node.y
      const isSelected = this.$store.state.selectedNodeId === node.id
      const color = NODE_COLORS[node.type] || '#666'
      const shape = NODE_SHAPES[node.type] || 'circle'
      const size = 22

      ctx.save()

      // Selection highlight
      if (isSelected) {
        ctx.strokeStyle = '#2196F3'
        ctx.lineWidth = 3
        ctx.strokeRect(x - 2, y - 2, 54, 44)
      }

      // Draw shape
      ctx.fillStyle = 'white'
      ctx.strokeStyle = color
      ctx.lineWidth = 2

      switch (shape) {
        case 'circle':
          ctx.beginPath()
          ctx.arc(x + 25, y + 20, size, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
          break
        case 'triangle-up':
          ctx.beginPath()
          ctx.moveTo(x + 25, y)
          ctx.lineTo(x + 47, y + 40)
          ctx.lineTo(x + 3, y + 40)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
          break
        case 'triangle-down':
          ctx.beginPath()
          ctx.moveTo(x + 3, y)
          ctx.lineTo(x + 47, y)
          ctx.lineTo(x + 25, y + 40)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
          break
        case 'diamond':
          ctx.beginPath()
          ctx.moveTo(x + 25, y)
          ctx.lineTo(x + 50, y + 20)
          ctx.lineTo(x + 25, y + 40)
          ctx.lineTo(x, y + 20)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
          break
        case 'arrow-right':
          ctx.beginPath()
          ctx.moveTo(x, y + 5)
          ctx.lineTo(x + 35, y + 5)
          ctx.lineTo(x + 50, y + 20)
          ctx.lineTo(x + 35, y + 35)
          ctx.lineTo(x, y + 35)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
          break
        case 'play':
          ctx.beginPath()
          ctx.moveTo(x + 5, y)
          ctx.lineTo(x + 45, y + 20)
          ctx.lineTo(x + 5, y + 40)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
          break
        case 'pentagon':
          ctx.beginPath()
          for (let i = 0; i < 5; i++) {
            const a = (i * 2 * Math.PI / 5) - Math.PI / 2
            const px = x + 25 + size * Math.cos(a)
            const py = y + 20 + size * Math.sin(a)
            if (i === 0) ctx.moveTo(px, py)
            else ctx.lineTo(px, py)
          }
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
          break
        case 'double-circle':
          ctx.beginPath()
          ctx.arc(x + 25, y + 20, size, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
          ctx.beginPath()
          ctx.arc(x + 25, y + 20, size - 4, 0, Math.PI * 2)
          ctx.stroke()
          break
        default:
          ctx.beginPath()
          ctx.arc(x + 25, y + 20, size, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
      }

      // Value text
      if (node.value !== undefined && node.value !== 0) {
        ctx.fillStyle = color
        ctx.font = 'bold 12px Inter, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(node.value, x + 25, y + 20)
      }

      // Label
      ctx.fillStyle = '#333'
      ctx.font = '10px Inter, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      const label = node.label || ''
      if (label.length > 15) {
        ctx.fillText(label.substring(0, 15) + '...', x + 25, y + 46)
      } else {
        ctx.fillText(label, x + 25, y + 46)
      }

      // Tracked indicator
      if (node.tracked) {
        ctx.fillStyle = '#F44336'
        ctx.beginPath()
        ctx.arc(x + 45, y, 6, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = 'white'
        ctx.font = 'bold 8px Inter, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('T', x + 45, y)
      }

      // Resource color dot
      const res = this.$store.state.resources.find(r => r.name === node.resource)
      if (res) {
        ctx.fillStyle = res.color
        ctx.beginPath()
        ctx.arc(x + 5, y, 5, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 1
        ctx.stroke()
      }

      ctx.restore()
    },

    hitTest(canvasX, canvasY) {
      const nodes = this.$store.state.nodes
      for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i]
        const dx = canvasX - (n.x + 25)
        const dy = canvasY - (n.y + 20)
        if (Math.sqrt(dx * dx + dy * dy) < 28) {
          return n
        }
      }
      return null
    },

    onMouseDown(e) {
      if (e.button === 2) return // right click handled by context menu
      this.ctxMenu.show = false

      const { x, y } = this.toCanvasCoords(e.clientX, e.clientY)
      const node = this.hitTest(x, y)
      const tool = this.$store.state.activeTool

      if (tool === 'connection' && node) {
        // Start connection
        this.connecting = {
          fromId: node.id,
          startX: node.x + 25,
          startY: node.y + 20,
          currentX: x,
          currentY: y,
        }
        return
      }

      if (tool !== 'select' && tool !== 'connection' && !node) {
        // Add node with selected tool type
        const nodeTypes = ['source', 'pool', 'converter', 'gate', 'drain', 'register', 'delay', 'end']
        if (nodeTypes.includes(tool)) {
          this.addNodeAt(tool, x - 25, y - 20)
          return
        }
      }

      if (node) {
        this.$store.commit('SELECT_NODE', node.id)
        this.dragging = { nodeId: node.id, offsetX: x - node.x, offsetY: y - node.y }
        this.$store.dispatch('saveSnapshot')
      } else {
        this.$store.commit('SELECT_NODE', null)
        // Start panning
        this.panning = true
        this.panStart = { x: e.clientX - this.$store.state.canvasOffsetX, y: e.clientY - this.$store.state.canvasOffsetY }
      }
    },

    onMouseMove(e) {
      if (this.dragging) {
        const { x, y } = this.toCanvasCoords(e.clientX, e.clientY)
        this.$store.commit('MOVE_NODE', {
          id: this.dragging.nodeId,
          x: x - this.dragging.offsetX,
          y: y - this.dragging.offsetY,
        })
        this.$store.commit('SET_CHANGES_SAVED', false)
      } else if (this.panning) {
        this.$store.commit('SET_CANVAS_OFFSET', {
          x: e.clientX - this.panStart.x,
          y: e.clientY - this.panStart.y,
        })
      } else if (this.connecting) {
        const { x, y } = this.toCanvasCoords(e.clientX, e.clientY)
        this.connecting.currentX = x
        this.connecting.currentY = y
      }
    },

    onMouseUp(e) {
      if (this.connecting) {
        const { x, y } = this.toCanvasCoords(e.clientX, e.clientY)
        const targetNode = this.hitTest(x, y)
        if (targetNode && targetNode.id !== this.connecting.fromId) {
          this.$store.commit('ADD_CONNECTION', {
            from: this.connecting.fromId,
            to: targetNode.id,
            type: 'resource',
            label: '',
            resourceType: 'Money',
          })
          this.$store.commit('SET_CHANGES_SAVED', false)
        }
        this.connecting = null
        return
      }

      if (this.dragging) {
        this.$store.commit('SET_CHANGES_SAVED', true)
        this.$store.commit('UPDATE_LAST_MODIFIED')
      }
      this.dragging = null
      this.panning = false
    },

    onWheel(e) {
      e.preventDefault()
      const delta = e.deltaY > 0 ? -0.05 : 0.05
      this.$store.commit('SET_CANVAS_ZOOM', this.$store.state.canvasZoom + delta)
    },

    onDblClick(e) {
      const { x, y } = this.toCanvasCoords(e.clientX, e.clientY)
      const node = this.hitTest(x, y)
      if (node) {
        this.editingNode = node
        this.editForm = {
          label: node.label,
          value: node.value,
          type: node.type,
          resource: node.resource || '',
          tracked: !!node.tracked,
        }
        const screen = this.toScreenCoords(node.x, node.y)
        const rect = this.$refs.container.getBoundingClientRect()
        this.editPopupStyle = {
          left: Math.min(screen.x + 60, rect.width - 220) + 'px',
          top: Math.min(screen.y, rect.height - 250) + 'px',
        }
      }
    },

    onContextMenu(e) {
      const { x, y } = this.toCanvasCoords(e.clientX, e.clientY)
      this.ctxMenu = {
        show: true,
        x: e.clientX,
        y: e.clientY,
        canvasX: x - 25,
        canvasY: y - 20,
      }
      const close = () => { this.ctxMenu.show = false; document.removeEventListener('click', close) }
      setTimeout(() => document.addEventListener('click', close), 10)
    },

    addNodeAt(type, cx, cy) {
      const x = cx !== undefined ? cx : this.ctxMenu.canvasX
      const y = cy !== undefined ? cy : this.ctxMenu.canvasY
      this.$store.commit('ADD_NODE', {
        id: uuidv4(),
        type,
        label: type.charAt(0).toUpperCase() + type.slice(1),
        x, y,
        value: 0,
        resource: 'Money',
        outputRate: 1,
        inputRate: 1,
        capacity: -1,
        tracked: false,
      })
      this.$store.commit('SET_CHANGES_SAVED', false)
      this.ctxMenu.show = false
    },

    saveEdit() {
      if (!this.editingNode) return
      this.$store.dispatch('saveSnapshot')
      this.$store.commit('UPDATE_NODE', {
        id: this.editingNode.id,
        updates: { ...this.editForm }
      })
      this.$store.commit('SET_CHANGES_SAVED', false)
      this.$store.commit('UPDATE_LAST_MODIFIED')
      this.editingNode = null
    },

    cancelEdit() {
      this.editingNode = null
    },

    deleteNode() {
      if (!this.editingNode) return
      if (confirm('Delete this node?')) {
        this.$store.dispatch('saveSnapshot')
        this.$store.commit('REMOVE_NODE', this.editingNode.id)
        this.$store.commit('SET_CHANGES_SAVED', false)
        this.editingNode = null
      }
    },
  }
}
</script>

<style scoped>
.diagram-canvas-container {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
}
</style>
