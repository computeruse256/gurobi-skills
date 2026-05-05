<template>
  <div class="canvas-toolbar">
    <div class="tool-group">
      <button
        v-for="tool in shapeTools"
        :key="tool.id"
        class="tool-btn"
        :class="{ active: $store.state.activeTool === tool.id }"
        :title="tool.label"
        @click="selectTool(tool.id)"
        v-html="tool.icon"
      ></button>
    </div>

    <div class="tool-sep"></div>

    <!-- Undo/Redo -->
    <button class="tool-btn" title="Undo" @click="undo" :disabled="!$store.getters.canUndo">&#8592;</button>
    <button class="tool-btn" title="Redo" @click="redo" :disabled="!$store.getters.canRedo">&#8594;</button>

    <div class="toolbar-spacer"></div>

    <!-- Zoom Controls -->
    <div class="zoom-controls">
      <button class="tool-btn" title="Fit to screen" @click="fitToScreen">&#9634;</button>
      <button class="tool-btn" title="Center" @click="center">&#8982;</button>
      <button class="tool-btn" title="Zoom out" @click="zoomOut">&minus;</button>
      <span class="zoom-text">{{ zoomPercent }} %</span>
      <button class="tool-btn" title="Zoom in" @click="zoomIn">+</button>
    </div>

    <div class="tool-sep"></div>

    <button class="collapse-btn" title="Collapse toolbar" @click="toggleProps">&raquo;</button>
  </div>
</template>

<script>
export default {
  name: 'CanvasToolbar',
  data() {
    return {
      shapeTools: [
        { id: 'source', label: 'Source (Triangle Up)', icon: '&#9650;' },
        { id: 'drain', label: 'Drain (Triangle Down)', icon: '&#9660;' },
        { id: 'pool', label: 'Pool (Circle)', icon: '&#9675;' },
        { id: 'gate', label: 'Gate (Diamond)', icon: '&#9671;' },
        { id: 'converter', label: 'Converter (Arrow)', icon: '&#9655;' },
        { id: 'register', label: 'Register (Play)', icon: '&#9654;' },
        { id: 'delay', label: 'Delay (Pentagon)', icon: '&#11040;' },
        { id: 'end', label: 'End Condition', icon: '&#9673;' },
        { id: 'connection', label: 'Connection Tool', icon: '&#8599;' },
        { id: 'rectangle', label: 'Rectangle', icon: '&#9633;' },
        { id: 'filled-rect', label: 'Filled Rectangle', icon: '&#9632;' },
        { id: 'pencil', label: 'Pencil / Draw', icon: '&#9998;' },
        { id: 'slash', label: 'Line', icon: '/' },
        { id: 'text', label: 'Text Annotation', icon: 'T' },
      ]
    }
  },
  computed: {
    zoomPercent() {
      return Math.round(this.$store.state.canvasZoom * 100)
    }
  },
  methods: {
    selectTool(id) {
      this.$store.commit('SET_ACTIVE_TOOL', id)
    },
    undo() { this.$store.dispatch('undo') },
    redo() { this.$store.dispatch('redo') },
    zoomIn() {
      this.$store.commit('SET_CANVAS_ZOOM', this.$store.state.canvasZoom + 0.1)
    },
    zoomOut() {
      this.$store.commit('SET_CANVAS_ZOOM', this.$store.state.canvasZoom - 0.1)
    },
    fitToScreen() {
      this.$store.commit('SET_CANVAS_ZOOM', 0.5)
      this.$store.commit('SET_CANVAS_OFFSET', { x: 0, y: 0 })
    },
    center() {
      this.$store.commit('SET_CANVAS_OFFSET', { x: 0, y: 0 })
    },
    toggleProps() {
      this.$store.commit('SET_SHOW_PROPERTIES', !this.$store.state.showPropertiesPanel)
    }
  }
}
</script>
