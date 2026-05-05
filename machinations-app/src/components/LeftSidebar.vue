<template>
  <div class="left-sidebar">
    <button
      v-for="item in sidebarItems"
      :key="item.id"
      class="sidebar-btn"
      :class="{ active: $store.state.activeLeftPanel === item.id }"
      @click="setPanel(item.id)"
      :title="item.label"
    >
      <span class="icon" v-html="item.icon"></span>
      <span>{{ item.label }}</span>
    </button>
    <div class="sidebar-spacer"></div>
    <button class="sidebar-btn chat-btn" title="Chat / Support">
      <span class="icon">&#128172;</span>
    </button>
  </div>
</template>

<script>
export default {
  name: 'LeftSidebar',
  data() {
    return {
      sidebarItems: [
        { id: 'ai-builder', label: 'AI Builder', icon: '&#10024;' },
        { id: 'templates', label: 'Templates', icon: '&#9638;' },
        { id: 'libraries', label: 'Libraries', icon: '&#128218;' },
        { id: 'images', label: 'Images', icon: '&#128444;' },
        { id: 'variables', label: 'Variables', icon: '(x)' },
        { id: 'resources', label: 'Resources', icon: '&#9673;' },
        { id: 'layers', label: 'Layers', icon: '&#9776;' },
        { id: 'history', label: 'History', icon: '&#128340;' },
      ]
    }
  },
  methods: {
    setPanel(id) {
      this.$store.commit('SET_ACTIVE_LEFT_PANEL', id)
    }
  }
}
</script>
