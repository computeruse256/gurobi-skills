<template>
  <div class="charts-panel">
    <!-- Header -->
    <div class="charts-header">
      <span class="charts-title">Simulation Charts</span>
      <div class="charts-actions">
        <button class="chart-action-btn" title="Edit">&#9998;</button>
        <button class="chart-action-btn" title="Expand">&#8599;</button>
      </div>
    </div>

    <div class="charts-body">
      <!-- Chart content -->
      <div class="charts-content">
        <!-- Tabs -->
        <div class="charts-tabs">
          <div class="tab-item">
            <span style="font-weight:700;color:#333">A</span>
            <span>Interactive plays</span>
          </div>
          <div class="tab-actions">
            <button class="export-btn" @click="exportCSV" title="Export CSV">CSV</button>
            <button class="export-btn" @click="exportPNG" title="Export PNG">PNG</button>
            <button class="close-tab-btn" @click="closeCharts">&times;</button>
          </div>
        </div>

        <!-- ECharts area -->
        <div class="chart-area" ref="chartArea">
          <div ref="chart" style="width:100%;height:100%"></div>
        </div>

        <!-- Slider -->
        <div class="chart-slider">
          <input type="range" min="0" :max="maxStep" v-model.number="sliderValue" @input="onSliderChange" />
        </div>
      </div>

      <!-- Tracked Nodes -->
      <div class="tracked-panel">
        <div class="tracked-header">Tracked Nodes</div>
        <div v-for="node in trackedNodes" :key="node.id" class="tracked-node-item">
          <div class="tracked-node-badge">
            <div class="arrows">
              <span>&#9650;</span>
              <span>&#9660;</span>
            </div>
            <div class="node-circle"></div>
            <span>{{ node.label || 'Collect' }}</span>
          </div>
          <div class="tracked-stats">
            <div>
              <div class="stat-label">Mean</div>
              <div class="stat-value">{{ stats(node).mean }}</div>
            </div>
            <div>
              <div class="stat-label">Med...</div>
              <div class="stat-value">{{ stats(node).median }}</div>
            </div>
            <div>
              <div class="stat-label">Min</div>
              <div class="stat-value">{{ stats(node).min }}</div>
            </div>
            <div>
              <div class="stat-label">Max</div>
              <div class="stat-value">{{ stats(node).max }}</div>
            </div>
          </div>
          <div class="tracked-value-display">
            <span style="color:#F44336;font-weight:700;font-size:11px">A</span>
            <span class="value-box">{{ node.value }}</span>
          </div>
        </div>
        <div v-if="trackedNodes.length === 0" style="padding:12px;font-size:11px;color:#999;text-align:center">
          No tracked nodes. Double-click a node and enable "Tracked".
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import * as echarts from 'echarts'

export default {
  name: 'ChartsPanel',
  data() {
    return {
      chartInstance: null,
      sliderValue: 0,
    }
  },
  computed: {
    chartData() { return this.$store.state.chartData },
    trackedNodes() { return this.$store.getters.trackedNodeData },
    maxStep() { return Math.max(1, this.$store.state.currentStep) },
  },
  watch: {
    chartData: {
      handler() { this.updateChart() },
      deep: true,
    },
  },
  mounted() {
    this.$nextTick(() => {
      this.initChart()
    })
  },
  beforeUnmount() {
    if (this.chartInstance) {
      this.chartInstance.dispose()
    }
  },
  methods: {
    initChart() {
      if (!this.$refs.chart) return
      this.chartInstance = echarts.init(this.$refs.chart)
      this.updateChart()
      window.addEventListener('resize', () => {
        if (this.chartInstance) this.chartInstance.resize()
      })
    },

    updateChart() {
      if (!this.chartInstance) return

      const data = this.chartData
      const tracked = this.trackedNodes

      if (data.length === 0 || tracked.length === 0) {
        this.chartInstance.setOption({
          xAxis: { type: 'value', name: 'Steps', min: 0, max: 100 },
          yAxis: { type: 'value', min: 0, max: 200 },
          series: [],
          grid: { top: 10, right: 20, bottom: 30, left: 40 },
        })
        return
      }

      const steps = data.map(d => d.step)
      const series = tracked.map((node, idx) => {
        const colors = ['#000', '#F44336', '#FF9800', '#9E9E9E', '#2196F3']
        return {
          name: node.label,
          type: 'line',
          smooth: true,
          data: data.map(d => [d.step, d[node.id] || 0]),
          lineStyle: { color: colors[idx % colors.length], width: 2 },
          itemStyle: { color: colors[idx % colors.length] },
          symbol: 'none',
          areaStyle: idx === 0 ? { color: 'rgba(0,0,0,0.05)' } : undefined,
        }
      })

      const maxVal = Math.max(200, ...data.flatMap(d =>
        tracked.map(n => d[n.id] || 0)
      ))

      this.chartInstance.setOption({
        animation: true,
        grid: { top: 10, right: 20, bottom: 30, left: 40 },
        xAxis: {
          type: 'value',
          name: '',
          min: 0,
          max: Math.max(steps[steps.length - 1] || 100, 28),
          axisLine: { lineStyle: { color: '#ccc' } },
          axisLabel: { color: '#999', fontSize: 10 },
          splitLine: { lineStyle: { color: '#f5f5f5' } },
        },
        yAxis: {
          type: 'value',
          min: 0,
          max: Math.ceil(maxVal / 50) * 50,
          axisLine: { lineStyle: { color: '#ccc' } },
          axisLabel: { color: '#999', fontSize: 10 },
          splitLine: { lineStyle: { color: '#f5f5f5' } },
        },
        series,
      }, true)

      this.sliderValue = this.$store.state.currentStep
    },

    stats(node) {
      const data = this.chartData
      if (data.length === 0) return { mean: node.value, median: node.value, min: node.value, max: node.value }

      const values = data.map(d => d[node.id] || 0).filter(v => v !== undefined)
      if (values.length === 0) return { mean: 0, median: 0, min: 0, max: 0 }

      const sum = values.reduce((a, b) => a + b, 0)
      const mean = Math.round(sum / values.length)
      const sorted = [...values].sort((a, b) => a - b)
      const median = Math.round(sorted[Math.floor(sorted.length / 2)])
      const min = Math.round(Math.min(...values))
      const max = Math.round(Math.max(...values))

      return { mean, median, min, max }
    },

    onSliderChange() {
      // Scrub through chart data
    },

    exportCSV() {
      const data = this.chartData
      if (data.length === 0) { alert('No data to export'); return }

      const tracked = this.trackedNodes
      let csv = 'Step,' + tracked.map(n => n.label).join(',') + '\n'
      data.forEach(d => {
        csv += d.step + ',' + tracked.map(n => d[n.id] || 0).join(',') + '\n'
      })

      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'simulation_data.csv'
      a.click()
      URL.revokeObjectURL(url)
    },

    exportPNG() {
      if (!this.chartInstance) return
      const url = this.chartInstance.getDataURL({ type: 'png', pixelRatio: 2 })
      const a = document.createElement('a')
      a.href = url
      a.download = 'simulation_chart.png'
      a.click()
    },

    closeCharts() {
      this.$store.commit('SET_SHOW_CHARTS', false)
    },
  }
}
</script>
