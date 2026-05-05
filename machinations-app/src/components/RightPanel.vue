<template>
  <div class="right-panel">
    <div class="prop-header">
      <span>{{ $store.state.simulationTitle }}</span>
      <span class="edit-icon" @click="openTitleModal">&#9998;</span>
    </div>

    <!-- Description -->
    <div class="prop-section">
      <div class="prop-label">Description</div>
      <textarea
        class="prop-description"
        placeholder="This description will be shown to your collaborators when sharing the diagram privately or in our public community."
        v-model="description"
        @input="updateDescription"
      ></textarea>
    </div>

    <!-- Thumbnail -->
    <div class="prop-section">
      <div class="prop-label">Thumbnail</div>
      <div class="thumbnail-preview">
        <canvas ref="thumbCanvas" width="240" height="90"></canvas>
        <div class="mach-logo">M</div>
      </div>
    </div>

    <!-- Tags -->
    <div class="prop-section">
      <div class="prop-label" style="display:flex;align-items:center;gap:6px">
        Tags
        <button class="add-tag-btn" @click="openTagModal" title="Add tag">+</button>
      </div>
      <div class="tags-section" v-if="$store.state.tags.length > 0">
        <span class="tag" v-for="tag in $store.state.tags" :key="tag">
          {{ tag }}
          <span class="remove-tag" @click="removeTag(tag)">&times;</span>
        </span>
      </div>
      <div class="no-tags" v-else>
        This diagram doesn't have any tags
      </div>
    </div>

    <!-- Metadata -->
    <div class="prop-section">
      <div class="prop-row">
        <span class="prop-key">Owner</span>
        <span class="prop-val">{{ $store.state.owner }}</span>
      </div>
      <div class="prop-row">
        <span class="prop-key">Created</span>
        <span class="prop-val">{{ $store.state.createdDate }}</span>
      </div>
      <div class="prop-row">
        <span class="prop-key">Last modified</span>
        <span class="prop-val">{{ $store.state.lastModified }}</span>
      </div>
      <div class="prop-row">
        <span class="prop-key">Components</span>
        <span class="prop-val">{{ $store.getters.componentCount }}</span>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'RightPanel',
  inject: ['openTitleModal', 'openTagModal'],
  data() {
    return {
      description: this.$store?.state?.description || '',
    }
  },
  mounted() {
    this.drawThumbnail()
  },
  watch: {
    '$store.state.nodes': {
      handler() { this.$nextTick(() => this.drawThumbnail()) },
      deep: true,
    }
  },
  methods: {
    updateDescription() {
      this.$store.commit('SET_DESCRIPTION', this.description)
    },
    removeTag(tag) {
      this.$store.commit('REMOVE_TAG', tag)
    },
    drawThumbnail() {
      const canvas = this.$refs.thumbCanvas
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // Draw miniature of diagram
      ctx.fillStyle = '#fafafa'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      const nodes = this.$store.state.nodes
      const connections = this.$store.state.connections
      const scale = 0.18

      // Draw connections
      ctx.strokeStyle = '#ccc'
      ctx.lineWidth = 0.5
      connections.forEach(conn => {
        const from = nodes.find(n => n.id === conn.from)
        const to = nodes.find(n => n.id === conn.to)
        if (from && to) {
          ctx.beginPath()
          ctx.moveTo((from.x + 25) * scale + 10, (from.y + 20) * scale + 5)
          ctx.lineTo((to.x + 25) * scale + 10, (to.y + 20) * scale + 5)
          ctx.stroke()
        }
      })

      // Draw nodes
      const colors = {
        source: '#4CAF50', pool: '#2196F3', converter: '#FF9800',
        gate: '#9C27B0', drain: '#F44336', register: '#00BCD4',
        delay: '#795548', end: '#607D8B'
      }
      nodes.forEach(n => {
        ctx.fillStyle = colors[n.type] || '#666'
        ctx.beginPath()
        ctx.arc((n.x + 25) * scale + 10, (n.y + 20) * scale + 5, 3, 0, Math.PI * 2)
        ctx.fill()
      })
    },
  }
}
</script>
