<template>
  <div class="debugger-panel">
    <div class="debug-header">
      <h4>Debugger ({{ errors.length }} errors)</h4>
      <button class="debug-close" @click="close">&times;</button>
    </div>
    <div class="debug-list">
      <div class="debug-item" v-for="err in errors" :key="err.id">
        <span class="error-dot"></span>
        <span>{{ err.message }}</span>
      </div>
      <div v-if="errors.length === 0" style="padding:16px;text-align:center;color:#999;font-size:12px">
        No errors found. Your diagram is clean!
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'DebuggerPanel',
  computed: {
    errors() { return this.$store.state.errors }
  },
  methods: {
    close() { this.$store.commit('SET_SHOW_DEBUGGER', false) }
  }
}
</script>
