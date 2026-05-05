<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content">
      <h3>New Resource</h3>
      <input v-model="name" placeholder="Resource name..." autofocus @keyup.enter="save" />
      <div style="display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap">
        <div
          v-for="c in colors" :key="c"
          :style="{ background: c, width: '28px', height: '28px', borderRadius: '6px', cursor: 'pointer', border: color === c ? '3px solid #333' : '3px solid transparent' }"
          @click="color = c"
        ></div>
      </div>
      <div class="modal-actions">
        <button class="modal-btn secondary" @click="$emit('close')">Cancel</button>
        <button class="modal-btn primary" @click="save">Create</button>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'NewResourceModal',
  emits: ['close'],
  data() {
    return {
      name: '',
      color: '#F5A623',
      colors: ['#F5A623', '#E8912D', '#4CAF50', '#9E9E9E', '#2196F3', '#F44336', '#9C27B0', '#00BCD4', '#FF5722', '#795548'],
    }
  },
  methods: {
    save() {
      if (this.name.trim()) {
        const icons = ['🔵', '🟢', '🟡', '🔴', '🟣', '⬜', '🟠']
        this.$store.commit('ADD_RESOURCE', {
          name: this.name.trim(),
          color: this.color,
          icon: icons[Math.floor(Math.random() * icons.length)],
        })
      }
      this.$emit('close')
    }
  }
}
</script>
