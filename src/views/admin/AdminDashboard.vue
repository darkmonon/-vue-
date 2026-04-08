<template>
  <div class="dash">
    <el-form :inline="true" class="bar">
      <el-form-item label="统计月份">
        <el-date-picker v-model="month" type="month" value-format="YYYY-MM" placeholder="选择月" />
      </el-form-item>
      <el-form-item label="年度趋势（柱状）">
        <el-date-picker v-model="chartYear" type="year" value-format="YYYY" placeholder="选择年" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="load">刷新图表</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="16" class="row">
      <el-col :xs="24" :lg="14">
        <el-card shadow="never" header="本月申请趋势（按创建日）">
          <div ref="lineRef" class="chart" />
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="10">
        <el-card shadow="never" header="本月假期类型占比">
          <div ref="pieRef" class="chart" />
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="row">
      <el-col :xs="24" :lg="10">
        <el-card shadow="never" header="本月审批状态分布">
          <div ref="statusRef" class="chart chart--sm" />
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="14">
        <el-card shadow="never" :header="'年度各月申请量（' + (chartYear || '') + '）'">
          <div ref="monthRef" class="chart" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { getDashboard } from '../../api/statistics'

const month = ref('')
const chartYear = ref('')
const lineRef = ref(null)
const pieRef = ref(null)
const statusRef = ref(null)
const monthRef = ref(null)
let lineChart
let pieChart
let statusChart
let monthChart

function initCharts() {
  if (lineRef.value) lineChart = echarts.init(lineRef.value)
  if (pieRef.value) pieChart = echarts.init(pieRef.value)
  if (statusRef.value) statusChart = echarts.init(statusRef.value)
  if (monthRef.value) monthChart = echarts.init(monthRef.value)
}

async function load() {
  const params = {
    yearMonth: month.value || undefined,
    year: chartYear.value ? parseInt(chartYear.value, 10) : undefined
  }
  const res = await getDashboard(params)
  if (res.code !== 200 || !res.data) return
  const { trend, typeRatio, statusRatio, yearMonthly } = res.data
  await nextTick()
  if (!lineChart && lineRef.value) initCharts()
  if (!pieChart && pieRef.value) initCharts()
  if (!statusChart && statusRef.value) initCharts()
  if (!monthChart && monthRef.value) initCharts()

  const x = (trend || []).map((t) => t.day)
  const y = (trend || []).map((t) => t.count)
  lineChart?.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 48, right: 24, bottom: 32, top: 24 },
    xAxis: { type: 'category', data: x },
    yAxis: { type: 'value', minInterval: 1 },
    series: [{ type: 'line', data: y, smooth: true, areaStyle: { opacity: 0.12 } }]
  })

  pieChart?.setOption({
    tooltip: { trigger: 'item' },
    series: [
      {
        type: 'pie',
        radius: ['36%', '68%'],
        data: (typeRatio || []).map((r) => ({ name: r.leaveType, value: r.count }))
      }
    ]
  })

  const sx = (statusRatio || []).map((s) => s.statusLabel)
  const sy = (statusRatio || []).map((s) => s.count)
  statusChart?.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 48, right: 16, bottom: 40, top: 16 },
    xAxis: { type: 'category', data: sx },
    yAxis: { type: 'value', minInterval: 1 },
    series: [{ type: 'bar', data: sy, itemStyle: { borderRadius: [4, 4, 0, 0] } }]
  })

  const mx = (yearMonthly || []).map((m) => `${m.month}月`)
  const my = (yearMonthly || []).map((m) => m.count)
  monthChart?.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 48, right: 24, bottom: 32, top: 24 },
    xAxis: { type: 'category', data: mx },
    yAxis: { type: 'value', minInterval: 1 },
    series: [{ type: 'bar', data: my, itemStyle: { borderRadius: [4, 4, 0, 0] } }]
  })
}

function onResize() {
  lineChart?.resize()
  pieChart?.resize()
  statusChart?.resize()
  monthChart?.resize()
}

onMounted(async () => {
  const d = new Date()
  month.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  chartYear.value = String(d.getFullYear())
  await nextTick()
  initCharts()
  await load()
  window.addEventListener('resize', onResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', onResize)
  lineChart?.dispose()
  pieChart?.dispose()
  statusChart?.dispose()
  monthChart?.dispose()
})
</script>

<style scoped>
.dash {
  max-width: 1200px;
}
.bar {
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.row {
  margin-bottom: 16px;
}
.chart {
  height: 340px;
}
.chart--sm {
  height: 280px;
}
</style>
