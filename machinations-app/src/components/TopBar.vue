<template>
  <div class="top-bar">
    <div class="logo">M</div>
    <div class="sim-title" @click="openTitleModal">
      <span>{{ $store.state.simulationTitle }}</span>
      <span class="edit-icon">&#9998;</span>
    </div>
    <div class="save-status" v-if="$store.state.changesSaved">
      <span class="check">&#10003;</span>
      <span>Changes saved</span>
    </div>
    <div class="spacer"></div>
    <div class="public-badge" @click="togglePublic">
      <span class="dot"></span>
      <span>{{ $store.state.isPublic ? 'Public on Community' : 'Private' }}</span>
      <span>&#9662;</span>
    </div>
    <button class="icon-btn" title="Settings">&#9881;</button>
    <button class="icon-btn" title="Notifications">&#128276;</button>
    <div class="avatar">L</div>
  </div>
</template>

<script>
export default {
  name: 'TopBar',
  inject: ['openTitleModal'],
  methods: {
    togglePublic() {
      this.$store.commit('SET_IS_PUBLIC', !this.$store.state.isPublic)
    }
  }
}
</script>
