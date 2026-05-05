<template>
  <div class="error-popup">
    <button class="popup-close" @click="close">&times;</button>
    <div class="popup-icon">&#9888;</div>
    <p>Several errors have been found during execution. Click on the debugger to find out how to fix them.</p>
    <label class="dont-show">
      <input type="checkbox" v-model="dontShow" @change="updateDontShow" />
      Don't show again
    </label>
  </div>
</template>

<script>
export default {
  name: 'ErrorPopup',
  data() {
    return { dontShow: false }
  },
  methods: {
    close() {
      this.$store.commit('SET_SHOW_ERROR_POPUP', false)
    },
    updateDontShow() {
      this.$store.commit('SET_DONT_SHOW_ERRORS', this.dontShow)
      if (this.dontShow) this.close()
    }
  }
}
</script>
