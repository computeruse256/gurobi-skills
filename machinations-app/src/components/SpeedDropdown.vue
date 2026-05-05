<template>
  <div class="speed-dropdown" style="left:50%;transform:translateX(-50%)">
    <div
      v-for="s in speeds"
      :key="s"
      class="speed-option"
      :class="{ active: s === currentSpeed }"
      @click="$emit('select', s)"
    >
      {{ s }}x
    </div>
  </div>
</template>

<script>
export default {
  name: 'SpeedDropdown',
  emits: ['close', 'select'],
  data() {
    return { speeds: [1, 2, 5, 10, 20, 50, 100] }
  },
  computed: {
    currentSpeed() { return this.$store.state.simulationSpeed }
  },
  mounted() {
    const close = (e) => {
      if (!this.$el.contains(e.target)) {
        this.$emit('close')
        document.removeEventListener('click', close)
      }
    }
    setTimeout(() => document.addEventListener('click', close), 10)
  }
}
</script>
