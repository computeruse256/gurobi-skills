<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content">
      <h3>Add Tag</h3>
      <input v-model="tag" placeholder="Tag name..." autofocus @keyup.enter="save" />
      <div class="modal-actions">
        <button class="modal-btn secondary" @click="$emit('close')">Cancel</button>
        <button class="modal-btn primary" @click="save">Add</button>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'TagModal',
  emits: ['close'],
  data() { return { tag: '' } },
  methods: {
    save() {
      if (this.tag.trim()) {
        this.$store.commit('ADD_TAG', this.tag.trim())
      }
      this.$emit('close')
    }
  }
}
</script>
