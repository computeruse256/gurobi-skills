<template>
  <div class="config-panel">
    <div class="config-header">
      <h4>Simulation Config</h4>
      <button class="config-close" @click="$emit('close')">&times;</button>
    </div>
    <div class="config-body">
      <div class="config-row">
        <label>Total Steps</label>
        <input type="number" :value="$store.state.totalSteps" @input="setSteps($event.target.value)" min="1" max="10000" />
      </div>
      <div class="config-row">
        <label>Speed (steps/sec)</label>
        <input type="number" :value="$store.state.simulationSpeed" @input="setSpeed($event.target.value)" min="1" max="100" />
      </div>
      <div class="config-row">
        <label>Auto-save</label>
        <input type="checkbox" checked disabled />
      </div>
      <div class="config-row">
        <label>Show Grid</label>
        <input type="checkbox" checked disabled />
      </div>
      <div class="config-row">
        <label>Snap to Grid</label>
        <input type="checkbox" checked disabled />
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'ConfigPanel',
  emits: ['close'],
  methods: {
    setSteps(val) {
      const n = parseInt(val)
      if (n > 0) this.$store.commit('SET_TOTAL_STEPS', n)
    },
    setSpeed(val) {
      const n = parseInt(val)
      if (n > 0) this.$store.commit('SET_SIMULATION_SPEED', n)
    },
  }
}
</script>
