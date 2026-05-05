<template>
  <div class="left-panel">
    <!-- Resources Panel -->
    <template v-if="panel === 'resources'">
      <div class="panel-header">Diagram Resources</div>
      <input class="search-input" type="text" placeholder="Search" v-model="searchQuery" />
      <div class="resource-list">
        <div
          class="resource-item"
          v-for="res in filteredResources"
          :key="res.id"
        >
          <div class="res-icon" :style="{ background: res.color + '22', color: res.color }">
            {{ res.icon }}
          </div>
          <span class="res-name">{{ res.name }}</span>
          <button class="res-menu" @click.stop="openResMenu($event, res)">&#8942;</button>
        </div>
      </div>
      <button class="new-resource-btn" @click="openNewResourceModal">+ New Resource</button>
    </template>

    <!-- AI Builder Panel -->
    <template v-if="panel === 'ai-builder'">
      <div class="panel-header">AI Builder</div>
      <div class="panel-content">
        <div class="empty-state">
          <div class="empty-icon">&#10024;</div>
          <p>Describe your game economy and AI will generate a diagram for you.</p>
          <textarea
            style="width:100%;min-height:80px;border:1px solid #ddd;border-radius:6px;padding:8px;font-size:12px;font-family:inherit;resize:vertical;margin-top:8px"
            placeholder="E.g., A lemonade stand economy with production costs, sales, and revenue..."
            v-model="aiPrompt"
          ></textarea>
          <button class="new-resource-btn" style="margin:8px 0 0" @click="generateAI">Generate Diagram</button>
        </div>
      </div>
    </template>

    <!-- Templates Panel -->
    <template v-if="panel === 'templates'">
      <div class="panel-header">Templates</div>
      <div class="panel-content">
        <div class="template-grid">
          <div class="template-card" v-for="t in templates" :key="t.name" @click="loadTemplate(t)">
            <div class="tmpl-preview" :style="{ background: t.color }"></div>
            <div class="tmpl-name">{{ t.name }}</div>
          </div>
        </div>
      </div>
    </template>

    <!-- Libraries Panel -->
    <template v-if="panel === 'libraries'">
      <div class="panel-header">Libraries</div>
      <div class="panel-content">
        <div class="empty-state">
          <div class="empty-icon">&#128218;</div>
          <p>Browse community-shared component libraries.</p>
        </div>
      </div>
    </template>

    <!-- Images Panel -->
    <template v-if="panel === 'images'">
      <div class="panel-header">Images</div>
      <div class="panel-content">
        <div class="empty-state">
          <div class="empty-icon">&#128444;</div>
          <p>Drag and drop images onto the canvas or upload here.</p>
          <button class="new-resource-btn" style="margin:8px 0 0">Upload Image</button>
        </div>
      </div>
    </template>

    <!-- Variables Panel -->
    <template v-if="panel === 'variables'">
      <div class="panel-header">Variables</div>
      <div class="panel-content">
        <div class="var-item" v-for="v in variables" :key="v.name">
          <span class="var-name">{{ v.name }}</span>
          <span class="var-value">{{ v.value }}</span>
        </div>
        <button class="new-resource-btn" style="margin:8px 0 0" @click="addVariable">+ Add Variable</button>
      </div>
    </template>

    <!-- Layers Panel -->
    <template v-if="panel === 'layers'">
      <div class="panel-header">Layers</div>
      <div class="panel-content">
        <div class="layer-item" v-for="l in $store.state.layers" :key="l.id">
          <span class="layer-vis" @click="toggleLayerVis(l)">{{ l.visible ? '&#128065;' : '&#128064;' }}</span>
          <span class="layer-name">{{ l.name }}</span>
          <span v-if="l.locked">&#128274;</span>
        </div>
        <button class="new-resource-btn" style="margin:8px 0 0">+ New Layer</button>
      </div>
    </template>

    <!-- History Panel -->
    <template v-if="panel === 'history'">
      <div class="panel-header">History</div>
      <div class="panel-content">
        <div class="history-item" v-for="(h, i) in historyItems" :key="i">
          <div class="history-time">{{ h.time }}</div>
          <div>{{ h.action }}</div>
        </div>
        <div v-if="historyItems.length === 0" class="empty-state">
          <div class="empty-icon">&#128340;</div>
          <p>No history yet. Make changes to see them here.</p>
        </div>
      </div>
    </template>

    <!-- Context Menu -->
    <div
      v-if="contextMenu.show"
      class="context-menu"
      :style="{ top: contextMenu.y + 'px', left: contextMenu.x + 'px' }"
      @click.stop
    >
      <div class="menu-item" @click="renameResource">&#9998; Rename</div>
      <div class="menu-item" @click="changeColor">&#127912; Change Color</div>
      <div class="menu-sep"></div>
      <div class="menu-item danger" @click="deleteResource">&#128465; Delete</div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'LeftPanel',
  inject: ['openNewResourceModal'],
  data() {
    return {
      searchQuery: '',
      aiPrompt: '',
      contextMenu: { show: false, x: 0, y: 0, resource: null },
      templates: [
        { name: 'Lemonade Stand', color: '#FFF3E0' },
        { name: 'RPG Economy', color: '#E3F2FD' },
        { name: 'Idle Game', color: '#F3E5F5' },
        { name: 'Card Game', color: '#E8F5E9' },
        { name: 'Match-3', color: '#FFF8E1' },
        { name: 'Tower Defense', color: '#FCE4EC' },
      ],
      variables: [
        { name: 'productionRate', value: 1 },
        { name: 'salePrice', value: 5 },
        { name: 'demandMultiplier', value: 1.2 },
      ],
      historyItems: [
        { time: '01:00:56 PM', action: 'Modified node "Collect"' },
        { time: '12:58:32 PM', action: 'Added connection' },
        { time: '12:55:10 PM', action: 'Created node "Revenue Tap"' },
        { time: '12:50:00 PM', action: 'Initial diagram created' },
      ],
    }
  },
  computed: {
    panel() { return this.$store.state.activeLeftPanel },
    filteredResources() {
      const q = this.searchQuery.toLowerCase()
      return this.$store.state.resources.filter(r =>
        r.name.toLowerCase().includes(q)
      )
    },
  },
  methods: {
    openResMenu(e, res) {
      this.contextMenu = { show: true, x: e.clientX, y: e.clientY, resource: res }
      const close = () => { this.contextMenu.show = false; document.removeEventListener('click', close) }
      setTimeout(() => document.addEventListener('click', close), 10)
    },
    renameResource() {
      const name = prompt('Rename resource:', this.contextMenu.resource?.name)
      if (name && this.contextMenu.resource) {
        this.$store.commit('UPDATE_RESOURCE', { id: this.contextMenu.resource.id, updates: { name } })
      }
      this.contextMenu.show = false
    },
    changeColor() {
      const colors = ['#F5A623', '#E8912D', '#4CAF50', '#9E9E9E', '#2196F3', '#F44336', '#9C27B0']
      const color = colors[Math.floor(Math.random() * colors.length)]
      if (this.contextMenu.resource) {
        this.$store.commit('UPDATE_RESOURCE', { id: this.contextMenu.resource.id, updates: { color } })
      }
      this.contextMenu.show = false
    },
    deleteResource() {
      if (this.contextMenu.resource && confirm('Delete this resource?')) {
        this.$store.commit('REMOVE_RESOURCE', this.contextMenu.resource.id)
      }
      this.contextMenu.show = false
    },
    toggleLayerVis(layer) {
      layer.visible = !layer.visible
    },
    loadTemplate(t) {
      alert(`Loading template: ${t.name} (Demo)`)
    },
    generateAI() {
      if (!this.aiPrompt.trim()) return
      alert(`AI Builder: Generating diagram for "${this.aiPrompt}" (Demo)`)
    },
    addVariable() {
      const name = prompt('Variable name:')
      if (name) {
        this.variables.push({ name, value: 0 })
      }
    },
  }
}
</script>
