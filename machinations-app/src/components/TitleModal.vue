<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content">
      <h3>Edit Simulation Title</h3>
      <input v-model="title" @keyup.enter="save" placeholder="Simulation title..." autofocus />
      <div class="modal-actions">
        <button class="modal-btn secondary" @click="$emit('close')">Cancel</button>
        <button class="modal-btn primary" @click="save">Save</button>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'TitleModal',
  emits: ['close'],
  data() {
    return { title: this.$store.state.simulationTitle }
  },
  methods: {
    save() {
      if (this.title.trim()) {
        this.$store.commit('SET_SIMULATION_TITLE', this.title.trim())
        this.$store.commit('UPDATE_LAST_MODIFIED')
      }
      this.$emit('close')
    }
  }
}
</script>
