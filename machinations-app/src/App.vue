<template>
  <div id="machinations-app">
    <!-- Email Banner -->
    <div class="email-banner">
      <span>Your email is not confirmed, please check your inbox and follow instructions.</span>
      <button class="resend-btn" @click="resendEmail">Resend Confirmation Email</button>
    </div>

    <!-- Top Navigation Bar -->
    <TopBar />

    <!-- Main Layout -->
    <div class="main-layout">
      <!-- Left Sidebar Icons -->
      <LeftSidebar />

      <!-- Left Panel (Resources, etc.) -->
      <LeftPanel />

      <!-- Center Area (Canvas + Charts + Controls) -->
      <div class="center-area">
        <!-- Canvas Toolbar -->
        <CanvasToolbar />

        <!-- Canvas -->
        <div class="canvas-wrapper" ref="canvasWrapper">
          <DiagramCanvas ref="diagramCanvas" />
          <button class="canvas-check-btn" title="Validate">&#10003;</button>

          <!-- Error Popup -->
          <ErrorPopup v-if="showErrorPopup && !dontShowErrors" />

          <!-- Debugger Panel -->
          <DebuggerPanel v-if="showDebugger" />

          <!-- Config Panel -->
          <ConfigPanel v-if="showConfig" @close="showConfig = false" />

          <!-- Speed Dropdown -->
          <SpeedDropdown
            v-if="showSpeedDropdown"
            @close="showSpeedDropdown = false"
            @select="setSpeed"
          />
        </div>

        <!-- Resize Handle -->
        <div class="canvas-resize-handle" @mousedown="startResize"></div>

        <!-- Charts Panel -->
        <ChartsPanel v-if="$store.state.showChartsPanel" />

        <!-- Simulation Controls -->
        <SimulationControls
          @toggle-config="showConfig = !showConfig"
          @toggle-speed="showSpeedDropdown = !showSpeedDropdown"
        />
      </div>

      <!-- Right Properties Panel -->
      <RightPanel v-if="$store.state.showPropertiesPanel" />
    </div>

    <!-- Footer -->
    <div class="app-footer">
      <span>{{ $store.state.monthlyEventsUsed.toLocaleString() }} of {{ $store.state.monthlyEventsTotal.toLocaleString() }} Monthly Events available</span>
      <span>&#8226;</span>
      <span class="upgrade-link">Upgrade plan</span>
    </div>

    <!-- Modals -->
    <TitleModal v-if="showTitleModal" @close="showTitleModal = false" />
    <NewResourceModal v-if="showNewResourceModal" @close="showNewResourceModal = false" />
    <TagModal v-if="showTagModal" @close="showTagModal = false" />
  </div>
</template>

<script>
import TopBar from './components/TopBar.vue'
import LeftSidebar from './components/LeftSidebar.vue'
import LeftPanel from './components/LeftPanel.vue'
import CanvasToolbar from './components/CanvasToolbar.vue'
import DiagramCanvas from './components/DiagramCanvas.vue'
import ChartsPanel from './components/ChartsPanel.vue'
import SimulationControls from './components/SimulationControls.vue'
import RightPanel from './components/RightPanel.vue'
import ErrorPopup from './components/ErrorPopup.vue'
import DebuggerPanel from './components/DebuggerPanel.vue'
import ConfigPanel from './components/ConfigPanel.vue'
import SpeedDropdown from './components/SpeedDropdown.vue'
import TitleModal from './components/TitleModal.vue'
import NewResourceModal from './components/NewResourceModal.vue'
import TagModal from './components/TagModal.vue'

export default {
  name: 'App',
  components: {
    TopBar, LeftSidebar, LeftPanel, CanvasToolbar, DiagramCanvas,
    ChartsPanel, SimulationControls, RightPanel, ErrorPopup,
    DebuggerPanel, ConfigPanel, SpeedDropdown, TitleModal,
    NewResourceModal, TagModal
  },
  data() {
    return {
      showConfig: false,
      showSpeedDropdown: false,
      showTitleModal: false,
      showNewResourceModal: false,
      showTagModal: false,
    }
  },
  computed: {
    showErrorPopup() { return this.$store.state.showErrorPopup },
    dontShowErrors() { return this.$store.state.dontShowErrors },
    showDebugger() { return this.$store.state.showDebugger },
  },
  methods: {
    resendEmail() {
      alert('Confirmation email resent! (Demo)')
    },
    startResize() {
      // Placeholder for resize handle
    },
    setSpeed(speed) {
      this.$store.commit('SET_SIMULATION_SPEED', speed)
      this.showSpeedDropdown = false
    },
  },
  provide() {
    return {
      openTitleModal: () => { this.showTitleModal = true },
      openNewResourceModal: () => { this.showNewResourceModal = true },
      openTagModal: () => { this.showTagModal = true },
    }
  }
}
</script>
