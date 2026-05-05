<template>
  <div class="sim-controls">
    <!-- Config -->
    <button class="ctrl-btn config" @click="$emit('toggle-config')" title="Configuration">
      <span class="ctrl-icon">&#9881;</span>
      <span class="ctrl-label">Config</span>
    </button>

    <!-- Step Forward -->
    <button class="ctrl-btn step" @click="stepForward" title="Step Forward">
      <span class="ctrl-icon">&#9654;&#124;</span>
      <span class="ctrl-label">{{ currentStep }}/{{ totalSteps }}</span>
    </button>

    <!-- Play -->
    <button class="ctrl-btn play" @click="play" title="Play" v-if="!isRunning || isPaused">
      <span class="ctrl-icon">&#9654;</span>
      <span class="ctrl-label">Play</span>
    </button>

    <!-- Pause -->
    <button class="ctrl-btn pause" @click="pause" title="Pause" v-if="isRunning && !isPaused">
      <span class="ctrl-icon">&#9646;&#9646;</span>
      <span class="ctrl-label">Pause</span>
    </button>

    <!-- Reset -->
    <button class="ctrl-btn reset" @click="reset" title="Reset">
      <span class="ctrl-icon">&#9632;</span>
      <span class="ctrl-label">Reset</span>
    </button>

    <!-- Predict -->
    <button class="ctrl-btn predict" @click="predict" title="Predict">
      <span class="ctrl-icon">&#9654;&#9654;</span>
      <span class="ctrl-label">Predict</span>
    </button>

    <!-- Balance -->
    <button class="ctrl-btn balance" @click="balance" title="Balance">
      <span class="ctrl-icon">&#9878;</span>
      <span class="ctrl-label">Balance</span>
    </button>

    <!-- Speed -->
    <div class="speed-control">
      <button class="speed-btn" @click="$emit('toggle-speed')" title="Simulation Speed">
        &#9654;&#9654; {{ speed }} &#9662;
      </button>
    </div>

    <!-- Debugger -->
    <button class="debugger-btn" @click="toggleDebugger" title="Debugger">
      <span class="ctrl-icon">
        &#128270;
        <span class="badge" v-if="errorCount > 0">+{{ errorCount }}</span>
      </span>
      <span class="ctrl-label">Debugger</span>
    </button>

    <!-- Close Chart -->
    <button class="ctrl-btn" @click="toggleCharts" title="Toggle Charts">
      <span class="ctrl-icon" style="font-size:12px">&#128200;</span>
      <span class="ctrl-label">{{ chartsVisible ? 'Close Chart' : 'Open Chart' }}</span>
    </button>
  </div>
</template>

<script>
export default {
  name: 'SimulationControls',
  emits: ['toggle-config', 'toggle-speed'],
  computed: {
    currentStep() { return this.$store.state.currentStep },
    totalSteps() { return this.$store.state.totalSteps },
    isRunning() { return this.$store.state.simulationRunning },
    isPaused() { return this.$store.state.simulationPaused },
    speed() { return this.$store.state.simulationSpeed },
    errorCount() { return this.$store.state.errors.length },
    chartsVisible() { return this.$store.state.showChartsPanel },
  },
  methods: {
    stepForward() {
      this.$store.dispatch('stepForward')
    },
    play() {
      if (this.isPaused) {
        this.$store.dispatch('resumeSimulation')
      } else {
        this.$store.dispatch('startSimulation')
      }
    },
    pause() {
      this.$store.dispatch('pauseSimulation')
    },
    reset() {
      this.$store.dispatch('resetSimulation')
    },
    predict() {
      // Run simulation to completion without animation
      const remaining = this.totalSteps - this.currentStep
      for (let i = 0; i < remaining; i++) {
        this.$store.dispatch('simulateStep')
      }
      this.$store.commit('SET_SIMULATION_RUNNING', false)
    },
    balance() {
      // Check resource balance
      const nodes = this.$store.state.nodes
      const sources = nodes.filter(n => n.type === 'source')
      const drains = nodes.filter(n => n.type === 'drain')
      const totalIn = sources.reduce((sum, n) => sum + (n.outputRate || 1), 0)
      const totalOut = drains.length
      alert(`Balance Analysis:\nTotal Inflow: ${totalIn}/step\nTotal Outflow: ${totalOut}/step\nNet: ${totalIn - totalOut}/step\n${totalIn >= totalOut ? 'System is balanced or growing' : 'System is depleting'}`)
    },
    toggleDebugger() {
      this.$store.commit('SET_SHOW_DEBUGGER', !this.$store.state.showDebugger)
    },
    toggleCharts() {
      this.$store.commit('SET_SHOW_CHARTS', !this.$store.state.showChartsPanel)
    },
  }
}
</script>
