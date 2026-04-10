<template>
  <div class="admin-page" v-loading="loading">
    <header class="admin-page__intro">
      <h1 class="admin-page__title">工作日历</h1>
      <p class="admin-page__desc">
        维护「例外日期」：覆盖默认「周一至周五上班、周末休息」。未出现在下表中的日期仅按该默认规则判断。
      </p>
    </header>

    <el-card class="data-card" shadow="never">
      <div class="toolbar-row">
        <el-form :inline="true" class="toolbar-form">
          <el-form-item label="年度">
            <el-date-picker
              v-model="yearVal"
              type="year"
              value-format="YYYY"
              placeholder="选择年"
              class="year-picker"
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="load">查询</el-button>
            <el-button type="success" plain @click="openDialog()">新增 / 覆盖日期</el-button>
          </el-form-item>
        </el-form>
      </div>

      <el-alert class="hint-alert" type="info" :closable="false" show-icon>
        <template #title>
          <span class="hint-alert__title">规则说明</span>
        </template>
        <template #default>
          <p class="hint-alert__text">
            <strong>休息</strong>：该日不计入工作日（如法定节假日落在工作日）；<strong>工作日</strong>：该日计为上班（如调休补班）。删除某日后，该日恢复为仅按周一至周五/周末判断。
          </p>
        </template>
      </el-alert>

      <div class="table-wrap">
        <el-table
          :data="rows"
          stripe
          border
          class="data-table"
          style="width: 100%"
          empty-text="本年度暂无例外日期，请新增或切换年度查询"
        >
          <el-table-column type="index" label="#" width="56" align="center" />
          <el-table-column prop="workDate" label="日期" min-width="128" />
          <el-table-column label="类型" min-width="140" align="center">
            <template #default="{ row }">
              <el-tag v-if="row.isWorking" type="success" effect="light" round size="small">工作日</el-tag>
              <el-tag v-else type="info" effect="light" round size="small">休息</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="remark" label="说明" min-width="200" show-overflow-tooltip />
          <el-table-column label="操作" width="100" align="center" fixed="right">
            <template #default="{ row }">
              <el-button type="danger" link @click="remove(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>

    <el-dialog v-model="visible" title="维护工作日历" width="460px" destroy-on-close @closed="onDlgClose">
      <el-form label-width="120px">
        <el-form-item label="日期" required>
          <el-date-picker
            v-model="form.workDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择日期"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="是否工作日">
          <el-switch v-model="form.isWorking" active-text="工作日" inactive-text="休息" />
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="form.remark" placeholder="如：劳动节、调休上班" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { listWorkCalendarByYear, upsertWorkCalendar, deleteWorkCalendar } from '../../api/adminWorkCalendar'
import { ElMessage, ElMessageBox } from 'element-plus'

const loading = ref(false)
const yearVal = ref(String(new Date().getFullYear()))
const rows = ref([])
const visible = ref(false)
const saving = ref(false)
const form = ref({
  workDate: '',
  isWorking: false,
  remark: ''
})

async function load() {
  loading.value = true
  try {
    const y = parseInt(yearVal.value || String(new Date().getFullYear()), 10)
    const res = await listWorkCalendarByYear(y)
    if (res.code !== 200 || !res.data) {
      return
    }
    rows.value = res.data
  } finally {
    loading.value = false
  }
}

function openDialog() {
  form.value = { workDate: '', isWorking: false, remark: '' }
  visible.value = true
}

function onDlgClose() {
  form.value = { workDate: '', isWorking: false, remark: '' }
}

async function save() {
  if (!form.value.workDate) {
    ElMessage.warning('请选择日期')
    return
  }
  saving.value = true
  try {
    const res = await upsertWorkCalendar({
      workDate: form.value.workDate,
      isWorking: form.value.isWorking,
      remark: form.value.remark || undefined
    })
    if (res.code !== 200) {
      return
    }
    ElMessage.success('已保存')
    visible.value = false
    await load()
  } finally {
    saving.value = false
  }
}

function remove(row) {
  ElMessageBox.confirm(
    `确定删除 ${row.workDate} 的例外规则？删除后该日仅按默认周一至周五/周末判断。`,
    '删除',
    { type: 'warning' }
  )
    .then(async () => {
      const res = await deleteWorkCalendar(row.workDate)
      if (res.code !== 200) {
        return
      }
      ElMessage.success('已删除')
      load()
    })
    .catch(() => {})
}

onMounted(() => {
  load()
})
</script>

<style scoped>
.admin-page {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
}

.admin-page__intro {
  margin-bottom: 20px;
}

.admin-page__title {
  margin: 0 0 8px;
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: #0f172a;
}

.admin-page__desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: #64748b;
  max-width: 720px;
}

.data-card {
  border-radius: 16px !important;
  border: 1px solid rgba(148, 163, 184, 0.35) !important;
  background: rgba(255, 255, 255, 0.95) !important;
  box-shadow: 0 4px 24px rgba(15, 23, 42, 0.06) !important;
}

.data-card :deep(.el-card__body) {
  padding: 20px 22px 22px !important;
}

.toolbar-row {
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.2);
}

.toolbar-form {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
}

.toolbar-form :deep(.el-form-item) {
  margin-bottom: 0;
  margin-right: 12px;
}

.year-picker {
  width: 120px;
}

.hint-alert {
  margin-bottom: 18px !important;
  border-radius: 12px !important;
  border: 1px solid rgba(6, 182, 212, 0.25) !important;
  background: linear-gradient(135deg, rgba(236, 254, 255, 0.6), rgba(255, 255, 255, 0.95)) !important;
}

.hint-alert :deep(.el-alert__title) {
  font-size: 14px;
}

.hint-alert__title {
  font-weight: 700;
  color: #0f172a;
}

.hint-alert__text {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 1.65;
  color: #475569;
}

.hint-alert__text strong {
  color: #0891b2;
  font-weight: 600;
}

.table-wrap {
  width: 100%;
  overflow-x: auto;
}

.data-table {
  --el-table-header-bg-color: #f8fafc;
}

.data-table :deep(th.el-table__cell) {
  font-weight: 600;
  color: #334155;
  font-size: 13px;
}

.data-table :deep(.el-table__row:hover > td) {
  background-color: rgba(6, 182, 212, 0.06) !important;
}
</style>
