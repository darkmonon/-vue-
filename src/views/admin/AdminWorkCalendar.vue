<template>
  <div v-loading="loading" class="wrap">
    <el-form :inline="true" class="toolbar">
      <el-form-item label="年度">
        <el-date-picker v-model="yearVal" type="year" value-format="YYYY" placeholder="选择年" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="load">查询</el-button>
        <el-button type="success" @click="openDialog()">新增/覆盖日期</el-button>
      </el-form-item>
    </el-form>
    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="说明"
      description="此处维护「例外日期」：覆盖默认周一至周五上班、周末休息。is_working=否 表示该日休息（如法定节假日落在工作日）；=是 表示该日上班（如调休）。未出现在表中的日期仅按周一至周五/周末判断。"
      style="margin-bottom: 16px"
    />
    <el-table :data="rows" border>
      <el-table-column prop="workDate" label="日期" width="120" />
      <el-table-column label="是否工作日" width="120">
        <template #default="{ row }">{{ row.isWorking ? '是' : '否' }}</template>
      </el-table-column>
      <el-table-column prop="remark" label="说明" min-width="160" show-overflow-tooltip />
      <el-table-column label="操作" width="100" fixed="right">
        <template #default="{ row }">
          <el-button type="danger" link @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="visible" title="维护工作日历" width="440px" @closed="onDlgClose">
      <el-form label-width="120px">
        <el-form-item label="日期" required>
          <el-date-picker v-model="form.workDate" type="date" value-format="YYYY-MM-DD" placeholder="选择日期" style="width:100%" />
        </el-form-item>
        <el-form-item label="是否工作日">
          <el-switch v-model="form.isWorking" active-text="是" inactive-text="否" />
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
    if (res.code !== 200 || !res.data) return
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
    if (res.code !== 200) return
    ElMessage.success('已保存')
    visible.value = false
    await load()
  } finally {
    saving.value = false
  }
}

function remove(row) {
  ElMessageBox.confirm(`确定删除 ${row.workDate} 的例外规则？删除后该日仅按默认周一至周五/周末判断。`, '删除', {
    type: 'warning'
  })
    .then(async () => {
      const res = await deleteWorkCalendar(row.workDate)
      if (res.code !== 200) return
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
.toolbar {
  margin-bottom: 12px;
}
.wrap {
  max-width: 960px;
}
</style>
